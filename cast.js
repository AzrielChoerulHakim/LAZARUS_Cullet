import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {MeshoptSimplifier} from 'meshoptimizer'
export async function cast(){
 const source=await new GLTFLoader().loadAsync('boulder.gltf')
 const meshes=[]
 source.scene.updateMatrixWorld()
 source.scene.traverse(m=>{if(m.isMesh)meshes.push(m)})
 const best=meshes.sort((a,b)=>b.geometry.attributes.position.count-a.geometry.attributes.position.count)[0]
 let g=best.geometry.clone().applyMatrix4(best.matrixWorld)
 for(const key of Object.keys(g.attributes)) if(key!=='position')g.deleteAttribute(key)
 g=mergeVertices(g,.00001)
 g.center();g.computeBoundingBox()
 const s=g.boundingBox.getSize(new T.Vector3())
 g.scale(.66/s.x,1.09/s.y,.52/s.z)
 const a=g.attributes.position
 // Lap a stable foot and cleave two intersecting planes through the front face.
 for(let i=0;i<a.count;i++){
  let x=a.getX(i),y=Math.max(-.455,a.getY(i)),z=a.getZ(i)
  x*=1-.17*y
  const fault=.42*x+.061-y
  const plane=.16-.23*x-.38*Math.abs(fault)+.005*Math.sin(45*x+9*y)*Math.exp(-Math.abs(fault)*17)
  z=Math.min(z,Math.max(.045,plane))
  a.setXYZ(i,x,y,z)
 }
 g.center();g.computeVertexNormals()
 const exportGLB=async geometry=>{
  const data=await new GLTFExporter().parseAsync(new T.Mesh(geometry,new T.MeshStandardMaterial()),{binary:true})
  return new Promise(done=>{let f=new FileReader();f.onload=()=>done(f.result.split(',')[1]);f.readAsDataURL(new Blob([data]))})
 }
 await MeshoptSimplifier.ready
 let [indices]=MeshoptSimplifier.simplify(new Uint32Array(g.index.array),a.array,3,Math.min(180000,g.index.count),.015)
 let runtime=g.clone().setIndex(new T.BufferAttribute(indices,1))
 runtime.computeVertexNormals()
 console.log('Boulder triangles',g.index.count/3,indices.length/3)
 const [small]=MeshoptSimplifier.simplify(new Uint32Array(g.index.array),a.array,3,7200,.12)
 const chip=g.clone().setIndex(new T.BufferAttribute(small,1))
 chip.computeVertexNormals()
 return [await exportGLB(g),await exportGLB(runtime),await exportGLB(chip)]
}
