import { useEffect, useRef, useState } from 'react';
import { bottle } from './water/bottle';
import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { gsap } from 'gsap';

function label(size: string) {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 768;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = ['#a1eaff', '#40bdff', '#1477e5', '#073aab'][i];
    ctx.beginPath();
    for (let x = 0; x <= 2048; x += 4)
      ctx.lineTo(x, 515 + i * 50 + 50 * Math.sin((Math.PI * x) / 512 + i));
    ctx.lineTo(2048, 768);
    ctx.lineTo(0, 768);
    ctx.fill();
  }
  ctx.textAlign = 'center';
  for (const x of [0, 1024, 2048]) {
    ctx.fillStyle = '#0489f4';
    ctx.beginPath();
    ctx.moveTo(x, 40);
    ctx.bezierCurveTo(x - 150, 225, x + 150, 225, x, 40);
    ctx.fill();
    ctx.fillStyle = '#051e58';
    ctx.font = '900 134px Arial';
    ctx.fillText('MM', x, 298);
    ctx.font = 'bold 54px Arial';
    ctx.fillText('S O L U T I O N', x, 367);
    ctx.font = 'bold 26px Arial';
    ctx.fillText('PACKAGED DRINKING WATER', x, 422);
    ctx.fillStyle = 'white';
    ctx.font = 'bold 42px Arial';
    ctx.fillText(size, x, 715);
  }
  const texture = new T.CanvasTexture(c);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}
export default function Viewer({ size }: { size: string }) {
  const target = useRef<HTMLCanvasElement>(null);
  const [failed, fail] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [color, setColor] = useState('#0747cf');
  useEffect(() => {
    const canvas = target.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
    if (!gl) {
      fail(true);
      return;
    }
    const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(32, 1, 0.1, 50);
    camera.position.z = zoom ? 5.8 : 9.8;
    const pm = new T.PMREMGenerator(renderer),
      room = new RoomEnvironment();
    const env = pm.fromScene(room, 0.025);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.54;
    room.dispose();
    pm.dispose();
    const key = new T.DirectionalLight(0xffffff, 1.25);
    key.position.set(4, 7, 6);
    scene.add(key, new T.HemisphereLight(0xfaffff, 0x91d7ff, 0.48));
    const body = new T.Group();
    scene.add(body);
    body.rotation.z = -0.13;
    body.scale.x = body.scale.z = size === '1L' ? 1.14 : 1;
    let disposed = false;
    let reference: T.Texture | undefined;
    let map: T.Texture | undefined;
    if (size === '500ml') {
      reference = new T.TextureLoader().load('/alpine.webp', draw);
      const alpine = bottle(reference, color);
      alpine.scale.setScalar(0.71);
      body.add(alpine);
    } else {
      const plastic = new T.MeshPhysicalMaterial({
        color: 0x62b9ee,
        roughness: 0.085,
        transmission: 0.48,
        thickness: 1.25,
        ior: 1.38,
        clearcoat: 1,
        envMapIntensity: 1.1,
      });
      const cap = new T.MeshStandardMaterial({ color, roughness: 0.35 });
      function add(g: T.BufferGeometry, m: T.Material, y = 0) {
        const mesh = new T.Mesh(g, m);
        mesh.position.y = y;
        body.add(mesh);
        return mesh;
      }
      const profile = [
        [0.01, -2.05],
        [0.47, -2.13],
        [0.55, -2.27],
        [0.68, -2.26],
        [0.75, -2.1],
      ];
      for (let i = 0; i < 6; i++) {
        const y = -2 + i * 0.19;
        profile.push([0.76, y], [0.76, y + 0.07], [0.708, y + 0.12], [0.756, y + 0.17]);
      }
      profile.push(
        [0.748, -0.8],
        [0.748, 0.86],
        [0.76, 0.91],
        [0.71, 0.98],
        [0.76, 1.04],
        [0.755, 1.16],
        [0.7, 1.2],
        [0.74, 1.25],
        [0.69, 1.45],
        [0.56, 1.61],
        [0.32, 1.81],
        [0.28, 1.94],
        [0.36, 1.95],
        [0.36, 2],
        [0.28, 2.02],
        [0.28, 2.18],
      );
      add(
        new T.LatheGeometry(
          profile.map(([r, y]) => new T.Vector2(r, y)),
          96,
        ),
        plastic,
      );
      map = label(size);
      add(
        new T.CylinderGeometry(0.755, 0.755, 1.65, 96, 1, true),
        new T.MeshStandardMaterial({ map, roughness: 0.38 }),
        0.02,
      );
      add(new T.CylinderGeometry(0.32, 0.325, 0.35, 80), cap, 2.25);
      add(new T.CylinderGeometry(0.32, 0.32, 0.06, 80), cap, 2.03);
      const matrix = new T.Object3D();
      const ribs = new T.InstancedMesh(new T.BoxGeometry(0.013, 0.3, 0.016), cap, 84);
      for (let i = 0; i < 84; i++) {
        const a = (i * Math.PI) / 42;
        matrix.position.set(0.323 * Math.sin(a), 2.25, 0.323 * Math.cos(a));
        matrix.rotation.y = a;
        matrix.updateMatrix();
        ribs.setMatrixAt(i, matrix.matrix);
      }
      body.add(ribs);
      const drops = new T.InstancedMesh(
        new T.SphereGeometry(1, 10, 7),
        new T.MeshPhysicalMaterial({
          color: 0xdaf5ff,
          roughness: 0.07,
          metalness: 0.65,
          transparent: true,
          opacity: 0.62,
        }),
        300,
      );
      for (let i = 0; i < 300; i++) {
        const a = i * 2.4,
          y = Math.random() * 3.25 - 2.04,
          r = 0.006 + 0.023 * Math.random() ** 3;
        matrix.position.set(0.756 * Math.sin(a), y, 0.756 * Math.cos(a));
        matrix.rotation.y = a;
        matrix.scale.set(r, r * 1.2, r * 0.56);
        matrix.updateMatrix();
        drops.setMatrixAt(i, matrix.matrix);
      }
      body.add(drops);
    }
    function draw() {
      if (!disposed) renderer.render(scene, camera);
    }
    const resize = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      draw();
    });
    resize.observe(canvas);
    const intro = matchMedia('(prefers-reduced-motion:reduce)').matches
      ? null
      : gsap.from(body.rotation, { y: -1.5, duration: 1.1, ease: 'power3.out', onUpdate: draw });
    canvas.onpointerdown = (e) => {
      intro?.kill();
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = (e) => {
      if (canvas.hasPointerCapture(e.pointerId)) {
        body.rotation.y += e.movementX * 0.018;
        body.rotation.x = T.MathUtils.clamp(body.rotation.x + e.movementY * 0.008, -0.65, 0.65);
        draw();
      }
    };
    canvas.onkeydown = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        intro?.kill();
        body.rotation.y += e.key === 'ArrowLeft' ? -0.3 : 0.3;
        draw();
      }
    };
    return () => {
      disposed = true;
      intro?.kill();
      resize.disconnect();
      canvas.onpointermove = canvas.onpointerdown = canvas.onkeydown = null;
      body.traverse((obj) => {
        if (obj instanceof T.Mesh) {
          obj.geometry.dispose();
          obj.material.dispose();
        }
        if (obj instanceof T.InstancedMesh) obj.dispose();
      });
      reference?.dispose();
      map?.dispose();
      env.dispose();
      renderer.dispose();
    };
  }, [size, zoom, color]);
  return failed ? (
    <img src="/water.webp" alt="500 ml concept artwork, 3D unavailable" />
  ) : (
    <>
      <canvas
        ref={target}
        tabIndex={0}
        aria-label="Rotate concept bottle"
        className="w-full h-[48svh] touch-none cursor-grab"
      />
      <div className="flex justify-center items-center gap-4">
        {['#0747cf', '#171a24', '#ccaf62'].map((c) => (
          <button
            key={c}
            aria-label={'Cap ' + c}
            aria-pressed={color === c}
            className="rounded-full size-6 aria-pressed:ring-2 ring-offset-2"
            style={{ background: c }}
            onClick={() => setColor(c)}
          />
        ))}
        <button onClick={() => setZoom(!zoom)}>{zoom ? 'Reset zoom' : 'Zoom +'}</button>
      </div>
    </>
  );
}
