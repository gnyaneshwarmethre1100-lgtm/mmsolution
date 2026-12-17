import * as T from 'three';

// The first render pass supplies the scene behind the water. Use Snell's
// law for screen-space refraction, and Schlick's Fresnel approximation.
export function liquid(back: T.Texture, progress: { value: number }, kind: 'sheet' | 'bead' | 'letter') {
  return new T.ShaderMaterial({
    uniforms: { back: { value: back }, progress },
    defines: { [kind.toUpperCase()]: 1 },
    side: T.DoubleSide,
    vertexShader: `
      uniform float progress;
      varying vec3 pos, norm, local;
      varying vec2 screen;
      void main(){
        vec3 p=position;
        local=p;
        vec3 n=normal;
        #ifdef USE_INSTANCING
          p=(instanceMatrix*vec4(p,1.)).xyz;
          n=mat3(instanceMatrix)*n;
        #endif
        #ifdef LETTER
          p += normal*.018*sin(18.*p.x+8.*progress)*cos(15.*p.y-10.*progress);
          p.y+=.035*sin(p.x*3.+progress*6.);
        #endif
        pos=(modelViewMatrix*vec4(p,1.)).xyz;
        norm=normalMatrix*n;
        gl_Position=projectionMatrix*vec4(pos,1.);
        screen=gl_Position.xy/gl_Position.w*.5+.5;
      }`,
    fragmentShader: `
      varying vec3 pos, norm, local;
      varying vec2 screen;
      uniform sampler2D back;
      uniform float progress;
      float pattern(vec3 v) {
        return sin(v.x+sin(v.y*1.33))*cos(v.y+sin(v.z*1.4))*sin(v.z+cos(v.x*.93));
      }
      vec3 studio(vec3 d) {
        float light=pow(max(0.,d.y*.5+.5),2.);
        vec3 c=mix(vec3(.015,.19,.44),vec3(.95,1.,1.),light);
        c+=vec3(1.45)*smoothstep(.68,.9,abs(d.x));
        c+=vec3(1.1)*smoothstep(.84,.99,cos(14.*d.y+3.*d.x));
        c+=vec3(1.2)*smoothstep(.37,.61,d.y);
        c*=1.-.69*smoothstep(.72,.98,cos(9.*d.x-5.*d.z));
        return c;
      }
      void main(){
        vec3 N=normalize(norm);
        vec3 q=local*6.+vec3(progress*6.,-progress*3.,progress);
        #ifdef LETTER
          float front=(progress-.33)*2.35;
          if(front < local.x*.12+.39+.13*pattern(q)+.045*pattern(q*3.)) discard;
        #endif
        #ifdef SHEET
          N=normalize(norm);
          q=local*4.+vec3(progress*7.,progress*3.,0.);
        #endif
        #ifndef BEAD
          vec3 r=q*3.2;
          N=normalize(N+.27*vec3(pattern(q),pattern(q.yzx),pattern(q.zxy))
            +.095*vec3(pattern(r),pattern(r.yzx),pattern(r.zxy)));
        #endif
        if(N.z<0.) N=-N;
        vec3 I=vec3(0.,0.,-1.);
        vec3 R=reflect(I,N);
        vec3 D=refract(I,N,1./1.333);
        float F=.02+.98*pow(1.-N.z,5.);
        vec2 uv=clamp(screen+D.xy*vec2(.042,.067),.001,.999);
        vec3 scene=texture2D(back,uv).rgb;
        vec3 exitRay=refract(D,normalize(vec3(-N.xy,1.)),1.33);
        vec3 through=mix(studio(R),studio(exitRay),smoothstep(.68,.81,N.z));
        through*=vec3(.46,.87,1.);
        vec3 c=mix(scene*vec3(.69,.96,1.),through,.38+.34*(1.-N.z));
        #ifdef LETTER
          c*=vec3(.58,.88,1.);
          c+=.31*smoothstep(.36,.61,pattern(q*.74)+.21*pattern(q*2.));
        #endif
        c=mix(c,studio(R),F*.83+.17);
        c+=smoothstep(.94,.999,dot(R,normalize(vec3(-.45,.7,.55))))*1.4;
        c+=smoothstep(.973,.993,abs(R.x))*.7;
        gl_FragColor=vec4(c,1.);
      }`,
  });
}
