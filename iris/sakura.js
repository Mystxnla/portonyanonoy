import * as T from 'three'
import {irisDoor} from './iris-door.js'
import {doorHeight,ease,fov,gateMotion} from './gate-motion.js'
import {pavingMaterial} from './paving.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import cherry from './cherry.glb?url'

// Share the decoded trunk, branches and canopy across the hillside.
function grove(scene,source,ground,bend,rand){
  source.updateMatrixWorld(true)
  const trees=[]
  for(let i=0;i<13;i++){
    const side=i%2?1:-1
    const d=.6+i*2.72+rand()*.7
    const x=bend(d)+side*(4.6+rand()*1.85+ease(d,16,20)*2.4)
    const tree=new T.Object3D()
    tree.position.set(x,ground(x,d)-.26,-d)
    tree.rotation.y=rand()*Math.PI*2
    tree.scale.setScalar(.79+rand()*.21)
    tree.updateMatrix()
    trees.push(tree.matrix)
  }
  source.traverse(node=>{
    if(!node.isMesh)return
    const petals=node.material.alphaTest>0
    const material=new T.MeshLambertMaterial({
      map:node.material.map,vertexColors:!!node.geometry.attributes.color,
      color:petals?0xffbcd5:0xbd8a91,emissive:petals?0x260a19:0x090309,
      side:node.material.side,alphaTest:petals ? .42 : 0
    })
    const mesh=new T.InstancedMesh(node.geometry,material,trees.length)
    mesh.name=node.name
    trees.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix.clone().multiply(node.matrixWorld)))
    mesh.castShadow=true
    scene.add(mesh)
  })
}

export async function sakura(frame){
  const model=new GLTFLoader().loadAsync(cherry).catch(error=>{
    console.warn('Sakura model unavailable',error)
  })
  let seed=376
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  const dummy=new T.Object3D()
  // World distance follows the old hill road, towards negative Z.
  const {sin,cos,abs}=Math
  const {lerp}=T.MathUtils
  const bend=d=>lerp(2.65*sin(d*.31-.8)+.68*sin(d*.54),-1.25,ease(d,18,24))
  const ground=(x,d)=>{
    const r=abs(x-bend(d))
    return .5*sin(.24*d)+.26*cos(.51*d)+Math.min(1,Math.max(0,r-1.45)*.6)*
      (.21+.16*sin(x*1.6+d*.72)+.11*cos(d*1.85)+.035*sin(x*6+d*7)+
       Math.max(0,r-2)*(.21+.18*sin(.32*d+x*.23)))
  }
  const scene=new T.Scene()
  const mobile=matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency<=4
  const camera=new T.PerspectiveCamera(fov,1,.12,85)
  const renderer=new T.WebGLRenderer({alpha:true,antialias:false})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  const light=new T.DirectionalLight(0xffdfb7,4.35)
  light.position.set(10,13,-31)
  light.target.position.set(0,0,-13)
  light.castShadow=true
  Object.assign(light.shadow.camera,{left:-19,right:19,top:20,bottom:-20,near:.2,far:58})
  light.shadow.camera.updateProjectionMatrix()
  const shadowSize=mobile?1024:2048
  light.shadow.mapSize.set(shadowSize,shadowSize)
  light.shadow.radius=mobile?1.5:2.8
  light.shadow.bias=-.00012
  light.shadow.normalBias=.026
  renderer.shadowMap.needsUpdate=true
  scene.fog=new T.FogExp2(0xffcbbf,.036)
  scene.add(light,light.target,new T.HemisphereLight(0xffedff,0x805599,1.05))
  function batch(geometry,material,matrices,shadow=false){
    const mesh=new T.InstancedMesh(geometry,material,matrices.length)
    matrices.forEach(([m,c],i)=>{
      mesh.setMatrixAt(i,m)
      if(c)mesh.setColorAt(i,c)
    })
    mesh.castShadow=shadow
    mesh.receiveShadow=false
    scene.add(mesh)
  }
  function stamp(list,x,y,z,w,h,l,color,angle=0){
    dummy.position.set(x,y,z)
    dummy.rotation.set(0,angle,0)
    dummy.scale.set(w,h,l)
    dummy.updateMatrix()
    list.push([dummy.matrix.clone(),new T.Color(color)])
  }
  const terrain=new T.PlaneGeometry(38,55,108,184)
  terrain.rotateX(-Math.PI/2)
  const vertices=terrain.attributes.position
  const colors=[]
  for(let i=0;i<vertices.count;i++){
    const x=vertices.getX(i),d=24-vertices.getZ(i)
    vertices.setXYZ(i,x,ground(x,d),-d)
    const verge=abs(x-bend(d))
    const c=new T.Color(0x442638).lerp(new T.Color(0x995069),.26+rand()*.22+.17*cos(x+d*.8))
    if(verge<1.32)c.set(0x44303f)
    colors.push(c.r,c.g,c.b)
  }
  terrain.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  terrain.computeVertexNormals()
  const hill=new T.Mesh(terrain,new T.MeshLambertMaterial({vertexColors:true}))
  hill.receiveShadow=true
  scene.add(hill)
  // Continuous inlaid border and staggered joints cut into the paving.
  const paving=new T.PlaneGeometry(2.6,56,2,420)
  paving.rotateX(-Math.PI/2)
  const pos=paving.attributes.position
  for(let i=0;i<pos.count;i++){
    const d=23-pos.getZ(i)
    pos.setXYZ(i,bend(d)+pos.getX(i),ground(bend(d),d)+.038,-d)
  }
  paving.computeVertexNormals()
  const stone=pavingMaterial()
  const road=new T.Mesh(paving,stone)
  road.receiveShadow=true
  scene.add(road)
  const gateX=bend(30)
  const gateY=ground(gateX,30)+.056
  const swingDoor=irisDoor(scene,gateX,gateY,-30)
  const lanterns=[],windows=[],blades=[],petals=[]
  const glow=document.createElement('canvas')
  glow.width=glow.height=128
  const ctx=glow.getContext('2d')
  const gradient=ctx.createRadialGradient(64,64,0,64,64,64)
  gradient.addColorStop(0,'#fff5c3')
  gradient.addColorStop(.22,'#ff9d4e94')
  gradient.addColorStop(1,'#fa7a3000')
  ctx.fillStyle=gradient
  ctx.fillRect(0,0,128,128)
  const flame=new T.SpriteMaterial({map:new T.CanvasTexture(glow),opacity:.68,blending:T.AdditiveBlending,depthWrite:false})
  for(let i=0;i<9;i++){
    const d=1+i*3.28,x=bend(d)+(i%2?1:-1)*1.65,y=ground(x,d)
    const bronze=0x512835
    stamp(lanterns,x,y+.35,-d,.1,.84,.1,bronze)
    for(const [offset,size] of [[.08,.31],[.18,.2],[.76,.36],[1.26,.39],[1.34,.24],[1.41,.11]]){
      stamp(lanterns,x,y+offset,-d,size,.085,size,offset===.76?0xf4b56a:bronze,Math.PI/4)
    }
    stamp(windows,x,y+1,-d,.26,.47,.26,0xffdf95,Math.PI/4)
    for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])stamp(lanterns,x+a*.18,y+1,-d+b*.18,.024,.48,.024,bronze)
    const halo=new T.Sprite(flame)
    halo.position.set(x,y+1,-d+.21)
    halo.scale.setScalar(1.46)
    scene.add(halo)
  }
  const cube=new T.BoxGeometry()
  batch(cube,new T.MeshStandardMaterial(),lanterns,true)
  batch(cube,new T.MeshBasicMaterial(),windows)
  for(let i=0;i<(mobile?3300:6400);i++){
    const d=rand()*33-2,x=bend(d)+(rand()>.5?1:-1)*(1.38+rand()**2*4)
    const h=.045+rand()*.235
    stamp(blades,x,ground(x,d)+h*.37,-d,.018+rand()*.032,h,.012,
      [0x9c516d,0x6d3759,0xdd8393,0xffbd9e][i%4],rand()*6)
    if(i%4===0){
      const a=bend(d)+(rand()-.5)*4.8
      stamp(petals,a,ground(a,d)+.055,-d,.017+rand()*.035,.009,.029,0xffc0c5,rand()*6)
    }
  }
  const grass=new T.ConeGeometry(1,1,3,2,true)
  const tips=grass.attributes.position
  for(let i=0;i<tips.count;i++)tips.setX(i,tips.getX(i)+3*(tips.getY(i)+.5)**2)
  grass.computeVertexNormals()
  batch(grass,new T.MeshLambertMaterial({side:T.DoubleSide}),blades)
  batch(new T.OctahedronGeometry(),new T.MeshLambertMaterial(),petals)
  const asset=await model
  if(asset){
    grove(scene,asset.scene,ground,bend,rand)
    frame.classList.add('has-grove')
  }
  await renderer.compileAsync(scene,camera)
  frame.append(renderer.domElement)
  const cameraCenter=gateY+doorHeight/2
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  let active=false,pending=false
  function draw(){
    pending=false
    if(!active || (!reduce.matches && frame.gatewayTime>=.96))return
    const t=reduce.matches ? .28 : frame.journeyTime
    const d=t*24-1-(gateMotion(0,camera.aspect).distance-7)*ease(t,.55,1)
    const wide=camera.aspect>1.2
    const p=reduce.matches ? 0 : frame.gatewayTime
    const settle=ease(t,.70,1)
    const center=ease(p,0,.3)
    const {angle,distance}=gateMotion(p,camera.aspect)
    swingDoor(angle)
    const offset=wide?1.35*(1-center):0
    const eye=lerp(ground(bend(d),d)+2.24+.38*cos(t*6),cameraCenter,settle)
    camera.position.set(lerp(bend(d)*.8,gateX,settle),eye,p>0?distance-30:-d)
    const focusX=lerp(bend(d+6)*.58-(wide?1.25:0),gateX-offset,settle)
    camera.lookAt(focusX,lerp(1.1,cameraCenter+(wide ? .63 : -.96)*(1-center),settle),camera.position.z-7)
    renderer.render(scene,camera)
    if(!frame.classList.contains('ready')){
      frame.classList.add('ready')
      frame.dispatchEvent(new Event('grove-ready'))
    }
  }
  frame.redraw=()=>{
    if(active&&!pending){pending=true;requestAnimationFrame(draw)}
  }
  new ResizeObserver(([{contentRect:{width,height}}])=>{
    if(!width||!height)return
    camera.aspect=width/height
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.4,Math.sqrt((mobile?580000:970000)/(width*height))))
    renderer.setSize(width,height,false)
    frame.redraw()
  }).observe(frame)
  new IntersectionObserver(([entry])=>{
    active=entry.isIntersecting
    frame.redraw()
  },{rootMargin:'85% 0px'}).observe(frame)
  reduce.addEventListener('change',frame.redraw)
}
