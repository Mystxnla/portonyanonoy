import gsap from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'

export function prepareInterlude(){
  const dust=document.querySelector('.window-reflections')
  // The larger out-of-focus lights sit in a different plane from the dust.
  for(let i=0;i<16;i++){
    const dot=document.createElement('i')
    dot.style.cssText='left:'+(i*47%97)+'%;top:'+(i*29%94)+'%;animation-delay:-'+(i*.81)+'s'
    dust.append(dot)
  }
  document.querySelector('.floating-irises').innerHTML=
    [[9,70,-24,1.3],[32,88,108,.78],[46,23,131,.39],[84,86,-59,1.65],[94,32,-25,.78],[66,93,71,.45]].map(([x,y,angle,size])=>
      '<span style="left:'+x+'%;top:'+y+'%;rotate:'+angle+'deg;scale:'+size+'">'+
      '<svg viewBox="0 0 90 54" fill="none"><path d="M2 46C20 25 33 -8 59 5Q86 6 88 29C61 17 56 58 2 46Z" fill="currentColor"/>'+
      '<path d="M3 46Q30 39 57 15M3 46Q24 34 45 13" stroke="#fee6fc" opacity=".5"/></svg></span>'
    ).join('')
}

export function interlude(){
  const study=document.querySelector('.study')
  const card=study.querySelector('.night-note')
  const fabric=study.querySelectorAll('.velvet')
  const portrait=study.querySelector('.room-scene')
  const wire=study.querySelector('.loose-end')
  const paths=wire.querySelectorAll('path')
  const light=wire.querySelector('circle')
  // The final stitch is pinned to the spool, even if the viewport resizes.
  const spool=study.querySelector('.spool')
  const guide=paths[0].cloneNode(false)
  const string={progress:0}
  function follow(){
    if(!string.progress)return
    const rect=study.getBoundingClientRect()
    const anchor=spool.getBoundingClientRect()
    const w=rect.width,h=rect.height
    const x=anchor.left+anchor.width/2-rect.left,y=anchor.top+anchor.height/2-rect.top
    const d=w<=h
      ? 'M'+x+' '+y+' C'+w*.86+' '+h*.66+' '+w*1.09+' '+h*.985+' '+w*.5+' '+(h+3)
      : 'M'+x+' '+y+' C'+(x-w*.25)+' '+(y+h*.14)+' '+w*.22+' '+h*.77+' '+w*.5+' '+(h+3)
    paths.forEach(p=>p.setAttribute('d',d))
    // Sample off-DOM to avoid forcing layout after writing the visible paths.
    guide.setAttribute('d',d)
    const pt=guide.getPointAtLength(guide.getTotalLength()*string.progress)
    light.setAttribute('cx',pt.x)
    light.setAttribute('cy',pt.y)
  }
  // Opening the curtains is timed, so the direct navigation link works at rest.
  const reveal=gsap.timeline({paused:true,defaults:{ease:'power3.inOut'}})
    .fromTo(fabric,{x:0,xPercent:0,scaleX:1,transformOrigin:i=>i?'100% 50%':'0% 50%'},
      {xPercent:i=>i?57:-54,scaleX:.63,duration:1.93},0)
    .fromTo('.salon-window',{scale:1.18},{scale:1.04,duration:2.08,ease:'power2.out'},.13)
    .fromTo('.evelyn-plane',{opacity:.76},{opacity:1,duration:1.1},.3)
    .fromTo('.night-note>*',{y:26,autoAlpha:0},{autoAlpha:1,y:0,stagger:.085,duration:.87,ease:'power2.out'},1.15)
  ScrollTrigger.create({trigger:'#hours',start:'top 43%',animation:reveal,toggleActions:'play none none none'})
  ScrollTrigger.create({trigger:'#hours',start:'top bottom',onLeaveBack:()=>reveal.pause(0).timeScale(1)})
  const pan=gsap.timeline({defaults:{ease:'sine.inOut'},scrollTrigger:{
    trigger:'#hours',start:'top top',end:'bottom bottom',scrub:true,
    onRefresh:follow,
    onUpdate:self=>{
      if(self.progress>.035&&reveal.progress()<1)reveal.timeScale(2.5)
      if(self.progress>.22&&reveal.progress()<1)reveal.progress(1)
    }
  }})
  pan.fromTo(portrait,{scale:1.055,xPercent:1.25},{scale:1,xPercent:-1.6,duration:.64},0)
    .fromTo('.salon-window',{xPercent:-1.45},{xPercent:1.35,duration:.88},0)
    .fromTo('.window-reflections',{xPercent:-5},{xPercent:6,duration:.86},0)
    .fromTo('.floating-irises span',{xPercent:180,yPercent:-135},{xPercent:-180,yPercent:156,rotation:-62,stagger:.018,duration:.76},0)
    .fromTo('.pane-shadow',{xPercent:-14},{xPercent:14,duration:.7},0)
    .fromTo('.moonbeam',{xPercent:-37},{xPercent:36,duration:.71},.035)
    .fromTo('.strand',{strokeDashoffset:1,strokeDasharray:1},{strokeDashoffset:0,duration:.57},.14)
    .fromTo('.needle',{x:590,y:941},{x:1551,y:710,duration:.57},.14)
    .to('.strand,.needle',{opacity:0,duration:.055},.71)
    .to(portrait,{scale:1.21,xPercent:-10.2,yPercent:-5.8,duration:.34},.66)
    .to('.outro-shadow',{opacity:.54,duration:.25},.75)
    .to(card,{y:-12,duration:.21},.79)
    .fromTo(wire,{opacity:0},{opacity:1,duration:.045},.7)
    .fromTo(paths,{strokeDasharray:1,strokeDashoffset:1},{strokeDashoffset:0,duration:.29},.71)
    .to(string,{progress:1,onUpdate:follow,duration:.29},.71)
    .to(light,{opacity:0,duration:.04},.96)
  gsap.to('.study',{opacity:.18,ease:'sine.inOut',scrollTrigger:{
    trigger:'#contact',start:'top 86%',end:'top 12%',scrub:true
  }})
  const focus=()=>reveal.progress(1)
  card.addEventListener('focusin',focus)
  // Only move the scenery on pointer input. The figure and its red thread
  // stay registered even if scrolling and pointer motion happen together.
  const planes=[
    ['.salon-window',-15],['.window-reflections',19],['.floating-irises',44]
  ].map(([selector,amount])=>{
    const el=study.querySelector(selector)
    const axis=prop=>gsap.quickTo(el,prop,{duration:.88,ease:'power3.out'})
    return {amount,x:axis('x'),y:axis('y')}
  })
  function parallax(event){
    if(event.pointerType==='touch')return
    const rect=study.getBoundingClientRect()
    const x=event.type==='pointerleave'?0:(event.clientX-rect.left)/rect.width-.5
    const y=event.type==='pointerleave'?0:(event.clientY-rect.top)/rect.height-.5
    planes.forEach(p=>{p.x(x*p.amount);p.y(y*p.amount*.65)})
  }
  study.addEventListener('pointermove',parallax)
  study.addEventListener('pointerleave',parallax)
  gsap.context().add(()=>()=>{
    card.removeEventListener('focusin',focus)
    study.removeEventListener('pointermove',parallax)
    study.removeEventListener('pointerleave',parallax)
  })
}
