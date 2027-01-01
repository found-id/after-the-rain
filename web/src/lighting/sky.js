import * as T from 'three'
import {G} from '../core/globals.js'
import {UNI} from '../shaders/lib.js'
export function makeSky(scene,hdr,renderer){const {data,width:w,height:h}=hdr.image,f=T.DataUtils.fromHalfFloat,at=(i,j)=>{const k=((j*w)+((i+w)%w))*4;return[f(data[k]),f(data[k+1]),f(data[k+2])]}
 // ukur langit HDR: rata-rata, arah paling terang, dan warna cakrawala
 let mean=0,n=0,best=0,bi=0;const bins=new Float32Array(32),flip=hdr.flipY;const row=e=>flip?Math.floor((.5-e/Math.PI)*h):Math.floor((.5+e/Math.PI)*h)
 for(let i=0;i<w;i+=4)for(let e=.03;e<1.5;e+=.05){const c=at(i,Math.min(h-1,row(e))),l=c[0]*.3+c[1]*.6+c[2]*.1,k=Math.cos(e);mean+=l*k;n+=k;if(e<.75)bins[Math.floor(i/w*32)]+=l}
 mean/=n;bins.forEach((v,i)=>{if(v>best){best=v;bi=i}})
 const az=((bi+.5)/32-.5)*6.28318,want=Math.atan2(G.uGlowDir.value.z,G.uGlowDir.value.x),rot=(az-want)/6.28318
 const hz=[0,0,0];let m=0;for(let i=0;i<w;i+=8){const c=at(i,row(.09));for(let k=0;k<3;k++)hz[k]+=c[k]/mean;m++}
 G.uFogCol.value.setRGB(hz[0]/m*.5,hz[1]/m*.545,hz[2]/m*.545).lerp(new T.Color(.50,.585,.575),.45)
 hdr.wrapS=T.RepeatWrapping;hdr.minFilter=T.LinearFilter;hdr.magFilter=T.LinearFilter;hdr.needsUpdate=true
 const u={...G,sky:{value:hdr},k:{value:1/mean},rot:{value:rot},uFlip:{value:flip?1:0},uGround:{value:0}}
 const mat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:u,vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*viewMatrix*vec4(cameraPosition+position*1500.,1.);gl_Position=p.xyww;}',
 fragmentShader:`varying vec3 d;uniform sampler2D sky;uniform float k,rot,uGround;${UNI}
 vec3 S(vec3 q){return textureLod(sky,vec2(atan(q.z,q.x)*.159155+.5+rot,asin(clamp(q.y,-1.,1.))*.31831+.5),0.).rgb*k;}
 void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 q=normalize(vec3(v.x,y*.94+.035,v.z));
 // awan bergeser: dua fase aliran saling menutupi sehingga tak pernah melompat
 vec2 fl=vec2(.013,.006);float t=uTime*.011;float a=fract(t),b=fract(t+.5);vec3 c=mix(S(normalize(q+vec3(fl.x,0.,fl.y)*(a-.5)*5.)),S(normalize(q+vec3(fl.x,0.,fl.y)*(b-.5)*5.)),abs(a*2.-1.));
 float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,.35)*vec3(.95,1.01,1.);
 // stratus rendah
 vec2 p=v.xz/(y+.16);float n=texture2D(uNoise,p*.045+uTime*vec2(.0011,.0006)).r*.55+texture2D(uNoise,p*.13-uTime*vec2(.0008,-.0014)).g*.3+texture2D(uNoise,p*.37+uTime*.0021).b*.15;
 float cov=smoothstep(.72-.5*uCloud,.98-.35*uCloud,n);vec3 grey=mix(vec3(.50,.565,.575),vec3(.90,.95,.95),smoothstep(.35,.7,n));
 c=mix(c*1.02,grey,cov*.62*smoothstep(0.,.25,y+.1));
 float g=max(dot(v,uGlowDir),0.);c+=vec3(.95,.97,.90)*(pow(g,28.)*.55+pow(g,6.)*.22)*(.7+.5*n);
 vec3 fc=mix(uFogCol,uGlowCol,pow(max(dot(normalize(v.xz+1e-5),normalize(uGlowDir.xz)),0.),7.)*.6);
 c=mix(c,fc,exp(-y*7.5)*(.55+.45*uAtmo));c*=uLight;
 if(uGround>.5&&v.y<0.)c=mix(fc*.55,vec3(.055,.075,.055),smoothstep(0.,-.25,v.y));
 gl_FragColor=vec4(min(c,vec3(12.)),1.);}`})
 const dome=new T.Mesh(new T.SphereGeometry(1,48,32),mat);dome.frustumCulled=false;dome.renderOrder=50;scene.add(dome)
 // IBL: langit yang sama + pantulan tanah, lewat PMREM
 const pm=new T.PMREMGenerator(renderer);let env=null
 const s=new T.Scene,d2=new T.Mesh(dome.geometry,new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{...u,uGround:{value:1},uLight:{value:1}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position*50.,1.);}',fragmentShader:mat.fragmentShader}));d2.frustumCulled=false;s.add(d2);const bake=()=>{const r=pm.fromScene(s,.015);env?.dispose();env=r;scene.environment=r.texture}
 return{dome,bake}}
