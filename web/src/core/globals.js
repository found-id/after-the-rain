// Uniform bersama: satu objek dipakai semua material, jadi hujan/angin/kabut selalu sinkron.
import * as T from 'three'
const v=value=>({value})
export const G={
 uTime:v(0),uRain:v(.6),uWet:v(.85),uPuddle:v(.5),uWind:v(new T.Vector4(.8,.6,.5,0)),uAnim:v(1),
 uNoise:v(null),uRipple:v(null),uWave:v(null),
 uMirror:v(null),uMirrorVP:v(new T.Matrix4),uMirrorI:v(1),uMirrorSharp:v(1),uMirrorOn:v(1),
 uFogD:v(.0045),uFogCol:v(new T.Color(.5,.58,.58)),uGlowCol:v(new T.Color(.9,.95,.92)),uGlowDir:v(new T.Vector3(.1,.12,-1).normalize()),
 uSunDir:v(new T.Vector3(.35,.85,-.38).normalize()),uSunCol:v(new T.Color(1,1,1)),
 uA2C:v(1),uSoft:v(3.2),uCloud:v(.7),uLight:v(1),uSkyRot:v(0),uAtmo:v(1),
 uPlayer:v(new T.Vector4(0,0,0,0)),uTrail:v(Array.from({length:6},()=>new T.Vector4(0,-99,0,0))),uInteract:v(1),
 uHeight:v(null),uMask:v(null),uTopDepth:v(null),uTopVP:v(new T.Matrix4)
}
export const LAYER={WORLD:0,WATER:1,NO_MIRROR:2,MIRROR_ONLY:3}
// Dipakai sebagai pengganti tekstur cermin saat pass cermin sendiri berjalan (mencegah feedback loop)
export const black=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);black.needsUpdate=true
