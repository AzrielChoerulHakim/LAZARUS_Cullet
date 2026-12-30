import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

export async function gallery(canvas,bake=false){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:bake})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.002,40)
 const pm=new T.PMREMGenerator(renderer),env=new RoomEnvironment()
 scene.environment=pm.fromScene(env,.03).texture
 env.dispose();pm.dispose()
 scene.environmentIntensity=.75
 const frost=0xe8eaec
 scene.background=new T.Color(frost)
 const raw=(await new GLTFLoader().loadAsync(bake?'master.glb':'monolith.glb')).scene.children[0].geometry
 const chip=bake?(await new GLTFLoader().loadAsync('chip.glb')).scene.children[0].geometry:raw
 const glass=new T.MeshPhysicalMaterial({color:0x4777ff,metalness:0,transmission:.98,roughness:.116,ior:1.5,thickness:1.36,attenuationColor:0x0726ac,attenuationDistance:.69})
 // Project the casting's opposing surfaces onto the cut plane to estimate
 // optical depth. Vary the polish locally at the conchoidal fracture.
 function surface(g){
  const a=g.attributes.position,uv=new Float32Array(a.count*2)
  for(let i=0;i<a.count;i++){uv[2*i]=a.getX(i)+.5;uv[2*i+1]=a.getY(i)+.5}
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
 }
 surface(raw);if(chip!==raw)surface(chip)
 const N=1024,texels=new Uint8Array(N*N*4),front=new Float32Array(N*N).fill(-1),back=new Float32Array(N*N).fill(1)
 const pos=raw.attributes.position,idx=raw.index.array
 const point=i=>[(pos.getX(i)+.5)*N,(pos.getY(i)+.5)*N,pos.getZ(i)]
 for(let i=0;i<idx.length;i+=3){
  const [x,y,z]=point(idx[i]),[X,Y,Z]=point(idx[i+1]),[u,v,w]=point(idx[i+2])
  const det=(X-x)*(v-y)-(Y-y)*(u-x)
  if(Math.abs(det)<.00001)continue
  for(let j=Math.max(0,Math.floor(Math.min(y,Y,v)));j<=Math.min(N-1,Math.max(y,Y,v));j++)
  for(let k=Math.max(0,Math.floor(Math.min(x,X,u)));k<=Math.min(N-1,Math.max(x,X,u));k++){
   const b=((k-x)*(v-y)-(j-y)*(u-x))/det,c=((X-x)*(j-y)-(Y-y)*(k-x))/det
   if(b<0||c<0||b+c>1)continue
   const t=j*N+k,d=z+b*(Z-z)+c*(w-z)
   front[t]=Math.max(front[t],d);back[t]=Math.min(back[t],d)
  }
 }
 const {sin,cos,exp,abs}=Math
 for(let i=0;i<N*N;i++){
  const x=(i%N)/N-.5,y=Math.floor(i/N)/N-.5
  const d=y-.42*x-.061,edge=exp(-abs(d)*19)
  const wave=sin(57*x+3*cos(35*y))+sin(96*y+4*sin(48*x))+sin(184*x-74*y)
  const ripple=sin(615*d+3*wave+sin(x*210))+sin(403*x+sin(241*y)*3)
  const depth=Math.max(0,front[i]-back[i])
  texels[4*i]=128+wave*7+ripple*(2+10*edge)
  texels[4*i+1]=Math.min(255,28+depth*585+wave*7+edge*ripple*13)
  texels[4*i+2]=190;texels[4*i+3]=255
 }
 const map=new T.DataTexture(texels,N,N)
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true
 const castGlass=glass.clone()
 castGlass.thicknessMap=map;castGlass.bumpMap=map;castGlass.bumpScale=.00115
 const paper=new T.MeshStandardMaterial({color:0xb6b8b9,roughness:.86})
 const iron=new T.MeshStandardMaterial({color:0x333537,roughness:.48,metalness:.42})
 const add=(g,m,x=0,y=0,z=0)=>{
  const o=new T.Mesh(g,m);o.position.set(x,y,z);scene.add(o);return o
 }
 const rock=(x,y,z,w,h,d,r=0,m=castGlass)=>{
  const o=add(raw,m,x,y,z);o.scale.set(w,h,d);o.rotation.y=r;return o
 }
 const block=(x,y,z,w,h,d,m=glass,r=.009)=>{
  const o=add(new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z);return o
 }
 const light=(x,y,z,i)=>{
  const l=new T.DirectionalLight(0xffffff,i);l.position.set(x,y,z);scene.add(l)
 }
 light(-3,5,2,1.1);light(4,1,2,.54);light(1,3,-3,2.6)
 const c=document.createElement('canvas');c.width=c.height=512
 let ctx=c.getContext('2d'),grad=ctx.createRadialGradient(256,256,0,256,256,256)
 grad.addColorStop(0,'#101329b0');grad.addColorStop(.48,'#10132949');grad.addColorStop(1,'#10132900')
 ctx.fillStyle=grad;ctx.fillRect(0,0,512,512)
 const shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false})
 function shadow(x,y,z,w,d){
  const o=add(new T.PlaneGeometry(w,d),shade,x,y,z);o.rotation.x=-Math.PI/2
 }
 let main=rock(0,0,0,1,1,1,-.23)
 shadow(0,-.5,0,1.02,.67)
 main.updateMatrixWorld()
 const ray=new T.Raycaster(new T.Vector3(0,.03,2),new T.Vector3(0,0,-1))
 const face=ray.intersectObject(main)[0]?.point
 if(!face)throw Error('Missing fracture centre')
 function size(w,h){renderer.setSize(w,h,false);camera.aspect=w/h}
 function draw(p=0,mobile=false){
  const t=Math.max(0,Math.min(1,(p-.12)/.76)),v=t*t*(3-2*t)
  camera.fov=32-3*v
  camera.position.set(.15*(1-v),.035*v,2.29*(1-v)+(face.z+.19)*v)
  camera.lookAt(0,.03*v,face.z*v)
  camera.setViewOffset(canvas.width,canvas.height,-canvas.width*(mobile?0:.145)*(1-v),0,canvas.width,canvas.height)
  camera.updateProjectionMatrix();renderer.render(scene,camera)
 }
 function still(name,w,h){
  size(w,h)
  if(['hero','phone','macro','portrait'].includes(name)){
   draw(['hero','phone'].includes(name)?0:1,name==='phone');return
  }
  for(const o of [...scene.children])if(o.isMesh)scene.remove(o)
  scene.background.set(0xd2d4d6)
  camera.clearViewOffset();camera.fov=32
  let eye=[.68,.72,2],target=[0,.29,0]
  let seed=3987
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  if(name==='raw'||name==='process'||name==='studio'){
   const workshop=name==='studio'
   block(0,-.06,0,5,.12,4,workshop?iron:paper)
   if(name!=='raw'){
    for(const k of [-1,1]){
     block(.44*k,.08,0,.04,.18,.74,iron)
     block(0,.08,k*.35,.88,.18,.04,iron)
    }
    block(0,.061,0,.83,.12,.65)
   }
   for(let i=0;i<75;i++){
    const a=rand()*6.28,r=.08+rand()*.53,q=.055+rand()*.17
    rock(Math.cos(a)*r,.28*q+(name==='raw'?0:.13),Math.sin(a)*r*.72,q,.56*q,q,rand()*6).geometry=chip
   }
   eye=[.52,1.3,1.09];target=[0,.08,0]
   if(workshop){
    scene.background.set(0x434446)
    block(0,.8,-1.3,6,2,.1,paper)
    for(let j=-5;j<=5;j++){
     block(j*.27,.81,-1.21,.014,1.65,.05,iron)
     block(j*.25,.24,-.8,.2,.48,.07,j%3===0?glass:paper)
    }
    for(let i=0;i<7;i++)block(-.73,.025+i*.05,.08,.34,.043,.45,paper).rotation.y=.15*rand()
    eye=[1.25,.68,1.62];target=[0,.37,-.38]
   }
  }else if(name==='spatial'){
   block(0,-.07,0,14,.14,12,paper)
   block(0,2,-2.8,12,5,.12,paper)
   block(-3,2,0,.15,5,7,paper)
   block(0,2.75,0,9,.12,7,paper)
   for(let j=-4;j<=4;j++){
    const m=glass.clone();m.thickness=.28+.14*(j+4)
    const x=j*.48,z=.32*Math.sin(j*.85)
    block(x,1.05,z,.435,2.1,.095,m).rotation.y=.38+j*.07
    shadow(x,.002,z,1,.8)
    block(j*.72,1.25,-2.73,.009,2.5,.01,iron)
   }
   eye=[2.4,1.19,4.65];target=[0,1.13,0]
  }else if(name==='stratum'){
   rock(0,.21,0,.92,.42,1.02,.4)
   block(0,.46,0,.98,.105,.68,glass,.023)
   shadow(0,0,0,1.5,.91)
  }else if(name==='fault'){
   for(const k of [-1,1]){
    const o=block(k*.516,.17,0,.995,.34,.45,glass,.024)
    const a=o.geometry.attributes.position
    for(let i=0;i<a.count;i++)a.setX(i,a.getX(i)+a.getY(i)*.47)
    o.geometry.computeVertexNormals()
    shadow(k*.516,0,0,1.69,.87)
   }
   eye=[.95,.72,2.1];target=[0,.16,0]
  }else{
   const end=name==='last'
   if(end)scene.background.set(0x17191b)
   rock(0,.36,0,.98,.72,.86,end?-1.1:.83)
   shadow(0,0,0,1,.69);eye=[.2,.53,1.88];target=[0,.36,0]
  }
  camera.position.set(...eye);camera.lookAt(...target);camera.updateProjectionMatrix()
  renderer.render(scene,camera)
 }
 return {size,draw,still,dispose:()=>renderer.dispose()}
}