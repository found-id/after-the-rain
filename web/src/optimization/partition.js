// Partisi spasial: InstancedMesh besar dipecah per sel supaya frustum & distance culling bekerja per petak.
import * as T from 'three'
export function partition(scene,cell=12){const src=[];scene.traverse(o=>{if(o.isInstancedMesh&&o.count>10&&!o.userData.keep&&o.instanceMatrix.usage!=T.DynamicDrawUsage)src.push(o)});const map=new Map,all=[],m=new T.Matrix4,c=new T.Color
 for(const o of src){const sz=o.userData.cell||cell,g=new Map;for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);const k=Math.floor(m.elements[12]/sz)+','+Math.floor(m.elements[14]/sz);g.has(k)?g.get(k).push(i):g.set(k,[i])}const out=[]
  for(const ids of g.values()){const n=new T.InstancedMesh(o.geometry,o.material,ids.length);ids.forEach((id,i)=>{o.getMatrixAt(id,m);n.setMatrixAt(i,m);if(o.instanceColor){o.getColorAt(id,c);n.setColorAt(i,c)}});n.castShadow=o.castShadow;n.receiveShadow=o.receiveShadow;n.layers.mask=o.layers.mask;n.renderOrder=o.renderOrder;n.customDepthMaterial=o.customDepthMaterial;n.visible=o.visible;n.userData={...o.userData,full:ids.length};n.computeBoundingSphere();n.boundingSphere.radius+=.6;scene.add(n);out.push(n);all.push(n)}
  scene.remove(o);o.dispose();map.set(o,out)}
 return{all,swap:l=>l.flatMap(o=>map.get(o)||[o])}}
