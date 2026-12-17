import * as T from 'three';

// Measurements in alpine.webp pixels, relative to the bottle axis x=1325.
// Each ring is [row, radius]. The grooves undulate around the PET shell.
const rings = [
  [739, 0],
  [738, 91],
  [730, 111],
  [719, 120],
  [701, 125],
  [686, 125],
  [679, 119],
  [674, 124],
  [666, 126],
  [650, 126],
  [643, 120],
  [639, 120],
  [633, 126],
  [613, 126],
  [607, 124],
  [605, 124],
  [348, 124],
  [342, 124],
  [332, 125],
  [326, 119],
  [320, 124],
  [306, 125],
  [300, 120],
  [294, 119],
  [287, 125],
  [277, 124],
  [259, 118],
  [238, 106],
  [217, 90],
  [196, 63],
  [190, 60],
  [171, 60],
  [166, 71],
  [163, 71],
  [160, 65],
  [156, 65],
  [154, 69],
  [144, 69],
  [141, 67],
  [138, 69],
  [106, 68],
  [101, 66],
  [96, 55],
  [95, 0],
];

export function bottle(photo: T.Texture, capColor = '#0747cf') {
  const group = new T.Group();
  const segments = 160;
  const shell = new T.LatheGeometry(
    rings.map(([row, r]) => new T.Vector2(r / 100, (417 - row) / 100)),
    segments,
  );
  const position = shell.getAttribute('position');
  const uv = shell.getAttribute('uv');
  for (let i = 0; i < position.count; i++) {
    const angle = (2 * Math.PI * Math.floor(i / rings.length)) / segments;
    const [row, r] = rings[i % rings.length];
    const groove = (row > 610 && row < 688) || (row > 270 && row < 343);
    const wave = groove ? 0.045 * Math.sin(4 * angle + 0.02 * row) : 0;
    const ridge = row <= 141 && row >= 101 && i % rings.length >= 37 ? 0.009 * Math.cos(80 * angle) : 0;
    const foot = row > 690 ? 0.095 * Math.cos(5 * angle) : 0;
    position.setXYZ(
      i,
      (r / 100 + ridge) * Math.sin(angle),
      (417 - row) / 100 + wave + foot,
      (r / 100 + ridge) * Math.cos(angle),
    );
    // Undo the cylindrical projection of the photograph. Repeat its visible
    // half on the reverse, leaving the printed artwork at its original scale.
    const a = ((angle + Math.PI / 2) % Math.PI) - Math.PI / 2;
    uv.setXY(i, (1325 + Math.sin(a) * Math.max(0, r - 3)) / 1860, 1 - (row - wave * 100) / 846);
  }
  // Duplicate vertices at the two print seams to avoid interpolation across the logo.
  shell.computeVertexNormals();
  const geo = shell.toNonIndexed();
  shell.dispose();
  const tex = geo.getAttribute('uv');
  for (let i = 0; i < tex.count; i += 3) {
    const xs = [tex.getX(i), tex.getX(i + 1), tex.getX(i + 2)];
    if (Math.max(...xs) - Math.min(...xs) > 0.036) {
      for (let j = 0; j < 3; j++) if (xs[j] < 1325 / 1860) tex.setX(i + j, 2650 / 1860 - xs[j]);
    }
  }

  const material = new T.ShaderMaterial({
    transparent: true,
    uniforms: {
      photo: { value: photo },
      capTint: { value: new T.Color(capColor).convertLinearToSRGB() },
      recolor: { value: capColor !== '#0747cf' },
    },
    vertexShader: `
      varying vec2 coords;
      varying vec3 n,p;
      void main(){
        coords=uv; p=position; n=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D photo;
      uniform vec3 capTint;
      uniform bool recolor;
      varying vec2 coords;
      varying vec3 n,p;
      void main(){
        vec3 N=normalize(n);
        vec3 c=texture2D(photo,coords).rgb;
        float seam=1.-smoothstep(.0,.42,abs(p.z));
        vec3 other=texture2D(photo,vec2(2650./1860.-coords.x,coords.y)).rgb;
        c=mix(c,other,.5*seam);
        float plastic=step(.71,p.y)+step(p.y,-1.9);
        float line=pow(abs(dot(N,normalize(vec3(-.71,.1,.7)))),48.);
        float edge=pow(max(0.,1.-abs(N.z)),3.);
        float softbox=exp(-95.*pow(abs(N.x-.61),2.));
        float glint=pow(max(dot(N,normalize(vec3(-.57,.42,.71))),0.),110.);
        float cap=step(2.57,p.y);
        if(recolor && cap>0.) c=capTint*(c.b+.18)+c.r*.3;
        c*=.975-.105*N.x+.15*cap*N.y;
        c+=line*(.045+.18*plastic)+edge*vec3(.18,.24,.3);
        c+=vec3(.87,.96,1.)*(softbox*(.036+.14*plastic)+glint*.42);
        c+=cap*.055*sin(atan(p.x,p.z)*105.);
        gl_FragColor=vec4(c,1.-.22*plastic*(1.-cap)*(1.-edge));
      }`,
  });
  group.add(new T.Mesh(geo, material));
  return group;
}
