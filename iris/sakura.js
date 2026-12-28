import * as T from 'three'
import {createTemple} from './temple.js'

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
  const tree=new T.Group()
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
      for(let i=0;i<10;i++){
        dummy.position.copy(end).add(new T.Vector3(rand()-.5,rand()-.5,rand()-.5).multiplyScalar(.65))
        dummy.rotation.set(rand()-.5,rand()-.5,rand()*6)
        dummy.scale.setScalar(.16+rand()*.44)
        dummy.updateMatrix()
        flowers.push([dummy.matrix.clone(),new T.Color().setHSL(.92+rand()*.06,.48,.46+rand()*.45)])
      }
    }
  }
  // Anchor the flowering boughs inside alternating columns.
  for(const [side,z] of [[1,10],[-1,4],[1,-2],[-1,-8],[1,-14]]){
    for(let i=0;i<5;i++){
      const angle=.15+rand()*.88
      twig(new T.Vector3(side*4.4,4.05+i*.46,z),
        side>0?Math.PI-angle:angle,.64+rand()*.41,.043,3)
    }
  }
  const branches=new T.InstancedMesh(new T.CylinderGeometry(.68,1,1,8),new T.MeshStandardMaterial({color:0x492339}),wood.length)
  wood.forEach((m,i)=>branches.setMatrixAt(i,m))
  const blossoms=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshLambertMaterial({map:spray(),alphaTest:.36,side:T.DoubleSide,emissive:0x55233b}),flowers.length)
  flowers.forEach(([m,color],i)=>{
    blossoms.setMatrixAt(i,m)
    blossoms.setColorAt(i,color)
  })
  tree.add(branches,blossoms)
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const temple=createTemple(frame,tree)
  if(!temple)return
  let active=false
  frame.redraw=()=>{
    temple.seek(reduce.matches ? .32 : frame.journeyTime)
    temple.setVisible(active,reduce.matches)
  }
  new IntersectionObserver(([entry])=>{
    active=entry.isIntersecting
    frame.redraw()
  }).observe(frame)
  reduce.addEventListener('change',frame.redraw)
}
