import * as T from 'three'

// The two exhibits share a palette and a studio reflection map. Warm vertical
// lights in a plum room read as long highlights on turned brass and enamel.
function painting(w,h,paint){
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  paint(canvas.getContext('2d'),w,h)
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  return tex
}
const reflections=painting(512,256,(ctx,w,h)=>{
  const sky=ctx.createLinearGradient(0,0,0,h)
  for(const [t,c] of [[0,'#f8f1f6'],[.32,'#785682'],[.5,'#2c1637'],[.63,'#110a19'],[.86,'#997794'],[1,'#30132c']]) sky.addColorStop(t,c)
  ctx.fillStyle=sky
  ctx.fillRect(0,0,w,h)
  for(const [x,width,height] of [[12,3,124],[61,20,153],[121,11,116],[133,2,111],[187,42,154],[268,7,130],[285,2,124],[318,22,117],[441,34,145],[486,4,173]]){
    ctx.fillStyle='#f8f4f2'
    ctx.fillRect(x,29,width,height)
  }
})
reflections.mapping=T.EquirectangularReflectionMapping
const gold=new T.MeshStandardMaterial({color:0xd4b18e,metalness:.91,roughness:.23})
const edge=new T.MeshStandardMaterial({color:0xe2c9b6,metalness:.79,roughness:.16})
const enamel=new T.MeshStandardMaterial({color:0x311738,metalness:.48,roughness:.26})
const garnet=new T.MeshStandardMaterial({color:0x951539,metalness:.38,roughness:.15,flatShading:true})
const add=(parent,shape,material,x=0,y=0,z=0)=>{
  const mesh=new T.Mesh(shape,material)
  mesh.position.set(x,y,z)
  parent.add(mesh)
  return mesh
}
function lathe(parent,profile,material){
  return add(parent,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),96),material)
}
function hoop(parent,r,y,thickness=.017,mat=edge){
  const band=add(parent,new T.TorusGeometry(r,thickness,8,128),mat,0,y)
  band.rotation.x=Math.PI/2
  return band
}
function filigree(parent,pts,width,mat=edge){
  const spline=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)))
  return add(parent,new T.TubeGeometry(spline,36,width,8),mat)
}

function trophy(scene){
  const stand=new T.Group(),cup=new T.Group()
  scene.add(stand)
  stand.add(cup)
  // A stepped onyx dais, with inlaid gold and its reflection below the floor.
  lathe(stand,[[0,-1.85],[1.54,-1.85],[1.54,-1.74],[1.42,-1.7],[1.42,-1.62],[1.22,-1.55],[1.15,-1.46],[1.14,-1.21],[1.22,-1.16],[1.22,-1.08],[0,-1.08]],enamel)
  for(const [r,y] of [[1.54,-1.76],[1.42,-1.66],[1.15,-1.44],[1.15,-1.25],[1.22,-1.09]])hoop(stand,r,y)
  const shadow=painting(128,128,ctx=>{
    const g=ctx.createRadialGradient(64,64,18,64,64,64)
    g.addColorStop(0,'#08020a')
    g.addColorStop(.65,'#08020ae0')
    g.addColorStop(1,'#08020a00')
    ctx.fillStyle=g
    ctx.fillRect(0,0,128,128)
  })
  add(stand,new T.PlaneGeometry(5.8,5.8),new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}),0,-1.85).rotation.x=-Math.PI/2
  const mirror=stand.clone()
  mirror.scale.y=-1
  mirror.position.y=-3.7
  mirror.remove(mirror.children.at(-1))
  mirror.traverse(o=>{
    if(!o.material)return
    o.material=o.material.clone()
    o.material.transparent=true
    o.material.opacity=.21
  })
  stand.add(mirror)
  lathe(cup,[[0,-1.08],[.72,-1.08],[.72,-.98],[.64,-.93],[.58,-.69],[.52,-.64],[0,-.64]],enamel)
  for(const [r,y] of [[.7,-1.03],[.64,-.93],[.58,-.69]])hoop(cup,r,y,.026)
  lathe(cup,[[0,-.65],[.49,-.65],[.49,-.59],[.34,-.55],[.21,-.47],[.145,-.35],[.11,-.11],[.18,.04],[.28,.1],[.31,.18],[.41,.22],[.64,.34],[.82,.53],[.92,.75],[.95,.98],[.99,1.39],[1.07,1.56],[1.07,1.61],[1.02,1.61],[.94,1.39],[.91,.97],[.8,.66],[.65,.5],[0,.43]],gold)
  for(const [r,y,t] of [[.18,-.32,.046],[.175,-.06,.035],[.3,.13,.035],[.96,1.12,.022],[1.07,1.6,.034],[.995,1.4,.03]])hoop(cup,r,y,t)
  lathe(cup,[[.965,1.14],[.99,1.38]],enamel)
  for(let i=0;i<36;i++){
    const a=i*Math.PI/18
    const stone=add(cup,new T.OctahedronGeometry(.051),i%3?edge:garnet,Math.sin(a)*.985,1.265,Math.cos(a)*.985)
    stone.scale.y=i%3?1.2:1.95
    if(i%2)continue
    const rib=filigree(cup,[[0,.215,.41],[.05,.34,.64],[0,.565,.84],[0,.86,.943]],.014)
    rib.rotation.y=a
  }
  for(const sign of [-1,1]){
    const profile=[[.92,1.33],[1.45,1.71],[1.64,1.49],[1.52,1.06],[1.08,.63],[.88,.61]]
    filigree(cup,profile.map(([x,y])=>[sign*x,y,0]),.062,gold)
    filigree(cup,[[1.25,1.55],[1.48,1.45],[1.33,1.15],[1.15,1.05],[1.12,1.2],[1.22,1.25]].map(([x,y])=>[sign*x,y,0]),.032)
    add(cup,new T.OctahedronGeometry(.12),garnet,sign*1.44,1.72).scale.y=1.64
  }
  // Four-point iris seal, repeated on both faces as the cup turns.
  for(const z of [-1,1]){
    add(cup,new T.SphereGeometry(.273,40,20),enamel,0,.845,z*.95).scale.z=.25
    add(cup,new T.TorusGeometry(.272,.026,10,64),edge,0,.845,z*.97)
    for(const angle of [0,Math.PI/2]){
      add(cup,new T.OctahedronGeometry(.17),edge,0,.845,z*1.025).scale.set(.32,1.35,.34)
      const ray=cup.children.at(-1)
      ray.rotation.z=angle
    }
  }
  return (p,time,camera)=>{
    camera.position.set(0,1.89-p*.94,10.65-2.05*p)
    camera.lookAt(0,-.17,0)
    cup.rotation.y=(1-p)**2 * -Math.PI*2 + Math.sin(time*.65)*.18
  }
}
function dial(parent,r,title){
  const band=new T.Group()
  parent.add(band)
  const map=painting(2048,96,(ctx,w,h)=>{
    ctx.fillStyle='#34203e'
    ctx.fillRect(0,0,w,h)
    ctx.fillStyle='#f5e4e1'
    ctx.font='bold 39px Georgia'
    ctx.textAlign='center'
    for(let i=0;i<4;i++)ctx.fillText(title,(i+.5)*512,61,476)
    for(let i=0;i<256;i++){
      const height=i%4===0?13:6
      ctx.fillRect(i*8,0,2,height)
      ctx.fillRect(i*8,h-height,2,height)
    }
  })
  const height=r*.277
  const material=new T.MeshStandardMaterial({map,metalness:.25,roughness:.4,side:T.DoubleSide})
  add(band,new T.CylinderGeometry(r,r,height,128,1,true),material)
  for(const d of [-1,1])hoop(band,r,d*height/2,.022)
  const orbit=new T.Group()
  orbit.rotation.x=.12
  band.add(orbit)
  hoop(orbit,r+.16,0,.009)
  add(orbit,new T.SphereGeometry(.103,20,16),edge,r+.16)
  return band
}
function observatory(scene,invalidate){
  const axis=new T.Group()
  scene.add(axis)
  const texture=new T.TextureLoader().load('/salon/moon.webp',invalidate)
  texture.colorSpace=T.SRGBColorSpace
  const moon=add(axis,new T.SphereGeometry(.84,72,48),new T.MeshStandardMaterial({map:texture,color:0xf0e6ff,roughness:1,emissive:0x2a1320}))
  const bands=[dial(axis,1.18,'✦   UI  /  UX     ◇    SUS'),dial(axis,1.58,'✦  REACT   ◇   TS   ◇   CSS'),dial(axis,2.02,'✦   ACCESSIBILITY')]
  const frame=hoop(axis,2.35,0,.028)
  frame.rotation.x=.09
  hoop(axis,2.405,0,.008).rotation.x=.09
  for(const sign of [-1,1]){
    add(axis,new T.OctahedronGeometry(.12),gold,0,sign*2.36).scale.y=2.4
    add(axis,new T.SphereGeometry(.13,32,20),gold,sign*2.36,0,0)
  }
  return (p,time,camera)=>{
    const theta=(p-.5)*1.16
    camera.position.set(Math.sin(theta)*10,1.55*Math.sin(theta*3),Math.cos(theta)*10)
    camera.lookAt(0,0,0)
    axis.rotation.set(.07,theta*.74,-.32+.2*p)
    moon.rotation.y=2+p*1.5+time*.018
    bands.forEach((band,i)=>{
      const distance=Math.min(1,Math.abs(p*2.55-i-.22))
      band.rotation.order='ZXY'
      band.rotation.z=.25+distance*(i===1?-.83:.65+i*.39)
      band.rotation.x=.39+.35*distance+.12*Math.sin(i*2+time*.3)
      band.rotation.y=p*(i===1?-4:5)+time*(i===1?-.06:.055)+i
    })
  }
}

export function sculpture(el,id){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})
  const camera=new T.PerspectiveCamera(34,1,.1,60)
  const scene=new T.Scene()
  scene.environment=reflections
  scene.environmentIntensity=1.48
  const key=new T.DirectionalLight(0xfff7f7,3.4)
  key.position.set(5,6,3)
  const rim=new T.DirectionalLight(0xd6b1ff,3.2)
  rim.position.set(-4,1,-2)
  scene.add(key,rim)
  let active=false,frame=0,last=0,elapsed=0
  const reduce=matchMedia('(prefers-reduced-motion:reduce)')
  const position=id==='award'?trophy(scene):observatory(scene,request)
  el.append(renderer.domElement)
  function resize(){
    const w=el.clientWidth,h=el.clientHeight
    if(!w||!h)return
    camera.aspect=w/h
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(.309/Math.min(1,camera.aspect*1.08)))
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.65,Math.sqrt(1250000/(w*h))))
    renderer.setSize(w,h,false)
    request()
  }
  function request(){
    if(active&&!frame)frame=requestAnimationFrame(render)
  }
  function render(now){
    frame=0
    if(!active)return
    const staticView=reduce.matches
    if(!staticView)request()
    if(!staticView && now-last<32 && el.progress===el.rendered)return
    elapsed+=Math.min(now-last,64)/1000
    last=now
    el.rendered=el.progress
    position(staticView?1:el.progress||0,staticView?0:elapsed,camera)
    renderer.render(scene,camera)
    el.classList.add('ready')
  }
  new ResizeObserver(resize).observe(el)
  reduce.addEventListener('change',request)
  resize()
  return {visible(on){active=on;request()}}
}
