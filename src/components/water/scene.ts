import * as T from 'three';
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import font from 'three/examples/fonts/helvetiker_bold.typeface.json';
import { bottle } from './bottle';
import { liquid } from './optics';

const { sin, cos, PI } = Math;
const clamp = (x: number) => Math.max(0, Math.min(1, x));

export function createScene(canvas: HTMLCanvasElement, photo: T.Texture) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 5000);
  camera.position.z = 2000;
  const product = new T.Group();
  scene.add(product);
  const model = bottle(photo);
  product.add(model);
  const back = new T.WebGLRenderTarget(1, 1);
  const progress = { value: 0 };
  const sheet = liquid(back.texture, progress, 'sheet');
  const bead = liquid(back.texture, progress, 'bead');
  const glass = liquid(back.texture, progress, 'letter');
  const water = new T.Group();
  product.add(water);
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthWrite: false,
      vertexShader: `varying vec2 st;void main(){st=uv; gl_Position=vec4(position.xy,1.,1.);}`,
      fragmentShader: `varying vec2 st;void main(){
      vec3 c=mix(vec3(.91,.974,1.),vec3(.39,.76,.99),smoothstep(.05,1.3,st.x+.31*st.y));
      c+=.15*exp(-8.*distance(st,vec2(.74,.47)));
      c+=.11*(1.-st.y);
      gl_FragColor=vec4(c,1.);
    }`,
    }),
  );
  sky.renderOrder = -2;
  scene.add(sky);

  // Curl the sheet around the bottle, with a thicker edge that breaks
  // into small jets near the crest. All coordinates depend on scroll alone.
  const cuts = 216,
    bands = 22;
  const ribbons = Array.from({ length: 4 }, (_, i) => {
    const geo = new T.PlaneGeometry(1, 1, cuts, i === 0 ? bands : 5);
    const mesh = new T.Mesh(geo, sheet);
    mesh.frustumCulled = false;
    water.add(mesh);
    return geo;
  });
  // A broad pool at the base narrows into a rising crest behind the shoulder.
  function elevation(t: number, a: number, p: number) {
    return -3.05 + 5.85 * t ** 1.45 + 0.2 * sin(2 * a - 5 * p) + 0.11 * sin(4 * a + 9 * p);
  }
  function flow(p: number) {
    for (let i = 0; i <= cuts; i++) {
      const t = i / cuts;
      const a = t * 5.32 - 1.02 + p * 0.72;
      const pulse = sin(t * PI) ** 0.6;
      const crest = sin(9 * a + 6 * p) * sin(5 * a - 8 * p);
      const radius = 2.55 + 0.3 * cos(2 * a + 1.3) + 0.13 * sin(5 * a - 4 * p) + 0.08 * p;
      const y = elevation(t, a, p);
      for (let k = 0; k < ribbons.length; k++) {
        const rows = k ? 5 : bands;
        const verts = ribbons[k].getAttribute('position');
        for (let j = 0; j <= rows; j++) {
          const v = j / rows;
          const u = k
            ? (k === 1 ? 1.09 : k === 2 ? -0.1 : 1.26) +
              (0.02 + 0.026 * v) * sin(6 * a + k + 4 * p) +
              0.056 * v
            : v;
          const edge = Math.abs(u - 0.5) * 2;
          const f = sin(13 * a + 9 * u + 11 * p) * sin(19 * a - 8 * u + 4 * p);
          const corrugation =
            0.024 * f + 0.017 * sin(41 * a + 17 * u + 12 * p) + 0.008 * sin(92 * a - 31 * u - 17 * p);
          const width = (1.44 + 0.28 * sin(4 * a + p * 5) + 0.16 * crest) * pulse;
          const r = radius + width * (u - 0.5) + corrugation + edge * edge * 0.083 * crest;
          const lift =
            width * (u - 0.5) * 0.79 +
            0.17 * sin(u * 4.2 + 2 * a + p * 7) * pulse +
            edge * edge * 0.072 * crest;
          verts.setXYZ(j * (cuts + 1) + i, r * sin(a), y + lift + corrugation, r * cos(a));
        }
      }
    }
    for (const geo of ribbons) {
      geo.getAttribute('position').needsUpdate = true;
      geo.computeVertexNormals();
    }
  }

  const shadow = new T.Mesh(
    new T.PlaneGeometry(5.4, 0.6),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;void main(){gl_FragColor=vec4(.04,.41,.78,.32*exp(-22.*dot(v,v)));}`,
    }),
  );
  shadow.position.set(-0.1, -3.77, -5);
  product.add(shadow);
  const wordGeo = new TextGeometry('WATER', {
    font: new FontLoader().parse(font),
    size: 1,
    depth: 0.18,
    curveSegments: 10,
    bevelEnabled: true,
    bevelThickness: 0.058,
    bevelSize: 0.032,
    bevelSegments: 5,
  });
  wordGeo.center();
  wordGeo.computeBoundingBox();
  const wordWidth = wordGeo.boundingBox!.max.x * 2;
  const word = new T.Mesh(wordGeo, glass);
  const letters = new T.Group();
  letters.add(word);
  scene.add(letters);

  let seed = 6239;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sphere = new T.SphereGeometry(1, 8, 6);
  function instances(count: number, parent: T.Group) {
    const mesh = new T.InstancedMesh(sphere, bead, count);
    mesh.frustumCulled = false;
    parent.add(mesh);
    return mesh;
  }
  const drops = instances(640, water);
  const dew = instances(380, model);
  const merger = instances(570, letters);
  // Three r180 supports seeded sampling, ahead of the @types declaration.
  const sampler = new MeshSurfaceSampler(word) as MeshSurfaceSampler & {
    setRandomGenerator: (fn: () => number) => void;
  };
  sampler.setRandomGenerator(random);
  sampler.build();
  const targets = Array.from({ length: merger.count }, () => {
    const point = new T.Vector3();
    sampler.sample(point);
    return point;
  });
  const obj = new T.Object3D();
  function place(
    mesh: T.InstancedMesh,
    i: number,
    x: number,
    y: number,
    z: number,
    r: number,
    stretch = 1,
  ) {
    obj.position.set(x, y, z);
    obj.scale.set(r, r * stretch, r);
    obj.updateMatrix();
    mesh.setMatrixAt(i, obj.matrix);
  }
  for (let i = 0; i < dew.count; i++) {
    const a = random() * 2 * PI,
      y = random() * 4.62 - 2.8;
    const radius = 1.242 - Math.max(0, y - 1.36) ** 2 * 0.7;
    const r = 0.005 + 0.033 * random() ** 6;
    place(dew, i, radius * sin(a), y, radius * cos(a), r, 1.15);
  }
  const seeds = Array.from({ length: drops.count }, () => [
    random(),
    random(),
    random(),
    random(),
    random(),
  ]);
  function spray(p: number) {
    seeds.forEach(([u, v, w, f, h], i) => {
      const a = u * 5.32 - 1.02 + p * 0.72;
      const t = p + v - 0.4;
      const radius = 2.55 + 0.3 * cos(2 * a + 1.3) + 0.13 * sin(5 * a - 4 * p) + 0.08 * p;
      const r = radius + (0.5 - w) * 1.7 + (i % 4 === 0 ? 1.42 : 0.64) * t;
      const y = elevation(u, a, p);
      const arc = (2.9 * t - 3.1 * t * t) * (h + 0.32);
      const z = r * cos(a);
      const x = r * sin(a);
      const size = (0.009 + 0.067 * f ** 6) * clamp((x + 4.18) * 1.7);
      // Keep the center of the printed label clear.
      place(
        drops,
        i,
        x,
        y + arc + 0.9 * (h - 0.5),
        z,
        size * (1 - .84 * clamp(z * 3) * clamp((1.2 - Math.abs(x))*4) * clamp((1.9 - Math.abs(y + arc))*4)),
        1 + 0.45 * Math.abs(t),
      );
    });
    drops.instanceMatrix.needsUpdate = true;
    if (p < 0.2) return;
    targets.forEach(({ x, y, z }, i) => {
      const [a, b, c, f] = seeds[i];
      const t = clamp((p - 0.27 - x * 0.049) * 3.4 + 0.35 * (a - 0.5));
      const d = 1 - t;
      const size = (0.009 + 0.037 * b) * clamp((p - 0.2) * 8) * clamp(d * 5 + 0.19);
      place(
        merger,
        i,
        x + d * (a - 0.35) * 2.6,
        y + d * (c - 0.5) * 1.92 + 0.28 * sin(PI * t),
        z + d * f,
        size,
      );
    });
    merger.instanceMatrix.needsUpdate = true;
  }

  let width = 0,
    height = 0;
  function draw(p: number, heading: HTMLElement, entrance: number) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    if (w !== width || h !== height) {
      width = w;
      height = h;
      const density = Math.min(devicePixelRatio, 2, Math.sqrt(8294400 / (w * h)));
      renderer.setPixelRatio(density);
      renderer.setSize(w, h, false);
      back.setSize(Math.floor(w * density), Math.floor(h * density));
    }
    const mobile = w <= 740;
    const rect = heading.getBoundingClientRect(),
      box = canvas.getBoundingClientRect();
    const heroHeight = canvas.parentElement!.clientHeight;
    const space = mobile
      ? h - (heading.closest('.water-copy')!.getBoundingClientRect().bottom - box.top)
      : heroHeight;
    const scale = Math.min(space * 0.115, w * (mobile ? 0.164 : 0.066));
    // Ease out of a centered macro shot into exactly the first scroll pose.
    // The same camera, geometry and particles stay mounted throughout.
    const pan = T.MathUtils.smootherstep(entrance, .18, .92);
    const close = (1 - entrance) ** 2;
    const phase = p - .58 * (1 - T.MathUtils.smoothstep(entrance, 0, 1));
    const zoom = 1 + 0.17 * p + .56 * close;
    camera.zoom = zoom;
    camera.left = -w / 2;
    camera.right = w / 2;
    camera.top = h / 2;
    camera.bottom = -h / 2;
    camera.updateProjectionMatrix();
    product.position.set(
      mobile ? 0 : (w * (0.211 - 0.025 * p) * pan) / zoom,
      ((space - h) * .5 * pan + .01 * h * close) / zoom, 0
    );
    product.scale.setScalar(T.MathUtils.lerp(Math.min(h * .116, w * .18), scale, pan));
    water.rotation.y = -.78 * (1 - pan);
    water.scale.setScalar(1 + .11 * Math.sin(PI * entrance));

    model.rotation.order = 'YXZ';
    model.rotation.y = p * PI - .72 * close + .14 * sin(2 * PI * entrance) * (1 - entrance);
    product.rotation.z = -0.09 + 0.23 * sin(PI * p) - 0.025 * p + .26 * (1 - pan) - .12 * sin(PI * entrance);
    shadow.rotation.z = -product.rotation.z;
    shadow.position.x = -3.77 * sin(product.rotation.z);
    model.rotation.x = 0.065 * sin(PI * 2 * p);
    letters.position.set(
      (rect.left - box.left + rect.width * 0.5 - w * 0.5) / zoom,
      (h * 0.5 - rect.top + box.top - rect.height * 0.5) / zoom,
      0,
    );
    letters.scale.setScalar(Math.min(rect.width * 0.99, w * (mobile ? 0.86 : 0.426)) / wordWidth / zoom);
    letters.rotation.set(0.13 * sin(7 * p), 0.22 * sin(6 * p), 0.042 * sin(9 * p));
    progress.value = phase;
    flow(phase);
    spray(phase);
    letters.visible = water.visible = dew.visible = false;
    renderer.setRenderTarget(back);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    letters.visible = p > 0.2;
    water.visible = dew.visible = true;
    renderer.render(scene, camera);
  }
  return {
    draw,
    dispose() {
      scene.traverse((node) => {
        if (node instanceof T.Mesh) {
          node.geometry.dispose();
          node.material.dispose();
        }
        if (node instanceof T.InstancedMesh) node.dispose();
      });
      back.dispose();
      renderer.dispose();
    },
  };
}
