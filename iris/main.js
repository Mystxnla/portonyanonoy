import {projects,src} from '../studio/gallery.js'
import '@fontsource-variable/space-grotesk'
import './style.css'
import './album.css'
import './binding.css'
import './chapters.css'
import './navigation.css'
import './interlude.css'
import './simawa.css'
import {setupSimawa,simawaPrint} from './simawa.js'
import { navigation } from './navigation.js'
import { prepareChapters } from './chapters.js'
const backgrounds=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    if(!isIntersecting)continue
    target.classList.add('nearby')
    const foreground=target.querySelector('.depth-front image')
    if(foreground)foreground.setAttribute('href',target.querySelector('.contact-art img').src)
    backgrounds.unobserve(target)
  }
},{rootMargin:'110% 0px'})
document.querySelectorAll('#journey,#award,#work,#skills,#hours,#contact').forEach(section=>backgrounds.observe(section))
prepareChapters(src)
import { layerArt } from './layers.js'
const album=document.querySelector('.album')
const workroom=document.querySelector('.workroom')
const roomVisibility=new IntersectionObserver(entries=>{
 for(const entry of entries)entry.target.classList.toggle('in-view',entry.isIntersecting)
},{threshold:.25})
roomVisibility.observe(workroom)
roomVisibility.observe(document.querySelector('.study'))
const dialog=document.querySelector('dialog')
const screenshot=dialog.querySelector('img')
const zoom=dialog.querySelector('.zoom')
function setZoom(on){
 dialog.classList.toggle('enlarged',on)
 zoom.setAttribute('aria-pressed',String(on))
 zoom.textContent=on?'Sesuaikan':'Perbesar'
 dialog.querySelector('.viewport').scrollTo(0,0)
}
zoom.onclick=()=>setZoom(!dialog.classList.contains('enlarged'))
screenshot.onclick=zoom.onclick
dialog.querySelector('.close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
const setCase=setupSimawa(dialog,src,setZoom)
function openPreview(title,id,url){
   const isSimawa=id==='simawa'
   dialog.querySelector('strong').textContent=title
   const slot=dialog.querySelector('.live-slot')
   slot.replaceChildren()
   if(url){
     const link=document.createElement('a')
     link.href=url
     link.target='_blank'
     link.rel='noopener'
     link.textContent=isSimawa?'Figma ↗':'Live site ↗'
     slot.append(link)
   }
   setCase(isSimawa)
   if(!isSimawa){
     screenshot.src=src(id)
     screenshot.alt=id==='dimas-ti-amli-2026'?'Sertifikat '+title:'Tampilan web '+title
   }
   dialog.showModal()
   setZoom(false)
 }
document.querySelector('.certificate').onclick=()=>openPreview('Best Accessibility Design · STEMY','dimas-ti-amli-2026')
projects.forEach(([title,id,type,description,stack,repo,url],i)=>{
 const isSimawa=id==='simawa'
 const article=document.createElement('article')
 article.id=id
 article.innerHTML=`<div class="copy">
    <div class="bookmark" aria-hidden="true">✦</div>
    <small>0${i+1} / 0${projects.length}　 ✦　 ${type}</small>
    <h3>${title}</h3>
    <p>${description}</p>
    <small>${stack}</small>
    <div class="links">
    ${url?'<a href="'+url+'">'+(isSimawa?'Buka Figma':'Live site')+' ↗</a>':''}
    ${repo?'<a href="https://github.com/Mystxnla/'+repo+'">GitHub ↗</a>':''}
    ${i===0?'<a href="#process">Studi kasus ↓</a>':''}</div>
   </div>
   <div class="print">
    <div class="flourish" aria-hidden="true"></div>
    <button class="project-preview" aria-label="${isSimawa?'Jelajahi layar':'Perbesar tampilan web'} ${title}" aria-haspopup="dialog">
     ${isSimawa?simawaPrint(src):`<img src="${src(id)}" alt="Tampilan web ${title}" loading="lazy" decoding="async" width="1280" height="800">
     <span>Perbesar ↗</span>`}
    </button>
    <div class="folio" aria-hidden="true">—　${["I","II","III","IV","V","VI"][i]}　—</div>
   </div>`
 const showPreview=()=>openPreview(title,id,url)
 article.querySelector('button').onclick=showPreview
 document.querySelectorAll('[data-example="'+id+'"]').forEach(el=>el.addEventListener('click',showPreview))
 album.append(article)
})
// The book hides unopened leaves. Decode the three covers before the Journey shortcut.
const simawaReady=new IntersectionObserver(entries=>{
  if(!entries.some(entry=>entry.isIntersecting))return
  simawaReady.disconnect()
  album.querySelectorAll('#simawa img').forEach(img=>{img.loading='eager'})
},{rootMargin:'25% 0px'})
simawaReady.observe(document.querySelector('.arkavidia'))
simawaReady.observe(document.querySelector('#work'))
layerArt(document.querySelector('.contact-art'),'contact')
import cv from '../CV.pdf?url'
document.querySelector('#about a').href=cv

import { animate } from './motion.js'
animate()
navigation()




