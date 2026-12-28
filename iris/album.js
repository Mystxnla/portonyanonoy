import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

// One unit of travel equals one height of the sticky scene.
const opening=2.14
export function projectPosition(article){
  const frame=article.closest('.overture')
  const pages=[...frame.querySelectorAll('article')]
  return scrollY+frame.parentElement.getBoundingClientRect().top+
    (opening+pages.indexOf(article)+.36)*frame.offsetHeight
}

function revealStudy(work){
  const entrance=gsap.timeline({defaults:{ease:'power2.inOut'},scrollTrigger:{
    trigger:work,start:'top 29%',toggleActions:'play none none reset'
  }})
  entrance.fromTo('.clasp',{rotation:-30,scale:.75},{rotation:0,scale:1,duration:.52},0)
    .to('.clasp',{scale:.5,autoAlpha:0,duration:.46},.45)
    .to('.wing',{xPercent:i=>i?103:-103,duration:1.33},.61)
    .set('.threshold',{autoAlpha:0},1.96)
    .fromTo('.room-caption',{y:28,autoAlpha:0},{y:0,autoAlpha:1,duration:.8,ease:'power2.out'},1.32)
  return entrance.timeScale(1.6)
}

export function workSequence(){
  const work=document.querySelector('#work')
  const frame=work.querySelector('.overture')
  const album=work.querySelector('.album')
  const cover=album.querySelector('.cover')
  const back=album.querySelector('.back-cover')
  const portrait=matchMedia('(max-aspect-ratio:1/1)')
  const pages=[...album.querySelectorAll('article')].map(el=>({
    el,left:el.querySelector('.copy'),right:el.querySelector('.print')
  }))
  const last=pages.length-1
  const closing=opening+pages.length
  const run=closing+1.86
  work.style.setProperty('--run',(run+1)*100+'svh')
  const cursor={page:-1}
  const cue=frame.querySelector('.page-cue')
  let target=-1,flip

  function face(node,show,level,angle=0){
    node.style.visibility=show?'visible':'hidden'
    if(!show)return
    node.style.zIndex=level
    node.style.transform=angle?'rotateY('+angle+'deg)':''
    node.style.filter=angle?'brightness('+(1-.27*Math.sin(Math.abs(angle)*Math.PI/180))+')':''
  }
  function renderBook(){
    const single=portrait.matches
    const index=Math.floor(cursor.page)
    const p=cursor.page-index
    const turn=p*180
    const shift=index===-1?p-1:Math.max(0,cursor.page-last)
    album.style.transform=single || !shift?'':'translateX('+(shift*25)+'%)'
    face(cover,index===-1 && turn<=90,4,-turn)
    const shut=index===pages.length
    const closingLeaf=index===last && p>0
    face(back,shut || (closingLeaf && (single || turn>90)),single?1:4,
      !single && closingLeaf?180-turn:0)
    pages.forEach(({el,left,right},i)=>{
      const current=i===index, next=i===index+1 && p>0
      if(single){
        face(el,current && turn<=90 || next,current?3:1,current?-turn:0)
      }else{
        face(left,current || (next && turn>90),next?3:1,next?180-turn:0)
        face(right,current && turn<=90 || next,current?3:1,current?-turn:0)
      }
    })
  }
  function resetFaces(){
    for(const {el,left,right} of pages){
      for(const node of [el,left,right])node.removeAttribute('style')
    }
  }
  function layout(){
    resetFaces()
    renderBook()
  }
  function show(index,immediate){
    if(index===target && !immediate)return
    flip?.kill()
    const backwards=index<target
    target=index
    cue.hidden=index<0 || index>=pages.length
    cue.textContent=index===last?'Gulir ke proses desain ↓':'Gulir untuk membalik halaman ↓'
    pages.forEach(({el},i)=>{el.inert=i!==index})
    if(immediate){
      cursor.page=index
      renderBook()
      return
    }
    if(Math.abs(cursor.page-index)>1)cursor.page=index+(backwards?1:-1)
    flip=gsap.to(cursor,{page:index,duration:.76,ease:'power2.inOut',onUpdate:renderBook})
  }
  show(-1,true)
  portrait.addEventListener('change',layout)
  // Echo the outline of the profile portrait on the way into the doors.
  gsap.fromTo(frame,{clipPath:'inset(0 20% 0 20% round 42vw 42vw 0 0)'},
    {clipPath:'inset(0 0% 0 0% round 0vw 0vw 0 0)',ease:'sine.inOut',
     scrollTrigger:{trigger:work,start:'top bottom',end:'top 20%',scrub:true}})
  const entrance=revealStudy(work)
  const stage=frame.querySelector('.desk-stage')
  const desk=frame.querySelector('.desk')
  const room=frame.querySelector('.workroom')
  const still=room.querySelector('.still')
  const host=frame.querySelector('.book-camera')
  let model,loading=false,stopped=false,visible=false,raf=0,progress=0,lastFrame=0,drawn=-1
  function requestDraw(){
    if(visible && !raf && model && progress<1)raf=requestAnimationFrame(draw)
  }
  function draw(now){
    raf=0
    if(!visible || !model || progress>=1)return
    if(now-lastFrame>40 || progress!==drawn){
      model.draw(progress,now/1000,room.classList.contains('dim'),travel())
      lastFrame=now
      drawn=progress
    }
    if(progress<.24)requestDraw()
  }
  const observe=new IntersectionObserver(async ([entry])=>{
    visible=entry.isIntersecting
    if(visible && !loading){
      loading=true
      try{
        const {bookCamera}=await import('./book-camera.js')
        if(stopped)return
        const next=await bookCamera(host,cover)
        if(stopped){next.dispose();return}
        model=next
        host.classList.add('ready')
        positionBook()
        requestDraw()
      }catch(error){
        console.warn('Using the CSS album transition',error)
      }
    }
    requestDraw()
  },{rootMargin:'65% 0px'})
  observe.observe(frame)
  const orbit={t:0}
  const smooth=(a,b,value)=>{
    const u=Math.max(0,Math.min(1,(value-a)/(b-a)))
    return u*u*(3-2*u)
  }
  // Both the far scenery and the near edge of the projected wood move in
  // viewport units. They never slide through an unrelated overhead picture.
  const travel=()=>1.06*smooth(.03,.59,orbit.t)
  function positionBook(){
    progress=orbit.t
    const move=travel()
    const pan=smooth(.03,.48,progress)
    still.style.transform='translate('+(-3.5*pan)+'%,'+(-100*move)+'svh) scale('+(1+.18*pan)+')'
    // Keep the final overhead still behind the moving table until the
    // window, lamp and cup have left the viewport.
    desk.style.opacity=String(model?smooth(.60,.66,progress):smooth(.21,.39,progress))
    const blend=smooth(.934,.99,progress)
    stage.style.opacity=model?String(blend):'1'
    if(model){
      stage.style.transform=''
    }else{
      // The same HTML cover also serves as the WebGL-free animation.
      const narrow=portrait.matches
      const rise=smooth(.02,.94,progress)
      const arc=Math.sin(rise*Math.PI)
      const x=(narrow?-5:10)*(1-rise)
      const y=(narrow?36:29)*(1-rise)
      const size=(narrow?.45:.56)+(narrow?.55:.44)*rise
      stage.style.transform='translate('+x+'vw,'+y+'svh) perspective(155svh) rotateX('+
        (66*(1-rise))+'deg) rotateZ('+(16*(1-rise)-38*arc)+'deg) scale('+size+')'
    }
    requestDraw()
  }
  const camera=gsap.timeline({paused:true,defaults:{ease:'sine.inOut'}})
    .to('.chapter-title,.chapter-rule,.room-caption a,.room-caption button',{autoAlpha:0,y:-20,duration:.32},.12)
    .to('.workroom .starfield',{xPercent:-12,duration:.83},.03)
    .fromTo(room,{autoAlpha:1},{autoAlpha:0,duration:.12},1.29)
    .to(orbit,{t:1,duration:1.95,ease:'none',onUpdate:positionBook},0)
    .fromTo(host,{autoAlpha:1},{autoAlpha:0,duration:.044},1.906)
  positionBook()
  // Bring the iris on the back cover into the next chapter. Its final position
  // is measured in the process layout, independent of the scroll transform.
  const processStage=document.querySelector('.process-stage')
  const seal=processStage.querySelector('.seal-position')
  const finish=gsap.timeline({paused:true,defaults:{ease:'sine.inOut'}})

    .fromTo(processStage,{clipPath:'circle(0vmax at 50% 50svh)'},
      {clipPath:'circle(84vmax at 50% 50svh)',duration:.77},0)
    .fromTo(seal,{x:()=>frame.clientWidth/2-seal.offsetWidth/2-seal.offsetLeft,
      y:()=>frame.clientHeight/2-seal.offsetHeight/2-seal.offsetTop,rotation:-28,scale:.6},
      {x:0,y:0,rotation:0,scale:1,duration:.85},.15)
    .fromTo('.engraving > *',{strokeDasharray:1450,strokeDashoffset:1450},{strokeDashoffset:0,duration:.72},.23)
    .fromTo('.frontispiece > div + div',{opacity:0,y:30},{opacity:1,y:0,duration:.51},.49)

  function seek(t,immediate=false){
    if(t>.035 && entrance.progress()<1)entrance.timeScale(3.2)
    if(t>.53 && entrance.progress()<1)entrance.progress(1)
    if(t===0)entrance.timeScale(1.6)
    camera.time(Math.min(t,camera.duration()))
    room.inert=t>.43
    stage.inert=t<camera.duration()
    frame.classList.toggle('reading',t>=camera.duration())
    const handoff=Math.max(0,Math.min(1,t-(run-1)))
    processStage.style.visibility=handoff>0?'visible':'hidden'
    finish.progress(handoff)
    stage.style.scale=String(1-.18*handoff)
    if(handoff===1)processStage.style.clipPath='none'
    processStage.style.translate='0 '+((handoff-1)*100)+'svh'
    if(t>=closing){
      show(pages.length,immediate || handoff>0 && target!==pages.length)
    }else{
      show(Math.max(-1,Math.floor(t-opening)),immediate || t<camera.duration() && target!==-1)
    }
  }
  ScrollTrigger.create({trigger:work,start:'top top',end:()=>'+='+(work.offsetHeight-frame.offsetHeight),
    onUpdate:self=>seek(self.progress*run),
    onRefresh:self=>{
      model?.resize()
      // Resolve the delayed title tween even on a direct jump into the iris.
      finish.invalidate().progress(1).progress(0)
      seek(self.progress*run,true)
      positionBook()
    }})
  // Give keyboard users an interactive spread before the next Tab.
  function arrive({target}){
    entrance.progress(1)
    const index=pages.findIndex(({el})=>el===target)
    if(index>=0)show(index,true)
  }
  work.addEventListener('anchor-arrival',arrive)
  const finishEntrance=()=>entrance.progress(1)
  room.addEventListener('focusin',finishEntrance)
  function followHash(){
    const index=pages.findIndex(({el})=>'#'+el.id===location.hash)
    if(index>=0)window.scrollTo(0,projectPosition(pages[index].el))
  }
  window.addEventListener('hashchange',followHash)
  // Let native fragment scrolling and the font-dependent mobile layout settle first.
  const initialHash=location.hash
  const initial=new AbortController()
  const cancelInitial=()=>initial.abort()
  function alignInitial(){
    document.fonts.ready.then(()=>requestAnimationFrame(()=>{
      if(!initial.signal.aborted && location.hash===initialHash)followHash()
      cancelInitial()
    }))
  }
  if(pages.some(({el})=>'#'+el.id===initialHash)){
    for(const name of ['wheel','touchstart','pointerdown','keydown']){
      window.addEventListener(name,cancelInitial,{passive:true,signal:initial.signal})
    }
    if(document.readyState==='complete')alignInitial()
    else window.addEventListener('load',alignInitial,{once:true,signal:initial.signal})
  }
  gsap.context().add(()=>()=>{
    room.removeEventListener('focusin',finishEntrance)
    work.removeEventListener('anchor-arrival',arrive)
    cancelInitial()
    window.removeEventListener('hashchange',followHash)
    portrait.removeEventListener('change',layout)
    flip?.kill()
    frame.classList.remove('reading')
    work.style.removeProperty('--run')
    for(const {el} of pages)el.inert=false
    resetFaces()
    processStage.style.translate=processStage.style.visibility=''
    stopped=true
    room.inert=false
    stage.inert=false
    cancelAnimationFrame(raf)
    observe.disconnect()
    model?.dispose()
    host.classList.remove('ready')
    still.style.transform=''
    desk.style.opacity=''
    stage.style.opacity=stage.style.transform=stage.style.scale=''
    for(const el of [cover,back,album])el.removeAttribute('style')
  })
}





