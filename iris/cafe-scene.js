import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createPose, cupRest, radius } from './cafe-pose.js'
import { lightCharacter } from './cafe-ink.js'
import { buildSet } from './cafe-set.js'

// Position, target, vertical field of view. All shots share the same set.
const shots = [
  [0, -11,16.2,53, -6,14.95,0, 39],
  [.36, -9,19.4,15, -1.8,17.6,1.5, 37],
  [.61, 0,19.5,14, -.72,17.6,1.2, 46],
  [.84, 7.35,18.56,10.6, 1.6,16.78,2.56, 38],
  [1, 5.6,19.65,8.25, 2.45,15.39,3.78, 25]
]
function view(progress) {
  const i = shots.findIndex(row => row[0] >= progress)
  if (i < 1) return shots[0]
  const a=shots[i-1], b=shots[i]
  const t=T.MathUtils.smoothstep(progress,a[0],b[0])
  return a.map((n,j)=>T.MathUtils.lerp(n,b[j],t))
}

function cupTarget(camera, height){
  const center=cupRest.clone().add(new T.Vector3(0,-.47,0))
  const distance=-center.clone().applyMatrix4(camera.matrixWorldInverse).z
  const diameter=radius*height/(distance*Math.tan(T.MathUtils.degToRad(camera.fov/2)))
  const {x,y}=center.project(camera)
  return {x,y,diameter}
}

// The portable render contains the street-to-counter camera track, then
// the reaction at the reading angle. Only the local preview needs a rig.
export async function renderedCafe(canvas,video) {
  const camera=new T.PerspectiveCamera(40,1.6,.15,170)
  canvas.hidden=true
  video.hidden=false
  video.muted=true
  video.src='/salon/iris-counter.mp4'
  await new Promise((resolve,reject)=>{
    video.onloadeddata=resolve
    video.onerror=reject
    video.load()
  })
  // Frame numbers within the 60 Hz offline render. During a shot the
  // browser's media clock presents the frames and the scroll track is paused.
  const shots=[
    {at:0,start:1424,length:800},
    {at:.36,start:624,length:800},
    {at:.61,start:2224,length:400}
  ]
  let desired=0,clip=null,started=0,blocked=false
  function seek(){
    if(!video.seeking && Math.abs(video.currentTime-desired)>.008)video.currentTime=desired
  }
  video.onseeked=()=>{if(video.paused)seek()}
  function present({time,seconds,progress,focus,busy,play}){
    const path=T.MathUtils.lerp(progress,.36,focus)
    const frame=Math.round(path*239)
    const idle=!busy && shots.find(shot=>Math.abs(progress-shot.at)<.012)
    const reaction=busy && focus>=.999
    const next=idle || (reaction ? 'sip' : null)
    const changed=next!==clip
    if(changed){
      clip=next
      started=seconds
    }
    if(reaction)desired=4+Math.min(time,383/60)
    else if(idle)desired=(idle.start+((seconds-started)*60)%idle.length)/60
    else desired=frame/60

    if(!play || !clip || blocked){
      if(!video.paused)video.pause()
      seek()
    }else{
      if(changed || Math.abs(video.currentTime-desired)>.1)seek()
      if(video.paused)video.play().catch(error=>{
        if(error.name!=='AbortError')blocked=true
      })
    }
    return idle ? idle.at : frame/239
  }
  let aspect,scale,height
  function resize(){
    const frame=video.parentElement
    aspect=frame.clientWidth/frame.clientHeight
    scale=Math.min(1.44,Math.max(1,.9/aspect))
    height=frame.clientHeight*Math.min(1,aspect/1.6)*scale
    video.style.transform='scale('+scale+')'
  }
  resize()
  const draw=state=>{
    const [,x,y,z,tx,ty,tz,fov]=view(present(state))
    camera.position.set(x,y,z)
    camera.lookAt(tx,ty,tz)
    camera.fov=fov
    camera.updateMatrixWorld()
    camera.updateProjectionMatrix()
    const point=cupTarget(camera,height)
    point.x*=Math.min(1,1.6/aspect)*scale
    point.y*=Math.min(1,aspect/1.6)*scale
    return point
  }
  return {draw,resize,baked:true,pause:()=>video.pause()}
}

// Blender Rain was sampled every two frames at 60 Hz. Keep the baked
// prop transforms and fingers on the same clock, including during pause.
function rainPose(model,props){
  const tracks=model.userData.rain
  if(!tracks)return null
  const rotations=[],positions=[],faces=new Set()
  const reset=[]
  const objects={Porcelain:props.cup,Chopsticks:props.sticks,
    Chopstick:props.sticks.children[0],'Chopstick.001':props.sticks.children[1]}
  model.traverse(o=>{
    if(o.isBone && tracks[o.name]){
      rotations.push([o.quaternion,tracks[o.name]])
      reset.push([o.quaternion,o.quaternion.clone()])
    }
    if(o.morphTargetInfluences)faces.add(o.morphTargetInfluences)
  })
  for(const [name,obj] of Object.entries(objects)){
    reset.push([obj.position,obj.position.clone()],[obj.quaternion,obj.quaternion.clone()])
    rotations.push([obj.quaternion,tracks[name+'.q']])
    positions.push([obj.position,tracks[name+'.p']])
  }
  const a=new T.Quaternion(), b=new T.Quaternion(), v=new T.Vector3(), w=new T.Vector3()
  function apply(frame,weight){
    if(!weight)return
    const i=Math.min(591,Math.floor(frame)), t=frame-i
    for(const [target,data] of rotations){
      a.fromArray(data,i*4).slerp(b.fromArray(data,i*4+4),t)
      target.slerp(a,weight)
    }
    for(const [target,data] of positions){
      v.fromArray(data,i*3).lerp(w.fromArray(data,i*3+3),t)
      target.lerp(v,weight)
    }
    for(const face of faces)for(let k=0;k<8;k++){
      const j=i*8+k
      face[k]=T.MathUtils.lerp(face[k],T.MathUtils.lerp(tracks.face[j],tracks.face[j+8],t),weight)
    }
  }
  return (time,seconds,meal,pose)=>{
    for(const [target,rest] of reset)target.copy(rest)
    if(meal>0)pose(time,seconds,meal)
    else props.bite.visible=false
    const sip=T.MathUtils.smootherstep(time,0,.71)-T.MathUtils.smootherstep(time,5.63,6.4)
    apply(seconds*30%400,1-meal)
    apply(400+time*30,sip)
    if(sip>.5)props.bite.visible=false
  }
}

export async function createCafe(canvas,studio=false) {
  if(!['localhost','127.0.0.1','[::1]'].includes(location.hostname))throw new Error('Use rendered cafe')
  const {scene:model}=await new GLTFLoader().loadAsync('/__cafe/model.glb')
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'})
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(40,1,.15,170)
  scene.background=new T.Color('#192d53')
  scene.fog=new T.FogExp2('#292a56',.0085)
  model.name='Evelyn'
  const light=lightCharacter(model,studio)
  const key=new T.PointLight('#ffcf99',125,32,1.7)
  key.position.set(-4,23,6)
  const rim=new T.DirectionalLight('#a5caff',1.2)

  const fill=new T.HemisphereLight('#ffe5ef','#d5b9e1',1.12)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  rim.castShadow=true
  rim.position.set(5,26,-4)
  rim.target.position.set(0,16,3)
  Object.assign(rim.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:1,far:24})
  rim.shadow.mapSize.set(1024,1024)
  rim.shadow.normalBias=.018
  rim.shadow.radius=3
  scene.add(model,key,rim,fill,rim.target)
  const props=await buildSet(scene,studio)
  if(studio){
    rim.intensity=3.1
    const softbox=new T.PointLight('#ffdfbe',85,20,1.8)
    softbox.position.set(-2,20,10)
    scene.add(softbox)
  }
  scene.traverse(obj=>{
    if(obj.material?.isMeshStandardMaterial) obj.receiveShadow=true
  })
  for(const prop of [props.cup,props.sticks]) prop.traverse(obj=>{
    if(obj.isMesh)obj.castShadow=true
  })
  const pavement=wetStreet(scene)
  const pose=createPose(model,props.cup,props.sticks,props.bite)
  const rain=rainPose(model,props)
  const wrist=model.getObjectByName('左手首')
  function resize(){
    const w=canvas.clientWidth, h=canvas.clientHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.65,1600/w,1200/h))
    renderer.setSize(w,h,false)
    camera.aspect=w/h
  }
  resize()

  function draw({time,seconds,progress,lit,focus}) {
    const meal = T.MathUtils.smootherstep(progress,.38,.59) - T.MathUtils.smootherstep(progress,.62,.81)
    if(rain)rain(time,seconds,meal,pose)
    else pose(time,seconds,meal)
    props.update(wrist.getWorldPosition(new T.Vector3()),seconds)
    light(lit)
    key.intensity=lit?125:27
    fill.intensity=lit?1.12:.64
    const close=studio?[.36,-2.6,19.45,17.7,0,17.96,1.4,28]:[.36,-4.6,19.45,17.7,0,17.88,1.4,30]
    const current=view(progress)
    const blend=T.MathUtils.smoothstep(progress,.06,.36)-T.MathUtils.smoothstep(progress,.36,.61)
    const old=view(.36)
    for(let i=1;i<8;i++)current[i]+=(close[i]-old[i])*blend
    const [,x,y,z,tx,ty,tz,fov]=current.map((v,i)=>T.MathUtils.lerp(v,close[i],focus))
    const portrait=T.MathUtils.clamp(1.4-camera.aspect,0,1)
    const atTable=T.MathUtils.lerp(blend,1,focus)
    const narrow=T.MathUtils.clamp((.82-camera.aspect)*3,0,1)*atTable
    camera.position.set(x,y,z)
    camera.lookAt(tx + portrait * Math.min(Math.max(-tx * 1.55,0),5.5)+.24*narrow,ty,tz)
    camera.fov=fov*(1+portrait*.56) + 2*focus + 10*narrow + 2*atTable
    camera.updateProjectionMatrix()
    renderer.shadowMap.autoUpdate=false
    renderer.shadowMap.needsUpdate=true
    pavement(renderer,camera,seconds)
    renderer.render(scene,camera)
    return cupTarget(camera,canvas.clientHeight)
  }
  return {draw, resize,dispose(){
    renderer.dispose()
    renderer.forceContextLoss()
  }}
}

// Reflect the street only while it can enter the frame. Cache the reflection
// when the camera is still, then animate just the tiny ripples on the stones.
function wetStreet(scene){
  const target=new T.WebGLRenderTarget(480,300)
  const mirror=new T.PerspectiveCamera()
  const previous=new T.Matrix4()
  const uniforms={
    reflection:{value:target.texture},clock:{value:0},resolution:{value:new T.Vector2()}
  }
  const surface=new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      varying vec2 street;
      void main(){
        street=(modelMatrix*vec4(position,1.)).xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 street;
      uniform sampler2D reflection;
      uniform vec2 resolution;
      uniform float clock;
      float hash(vec2 p){return fract(sin(dot(p,vec2(21.12,45.71)))*761.2);}
      void main(){
        vec2 st=street/vec2(5.1,2.95);
        st.x+=.5*floor(st.y);
        vec2 edge=min(fract(st),1.-fract(st));
        float grout=smoothstep(.0,.016,min(edge.x,edge.y));
        float grain=hash(floor(st*vec2(88.,240.)));
        float distortion=sin(st.y*144.+clock*2.4+sin(st.x*18.))+.6*grain;
        vec2 uv=gl_FragCoord.xy/resolution;
        uv.y=1.-uv.y;
        uv+=vec2(grain-.5,distortion)*vec2(.004,.016);
        vec3 light=texture2D(reflection,clamp(uv,0.,1.)).rgb;
        float water=.29+.18*sin(st.x*3.+st.y+sin(st.y*6.));
        vec3 base=vec3(.032,.045,.095)*(.72+.24*hash(floor(st))+.1*grain);
        gl_FragColor=vec4((base+light*water)*(.48+.52*grout),1.);
        #include <colorspace_fragment>
      }`
  })
  const road=new T.Mesh(new T.PlaneGeometry(210,160),surface)
  road.position.y=4.4
  road.rotation.x=-Math.PI/2
  scene.add(road)
  return (renderer,camera,seconds)=>{
    uniforms.clock.value=seconds
    if(camera.position.z<19)return
    camera.updateMatrixWorld()
    const view=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    if(previous.equals(view))return
    previous.copy(view)
    renderer.getDrawingBufferSize(uniforms.resolution.value)
    mirror.copy(camera)
    mirror.position.y=8.8-camera.position.y
    const direction=camera.getWorldDirection(new T.Vector3())
    direction.y*=-1
    mirror.lookAt(direction.add(mirror.position))
    road.visible=false
    renderer.setRenderTarget(target)
    renderer.render(scene,mirror)
    renderer.setRenderTarget(null)
    road.visible=true
  }
}
