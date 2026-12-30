import {setupLab} from './lab.js'
import {hallOpening} from './gate-motion.js'
import { prepareInterlude } from './interlude.js'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

const one = q => document.querySelector(q)
const all = q => [...document.querySelectorAll(q)]
function drawSky(){
  const moments=all('.memories li')
  const marks=moments.map((_,i)=>'<circle cx="'+(i*180/(moments.length-1))+'" r="3"/>').join('')
  one('.constellation').innerHTML='<svg viewBox="-12 -12 204 24" fill="none" stroke="currentColor">'+
    '<path d="M0 0H180" opacity=".48"/>'+marks+
    '<path class="comet" d="M0 -9Q1 -1 8 0Q1 1 0 9Q-1 1 -8 0Q-1 -1 0 -9" fill="currentColor"/></svg>'
}
function observeSculpture(el){
  let active=false, model, loading=false
  async function prepare(){
    if(loading)return
    loading=true
    try{
      const {sculpture}=await import('./sculpture.js')
      model=await sculpture(el,el.closest('section').id)
      model.visible(active)
    }catch(error){
      console.warn('Using still artwork',error)
      observer.disconnect()
    }
  }
  const observer=new IntersectionObserver(([entry])=>{
    active=entry.isIntersecting
    if(active)prepare()
    model?.visible(active)
  })
  observer.observe(el)
  if(el.closest('#award')){
    one('.sakura').addEventListener('grove-ready',()=>{
      if(window.requestIdleCallback)window.requestIdleCallback(prepare,{timeout:1400})
      else setTimeout(prepare,400)
    },{once:true})
  }
}

export function prepareChapters(src){
  drawSky()
  const frame=one('.sakura')
  frame.journeyTime=0
  frame.gatewayTime=0
  for(let i=0;i<9;i++){
    const petal=document.createElement('i')
    petal.style.cssText='right:'+(i*17%83)+'%;animation-delay:-'+(i*2.7)+'s;animation-duration:'+(9+i%5)+'s'
    frame.append(petal)
  }
  const observer=new IntersectionObserver(async entries=>{
    if(!entries[0].isIntersecting)return
    observer.disconnect()
    try{
      const {sakura}=await import('./sakura.js')
      await sakura(frame)
    }catch(error){console.warn('Journey uses the still sky',error)}
  },{rootMargin:'95% 0px'})
  observer.observe(frame)
  prepareInterlude()
  all('.proof').forEach(img=>img.src=src('dimas-ti-amli-2026'))
  setupLab()
  one('.finished').src=src('stemy')
  all('.sculpture').forEach(observeSculpture)
  const lamp=one('.lampshade'),toggle=one('.lamp-toggle')
  lamp.onclick=toggle.onclick=()=>{
    const dim=one('.workroom').classList.toggle('dim')
    lamp.setAttribute('aria-pressed',String(!dim))
    toggle.textContent=dim?'Turn on the lights':'Dim the lights'
  }
  // Seeded points stay in place when the browser resizes.
  let seed=359
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  all('.starfield').forEach(el=>{
    el.innerHTML=Array.from({length:52},(_,i)=>
      '<i style="left:'+random()*100+'%;top:'+random()*100+'%;opacity:'+
        (.28+random()*.72)+';font-size:'+(6+random()*11)+'px">'+(i%25?'':'✦')+'</i>').join('')
  })
}

function sequence(trigger){
  return gsap.timeline({defaults:{ease:'sine.inOut'},scrollTrigger:{
    trigger,start:'top top',end:'bottom bottom',scrub:true
  }})
}

// All chapters can be read as plain, consecutive sections with reduced motion.
function captions(tl,selector,offset){
  const items=all(selector)
  gsap.set(items.slice(1),{autoAlpha:0})
  items.forEach((el,i)=>{
    const start=offset+i
    if(i)tl.set(el,{autoAlpha:1},start-.35)
    if(i<items.length-1)tl.set(el,{autoAlpha:0},start+.65)
  })
  tl.to({},{duration:.5},offset+items.length-1)
}
function memories(){
  const route=sequence('#journey')
  const tree=one('.sakura')
  const moments=all('.memories li')
  const duration=moments.length-.5
  route.to(tree,{journeyTime:1,duration,ease:'none',onUpdate:()=>tree.redraw?.()},0)
  gsap.set(moments.slice(1),{autoAlpha:0})
  route.to('.sky-track h2',{autoAlpha:0,duration:.28},duration-1.38)
  moments.forEach((el,i)=>{
    if(i)route.set(el,{autoAlpha:1},i-.25)
    if(i<moments.length-1)route.set(el,{autoAlpha:0},i+.75)
  })

  for(let i=1;i<moments.length;i++)route.to('.comet',{x:180*i/(moments.length-1),duration:.5},i-.5)
  const hall=one('.hall')
  let aspect
  function project(){
    const p=tree.gatewayTime
    hall.style.clipPath=hallOpening(p,aspect)
    tree.redraw?.()
  }
  function measure(){
    aspect=tree.clientWidth/Math.max(1,tree.clientHeight)
    project()
  }
  measure()
  gsap.timeline({scrollTrigger:{trigger:'#award',start:'top bottom',end:'top top',scrub:true,invalidateOnRefresh:true,onRefresh:measure}})
    .to('.sky-track',{yPercent:100,duration:1,ease:'none'},0)
    .fromTo('.hall',{yPercent:-100},{yPercent:0,duration:1,ease:'none'},0)
    .to('.sky-track .memories,.constellation,.sakura i',{autoAlpha:0,duration:.19},0)
    .to(tree,{'--shade':.16,duration:.32},0)
    .to(tree,{gatewayTime:1,duration:1,ease:'none',onUpdate:project},0)
    .fromTo('.hall .sculpture',{x:()=>innerWidth>innerHeight?-innerWidth*.18:0},{x:0,duration:.39,ease:'power1.inOut'},.53)
    .from('.inscription',{autoAlpha:0,y:22,duration:.21},.73)
  gsap.context().add(()=>()=>{
    hall.style.clipPath=''
    tree.gatewayTime=0
    tree.redraw?.()
  })
  sequence('#award')
    .to('.hall .architecture',{scale:1.06,duration:1},0)
    .to('.hall .starfield',{yPercent:-15,duration:1},0)
}
function process(){
  // Scroll selects a complete spread. Only the short settling motion uses time.
  const section=one('#process')
  const intro=one('.frontispiece'), body=one('.drafting')
  const steps=all('.steps li')
  const visuals=['.pencil','.draft','.simulation','.snippet','.finished']
  const layers=all('.drawing .layers > *')
  let current
  function select({progress}){
    const index=Math.min(4,Math.floor(progress*5.5+.4)-1)
    if(current===index)return
    current=index
    intro.toggleAttribute('data-inactive',index>=0)
    body.toggleAttribute('data-inactive',index<0)
    steps.forEach((step,i)=>step.toggleAttribute('data-inactive',i!==index))
    layers.forEach(layer=>{
      const visible=index>=0 && layer.matches(visuals[index])
      layer.toggleAttribute('data-inactive',!visible)
    })
    section.dataset.step=String(index)
  }
  const trigger=ScrollTrigger.create({trigger:section,start:'top top',end:'bottom bottom',
    onUpdate:select,onRefresh:select})
  select(trigger)
  gsap.context().add(()=>()=>{
    delete section.dataset.step
    for(const el of [intro,body,...steps,...layers])el.removeAttribute('data-inactive')
  })
}
export function chapterMotion(){
  memories()
  process()
  const cafe=one('.study')
  const updateCafe=self=>{cafe.cameraProgress=self.progress}
  ScrollTrigger.create({trigger:'#hours',start:'top top',end:'bottom bottom',
    onUpdate:updateCafe,onRefresh:updateCafe})
  const skills=sequence('#skills')
  captions(skills,'.crafts li',0)
  skills.to('.observatory-stage .starfield',{rotation:12,scale:1.24,duration:2.5},0)
  gsap.timeline({scrollTrigger:{trigger:'#skills',start:'top bottom',end:'top top',scrub:true}})
    .from('.observatory-stage .sculpture',{scale:.48,yPercent:18,rotation:-28,duration:1},0)
    .from('.skill-copy',{opacity:0,y:56,duration:.54},.28)
  all('.sculpture').forEach(el=>{
    const update=self=>{el.progress=self.progress}
    ScrollTrigger.create({trigger:el.closest('section'),start:'top top',end:'bottom bottom',
      onUpdate:update,onRefresh:update})
    gsap.context().add(()=>()=>{el.progress=0})
  })
}
