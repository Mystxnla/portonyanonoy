import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { profile, marble, haloTexture, moonVertex, moonFragment } from './temple.js'
import { radius, table } from './cafe-pose.js'

const materials = new Map()
function finish(color) {
  if (typeof color !== 'string') return color
  if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({color, roughness:.73}))
  return materials.get(color)
}
function add(parent, geometry, color, x, y, z) {
  const mesh = new T.Mesh(geometry, finish(color))
  mesh.position.set(x,y,z)
  parent.add(mesh)
  return mesh
}
function box(parent, color, x,y,z, w,h,d) {
  return add(parent, new T.BoxGeometry(w,h,d), color, x,y,z)
}
function cylinder(parent, color, x,y,z, top,bottom,height, segments=32) {
  return add(parent, new T.CylinderGeometry(top,bottom,height,segments), color, x,y,z)
}
function ring(parent, color, y, r, size) {
  add(parent, new T.TorusGeometry(r,size,8,60),color,0,y,0).rotation.x = Math.PI / 2
}
function painted(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'),width,height)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshBasicMaterial({map})
}
function gradient(a,b,c) {
  return painted(16,256,(ctx,w,h)=>{
    const g = ctx.createLinearGradient(0,0,0,h)
    g.addColorStop(0,a)
    g.addColorStop(.45,b)
    g.addColorStop(1,c)
    ctx.fillStyle=g
    ctx.fillRect(0,0,w,h)
  })
}
function sign(title, color) {
  return painted(384,512,(ctx,w,h)=>{
    ctx.fillStyle=color
    ctx.fillRect(0,0,w,h)
    ctx.strokeStyle='#ffdda1'
    ctx.lineWidth=3
    ctx.strokeRect(14,14,w-28,h-28)
    ctx.fillStyle='#ffe2ad'
    ctx.font='italic bold 66px Georgia'
    ctx.textAlign='center'
    ctx.fillText(title,w/2,100)
    ctx.font='26px Georgia'
    for(const [i,line] of ['Miso   ·   24','Shoyu   ·   28','Katsu   ·   32','Gyoza   ·   18','Kopi   ·   16','Teh   ·   12'].entries()){
      ctx.fillText(line,w/2,165+54*i)
      ctx.fillRect(68,179+54*i,248,1)
    }
  })
}
function shadow(parent,x,y,z,w,d,opacity=.74) {
  const surface=painted(128,128,ctx=>{
    const radial=ctx.createRadialGradient(64,64,0,64,64,64)
    radial.addColorStop(0,'#160c1d')
    radial.addColorStop(.52,'#26101cc0')
    radial.addColorStop(1,'#25152b00')
    ctx.fillStyle=radial
    ctx.fillRect(0,0,128,128)
  })
  surface.transparent=true
  surface.opacity=opacity
  surface.depthWrite=false
  const mesh=add(parent,new T.PlaneGeometry(w,d),surface,x,y,z)
  mesh.rotation.x=-Math.PI/2
  return mesh
}

// Batch fixed architectural details by finish, retaining depth for every shot.
function batch(group) {
  const buckets=new Map()
  for(const mesh of [...group.children]){
    if(!mesh.isMesh || mesh.material.transparent)continue
    mesh.updateMatrix()
    const g=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry
    g.applyMatrix4(mesh.matrix)
    if(!buckets.has(mesh.material))buckets.set(mesh.material,[])
    buckets.get(mesh.material).push(g)
    group.remove(mesh)
  }
  for(const [material,parts] of buckets)add(group,mergeGeometries(parts),material,0,0,0)
}

function glowAt(set,texture,x,y,z,size,color,intensity) {
  const halo=new T.Sprite(new T.SpriteMaterial({
    map:texture, color, opacity:intensity, depthWrite:false,
    fog:false, blending:T.AdditiveBlending
  }))
  halo.position.set(x,y,z)
  halo.scale.setScalar(size)
  set.add(halo)
}
function street(set,{sky,lunar,halo}) {
  const midnight='#15223f', slate='#354769', steel='#566888'
  const windows=new T.MeshBasicMaterial({color:'#749cc8'})
  const skyMaterial=new T.MeshBasicMaterial({map:sky,fog:false})
  add(set,new T.PlaneGeometry(206,103),skyMaterial,-15,7,-55)
  const moon=new T.ShaderMaterial({vertexShader:moonVertex,fragmentShader:moonFragment,uniforms:{lunar:{value:lunar}}})
  const orb=add(set,new T.SphereGeometry(4.35,64,48),moon,-17.65,29.5,-41)
  orb.rotation.set(.04,-Math.PI/2,-.16)
  glowAt(set,halo,-17.65,29.5,-42,30,'#ebdfff',.81)
  for(const z of [-20,-31]){
    const y=z===-20?14:19
    box(set,slate,-14,y,z,128,1.46,8)
    for(const dy of [-.73,.72,2.1])box(set,steel,-14,y+dy,z+4,128,.19,.24)
    for(let i=-8;i<5;i++)box(set,midnight,i*4,y+1.75,z+4,.22,2,.23)
    for(let i=-3;i<3;i++)box(set,midnight,i*22,y/2,z,3,y,3)
  }
  for(let i=0;i<25;i++){
    box(set,slate,-15,4.66+i*.48,6-i*.93,8,.51,1)
    box(set,steel,-15,4.91+i*.48,6.45-i*.93,8,.045,.1)
    if(i%4===0)for(const x of [-18.8,-11.2])box(set,steel,x,6.45+i*.48,6-i*.93,.14,3.7,.14)
  }
  for(const x of [-18.8,-11.2])for(const y of [12.25,14.2])box(set,steel,x,y,-5.1,.21,.19,26.4).rotation.x=.477
  cylinder(set,'#243654',-28,11,0,8,8,13,48)
  for(const y of [6,7,16.5,18,18.6])cylinder(set,steel,-28,y,0,8.6,8.6,.48,48)
  const pane=gradient('#202345','#69537a','#e78a58')
  const bronze='#986f53'
  for(let i=0;i<11;i++){
    const a=i*.28-1.36
    const x=-28+8*Math.sin(a),z=8*Math.cos(a)
    box(set,i%3?midnight:pane,x,12,z,1.85,7.9,.18).rotation.y=a
    for(const y of [8.16,12.7,15.89])box(set,bronze,x+.12*Math.sin(a),y,z+.12*Math.cos(a),2,.085,.11).rotation.y=a
    cylinder(set,bronze,x,11.95,z+.13,.038,.038,7.95,8)
    const p=a+.14
    cylinder(set,slate,-28+8*Math.sin(p),12,8*Math.cos(p),.13,.22,8.5,12)
  }
  for(const y of [7.7,16.75,18.3])cylinder(set,bronze,-28,y,0,8.62,8.62,.12,48)
  for(const x of [-18.86,-11.2]){
    for(let i=0;i<4;i++){
      const y=6.27+i*2.88,z=6-i*5.58
      cylinder(set,bronze,x,y,z,.23,.29,.5)
      add(set,new T.SphereGeometry(.21,12,8),new T.MeshBasicMaterial({color:'#ffda94'}),x,y+.35,z)
      glowAt(set,halo,x,y+.36,z+.19,3.6,'#ffa465',.84)
    }
  }
  for(const x of [-20,17]){
    cylinder(set,midnight,x,15,7,.18,.32,22)
    box(set,steel,x,25,8,.44,.35,3.5)
    box(set,windows,x,24.8,9,.72,.24,2)
    glowAt(set,halo,x,24.6,9.7,9,'#adc9ff',.73)
  }
}

function shop(set,{wall,halo},studio) {
  const trim='#392432', tile='#633435', oak='#ad5830'
  const glow=new T.MeshBasicMaterial({color:'#ffce83'})
  const back=new T.MeshBasicMaterial({map:wall,color:0xaaa4b9})
  add(set,new T.PlaneGeometry(studio?52:42,studio?25:20),back,studio?0:2.6,18.8,-7.52)
  box(set,'#20213e',4,23,-12,28,39,5)
  const stone=marble()
  stone.color.set('#686484')
  const gilt=new T.MeshPhongMaterial({color:'#f1bc70',specular:'#ffe9c8',shininess:28})
  for(const x of [-9.5,16]){
    if(studio)continue
    add(set,profile([[1,4.4],[1,5],[.85,5.3],[.8,6.3],[.65,6.6],[.65,22],[.89,22.3],[1,23]],true),stone,x,0,8.9)
    for(const y of [5.25,6.26,6.54,21.68,22.24,22.68])cylinder(set,gilt,x,y,8.9,.93,.93,.095)
    for(const y of [5.6,22.58])glowAt(set,halo,x,y,9.35,6,'#ff9646',.25)
    box(set,trim,x,15,-1,1.15,23,18)
    box(set,oak,x,15,8,.52,22,.32)
  }
  box(set,trim,3.25,26,-1,27,1.8,21)
  box(set,'#192640',3.25,28,3,28,2.4,15)
  box(set,glow,3.25,25.1,8,25,.22,.31)
  for(let i=0;i<9;i++){
    const x=i*2.8-7.95
    box(set, i%3===2?'#87342d':'#71212a',x,24.1,8.15,2.73,2.65,.08)
    box(set,'#cc854a',x,22.98,8.2,2.72,.065,.03)
  }
  for(let i=0;i<7;i++){
    box(set,'#172337',-7+i*3.46,32,4,3.15,5,.32)
    box(set,'#486287',-7+i*3.46,32,4.2,2.8,4.6,.12)
  }
  const arch=new T.TorusGeometry(12.75,.58,12,72,Math.PI)
  const molding=add(set,arch,stone,3.25,22.9,9)
  molding.scale.y=.44
  for(const r of [12.15,12.45,13.24]){
    add(set,new T.TorusGeometry(r,.071,8,72,Math.PI),gilt,3.25,22.9,9.5).scale.y=.44
  }
  if(!studio){
    box(set,trim,3,11.8,-6,25,6.06,2)
    box(set,trim,3,14.9,-6,25,.09,2.12)
    box(set,gilt,3,14.86,-4.93,25,.06,.09)
  }
  const lamp=studio?gradient('#ff8736','#fffbb0','#ffac48'):gradient('#b64b31','#ffda94','#e37444')
  for(const x of [-6.12,10.9,13.15]){
    const z=x<0?-2.3:3, center=x<0?(studio?19.7:20.55):21.45
    glowAt(set,halo,x,center,z+1,6,'#ff9e52',.38)
    cylinder(set,trim,x,center+2.35,z,.046,.046,2.4)
    add(set,profile([[.54,-1.2],[.77,-.96],[.85,-.53],[.88,0],[.85,.53],[.77,.96],[.54,1.2]]),lamp,x,center,z)
    for(const y of [-1.22,1.22])cylinder(set,trim,x,center+y,z,.56,.56,.18)
    for(let i=0;i<8;i++){
      const y=(i-3.5)*.26
      const r=.902-.12*y*y
      add(set,new T.TorusGeometry(r,.013,6,48),tile,x,center+y,z).rotation.x=Math.PI/2
    }
  }
  box(set,trim,3,9.52,4.6,25,10,3.82)
  for(let i=0;i<48;i++)box(set,tile,-9+i*.51,9.55,6.55,.33,9.77,.24)
  box(set,'#462232',3,table-.38,4.13,26,.72,5.1)
  box(set,glow,3,table-.57,6.64,25.8,.06,.06)
  const grain=painted(2048,512,(ctx,w,h)=>{
    const g=ctx.createLinearGradient(0,0,0,h)
    g.addColorStop(0,'#412335')
    g.addColorStop(.45,'#905037')
    g.addColorStop(1,'#412331')
    ctx.fillStyle=g
    ctx.fillRect(0,0,w,h)
    for(let i=0;i<420;i++){
      ctx.fillStyle=i%2?'#fed49915':'#2409141f'
      ctx.fillRect((i*151%2300)-260,i*47%512,120+225*Math.cos(i),1)
    }
    for(const x of [265,950,1320]){
      const shine=ctx.createLinearGradient(x-180,0,x+180,0)
      shine.addColorStop(0,'#ffbc7000')
      shine.addColorStop(.52,'#ffba6f48')
      shine.addColorStop(1,'#ffaf5300')
      ctx.fillStyle=shine
      ctx.fillRect(x-180,0,360,h)
    }
    for(let y=127;y<h;y+=128){
      ctx.fillStyle='#2e132177'
      ctx.fillRect(0,y,w,2)
    }
  })
  if(studio)grain.color.setRGB(1.42,1.28,1.24)
  add(set,new T.PlaneGeometry(26,5.1),grain,3,table,4.13).rotation.x=-Math.PI/2
  for(const x of [-6.5,0,6.5,12.5]){
    cylinder(set,trim,x,10.65,0,1.96,1.75,.65)
    for(const dx of [-1,1])for(const dz of [-1,1])cylinder(set,trim,x+dx,7.54,dz,.105,.16,6.2)
    shadow(set,x,4.42,0,6,5)
  }
  const menu=sign('Iris','#24182a')
  for(const x of [-8.1,11.6]){
    box(set,trim,x,16.68,3.05,2.38,3.64,.17).rotation.x=-.18
    add(set,new T.PlaneGeometry(2.18,3.37),menu,x,16.68,3.16).rotation.x=-.18
    cylinder(set,'#80382c',x-1.72,15.56,3.72,.48,.39,1.36)
    for(let i=0;i<9;i++)cylinder(set,'#dfa760',x-1.92+i*.05,16.33,3.72,.04,.04,2.52,8).rotation.z=(4-i)*.06
    shadow(set,x,table+.012,3.2,4,1.8)
  }
  for(const x of [-6.75, 5.7, 11.9]) {
    cylinder(set,'#802f29',x,10.22,9.4,1.55,1.59,.48)
    cylinder(set,'#ad7953',x,9.91,9.4,1.53,1.5,.16)
    for(const dx of [-1,1])for(const dz of [-1,1]){
      cylinder(set,'#584556',x+dx,7.1,9.4+dz,.105,.14,5.52)
    }
    shadow(set,x,4.42,9.4,5,4)
  }
  const amber=new T.PointLight('#ff823b',34,19,1.85)
  amber.position.set(3,20,4)
  set.add(amber)
  for(const x of [-8.35,15]){
    box(set,gilt,x,9.51,6.75,.074,9.88,.12)
  }
  for(const y of [5.1,13.62,14.06]){
    box(set,gilt,3.28,y,6.75,23.5,.065,.085)
  }
  for(const x of [-4.3,3.28,10.86]){
    for(const r of [1.72,1.91]){
      add(set,new T.TorusGeometry(r,.034,6,64),gilt,x,9.3,6.76)
    }
    for(let i=-1;i<=1;i++){
      const petal=add(set,new T.TorusGeometry(.88,.052,6,32),gilt,x+i*.54,9.53-.38*Math.abs(i),6.8)
      petal.scale.x=.34
      petal.rotation.z=-i*.76
    }
  }
  const board=box(set,trim,-9,8,11,4.45,7,.35)
  board.rotation.x=-.19
  add(set,new T.PlaneGeometry(4,5.3),menu,-9,8.65,11.13).rotation.x=-.19
  box(set,trim,-9,8,9.63,4.35,7,.26).rotation.x=.19
  shadow(set,-9,4.43,10,8,5)
}

function dishes(set,cup,sticks,bite) {
  const ivory='#fff2d6', gold='#d79949', red='#ab2422'
  const glaze=new T.MeshStandardMaterial({color:'#214056',roughness:.29,metalness:.13})
  const lathe=(parent,material,points)=>add(parent,new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),64),material,0,0,0)
  lathe(cup,glaze,[[0,-1.06],[.38,-1.06],[.48,-.96],[.56,-.52],[radius,0],[.518,0],[.48,-.7],[0,-.87]])
  ring(cup,gold,0,radius,.024)
  ring(cup,gold,-.91,.468,.02)
  ring(cup,gold,-.086,.566,.009)
  const handle=new T.CubicBezierCurve3(new T.Vector3(.54,-.14,0),new T.Vector3(1.32,-.05,0),new T.Vector3(1.28,-.88,0),new T.Vector3(.465,-.80,0))
  add(cup,new T.TubeGeometry(handle,32,.074,12),glaze,0,0,0)
  const coffee=cylinder(cup,'#381612',0,-.142,0,.514,.51,.03,64)
  const saucer=cylinder(set,glaze,2.38,table+.018,3.84,.92,.78,.036)
  shadow(set,saucer.position.x,table+.01,3.84,2.84,2.3)
  add(set,new T.TorusGeometry(.89,.017,8,64),gold,2.38,table+.038,3.84).rotation.x=Math.PI/2
  const bowl=new T.Group()
  set.add(bowl)
  bowl.position.set(-1.97,table,3.76)
  lathe(bowl,red,[[0,0],[.56,0],[.64,.15],[1.02,.69],[1.12,1],[1.06,1],[.9,.7],[0,.15]])
  ring(bowl,gold,.98,1.1,.034)
  ring(bowl,gold,.88,1.077,.012)
  cylinder(bowl,'#9a401e',0,.835,0,1.025,1,.05)
  for(let i=0;i<13;i++){
    const x=.62*Math.sin(i*5),z=.56*Math.cos(i*4)
    add(bowl,new T.TorusGeometry(.216,.032,6,20),'#ffca72',x,.886,z).rotation.x=1.35
    cylinder(bowl,'#6d883c',x,.927,z,.074,.064,.12,8)
  }
  cylinder(bowl,'#fff3d6',.34,.947,.28,.35,.35,.09)
  cylinder(bowl,'#f49418',.34,1,.28,.19,.18,.04)
  shadow(set,-1.97,table+.008,3.76,3.5,2.9)
  for(const sign of [-1,1]){
    cylinder(sticks,'#c57739',sign*.105,1.33,0,.046,.024,2.66,12).rotation.z=-sign*.047
    box(set,'#402734',sign*.6,table+.063,4.26,1.2,.096,1.93)
    const page=box(set,ivory,sign*.57,table+.133,4.22,1.14,.075,1.83)
    page.rotation.z=sign*.064
    for(let i=0;i<12;i++)box(set,'#826960',sign*.57,table+.173,3.58+i*.11,i%4?.8:.57,.006,.019).rotation.z=sign*.064
  }
  add(bite,new T.SphereGeometry(.12,12,8),'#e8af56',0,0,0)
  sticks.add(bite)
  return coffee
}
export async function buildSet(scene,studio=false) {
  const loader=new T.TextureLoader()
  const [wall,sky,lunar]=await Promise.all(['iris-nocturne','iris-rooftops','moon'].map(name=>loader.loadAsync('/salon/'+name+'.webp')))
  wall.colorSpace=sky.colorSpace=T.SRGBColorSpace
  const textures={wall,sky,lunar,halo:haloTexture()}
  const set=new T.Group(),cup=new T.Group(),sticks=new T.Group(),bite=new T.Group()
  scene.add(set,cup,sticks)
  street(set,textures)
  shop(set,textures,studio)
  const coffee=dishes(set,cup,sticks,bite)
  const steam=rainDetails(set)
  batch(set)
  const wristShadow=shadow(scene,1.3,table+.24,3.6,2.1,1,.6)
  const shade=shadow(scene,0,table+.045,0,1.68,1.42)
  return {cup,sticks,bite,update(wrist,seconds){
    steam(seconds)
    coffee.quaternion.copy(cup.quaternion).invert()
    coffee.position.y=-.142+cup.rotation.x*.17
    wristShadow.position.x=wrist.x-.54
    wristShadow.position.z=wrist.z+.7
    wristShadow.material.opacity=.48*Math.max(0, 1-(wrist.y-table-.45)*1.65)
    shade.position.x=cup.position.x
    shade.position.z=cup.position.z
    shade.material.opacity=.8*Math.max(0,1-(cup.position.y-table-1.09)*.74)
  }}
}

function rainDetails(set){
  const navy=new T.MeshStandardMaterial({color:'#163a51',roughness:.26,metalness:.15})
  const sphere=(point,r,color)=>{
    const ball=add(set,new T.SphereGeometry(r,12,8),color,...point)
    return ball
  }
  const twig=(pts,r)=>add(set,new T.TubeGeometry(new T.CatmullRomCurve3(pts),10,r,6),'#683827',0,0,0)
  const V=T.Vector3
  sphere([5.91,15.67,3.14],.64,navy).scale.y=1.33
  cylinder(set,navy,5.91,16.46,3.14,.236,.36,.62)
  add(set,new T.TorusGeometry(.24,.029,8,40),'#dba356',5.91,16.77,3.14).rotation.x=Math.PI/2
  shadow(set,5.91,table+.015,3.14,2.36,1.9)
  const bloom=(p,r,i)=>{
    for(let j=0;j<5;j++){
      const a=j*2*Math.PI/5
      sphere([p.x+r*.59*Math.cos(a),p.y+r*.59*Math.sin(a),p.z],r*.54,
        ['#ff8896','#f55869','#ffb6a2'][i%3]).scale.z=.48
    }
    sphere([p.x,p.y,p.z+.04],r*.28,'#ffcf65')
  }
  const ends=[[4.02,18.41,3.2],[5.36,19.6,3.32],[6.66,18.96,3.11],[4.58,17.43,3.46]]
  ends.forEach((xyz,i)=>{
    const base=new V(5.91,16.55,3.14),end=new V(...xyz)
    const mid=base.clone().lerp(end,.48).add(new V(.19,.18,0))
    twig([base,mid,end],.026)
    for(let j=0;j<4;j++){
      const p=mid.clone().lerp(end,j*.29)
      const tip=p.clone().add(new V(.33*Math.sin(i*31+j*4),.25,.11))
      twig([p,tip],.014)
      bloom(tip,.128+.034*Math.sin(j+2*i),i+j)
      bloom(p,.075,i+j+1)
    }
  })
  for(let i=0;i<7;i++)sphere([4.52+.94*Math.sin(i*8),14.876,4.54+Math.cos(i*5)],.095,'#ff8e92').scale.set(1,.17,.55)
  for(let i=0;i<3;i++)box(set,'#243a28',-2.44+i*.32,15.84,3.22,.302,.51,.032).rotation.z=.26-i*.23
  for(let i=0;i<19;i++)sphere([.6+4.9*Math.sin(i*7),17.98+Math.sin(i*23),-7.31],.046,
    i%4?'#ffc378':'#91bcff')
  const haze=painted(96,256,(ctx,w,h)=>{
    for(let y=0;y<h;y++){
      const x=w*(.5+.19*Math.sin(y*.035))
      const g=ctx.createLinearGradient(x-22,0,x+22,0)
      g.addColorStop(0,'#ffe9d100');g.addColorStop(.5,'#fff1e6');g.addColorStop(1,'#ffe9d100')
      ctx.fillStyle=g;ctx.globalAlpha=.11*Math.sin(y*Math.PI/h);ctx.fillRect(0,y,w,1)
    }
  })
  haze.transparent=true;haze.depthWrite=false
  const mist=[0,1,2].map(i=>add(set,new T.PlaneGeometry(.66,1.52),haze,-2.24+.29*i,16.52,3.71))
  return seconds=>mist.forEach((o,i)=>{
    o.rotation.z=.14*Math.sin(seconds*1.8+i*2)
    o.scale.y=.92+.12*Math.sin(seconds*2.1+i)
  })
}
