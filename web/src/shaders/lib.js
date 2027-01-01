// Potongan GLSL bersama.
export const UNI=`
uniform float uTime,uRain,uWet,uPuddle,uAnim,uMirrorI,uMirrorSharp,uMirrorOn,uFogD,uA2C,uCloud,uLight,uAtmo,uInteract;
uniform vec4 uWind,uPlayer;uniform sampler2D uNoise,uRipple,uWave,uMirror;uniform mat4 uMirrorVP;
uniform vec3 uFogCol,uGlowCol,uGlowDir,uSunDir,uSunCol;`
export const FOG=`
vec3 fogTint(vec3 d){float g=max(dot(normalize(d.xz+1e-5),normalize(uGlowDir.xz)),0.);return mix(uFogCol,uGlowCol,pow(g,7.)*.6);}
float fogAmount(vec3 wp){vec3 v=wp-cameraPosition;float d=length(v),b=.016,y=b*v.y;
 float k=abs(y)<.001?1.:(1.-exp(-y))/y;float od=uFogD*d*k;
 float far=smoothstep(90.,320.,d)*uAtmo;
 if(far>0.){vec2 q=vec2(dot(wp.xz,vec2(.0011,.0008))+uTime*.0011,wp.y*.0052-uTime*.0004);
  float n=texture2D(uNoise,q).r*.6+texture2D(uNoise,q*2.7+.31).g*.4;
  od+=far*smoothstep(.44,.72,n)*1.05*exp(-max(wp.y-20.,0.)*.007);}
 return 1.-exp(-od);}
vec3 applyFog(vec3 c,vec3 wp){return mix(c,fogTint(wp-cameraPosition),fogAmount(wp));}`
export const HASH=`
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
vec3 h31(float p){vec3 q=fract(vec3(p)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`
export const WIND=`
// Hembusan bergerak melintasi dunia: pohon, rumput dan semak merasakan angin yang sama.
float gust(vec2 p){vec2 q=p*.021-uWind.xy*uTime*.045;return texture2D(uNoise,q).r*.7+texture2D(uNoise,q*3.1+.4).g*.3;}
vec3 treeSway(vec3 p,vec3 root){float r=clamp(length(p.xz-root.xz)*.12+max(p.y-root.y-2.,0.)*.05,0.,1.4);r*=r;
 float g=gust(p.xz)*uWind.z*uAnim;
 return vec3(uWind.x,0.,uWind.y)*r*g*(.05+.045*sin(uTime*.9+p.x*.35+p.z*.22))+vec3(0.,1.,0.)*r*g*.05*sin(uTime*1.3+p.x*.6+p.z*.5);}`
export const MIRROR=`
// Refleksi planar: titik dunia sepanjang sinar pantul diproyeksikan ke kamera cermin.
vec4 mirrorAt(vec3 P,vec3 R,float dist,float lod){vec4 c=uMirrorVP*vec4(P+R*dist,1.);vec2 uv=c.xy/max(c.w,.001)*.5+.5;
 vec2 e=smoothstep(vec2(0.),vec2(.03),uv)*smoothstep(vec2(0.),vec2(.03),1.-uv);
 return vec4(textureLod(uMirror,clamp(uv,.003,.997),lod).rgb,e.x*e.y*step(0.,c.w));}`
