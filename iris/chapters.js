import { prepareInterlude, interlude } from './interlude.js'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

const one = q => document.querySelector(q)
const all = q => [...document.querySelectorAll(q)]
function drawSky(){
  const marks=[0,1,2,3].map(i=>'<circle cx="'+(i*60)+'" r="3"/>').join('')
  one('.constellation').innerHTML='<svg viewBox="-12 -12 204 24" fill="none" stroke="currentColor">'+
    '<path d="M0 0H180" opacity=".48"/>'+marks+
    '<path class="comet" d="M0 -9Q1 -1 8 0Q1 1 0 9Q-1 1 -8 0Q-1 -1 0 -9" fill="currentColor"/></svg>'
}
function observeSculpture(el){
  let active=false, model, loading=false
  const observer=new IntersectionObserver(async ([entry])=>{
    active=entry.isIntersecting
    if(active && !loading){
      loading=true
      try{
        const { sculpture }=await import('./sculpture.js')
        model=sculpture(el,el.closest('section').id)
      }catch(error){
        console.warn('Using still artwork',error)
        observer.disconnect()
      }
    }
    model?.visible(active)
  },{rootMargin:'18% 0px'})
  observer.observe(el)
}

export function prepareChapters(src){
  drawSky()
  const frame=one('.sakura')
  frame.journeyTime=0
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
      sakura(frame)
    }catch(error){console.warn('Journey uses the still sky',error)}
  },{rootMargin:'35% 0px'})
  observer.observe(frame)
  prepareInterlude()
  all('.proof').forEach(img=>img.src=src('dimas-ti-amli-2026'))
  one('.finished').src=src('stemy')
  all('.sculpture').forEach(observeSculpture)
  const lamp=one('.lampshade'),toggle=one('.lamp-toggle')
  lamp.onclick=toggle.onclick=()=>{
    const dim=one('.workroom').classList.toggle('dim')
    lamp.setAttribute('aria-pressed',String(!dim))
    toggle.textContent=dim?'Nyalakan lampu':'Redupkan lampu'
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
  items.forEach((el,i)=>{
    const start=offset+i
    if(i)tl.from(el,{autoAlpha:0,y:18,duration:.22},start-.27)
    if(i<items.length-1)tl.to(el,{autoAlpha:0,y:-18,duration:.22},start+.51)
  })
  tl.to({},{duration:.5},offset+items.length-1)
}
function memories(){
  const route=sequence('#journey')
  const tree=one('.sakura')
  route.to(tree,{journeyTime:1,duration:3.5,ease:'none',onUpdate:()=>tree.redraw?.()},0)
  const moments=all('.memories li')
  gsap.set(moments.slice(1),{autoAlpha:0})
  moments.forEach((el,i)=>{
    if(i)route.set(el,{autoAlpha:1},i-.25)
    if(i<moments.length-1)route.set(el,{autoAlpha:0},i+.75)
  })

  route.to('.hills',{scale:1.16,xPercent:-5,duration:3.5,ease:'none'},0)
    .to('.sky-track .starfield',{xPercent:-18,duration:3.5,ease:'none'},0)
  for(let i=1;i<4;i++)route.to('.comet',{x:60*i,duration:.5},i-.5)
  gsap.timeline({scrollTrigger:{trigger:'#award',start:'top bottom',end:'top top',scrub:true}})
    // Hold the sky behind the expanding star until the hall fills the screen.
    .to('.sky-track',{yPercent:100,duration:1,ease:'none'},0)
    .to('.constellation',{opacity:0,duration:.35},0)
    .to('.sky-track .memories,.sky-track h2',{opacity:0,duration:.35},0)
    .fromTo('.hall',{yPercent:-100},{yPercent:0,duration:1,ease:'none'},0)
    .fromTo('.hall',{clipPath:'circle(0vmax at 50% 33%)'},
      {clipPath:'circle(92vmax at 50% 33%)',duration:.65,ease:'power2.inOut'},.35)
    .from('.hall .architecture',{scale:1.15,duration:1},0)
    .from('.inscription > :not(button)',{autoAlpha:0,y:38,stagger:.07,duration:.5},.34)
    .from('.certificate',{autoAlpha:0,y:32,duration:.27},.72)
  sequence('#award')
    .to('.hall .architecture',{scale:1.06,duration:1},0)
    .to('.hall .starfield',{yPercent:-15,duration:1},0)
}
function process(){
  // Scroll selects a complete spread. Only the short settling motion uses time.
  const section=one('#process')
  const intro=one('.frontispiece'), body=one('.drafting')
  const steps=all('.steps li')
  const visuals=['.pencil','.draft','.finished','.snippet','.finished']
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
      const visible=index>=0 && (layer.matches(visuals[index]) || index===2 && layer.matches('.pigments'))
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
  const skills=sequence('#skills')
  captions(skills,'.crafts li',0)
  skills.to('.observatory-stage .starfield',{rotation:12,scale:1.24,duration:2.5},0)
  gsap.timeline({scrollTrigger:{trigger:'#skills',start:'top bottom',end:'top top',scrub:true}})
    .from('.observatory-stage .sculpture',{scale:.48,yPercent:18,rotation:-28,duration:1},0)
    .from('.skill-copy',{opacity:0,y:56,duration:.54},.28)
  interlude()
  all('.sculpture').forEach(el=>{
    const update=self=>{el.progress=self.progress}
    ScrollTrigger.create({trigger:el.closest('section'),start:'top top',end:'bottom bottom',
      onUpdate:update,onRefresh:update})
    gsap.context().add(()=>()=>{el.progress=0})
  })
}
