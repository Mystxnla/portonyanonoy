import Lenis from 'lenis';
import {createGallery} from './gallery.js';
import cv from '../CV.pdf?url';
const $=s=>document.querySelector(s);
const all=s=>Array.from(document.querySelectorAll(s));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
$('.cv').href=cv;

const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const line='<div>'+repeat(2,()=>['UI/UX Design','Semarang, ID','Creative Development','Noya Dzakwan Rahman','Accessibility'].map(t=>t+'<b>✳</b>').join(''))+'</div>';
$('.ticker').innerHTML=line+line;
function skyline(layer,seed){
  const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
  const blocks=repeat(32,i=>{
    const x=i*58,y=Math.round(65+random()*302);
    const top=i%4===0?'<path d="M10 0V-22H47V0M31 -22V-80" stroke="currentColor" stroke-width="3"/>':'';
    const windows=repeat(16,j=>'<rect fill="'+(random()>.74?'#e7ff74':'#182872')+'" opacity="'+(random()*.5+.19)+'" x="'+(8+j%4*12)+'" y="'+(10+Math.floor(j/4)*17)+'" width="7" height="10"/>');
    return '<g transform="translate('+x+' '+y+')">'+top+'<rect width="60" height="530"/>'+windows+'</g>';
  });
  const lines=layer==='.roofs'?'<g fill="none" stroke="#15226b"><path stroke-width="11" d="M212 530L203 25M127 53H278M1427 516L1444 54M1378 82H1510"/><path stroke-width="2.4" d="M0 91L205 65Q700 385 1444 88L1820 162M0 44L205 41Q690 264 1444 75L1820 130M0 66L205 37Q680 240 1444 70L1820 121"/></g>':'';
  $(layer).innerHTML='<svg viewBox="0 0 1800 500" fill="currentColor" preserveAspectRatio="none">'+blocks+lines+'</svg>';
}
skyline('.skyline',101);
skyline('.roofs',67);
let lenis,dirty=true;
function setup(){
 lenis?.destroy();
 lenis=reduced.matches?null:new Lenis({anchors:true,lerp:.1});
 dirty=true;
}
setup();
reduced.addEventListener('change',setup);
const camera=createGallery({
  reduced,
  scrollTo:(y,immediate=false)=>lenis?lenis.scrollTo(y,{immediate,force:true}):window.scrollTo(0,y),
  lock:stop=>stop?lenis?.stop():lenis?.start()
});
let x=0,y=0,tx=0,ty=0;
const hero=$('.hero'),deck=$('.deck'),contact=$('#kontak'),story=$('#cerita'),envelope=$('.envelope');
const links=all('nav a'),progress=$('.progress');
const depth=[['.matrix',9],['.poster',18],['.artist',-26],['.doodles',-50],['.mast',-7]].map(([sel,n])=>[$(sel),n]);
addEventListener('pointermove',e=>{
 if(reduced.matches||e.pointerType!=='mouse')return;
 tx=e.clientX/innerWidth-.5;ty=e.clientY/innerHeight-.5;
});
document.documentElement.addEventListener('pointerleave',()=>{tx=ty=0});
addEventListener('scroll',()=>dirty=true,{passive:true});
addEventListener('resize',()=>dirty=true);
const clamp=v=>Math.max(-1,Math.min(1,v));
let last=-1;
function render(time){
 lenis?.raf(time);
 requestAnimationFrame(render);
 const moving=!reduced.matches&&scrollY<hero.offsetHeight&&(Math.abs(x-tx)+Math.abs(y-ty)>.001);
 if(!moving&&!dirty)return;
 const height=innerHeight,scale=reduced.matches?0:Math.min(1,innerWidth/1050);
 const active=contact.getBoundingClientRect().top<height*.48?3:story.getBoundingClientRect().top<height*.48?2:$('#proyek').getBoundingClientRect().top<height*.24?1:0;
 const p=scrollY/Math.max(1,document.documentElement.scrollHeight-height);
 if(last!==active){
  links.forEach((a,i)=>{if(i===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
  last=active;
 }
 x+=(tx-x)*.09;y+=(ty-y)*.09;
 camera(Math.max(scrollY,0),x*scale,y*scale);
 for(const [el,f] of depth)el.style.transform='translate3d('+(x*scale*f)+'px,'+(y*scale*f*.8)+'px,0)';
 if(dirty){
  progress.style.transform='scaleX('+p+')';
  const offset=clamp(story.getBoundingClientRect().top/height)*scale;
  deck.style.transform='translateY('+(offset*42)+'px) rotate('+(-6+offset*14)+'deg)';
  envelope.style.rotate=(6+clamp(contact.getBoundingClientRect().top/height)*scale*15)+'deg';
 }
 dirty=false;
}
requestAnimationFrame(render);

// The record is a four-position selector. Its movement has no audio track.
const tracks=[
 ['2021–24','IT Club','Mulai dari dua sisi layar','Di IT Club SMAN 48 Jakarta, aku belajar pemrograman dan desain grafis. Aku mulai penasaran bagaimana keputusan visual berubah menjadi antarmuka yang bisa dipakai.'],
 ['2025','HIMA ILKOM','Dari Jakarta ke Semarang','Aku mulai kuliah Sistem Informasi di UNNES. Saat magang di HIMA ILKOM, aku belajar menyusun program kerja bersama teman-teman dari berbagai divisi.'],
 ['2025–26','Kepanitiaan','Di balik acara kampus','Di TECHNOFEST, Computer Science Show, dan INTERFACE, aku ikut menyiapkan acara dan mengatur operasional saat kegiatan berlangsung.'],
 ['2026','STEMY','Best Accessibility Design','Sebagai ketua tim STEMY di DIMAS-TI AMLI Nasional, aku dan tim membuat tur pengenalan, menyederhanakan tombol, dan menguji kemudahan penggunaan dengan System Usability Scale.']
];
const vinyl=$('.vinyl'),list=$('#tracks');
list.innerHTML=tracks.map(([year,name],i)=>'<button><b>0'+(i+1)+'</b><span>'+name+'</span><small>'+year+'</small><i>↗</i></button>').join('');
const selectors=all('#tracks button');
let turn=0,pivot=null,spun=false;
function setTrack(n){
 turn=n;
 const index=(n%4+4)%4;
 const [year,,title,copy]=tracks[index];
 $('#year').textContent=year;
 $('#caption').textContent=copy;
 $('#chapter').textContent=title;
 $('.certificate').hidden=index!==3;
 selectors.forEach((button,i)=>button.setAttribute('aria-pressed',i===index));
 vinyl.style.rotate=(turn*90)+'deg';
 $('.tonearm').style.rotate=(index*5-12)+'deg';
}
selectors.forEach((button,i)=>button.onclick=()=>setTrack(turn+((i-turn%4+6)%4)-2));
setTrack(0);
function angle(e){return Math.atan2(e.clientY-pivot.y,e.clientX-pivot.x)*180/Math.PI}
vinyl.onpointerdown=e=>{
 if(e.button!==0)return;
 const rect=vinyl.getBoundingClientRect();
 pivot={x:rect.left+rect.width/2,y:rect.top+rect.height/2,amount:0};
 pivot.a=angle(e);spun=false;vinyl.setPointerCapture(e.pointerId);
 vinyl.style.transition='none';
};
vinyl.onpointermove=e=>{
 if(!pivot)return;
 const a=angle(e);
 pivot.amount+=((a-pivot.a+540)%360)-180;
 pivot.a=a;
 if(Math.abs(pivot.amount)>7)spun=true;
 if(spun)vinyl.style.rotate=(turn*90+pivot.amount)+'deg';
};
vinyl.onlostpointercapture=()=>{
 if(!pivot)return;
 vinyl.style.transition='';
 if(spun)setTrack(turn+(Math.round(pivot.amount/90)||Math.sign(pivot.amount)));
 pivot=null;
};
vinyl.onclick=e=>{if(!spun||!e.detail)setTrack(turn+1)};
vinyl.onkeydown=e=>{
 if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();setTrack(turn+(e.key==='ArrowRight'?1:-1))}
};
let toastTimer;
function toast(t){
 const m=$('.message');
 m.textContent=t;m.hidden=false;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>m.hidden=true,2100);
}
const stickers=all('.find');
let count=0;
for(const s of stickers){
 s.innerHTML='<svg aria-hidden="true"><use href="#sticker"/></svg>';
 s.onclick=()=>{
  s.hidden=true;
  $('.count span').textContent=(++count)+'/3';
  if(count===3){$('.message').hidden=true;$('.count').click()}
  else toast('Stiker ditemukan! '+count+' / 3');
 };
}
$('.letter').onclick=()=>{
 const open=envelope.classList.toggle('open');
 $('.letter').setAttribute('aria-expanded',open);
 $('.letter').setAttribute('aria-label',open?'Tutup kartu pesan':'Buka kartu pesan');
 $('.postcard').inert=!open;
 if(open)$('#draft').focus({preventScroll:true});
};
$('.copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('.mail').href.slice(7));toast('Alamat email disalin.')}
 catch{const r=document.createRange();r.selectNodeContents($('.mail'));getSelection().removeAllRanges();getSelection().addRange(r);toast('Pilih Salin untuk menyalin alamat.')}
};
