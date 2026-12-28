import {projects,src} from '../studio/gallery.js'
import '@fontsource-variable/space-grotesk'
import './style.css'
import './album.css'
import './binding.css'
import './chapters.css'
import './navigation.css'
import './interlude.css'
import './simawa.css'
import './lab.css'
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
     screenshot.alt='Tampilan web '+title
   }
   dialog.showModal()
   setZoom(false)
 }
const certificates=[
 ['dimas-ti-amli-2026','DIMAS-TI AMLI 2026','Best Accessibility Design ? STEMY'],
 ['cert-cisco','Cisco Networking Academy','Industrial Networking Essentials ? UNNES, 2026'],
 ['cert-iconlab','ICONLAB 2026','Peserta workshop AI Engineering and Technopreneur 5.0'],
 ['cert-interface','Interface 2026','Panitia ? HIMA ILKOM UNNES'],
 ['cert-pkmmpd','PKMMPD 2025','Peserta ? System Ready: Run as One'],
 ['cert-css-28','CSS 2025 ? 008.28','Panitia ? Computer Science Sport & Art Competition'],
 ['cert-css-16','CSS 2025 ? 008.16','Panitia ? Computer Science Sport & Art Competition']
]
const gallery=dialog.querySelector('.cert-nav')
const picker=gallery.querySelector('select')
const trigger=document.querySelector('.certificate')
trigger.append('Lihat '+certificates.length+' sertifikat ?')
certificates.forEach(([,name],index)=>picker.add(new Option((index+1)+' / '+certificates.length+'?'+name,index)))
function showCertificate(index){
  picker.selectedIndex=(index+certificates.length)%certificates.length
  const [id,name,role]=certificates[picker.selectedIndex]
  dialog.querySelector('strong').textContent=name
  gallery.querySelector('p').textContent=role
  screenshot.src=src(id)
  screenshot.alt='Sertifikat Noya Dzakwan Rahman ? '+name+' ? '+role
  setZoom(false)
}
trigger.onclick=()=>{
  setCase(false)
  dialog.querySelector('.live-slot').replaceChildren()
  gallery.hidden=false
  dialog.classList.add('cert-gallery')
  showCertificate(0)
  dialog.showModal()
}
dialog.addEventListener('close',()=>{
  gallery.hidden=true
  dialog.classList.remove('cert-gallery')
})
picker.onchange=()=>showCertificate(picker.selectedIndex)
const [previousCert,nextCert]=gallery.querySelectorAll('button')
previousCert.onclick=()=>showCertificate(picker.selectedIndex-1)
nextCert.onclick=()=>showCertificate(picker.selectedIndex+1)
dialog.addEventListener('keydown',event=>{
  if(gallery.hidden||event.target===picker||dialog.classList.contains('enlarged'))return
  if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
    event.preventDefault()
    showCertificate(picker.selectedIndex+(event.key==='ArrowRight'?1:-1))
  }
})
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




