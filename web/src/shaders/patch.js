// Memperluas MeshStandardMaterial: posisi dunia, angin, basah, cermin, transmisi cahaya, kabut.
import * as T from 'three'
import {G} from '../core/globals.js'
import {UNI,FOG,HASH,WIND,MIRROR} from './lib.js'
const C=T.ShaderChunk
// Bayangan lembut: piringan Vogel 14 sampel + rotasi per piksel, menggantikan PCF bawaan.
const a=C.shadowmap_pars_fragment.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'),b=C.shadowmap_pars_fragment.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )')
C.shadowmap_pars_fragment=C.shadowmap_pars_fragment.slice(0,a)+`#if defined( SHADOWMAP_TYPE_PCF )
 float an=6.2831853*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));shadow=0.;
 for(int i=0;i<SHT;i++){float r=sqrt((float(i)+.5)/float(SHT)),t=float(i)*2.39996+an;shadow+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(t),sin(t))*r*shadowRadius/shadowMapSize,shadowCoord.z);}
 shadow/=float(SHT);
 vec2 ed=smoothstep(vec2(0.),vec2(.08),shadowCoord.xy)*smoothstep(vec2(0.),vec2(.08),1.-shadowCoord.xy);shadow=mix(1.,shadow,ed.x*ed.y);
`+C.shadowmap_pars_fragment.slice(b)
const lightBegin=C.lights_fragment_begin.replace(/directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? getShadow\([^;]+);/,'gShadow=$1;directLight.color*=gShadow;')
if(!lightBegin.includes('gShadow='))throw Error('chunk lampu three.js berubah')
let uid=0
export function patch(mat,o={}){
 const d={wetDark:.55,wetRough:.22,wetAmt:.8,side:.5,trans:0,mirror:0,ao:1,vPars:'',vBegin:'',vWorld:'',fPars:'',fColor:'',fSurface:'',uniforms:{},...o},key='p'+uid++
 if(d.a2c)mat.alphaToCoverage=true
 mat.fog=false
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,G,d.uniforms)
  s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nvarying vec3 vWP;${UNI}${HASH}${WIND}${d.vPars}`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>\n${d.vBegin}`)
   .replace('#include <project_vertex>',`vec4 wPos=vec4(transformed,1.);
#ifdef USE_INSTANCING
wPos=instanceMatrix*wPos;
#endif
wPos=modelMatrix*wPos;${d.vWorld}
vWP=wPos.xyz;vec4 mvPosition=viewMatrix*wPos;gl_Position=projectionMatrix*mvPosition;`)
   .replace('#include <worldpos_vertex>','vec4 worldPosition=wPos;')
  let f=s.fragmentShader.replace('#include <common>',`#include <common>\n#define SHT ${d.a2c||d.grass?5:10}\nvarying vec3 vWP;float gShadow=1.;${UNI}${HASH}${FOG}${MIRROR}${d.fPars}`)
   .replace('#include <color_fragment>',`#include <color_fragment>\n${d.fColor}`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
vec3 wN=inverseTransformDirection(normal,viewMatrix);float puddle=0.;float occ=${d.ao.toFixed(2)};
${d.fSurface}
{float ex=mix(${d.side.toFixed(2)},1.,smoothstep(-.2,.7,wN.y)),n=texture2D(uNoise,vWP.xz*.37+vWP.y*.21).g;
 float w=uWet*ex*(.8+.4*n);w=clamp(w,0.,1.);
 diffuseColor.rgb*=mix(1.,${d.wetDark.toFixed(3)},w);
 roughnessFactor=mix(roughnessFactor,max(${d.wetRough.toFixed(3)},roughnessFactor*.42),w*${d.wetAmt.toFixed(3)});
 if(puddle>0.){diffuseColor.rgb*=mix(1.,.55,puddle);roughnessFactor=mix(roughnessFactor,.035,puddle);}}
roughnessFactor=clamp(roughnessFactor,.03,1.);
{vec3 Ve=normalize(vViewPosition);float q=dot(normal,Ve),mn=${d.trans?'.42':'.06'};if(q<mn)normal=normalize(normal+Ve*(mn-q));}`)
   .replace('#include <lights_fragment_begin>',lightBegin)
   .replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
${d.trans?`iblIrradiance+=getIBLIrradiance(-geometryNormal)*${d.trans.toFixed(2)};`:''}
{float sk=mix(.62,1.,gShadow)*occ*uLight;iblIrradiance*=sk;irradiance*=sk;radiance*=mix(.55,1.,gShadow)*occ*uLight;}
${d.mirror?`{float up=smoothstep(.8,.985,wN.y)*uMirrorOn*float(${d.mirror});if(up>0.){vec3 R=reflect(normalize(vWP-cameraPosition),normalize(mix(vec3(0.,1.,0.),wN,.55)));R.y=abs(R.y)+.01;
 vec4 m=mirrorAt(vWP,normalize(R),3.2,sqrt(material.roughness)*6.*mix(1.3,.7,uMirrorSharp*.5));float w=up*m.a*(1.-smoothstep(.32,.62,material.roughness));
 radiance=mix(radiance,m.rgb*min(uMirrorI,1.8),w);}}`:''}`)
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
${d.trans?`{vec3 Vw=normalize(cameraPosition-vWP);float bl=pow(max(dot(-Vw,uSunDir),0.),3.)*.9+pow(max(dot(-Vw,uGlowDir),0.),4.)*.5+.16;
 reflectedLight.directDiffuse+=diffuseColor.rgb*uSunCol*bl*${d.trans.toFixed(2)}*mix(.35,1.,gShadow)*vec3(1.05,1.12,.55);}`:''}`)
   .replace('#include <fog_fragment>','gl_FragColor.rgb=applyFog(min(gl_FragColor.rgb,vec3(24.)),vWP);')
  if(d.a2c)f=f.replace('#include <alphatest_fragment>',`{float al=diffuseColor.a;if(uA2C>.5){al=clamp((al-.42)/max(fwidth(al),1e-4)+.5,0.,1.);if(al<.02)discard;}else{if(al<.42)discard;al=1.;}diffuseColor.a=al;}`)
   .replace('#include <opaque_fragment>','gl_FragColor=vec4(outgoingLight,diffuseColor.a);')
  s.fragmentShader=f}
 mat.customProgramCacheKey=()=>key
 return mat}
