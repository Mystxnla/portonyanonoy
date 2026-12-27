import gsap from 'gsap'
import {PerspectiveCamera,Vector3} from 'three'

const {sin,cos,PI}=Math
const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const F=1300

// Each painting occupies a plane in the room. Use the same camera for the
// plane corners, tabletop vertices, tea stream and moving particles.
export function salon(host) {
  const canvas=host.querySelector('canvas')
  const c=canvas.getContext('2d',{alpha:true})
  const camera=new PerspectiveCamera(38,1,1,6000)
  const point=new Vector3()
  const pointer={x:0,y:0}
  let width,height,props,active=false,ready=false,destroyed=false
  let onScreen=false
  let px=0,py=0,progress=0
  const readPointer=e=>{
    if(e.pointerType!=='mouse')return
    pointer.x=e.clientX/window.innerWidth-.5
    pointer.y=e.clientY/window.innerHeight-.5
  }
  const size=()=>{
    const w=host.clientWidth,h=host.clientHeight
    if(!w||!h)return
    const scale=Math.min(devicePixelRatio,1.6,Math.sqrt(2500000/(w*h)))
    width=canvas.width=Math.round(w*scale)
    height=canvas.height=Math.round(h*scale)
    camera.aspect=width/height
    camera.fov=2*Math.atan(450/F)*180/PI
    camera.updateProjectionMatrix()
  }
  function screen(x,y,z){
    point.set(x-900,450-y,z).project(camera)
    return [(1+point.x)*width/2,(1-point.y)*height/2]
  }
  function plane(z){
    const [x,y]=screen(0,0,z)
    const k=height*F/(900*(camera.position.z-z))
    c.setTransform(k,0,0,k,x,y)
  }
  function stroke(path,color,w){
    c.strokeStyle=color
    c.lineWidth=w
    c.stroke(new Path2D(path))
  }
  function fill(path,color){
    c.fillStyle=color
    c.fill(new Path2D(path))
  }
  function oval(x,y,w,h,color){
    c.fillStyle=color
    c.beginPath()
    c.ellipse(x,y,w,h,0,0,PI*2)
    c.fill()
  }
  function desk(){
    // Perspective bands on the carved edge, with a central velvet runner.
    c.resetTransform()
    function panel(x1,x2,z1,z2,color){
      const p=new Path2D()
      for(const [x,z] of [[x1,z1],[x2,z1],[x2,z2],[x1,z2]]) p.lineTo(...screen(x,670,z))
      p.closePath()
      c.fillStyle=color
      c.fill(p)
    }
    panel(-1300,3100,25,900,'#260f1e')
    panel(-1300,3100,32,65,'#603951')
    panel(-1300,3100,65,750,'#312139')
    for(const z of [55,71,580,604,742])panel(-1300,3100,z,z+5,'#d09b63')
    panel(470,1310,65,748,'#492542')
    for(const x of [484,501,1279,1296])panel(x,x+3,65,746,'#d09855')
    c.strokeStyle='#c38455a8'
    c.lineWidth=Math.max(.65,height/1220)
    for(const radius of [132,141,170]){
      c.beginPath()
      for(let i=0;i<=128;i++){
        const a=2*PI*i/128
        c.lineTo(...screen(890+cos(a)*radius,670,405+sin(a)*radius))
      }
      c.stroke()
    }
    c.fillStyle='#d19a61aa'
    for(let j=0;j<16;j++){
      const ray=new Path2D()
      const angle=j*PI/8
      for(const [r,offset] of [[28,0],[69,-.052],[j%2?108:159,0],[69,.052]]){
        ray.lineTo(...screen(890+r*cos(angle+offset),670,405+r*sin(angle+offset)))
      }
      c.fill(ray)
    }
  }
  function pendants(t){
    plane(-330)
    for(const [x,y] of [[810,102],[877,171],[944,84]]){
      c.save()
      c.translate(x,-120)
      c.rotate(.038*sin(t*1.65+x/120))
      c.translate(0,120+y)
      stroke('M0 -500V0','#a37547',2)
      oval(0,-39,3,4,'#ffdfa1')
      fill('M0 -15L9 0 0 18 -9 0Z','#eabb69')
      stroke('M0 -30L16 0 0 33 -16 0Z','#f7ce7c',1.8)
      c.restore()
    }

  }
  function steam(t){
    plane(205)
    c.translate(-6,0)
    for(let i=0;i<3;i++){
      const a=(t*.38+i/3)%1
      const y=621-a*128,x=900+12*sin(t*1.4+a*4+i)
      c.globalAlpha=.42*sin(a*PI)
      stroke('M'+x+' '+y+'q-17 -20 1 -32t-6 -32','#ffeac8',2.6)
    }
    c.globalAlpha=1
  }
  function propsLayer(t){
    plane(205)
    c.translate(-6,0)
    oval(906,672,93,16,'#1c0a1daa')
    c.drawImage(props,844,260,424,315,804,579,197,146)
    plane(357)
    oval(362,698,183,26,'#140914a8')
    c.drawImage(props,0,0,834,724,164,395,375,326)
    plane(335)
    const breath=3*sin(t*2)
    oval(1398,695,204,28,'#140914bf')
    c.drawImage(props,1320,90,852,634,1202,426+breath,392,292-breath)
  }
  function draw(t){
    const narrow=clamp((1.6-camera.aspect)/1.1)
    px+=(pointer.x-px)*.07
    py+=(pointer.y-py)*.07
    const pan=progress-.5
    const focus=pan*120
    const truck=pan*(310-225*narrow)+px*168+9*sin(t*.48)
    const lift=py*66+sin(t*.36)*5
    const distance=F+73+132*narrow+115*pan-22*cos(2*PI*progress)+Math.max(0,camera.aspect-1.9)*540
    camera.position.set(focus+truck,lift,distance)
    // Keep the point of interest on the focal plane as foreground props sweep by.
    const zoom=height*F/900
    camera.setViewOffset(width,height,-truck*zoom/distance,lift*zoom/distance,width,height)
    camera.updateMatrixWorld()
    c.resetTransform()
    c.clearRect(0,0,width,height)
    pendants(t)
    plane(0)
    desk()
    propsLayer(t)
    steam(t)
    c.resetTransform()
    const vignette=c.createRadialGradient(width*.5,height*.47,height*.26,width*.5,height*.47,Math.hypot(width,height)*.54)
    vignette.addColorStop(0,'#11061900')
    vignette.addColorStop(1,'#10051599')
    c.fillStyle=vignette
    c.fillRect(0,0,width,height)
    for(let j=0;j<54;j++){
      const a=(j*.371+t*.036)%1
      const [x,y]=screen(900+850*sin(74*j)+24*sin(t*.7+j),780-a*800,570*sin(33*j))
      c.globalAlpha=.72*sin(a*PI)**2
      oval(x,y,height*.00135,height*.00135,'#ffdd93')
    }
    c.globalAlpha=1
  }
  function update(){
    if(ready&&active&&onScreen&&!destroyed){
      draw(gsap.ticker.time)
      canvas.style.opacity=1
      gsap.ticker.add(draw)
    }
    else gsap.ticker.remove(draw)
  }
  const preload=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)return
    preload.disconnect()
    Promise.all(['props.png'].map(async name=>{
      const img=new Image()
      img.src='/salon/'+name
      await img.decode()
      return img
    })).then(images=>{
      if(destroyed)return
      ;[props]=images
      ready=true
      update()
    }).catch(e=>console.warn('Salon assets unavailable',e))
  },{rootMargin:'150% 0px'})
  preload.observe(host)
  const watch=new IntersectionObserver(([entry])=>{
    onScreen=entry.isIntersecting
    update()
  })
  watch.observe(host)
  const resize=new ResizeObserver(size)
  resize.observe(host)
  size()
  window.addEventListener('pointermove',readPointer)
  return {
    seek(time){
      progress=smooth((time-1.38)/3.18)
      const visible=time>.72&&time<=6.5
      if(active!==visible){active=visible;update()}
    },
    dispose(){
      destroyed=true
      update()
      watch.disconnect()
      resize.disconnect()
      preload.disconnect()
      window.removeEventListener('pointermove',readPointer)
    }
  }
}
