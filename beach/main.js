import Lenis from 'lenis';

import cvFile from '../CV.pdf?url';
import { createPier } from './pier.js';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const hero = $('.hero'), coast = $('.coast'), mast = $('.mast');
const spray = $('.spray'), bubbles = $('.bubbles'), album = $('.photos'), dusk = $('.dusk');
const dialog = $('dialog');
$('.cv').href=cvFile;

let seed=74;
function random(){seed=seed*16807%2147483647;return seed/2147483647}
for(const [area,number] of [['.glints',18],['.bubbles',34]]){
  for(let i=0;i<number;i++){
    const size=6+random()*44, bubble=document.createElement('i');
    bubble.style.cssText='left:'+random()*100+'%;top:'+random()*100+'%;width:'+size+'px;height:'+size+'px;animation-delay:-'+random()*6+'s';
    $(area).append(bubble);
  }
}
for(const [x,y,w] of [[4,30,3],[32,16,1.8],[48,54,3],[12,70,2],[92,27,3.7],[96,69,2],[57,72,1.9],[74,88,2],[40,77,1.1],[52,20,1.8]]){
  spray.insertAdjacentHTML('beforeend','<svg style="left:'+x+'%;top:'+y+'%;width:'+w+'vw;height:'+w+'vw;animation-delay:-'+random()*4+'s"><use href="#spark"/></svg>');
}
let lenis,px=0,py=0,tx=0,ty=0,dirty=true;
function setupScroll(){
  lenis?.destroy();
  lenis = reduced.matches ? null : new Lenis({anchors:true,lerp:.098,smoothWheel:true});
  dirty=true;
}
setupScroll();
const moveCamera=createPier({
  reduced,
  scrollTo:(y,immediate=false)=>lenis?lenis.scrollTo(y,{immediate,force:true}):window.scrollTo(0,y),
  lock:stop=>stop?lenis?.stop():lenis?.start()
});
reduced.addEventListener('change',setupScroll);
addEventListener('pointermove', e=>{
  if(e.pointerType!=='mouse'||reduced.matches)return;
  tx=e.clientX/innerWidth-.5;ty=e.clientY/innerHeight-.5;
});
document.documentElement.addEventListener('pointerleave',()=>{tx=ty=0});
addEventListener('scroll',()=>dirty=true,{passive:true});
addEventListener('resize',()=>dirty=true);
const shift=(el,x,y)=>el.style.transform='translate3d('+x+'px,'+y+'px,0)';
const clamp=n=>Math.max(-1,Math.min(n,1));
function animate(time){
  lenis?.raf(time);
  requestAnimationFrame(animate);
  const moving=!reduced.matches&&scrollY<hero.offsetHeight&&(Math.abs(tx-px)+Math.abs(ty-py)>.001);
  if(!dirty&&!moving)return;
  const height=innerHeight, scroll=Math.max(scrollY,0), motion=reduced.matches?0:1;
  const projectY=$('.reef').getBoundingClientRect().top;
  const albumY=album.getBoundingClientRect().top;
  const duskY=dusk.getBoundingClientRect().top;
  px+=(tx-px)*.08;py+=(ty-py)*.08;
  if(scroll<hero.offsetHeight || dirty){
    const top=Math.min(scroll,height);
    moveCamera(scroll,px*motion,py*motion);
    shift(coast,px*10*motion,(py*9-top*.028)*motion);
    shift(spray,px*-82*motion,(-py*55-top*.26)*motion);
    mast.style.translate='0 '+(-top*.43*motion)+'px';
    $('.scroll').style.opacity=motion?Math.max(0,1-scroll/(height*.18)):1;
    $('.scroll').style.visibility=scroll>height*.18 && motion?'hidden':'visible';
  }
  if(dirty){
    $('header').classList.toggle('scrolled',scroll>55);
    shift(bubbles,0,clamp(projectY/height)*height*.075*motion);
    shift($('.shoal'),-clamp(projectY/height)*innerWidth*.23*motion,0);
    album.style.setProperty('--lift',clamp(albumY/height-.34)*30*motion+'px');
    shift($('.sunset'),0,-clamp(duskY/height)*height*.05*motion);
    dirty=false;
  }
}
requestAnimationFrame(animate);

const orbit=$('#orbit');
for(let i=0;i<45;i++){
  $('#dust').insertAdjacentHTML('beforeend','<circle cx="'+random()*360+'" cy="'+random()*242+'" r="'+(.45+random()*1.2)+'" opacity=".68"/>');
}
function updateOrbit(){
  const angle=Number(orbit.value)*Math.PI/180;
  $('#earth').setAttribute('transform','translate('+(180+151*Math.cos(angle))+' '+(121-88*Math.sin(angle))+')');
  $('output').value=orbit.value+'°';
}
orbit.addEventListener('input',updateOrbit);
updateOrbit();
for(const card of all('.photos button')){
  card.addEventListener('click',()=>card.setAttribute('aria-pressed',card.getAttribute('aria-pressed')!=='true'));
}

const shells=all('.find'), collected=new Set();
let toast;
function showHunt(){
  const done=collected.size===shells.length;
  const left=['di pantai','di bawah air','di album'].filter((_,i)=>!collected.has(i));
  $('#gift').hidden=!done;
  $('#huntTitle').textContent=done?'Lengkap!':'Berburu kerang';
  $('#hint').textContent=done?'Ketiga kerang sudah ketemu. Ini kartu pos dari perjalananmu.':'Kumpulkan tiga kerang merah muda untuk membuka kartu pos. Cari '+left.join(', ')+'.';
  $('.message').hidden=true;
  lenis?.stop();
  dialog.showModal();
}
shells.forEach((b,i)=>{
  b.innerHTML='<svg aria-hidden="true"><use href="#shell"/></svg>';
  b.addEventListener('click',()=>{
    collected.add(i);b.hidden=true;
    $('.count span').textContent=collected.size+'/3';
    if(collected.size===3){showHunt();return}
    const message=$('.message');
    message.textContent='Kerang terkumpul! '+collected.size+' dari 3';
    message.hidden=false;
    clearTimeout(toast);toast=setTimeout(()=>message.hidden=true,1900);
  });
});
$('.count').onclick=showHunt;
$('#close').onclick=()=>dialog.close();
dialog.onclose=()=>lenis?.start();
dialog.addEventListener('click',e=>{
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)dialog.close();
});
