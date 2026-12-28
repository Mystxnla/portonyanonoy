import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {leafWidth as width,doorHeight as height} from './gate-motion.js'

// Draw the entire pair at once so the split sun and iris meet at the seam.
function marquetry(){
  const tile=document.createElement('canvas')
  tile.width=1240
  tile.height=1536
  const c=tile.getContext('2d')
  c.scale(2,2)
  const wood=c.createLinearGradient(0,0,620,0)
  const gold=c.createLinearGradient(0,0,240,768)
  for(const [t,color] of [[0,'#211129'],[.24,'#54213e'],[.47,'#311832'],[.5,'#281122'],[.53,'#311832'],[.76,'#54213e'],[1,'#211129']])wood.addColorStop(t,color)
  for(const [t,color] of [[0,'#9d583d'],[.19,'#ffdb8a'],[.38,'#be7a50'],[.52,'#fff0bf'],[.72,'#c0814b'],[1,'#ffd693']])gold.addColorStop(t,color)
  c.fillStyle=wood
  c.fillRect(0,0,620,768)
  c.fillStyle='#f6a0830c'
  for(let x=0;x<620;x+=1.7)c.fillRect(x,0,.6+.5*Math.sin(x*17),768)
  c.strokeStyle=c.fillStyle=gold
  function path(data,size=1,fill=false){
    const p=new Path2D(data)
    c.lineWidth=size
    if(fill)c.fill(p)
    else c.stroke(p)
  }
  c.translate(310,0)
  for(const sign of [-1,1]){
    c.save()
    c.scale(sign,1)
    for(const k of [13,19,36]){
      c.lineWidth=k===19?3:1
      c.strokeRect(k,k,310-2*k,768-2*k)
    }
    path('M36 173Q166 160 174 36M36 93Q90 90 93 36M274 194Q194 126 212 36M274 602Q167 635 160 732M36 552V596Q112 641 116 732',2)
    for(let i=0;i<8;i++){
      const x=52+28*i
      path('M'+x+' 177 V'+(328-118*Math.sin(i*.43))+' M'+x+' 539 V'+(675-73*Math.sin(i*.43)),.8)
    }
    // A pair of long, arcing leaves and the three falls of an iris.
    path('M40 688 Q43 494 249 427 Q82 514 40 688 M111 682 Q82 588 210 533 Q109 601 111 682',1,true)
    path('M79 600Q137 510 126 366 M96 567Q109 505 222 474 M161 361Q175 282 137 256',2.4)
    path('M128 365 C51 299 108 216 141 249 C174 278 126 302 128 365 M128 365 C100 332 54 348 60 300 Q108 300 128 365 M128 365 Q179 288 229 333 Q168 329 128 365',2)
    path('M128 365 Q77 345 49 395 Q53 432 93 407 Q93 381 128 365 M128 365 Q213 333 201 404 Q182 392 155 411 Q164 376 128 365 M128 365 Q72 428 127 449 Q168 431 128 365',1.7)
    path('M130 270 Q123 324 128 355 Q109 302 130 270 M128 376 Q96 431 128 435 Q151 424 128 376 M173 145 L180 118 L187 145 L180 171 Z',1,true)
    for(const y of [80,690]){
      c.beginPath()
      c.arc(257,y,4,0,Math.PI*2)
      c.fill()
    }
    c.restore()
  }
  c.translate(0,384)
  for(const radius of [70,79,84]){
    c.beginPath()
    c.arc(0,0,radius,0,Math.PI*2)
    c.lineWidth=radius===79?3:1
    if(radius===70){c.fillStyle='#241529';c.fill()}
    c.stroke()
  }
  c.fillStyle=gold
  for(let i=0;i<32;i++){
    c.rotate(Math.PI/16)
    c.fillRect(-.7,53,1.4,12)
  }
  path('M0 -67 Q6 -6 57 0 Q6 6 0 67 Q-6 6 -57 0 Q-6 -6 0 -67',1,true)
  const texture=new T.CanvasTexture(tile)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  return texture
}

export function irisDoor(scene,x,y,z){
  const frame=new T.Group()
  frame.position.set(x,y,z)
  scene.add(frame)
  const wood=new T.MeshStandardMaterial({color:0x3e1930,roughness:.39})
  const gold=new T.MeshStandardMaterial({color:0xffca75,metalness:.46,roughness:.29,emissive:0x48210b})
  const glow=new T.MeshBasicMaterial({color:0xffe5a7})
  const trim=new Map()
  function part(mat,geo,x,y,z,rotation=0){
    if(!geo.index)geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i))
    geo.rotateZ(rotation)
    geo.translate(x,y,z)
    if(!trim.has(mat))trim.set(mat,[])
    trim.get(mat).push(geo)
  }
  function bar(mat,x,y,z,w,h,d,angle){
    part(mat,new T.BoxGeometry(w,h,d),x,y,z,angle)
  }
  // Merge the static frame into one draw call per material.
  function mount(parent){
    for(const [material,geometries] of trim){
      const mesh=new T.Mesh(mergeGeometries(geometries),material)
      mesh.castShadow=parent===frame
      mesh.receiveShadow=true
      parent.add(mesh)
      geometries.forEach(g=>g.dispose())
    }
    trim.clear()
  }
  const panel=new T.MeshStandardMaterial({map:marquetry(),roughness:.48,emissive:0x1b0711})
  const hinges=[]
  for(const side of [-1,1]){
    const hinge=new T.Group()
    hinge.position.x=side*width
    frame.add(hinge)
    hinges.push(hinge)
    const center=-side*width/2
    bar(wood,center,height/2,-.074,width,height,.144)
    const face=new T.PlaneGeometry(width,height)
    const uv=face.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)/2+(side>0 ? .5 : 0))
    part(panel,face,center,height/2,.003)
    bar(gold,-side*.045,height/2,.015,.055,height,.045)
    bar(gold,-side*(width-.026),height/2,.013,.04,height,.027)
    for(const h of [.05,height-.05])bar(gold,center,h,.012,width,.043,.04)
    bar(glow,-side*(width-.007),height/2,.024,.012,height,.02)
    part(gold,new T.TorusGeometry(.074,.014,8,28),-side*(width-.23),1.36,.072)
    part(gold,new T.SphereGeometry(.042,12,8),-side*(width-.23),1.43,.053)
    mount(hinge)
  }
  for(const side of [-1,1]){
    const post=(width+.19)*side
    bar(wood,post,1.94,0,.38,4.34,.49)
    for(const dx of [-.148,0,.148])bar(gold,post+dx,1.96,.25,.024,3.92,.028)
    for(const h of [.06,.27,3.62,3.84,4.16]){
      bar(wood,post,h,0,.53,.16,.58)
      bar(gold,post,h+.05,0,.55,.033,.61)
    }
    part(gold,new T.OctahedronGeometry(.135),post,4.38,0)
  }
  bar(wood,0,height+.14,0,4.23,.28,.49)
  bar(gold,0,height+.22,0,4.35,.038,.57)
  bar(glow,0,height+.035,.25,3.32,.016,.014)
  bar(wood,0,-.084,0,4.26,.16,1.1)
  bar(gold,0,-.04,.56,4.28,.026,.024)
  // A gilded fan echoes the rays of the medal in the next room.
  // Reveal a continuous lintel and sill while looking through the deep opening.
  for(const h of [height+.065,-.065]){
    bar(wood,0,h,-.82,width*2,.13,1.65)
    for(const z of [-.35,-1.46])bar(gold,0,h,z,width*2,.14,.026)
  }
  const crown=height+.26
  part(wood,new T.CircleGeometry(1.46,64,0,Math.PI),0,crown,0)
  for(const r of [.36,.48,1.24,1.4,1.5]){
    part(gold,new T.TorusGeometry(r,.025,8,64,Math.PI),0,crown,.06)
  }
  for(let i=1;i<20;i++){
    const a=i*Math.PI/20
    bar(i%2?gold:glow,.86*Math.cos(a),crown+.86*Math.sin(a),.03,.76,.016,.02,a)
  }
  part(glow,new T.CircleGeometry(.315,32,0,Math.PI),0,crown,.03)
  mount(frame)
  const fill=new T.PointLight(0xffdaa1,16,7)
  fill.position.set(.6,3.1,2.7)
  frame.add(fill)
  return angle=>{
    hinges[0].rotation.y=angle
    hinges[1].rotation.y=-angle
  }
}
