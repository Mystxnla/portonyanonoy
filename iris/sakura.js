import * as T from 'three'


// Five cleft petals, anthers and buds share a single transparent atlas tile.
function spray(){
  const tile=document.createElement('canvas')
  tile.width=tile.height=256
  const c=tile.getContext('2d')
  for(const [x,y,r,a] of [[54,87,47,-.6],[162,55,48,.3],[202,136,43,.7],[85,188,54,.2],[129,119,65,0]]){
    c.save()
    c.translate(x,y)
    c.rotate(a)
    c.scale(r/60,r/60)
    const tint=c.createRadialGradient(0,0,3,0,0,58)
    tint.addColorStop(0,'#a74374')
    tint.addColorStop(.45,'#ffc8dc')
    tint.addColorStop(1,'#fff4ef')
    c.fillStyle=tint
    for(let i=0;i<5;i++){
      c.rotate(Math.PI*.4)
      c.beginPath()
      c.moveTo(0,0)
      c.bezierCurveTo(-36,-28,-24,-57,-6,-59)
      c.lineTo(0,-50)
      c.lineTo(6,-59)
      c.bezierCurveTo(24,-57,36,-28,0,0)
      c.fill()
    }
    c.fillStyle='#ffdf9f'
    for(let i=0;i<9;i++){
      c.rotate(Math.PI*2/9)
      c.fillRect(-1,1,2,15)
      c.beginPath()
      c.arc(0,16,2.6,0,Math.PI*2)
      c.fill()
    }
    c.restore()
  }
  const texture=new T.CanvasTexture(tile)
  texture.colorSpace=T.SRGBColorSpace
  return texture
}

export function sakura(frame){
  let seed=376
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  const wood=[],flowers=[]
  const up=new T.Vector3(0,1,0)
  const dummy=new T.Object3D()
  function limb(a,b,r){
    const delta=b.clone().sub(a)
    dummy.position.copy(a).lerp(b,.5)
    dummy.scale.set(r,delta.length()+r*.68,r)
    dummy.quaternion.setFromUnitVectors(up,delta.normalize())
    dummy.updateMatrix()
    wood.push(dummy.matrix.clone())
  }
  function twig(start,angle,len,width,level){
    const mid=start.clone().add(new T.Vector3(Math.cos(angle),Math.sin(angle),rand()-.5).multiplyScalar(len*.54))
    angle+=rand()*.95-.48
    const end=mid.clone().add(new T.Vector3(Math.cos(angle),Math.sin(angle),rand()-.5).multiplyScalar(len*.54))
    limb(start,mid,width)
    limb(mid,end,width*.8)
    if(level){
      twig(end,angle+.15+rand()*.55,len*.71,width*.58,level-1)
      twig(end,angle-.16-rand()*.53,len*.65,width*.54,level-1)
    }else{
      for(let i=0;i<7;i++){
        dummy.position.copy(end).add(new T.Vector3(rand()-.5,rand()-.5,rand()-.5).multiplyScalar(.65))
        dummy.rotation.set(rand()-.5,rand()-.5,rand()*6)
        dummy.scale.setScalar(.27+rand()*.55)
        dummy.updateMatrix()
        flowers.push([dummy.matrix.clone(),new T.Color().setHSL(.92+rand()*.06,.48,.46+rand()*.45)])
      }
    }
  }
  // World distance follows the old hill road, towards negative Z.
  const {sin,cos,abs,exp}=Math
  const bend=d=>2.65*sin(d*.31-.8)+.68*sin(d*.54)
  const ground=(x,d)=>{
    const r=abs(x-bend(d))
    return .5*sin(.24*d)+.26*cos(.51*d)+Math.min(1,Math.max(0,r-1.45)*.6)*
      (.21+.16*sin(x*1.6+d*.72)+.11*cos(d*1.85)+.035*sin(x*6+d*7)+
       Math.max(0,r-2)*(.21+.18*sin(.32*d+x*.23)))
  }
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(53,1,.12,85)
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  const light=new T.DirectionalLight(0xffdcc0,3.3)
  light.position.set(10,13,-31)
  light.target.position.set(0,0,-13)
  light.castShadow=true
  Object.assign(light.shadow.camera,{left:-19,right:19,top:20,bottom:-20,near:.2,far:58})
  light.shadow.camera.updateProjectionMatrix()
  light.shadow.mapSize.set(1536,1536)
  light.shadow.normalBias=.026
  renderer.shadowMap.needsUpdate=true
  scene.fog=new T.FogExp2(0xffc2b6,.044)
  scene.add(light,light.target,new T.HemisphereLight(0xffedff,0x845787,1.32))
  function batch(geometry,material,matrices,shadow=false){
    const mesh=new T.InstancedMesh(geometry,material,matrices.length)
    matrices.forEach(([m,c],i)=>{
      mesh.setMatrixAt(i,m)
      if(c)mesh.setColorAt(i,c)
    })
    mesh.castShadow=shadow
    mesh.receiveShadow=true
    scene.add(mesh)
  }
  function stamp(list,x,y,z,w,h,l,color,angle=0){
    dummy.position.set(x,y,z)
    dummy.rotation.set(0,angle,0)
    dummy.scale.set(w,h,l)
    dummy.updateMatrix()
    list.push([dummy.matrix.clone(),new T.Color(color)])
  }
  const terrain=new T.PlaneGeometry(48,62,220,320)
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
  const hill=new T.Mesh(terrain,new T.MeshStandardMaterial({vertexColors:true}))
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
  const stone=new T.MeshStandardMaterial({color:0xe5b5a8,roughness:.68})
  stone.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 tileUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n tileUV=uv;')
    shader.fragmentShader='varying vec2 tileUV;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      vec2 p=tileUV*vec2(3.,74.);
      p.x+=.5*mod(floor(p.y),2.);
      float n=fract(sin(dot(floor(p),vec2(9.53,17.31)))*125.7);
      vec2 seam=min(fract(p),1.-fract(p));
      float f=min(seam.x,seam.y);
      float edge=min(tileUV.x,1.-tileUV.x);
      float grain=fract(sin(dot(tileUV,vec2(116.,221.)))*613.23);
      diffuseColor.rgb*= (.36+.33*n+.07*grain)*(.6+.4*smoothstep(.003,.024,f));
      if(edge<.063)diffuseColor.rgb=vec3(.22,.11,.12);
      if(abs(edge-.049)<.006||abs(edge-.018)<.003)diffuseColor.rgb=vec3(1.,.57,.18);
    `)
  }
  const road=new T.Mesh(paving,stone)
  road.receiveShadow=true
  scene.add(road)
  // Trunks grow from the bank and split into layered, wind-swept crowns.
  for(let i=0;i<19;i++){
    const side=i%2?1:-1,d=2+i*2.28+rand()*.8
    const x=bend(d)+side*(4.28+rand()*2.1)
    const base=new T.Vector3(x,ground(x,d)-.28,-d)
    const knee=base.clone().add(new T.Vector3(side*.29,1.65,.2))
    const fork=knee.clone().add(new T.Vector3(-side*.53,1.08,.18))
    limb(base,knee,.28)
    limb(knee,fork,.21)
    for(let j=0;j<6;j++){
      const angle=.32+j*.5+rand()*.2
      twig(fork,angle,.88+rand()*.61,.128,3)
    }
  }
  batch(new T.CylinderGeometry(.69,1,1,9),new T.MeshStandardMaterial({color:0x391d33}),wood.map(m=>[m]),true)
  const bloom=new T.MeshLambertMaterial({map:spray(),alphaTest:.35,side:T.DoubleSide,emissive:0x361126})
  batch(new T.PlaneGeometry(),bloom,flowers,true)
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
  for(let i=0;i<14;i++){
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
  for(let i=0;i<22000;i++){
    const d=rand()*42-2,x=bend(d)+(rand()>.5?1:-1)*(1.38+rand()**2*7)
    const h=.045+rand()*.235
    stamp(blades,x,ground(x,d)+h*.37,-d,.014+rand()*.022,h,.012,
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
  frame.append(renderer.domElement)
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  let active=false,pending=false
  function draw(){
    pending=false
    if(!active)return
    const t=reduce.matches ? .28 : frame.journeyTime
    const d=t*24-1
    const wide=camera.aspect>1.2
    camera.position.set(bend(d)*.8,ground(bend(d),d)+2.24+.38*cos(t*6),-d)
    camera.lookAt(bend(d+6)*.58-(wide?1.25:0),1.1,-d-7)
    renderer.render(scene,camera)
    frame.classList.add('ready')
  }
  frame.redraw=()=>{
    if(active&&!pending){pending=true;requestAnimationFrame(draw)}
  }
  new ResizeObserver(([{contentRect:{width,height}}])=>{
    if(!width||!height)return
    camera.aspect=width/height
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.4,Math.sqrt(980000/(width*height))))
    renderer.setSize(width,height,false)
    frame.redraw()
  }).observe(frame)
  new IntersectionObserver(([entry])=>{
    active=entry.isIntersecting
    frame.redraw()
  },{rootMargin:'20% 0px'}).observe(frame)
  reduce.addEventListener('change',frame.redraw)
}
