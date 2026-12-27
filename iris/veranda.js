import gsap from 'gsap'

const clamp=x=>Math.max(0,Math.min(1,x))
const {sin,cos,PI}=Math
export function veranda(){
  const host=document.querySelector('.teashop')
  const canvas=host.querySelector('canvas')
  const c=canvas.getContext('2d')
  const leaf=new Path2D('M0 6L-9 7L-6 3L-15 -2L-6 -3L-9 -11L-2 -7L0 -17L4 -7L10 -12L7 -3L16 -4L7 3L12 6L2 6L0 13Z')
  function shape(path,fill){
    c.fillStyle=fill
    c.fill(new Path2D(path))
  }
  function line(path,color,width){
    c.strokeStyle=color
    c.lineWidth=width
    c.stroke(new Path2D(path))
  }
  function eyelid(x,y,w,h,angle,b){
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    c.scale(w,h)
    const lid='M-1 -.41Q0 '+(-.93+2.43*b)+' 1 -.12'
    shape(lid+'L.86 -.8L-.7 -.94Z','#bb7969')
    line(lid,'#442135',.27)
    line(lid+'l-.12 .17','#33172a',.16)
    c.restore()
  }
  function reading(t){
    const blink=Math.max(...[1.2,4.3,4.64,8.7].map(a=>clamp(1-Math.abs(t%11-a)/.135)))
    if(blink>0){
      eyelid(776,326,10.9,8,.2,blink)
      eyelid(814,334,8,6,-.13,blink)
    }
    // The paper curls around the book spine. Project the lifted edge toward the reader.
    const u=(t+2)%7
    if(u<1.95){
      const a=PI*(.5-.5*cos(PI*u/1.95))
      const lift=sin(a), wide=cos(a)
      const x=873+61*wide-9*lift, y=428-73*lift
      const k=x-27, l=y+43-10*lift
      const paper=new Path2D()
      paper.moveTo(873,441)
      paper.quadraticCurveTo(873+30*wide,405-38*lift,x,y)
      paper.quadraticCurveTo(x-11+10*lift,y+20,k,l)
      paper.quadraticCurveTo(854+30*wide,447-37*lift,851,478)
      paper.closePath()
      c.save()
      c.globalAlpha=clamp(Math.min(u,1.95-u)*6)
      const shade=c.createLinearGradient(858,445,x,y)
      shade.addColorStop(0,'#c38759')
      shade.addColorStop(.54,'#ffe2a8')
      shade.addColorStop(1,'#fff6cf')
      c.fillStyle=shade
      c.fill(paper)
      c.strokeStyle='#ffdf9b'
      c.lineWidth=1.1
      c.stroke(paper)
      c.restore()
    }
  }
  let depth,closed=false
  const passage=document.querySelector('.passage')
  const portal=document.querySelector('.portal')
  let scroll=0
  function measure(){
    const h=portal.offsetHeight
    scroll=clamp(((h-passage.getBoundingClientRect().bottom)/(h*2.85)+1-.22)/.42)
  }
  const prepare=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)return
    prepare.disconnect()
    import('./depth.js').then(m=>m.buildDepth(host.querySelector('.veranda'))).then(scene=>{
      if(closed)scene.dispose()
      else depth=scene
    }).catch(err=>console.warn('Using illustrated fallback',err))
  },{rootMargin:'100% 0px'})
  prepare.observe(host)
  function draw(t){
    measure()
    depth?.render(t,scroll)
    c.clearRect(0,0,1672,941)
    c.save()
    depth?.project(c,1200)
    reading(t)
    c.restore()
    c.save()
    c.globalCompositeOperation='lighter'
    c.save()
    depth?.project(c,1220)
    for(let j=0;j<30;j++){
      const a=(t*.39+j/30)%1
      const x=1034+sin(a*10-t*2)*16*a
      const g=c.createRadialGradient(x,567-a*104,0,x,567-a*104,5+a*18)
      g.addColorStop(0,'rgba(255,230,200,'+(.095*sin(a*PI))+')')
      g.addColorStop(1,'rgba(255,230,200,0)')
      c.fillStyle=g
      c.fillRect(x-25,542-a*104,50,50)
    }
    c.restore()
    c.save()
    depth?.project(c,3400)
    for(let i=0;i<85;i++){
      const y=512+(i*23.7)%94,x=1417+sin(i*66)*(14+(y-510)*.82)+sin(t*2+i)*10
      c.fillStyle='rgba(255,188,94,'+(.23+.21*sin(i+t*3))+')'
      c.fillRect(x,y,3+10*(1+sin(i+2*t)),1.3)
    }
    c.restore()
    for(let i=0;i<55;i++){
      c.fillStyle='rgba(255,214,146,'+(.35+.34*sin(i+t))+')'
      c.beginPath()
      c.arc((i*143.2+sin(t*.61+i)*25+1672)%1672,790-(i*97+t*12)%630,1+i%3*.55,0,PI*2)
      c.fill()
    }
    c.restore()
    for(let j=0;j<12;j++){
      const u=(t/(10+j%5)+j*.391)%1
      const x=1170+475*sin(j*8)-u*420+85*sin(10*u+j)
      c.save()
      depth?.project(c,790+j*69)
      c.translate(x,810*u-24+17*sin(16*u+j))
      c.rotate(j+u*6+sin(13*u))
      const size=.36+(j%4)*.24
      c.scale(size,size*cos(u*16+j))
      c.globalAlpha=.9*clamp((1-u)*6)
      c.fillStyle=['#b54429','#f39438','#ec6122','#9f3025'][j%4]
      c.fill(leaf)
      c.restore()
    }
  }
  let active=false
  const watch=new IntersectionObserver(([entry])=>{
    if(entry.isIntersecting===active)return
    active=entry.isIntersecting
    if(active)gsap.ticker.add(draw)
    else gsap.ticker.remove(draw)
  })
  watch.observe(host)
  return ()=>{closed=true;prepare.disconnect();depth?.dispose();watch.disconnect();gsap.ticker.remove(draw)}
}
