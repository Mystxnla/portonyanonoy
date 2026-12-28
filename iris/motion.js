import { chapterMotion } from './chapters.js'
import { workSequence, projectPosition } from './album.js'
﻿import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const one = s => document.querySelector(s)
const all = s => Array.from(document.querySelectorAll(s))

function letters(el) {
  const name = el.textContent
  el.setAttribute('aria-label', name)
  el.replaceChildren()
  for (const word of name.split(' ')) {
    if (el.childNodes.length) el.append(' ')
    const group = document.createElement('i')
    group.style.cssText = 'display:inline-block;font-style:inherit'
    group.ariaHidden = 'true'
    for (const char of word) {
      const span = document.createElement('span')
      span.textContent = char
      group.append(span)
    }
    el.append(group)
  }
}

function entrance() {
  const intro = gsap.timeline({defaults:{ease:'power3.out'}})
    .from('.curtain div',{y:32, scale:.45, rotationY:90, duration:.62})
    .to('.curtain',{clipPath:'inset(0 0 100% 0 round 0 0 48% 48%)',duration:.95,ease:'power3.inOut'},.48)
    .set('.curtain',{display:'none'})
    .fromTo('.garden',{clipPath:'ellipse(0% 0% at 50% 16%)'},
      {clipPath:'ellipse(106% 106% at 50% 16%)',duration:1.42},.74)
    .from('h1 path',{y:140,scaleY:.12,skewX:-14,transformOrigin:'50% 95%',opacity:0,stagger:.105,duration:1.12},.87)
    .from('.site-nav,.title > span,.hero-actions',{y:26,opacity:0,stagger:.065,duration:.72},1.08)
  intro.timeScale(1.65)
  if (scrollY || location.hash) intro.progress(1)
  gsap.to('.down b',{y:8,repeat:-1,yoyo:true,duration:.88,ease:'sine.inOut'})
  gsap.to('.garden i',{rotation:360,duration:13,repeat:-1,ease:'none'})
  return intro
}


function scrolling() {
  const lenis = new Lenis({autoRaf:false,lerp:.095,syncTouch:false,anchors:false})
  const tick = time => lenis.raf(time*1000)
  gsap.ticker.add(tick,false,true)
  lenis.on('scroll',ScrollTrigger.update)
  const controller = new AbortController()
  const {signal}=controller
  const dialog=one('dialog')
  const modal=new MutationObserver(()=>dialog.open ? lenis.stop() : lenis.start())
  modal.observe(dialog,{attributes:true,attributeFilter:['open']})
  if(dialog.open) lenis.stop()
  all('a[href^="#"]:not(.down,.skip)').forEach(link=>{
    link.addEventListener('click',event=>{
      if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)return
      event.preventDefault()
      history.pushState(null,'',link.hash)
      const target=one(link.hash)
      const article=target.matches('.album article')
      const focus=target.id==='work'?one('.chapter-title'):target.querySelector('h2,h3')||target
      focus.tabIndex=-1
      // Native hash changes can precede the next Lenis tick. Measure from the real viewport.
      const destination=article?projectPosition(target):scrollY+target.getBoundingClientRect().top
      if(article || link.closest('.hero-actions') || event.detail===0){
        lenis.scrollTo(destination,{immediate:true})
        // Resolve inert pages before a keyboard user can press Tab again.
        ScrollTrigger.update()
        target.dispatchEvent(new Event('anchor-arrival',{bubbles:true}))
        focus.focus({preventScroll:true})
        return
      }
      lenis.scrollTo(destination,{
        duration:.75,easing:gsap.parseEase('power2.inOut'),
        onComplete:()=>{
          if(location.hash===link.hash && !signal.aborted)focus.focus({preventScroll:true})
        }
      })
    },{signal})
  })
  return {lenis,dispose(){
    controller.abort()
    modal.disconnect()
    gsap.ticker.remove(tick)
    lenis.destroy()
  }}
}

function playback(trigger,lenis) {
  const link = one('.down')
  const label = link.querySelector('span')
  const controller = new AbortController()
  const {signal} = controller
  let tween
  label.textContent = 'Putar intro'
  function stop(){tween?.kill()}
  function play(event) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    stop()
    const playhead = {y:window.scrollY}
    tween = gsap.to(playhead,{
      duration:6, y:trigger.end, ease:'sine.inOut',
      onUpdate:()=>lenis.scrollTo(playhead.y,{immediate:true})
    })
  }
  link.addEventListener('click',play,{signal})
  for (const event of ['wheel','pointerdown','touchstart','keydown','resize']) {
    window.addEventListener(event,stop,{passive:true,signal})
  }
  return ()=>{stop();controller.abort();label.textContent='Tentang aku'}
}

function journey(lenis) {
  const hero = one('.hero'), stage = one('.stage'), title = one('h1')
  const intro = entrance()
  const scene = {time:0}
  const ease = gsap.parseEase('power1.inOut')
  let garden, stopped = false
  // Use the untransformed heading to keep the portal registered to the letter o.
  function measure() {
    const {left,top,width,height} = title.getBoundingClientRect()
    const x = left + width * 483/1040
    const y = top - hero.getBoundingClientRect().top + height * 224/530
    return {x,y,width,dx:hero.clientWidth/2-x,dy:hero.clientHeight/2-y}
  }
  let box = measure()
  function render() {
    const t = scene.time
    const move = ease(Math.min(t/.24,1))
    const open = Math.min(1,t/.24)
    const {x,y,dx,dy,width} = box
    const cx = x+dx*move, cy = y+dy*move
    const scale = 1+5*open**2
    const radius = width*.06*Math.min(t/.046,1) * scale + Math.hypot(hero.clientWidth,hero.clientHeight)*.55*open**3
    stage.style.clipPath = open===1 ? 'none' : 'ellipse('+radius+'px '+radius*(1.5-.5*move)+'px at center)'
    stage.style.transform = 'translate('+(cx-hero.clientWidth/2)+'px,'+(cy-hero.clientHeight/2)+'px)'
    title.firstElementChild.style.transform = open===1 ? '' : 'translate('+dx*move+'px,'+dy*move+'px) scale('+scale+')'
    title.style.visibility = open===1 ? 'hidden' : ''
    garden?.seek(t)
  }
  // Load WebGL only when the visitor actually enters the opening scene.
  const wake=()=>{
    if(stopped || scrollY<=0 || scrollY>=hero.parentElement.offsetHeight-hero.offsetHeight)return
    window.removeEventListener('scroll',wake)
    import('./temple.js').then(({createTemple})=>{
      if(stopped) return
      garden = createTemple(stage)
      render()
    }).catch(()=>stage.classList.add('fallback'))
  }
  window.addEventListener('scroll',wake,{passive:true})
  wake()

  const timeline=gsap.timeline({
    defaults:{ease:'none'},
    scrollTrigger:{trigger:'.journey',start:'top top',end:'bottom bottom',scrub:true,
      onRefresh:()=>{box=measure();render()},
      onUpdate:self=>{if(self.progress>.01 && intro.progress()<1)intro.progress(1)}
    }
  })
  timeline.to(scene,{time:1,duration:1,onUpdate:render},0)
    .to('.title > span,.hero-actions',{autoAlpha:0,duration:.064},0)
    .to('.garden img',{scale:1.55,xPercent:25,yPercent:12,duration:.21},0)

    .to('.pearl',{y:'14svh',duration:.5},.24)
    .to('.pearl',{scale:10,duration:.18,ease:'power3.in'},.8)
    .to('.cue',{opacity:1,duration:.04},.2)
    .to('.cue i',{top:'100%',duration:.6},.24)
    .to('.cue',{opacity:0,duration:.05},.84)
    .to('.dawn',{opacity:1,duration:.112,ease:'sine.inOut'},.838)
    .from('#about',{autoAlpha:0,duration:.055},.932)
    .from('.portrait',{clipPath:'inset(100% 0 0 0 round 50% 50% 0 0)',duration:.068,ease:'power2.out'},.932)
    .from('.portrait img',{scale:1.48,duration:.068,ease:'power2.out'},.932)
    .from('#about > div + div > *',{y:65,opacity:0,stagger:.006,duration:.041,ease:'power2.out'},.935)
  all('.role').forEach((role,i)=>{
    const start=.212+i*.298
    timeline.fromTo(role,{y:20,opacity:0},{y:0,opacity:1,duration:.075,ease:'sine.out'},start)
      .to(role,{y:-15,opacity:0,duration:.06,ease:'sine.in'},start+.223)
  })
  const stopPlayback=playback(timeline.scrollTrigger,lenis)
  return ()=>{
    stopPlayback()
    window.removeEventListener('scroll',wake)
    stopped=true
    garden?.dispose()
    stage.style.clipPath=stage.style.transform=title.style.visibility=title.firstElementChild.style.transform=''
  }
}

function chapters() {
  chapterMotion()
  workSequence()
  finale()
}

export function animate(){
  all('footer h2').forEach(letters)
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)',()=>{
    document.body.classList.add('moving')
    const scroll=scrolling()
    const dispose=journey(scroll.lenis)
    chapters()
    return ()=>{dispose();scroll.dispose();document.body.classList.remove('moving')}
  })
  const refresh=()=>ScrollTrigger.refresh()
  document.fonts.ready.then(refresh)

  // Images have reserved aspect ratios. Refreshing on lazy loads interrupts anchor scrolling.
}

// Entering the footer starts a timed performance. Scrolling is never locked.
function finale(){
  const footer=one('#contact')
  const reveal=gsap.timeline({paused:true,defaults:{ease:'power2.out'}})
    .fromTo('.encore .starfield',{opacity:0,scale:.62},{opacity:1,scale:1.5,duration:1.54,ease:'power2.in'},0)
    .to('.encore .starfield',{opacity:0,duration:.54},1.47)
    .fromTo('.coin-string',{scaleY:0},{scaleY:1,duration:.66,ease:'power2.out'},0)
    .to('.coin-string',{scaleY:0,transformOrigin:'50% 100%',duration:.58},.71)
    .fromTo('.contact-coin',{autoAlpha:0,scale:.23,x:0,y:()=>-one('.encore').clientHeight/2},{autoAlpha:1,scale:1.08,x:0,y:0,duration:.66},0)
    .to('.contact-coin',{scale:1.45,x:0,y:0,duration:.64,ease:'sine.inOut'},.78)
    .addLabel('arrival',.88)
    .fromTo('.contact-coin > div',{rotationY:-720,rotationZ:-36},{rotationY:540,rotationZ:10,duration:2.18,ease:'power1.inOut'},0)
    .fromTo('.encore svg',{autoAlpha:0,scale:.28,rotation:-72},{autoAlpha:1,scale:1,rotation:0,duration:1.15},'arrival+=.08')
    .fromTo('.encore svg g',{strokeDasharray:1,strokeDashoffset:1},{strokeDashoffset:0,duration:1.1},'arrival+=.08')
    .to('.encore',{'--glow':1,duration:.5},'arrival+=.12')
    .fromTo('.contact-art',{clipPath:'circle(0% at 50% 50%)'},{clipPath:'circle(75% at 50% 50%)',duration:1.25,ease:'power2.inOut'},'arrival+=.36')
    .from('.contact-art .planes',{scale:1.21,duration:2.1},'arrival+=.38')
    .from('footer .depth-back',{rotation:32,duration:2.1},'arrival+=.38')
    .from('footer .depth-front',{scale:1.5,duration:2.1},'arrival+=.38')
    .to('.contact-coin',{x:'15vw',y:'5svh',scale:.48,autoAlpha:0,duration:.7,ease:'power2.inOut'},'arrival+=.8')
    .to('.encore svg',{autoAlpha:0,scale:1.34,duration:.67},'arrival+=.9')
    .to('.encore',{'--glow':0,duration:.72},'arrival+=.9')
    .from('.moon',{rotation:-95,y:20,scale:0,duration:.58},'arrival+=1')
    .from('footer h2 span',{opacity:0,y:36,stagger:{amount:.34},duration:.62},'arrival+=1.06')
    .from('.contact-copy > a,.contact-copy .links,footer small',{opacity:0,y:16,duration:.55},'arrival+=1.28')
  ScrollTrigger.create({trigger:footer,start:'top 70%',invalidateOnRefresh:true,animation:reveal,toggleActions:'play none none none'})
  ScrollTrigger.create({trigger:footer,start:'top bottom',onLeaveBack:()=>reveal.pause(0),toggleClass:{targets:footer,className:'onstage'}})
  const finish=()=>reveal.progress(1).pause()
  footer.addEventListener('focusin',finish)
  gsap.context().add(()=>()=>footer.removeEventListener('focusin',finish))
}



