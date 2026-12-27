const $ = sel => document.querySelector(sel);
const root = document.body;
const scene = $('#scene');
const modal = $('dialog');
const booths = ['Profil','Organisasi','Proyek','Main','Kontak'];
const sections = [
  ['Noya Dzakwan Rahman','Aku mahasiswa Sistem Informasi di Universitas Negeri Semarang. Aku suka merancang antarmuka yang mudah dipelajari, dari wireframe pertama sampai pengujian dengan pengguna.','<a href="../CV.pdf" target="_blank" rel="noopener">Lihat CV (PDF)</a>'],
  ['Dari klub ke kampus','Aku mulai belajar pemrograman dan desain grafis di IT Club SMAN 48 Jakarta. Saat magang di HIMA ILKOM UNNES, aku ikut mengoordinasikan kegiatan lintas divisi.','<p><b>2025</b> · TECHNOFEST dan Computer Science Show<br><b>2026</b> · INTERFACE</p>'],
  ['Belajar STEM lewat AR/VR','Sebagai ketua tim di kompetisi AMLI Nasional, aku dan tim merancang aplikasi pembelajaran untuk siswa SMA. Kami menambahkan tur pengenalan, menyederhanakan tombol, dan menjaga konsistensi warna.','<p>Kami menguji kemudahan penggunaan dengan System Usability Scale (SUS).</p><strong>Best Accessibility Design · AMLI Nasional</strong>'],
  ['Ikan keberuntungan','Satu dari tiga kantong berisi ikan emas. Pilih kantong dan coba keberuntunganmu!','<div id="game"></div><p aria-live="polite" id="result"></p>'],
  ['Kirim kabar','Punya ide proyek atau ingin ngobrol soal desain?','<a href="mailto:noyadzakwan@gmail.com">noyadzakwan@gmail.com</a>']
];
let seed = 332;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const repeat = (n,f) => Array.from({length:n},(_,i)=>f(i)).join('');
const colors = ['#ff65ae','#fff484','#78fff0','#f8e7ff'];
for(const size of ['large','small']){
  const rays=repeat(24,i=>'<path transform="rotate('+15*i+')" stroke="'+colors[i%3]+'" stroke-width="2" stroke-linecap="round" d="M0 14v3 M0 22v'+(i%2?10:17)+'m0 5v.5"/>');
  $('#park .track').insertAdjacentHTML('beforeend','<svg aria-hidden="true" class="burst '+size+'" viewBox="-50 -50 100 100"><g>'+rays+'</g></svg>');
}
$('#stars').innerHTML = repeat(132, () => {
  const size=1+3*rnd();
  return '<i style="left:'+rnd()*100+'%;top:'+rnd()*77+'%;width:'+size+'px;height:'+size+'px;animation-delay:-'+rnd()*6+'s"></i>';
});
$('#rim').innerHTML = [102,184,193,206].map((r,i)=>'<circle r="'+r+'" fill="none" stroke="'+['#ec92de','#ffc68a','#ed5d97','#84d3ff'][i]+'" stroke-width="4"/>').join('')+
 repeat(18,i=>'<g transform="rotate('+i*20+')"><path d="M0 0L-33 -188L33 -188Z" fill="none" stroke="#e293df" stroke-width="1.6"/><circle cy="-196" r="6" fill="#fff493"/>'+
 '<g transform="translate(0 -206) rotate('+(-i*20)+')"><g class="cabin"><rect x="-15" y="0" rx="7" width="30" height="32" stroke="#452575" stroke-width="3" fill="'+colors[i%3]+'"/><path d="M-10 6H10V18H-10Z" fill="#553494"/><path d="M0 6v12" stroke="#ffdcad" stroke-width="2"/></g></g></g>');
$('#street').innerHTML = repeat(2,k=>repeat(36,i=>{
  const y=14+130*rnd()+k*89;
  return '<g transform="translate('+46*i+' '+y+')" fill="'+(k?'#362463':'#5945a4')+'"><rect width="50" height="285"/><path d="M-6 0L23 -26L55 0Z"/>'+repeat(4,j=>'<rect x="'+(8+10*j)+'" y="'+(6+24*rnd())+'" width="5" height="8" fill="#ffb2a1" opacity="'+rnd()+'"/>')+'</g>';
}));
$('#lights svg').innerHTML='<path d="M-140 -92L0 0Q440 290 950 -32T1500 80" fill="none" stroke="#251750" stroke-width="6"/>'+
repeat(20,i=>{
  const t=(i+.2)/20, x=880*t+70*t*t, y=580*t-612*t*t;
  return '<g transform="translate('+x+' '+y+') rotate('+(12-25*t)+')"><path stroke="#29194d" stroke-width="6" d="M0 0v14"/><circle cy="20" r="15" fill="'+colors[i%3]+'" opacity=".15"/><circle cy="20" r="9" fill="'+colors[i%3]+'"/><circle cy="18" cx="-2" r="4" fill="#fff9da"/></g>';
});
$('#fx .track').innerHTML=repeat(22,i=>{
  const x=[5,39,48,92,88,4,29,96,49,14,44,81,94,37,59,3,89,68,24,7,97,46][i];
  const y=[37,19,58,34,79,70,82,61,11,22,77,7,48,91,76,53,58,13,69,89,19,29][i];
  const style='style="left:'+x+'%;top:'+y+'%;animation-delay:-'+rnd()*5+'s;';
  if(i<7) return '<svg '+style+'width:'+((i%3)+1.8)+'vw" viewBox="0 0 60 64"><use href="#shine" fill="'+colors[1+i%3]+'" stroke="#fff" stroke-width="2"/></svg>';
  return '<i '+style+'background:'+colors[i%3]+';transform:rotate('+rnd()*170+'deg) skewY(-12deg)"></i>';
});

// Each plane has its own travel distance. Animate only while catching up to the pointer.
const tracks = [...document.querySelectorAll('[data-travel]')];
let x=0,y=0,tx=0,ty=0,frame=0,inside=false,active=2,still=false;
function move(){
  x+=(tx-x)*.105;y+=(ty-y)*.105;
  for(const track of tracks){
    const amount=track.dataset.travel*Math.min(1,innerWidth/950);
    track.style.transform='translate3d('+(-x*amount)+'px,'+(-y*amount*.55)+'px,0)';
  }
  frame=Math.abs(x-tx)+Math.abs(y-ty)>.002 ? requestAnimationFrame(move) : 0;
}
function aim(a,b){
  if(still || modal.open)return;
  tx=a;ty=b;
  if(!frame)frame=requestAnimationFrame(move);
}
window.addEventListener('pointermove',e=>aim(e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1));
document.documentElement.addEventListener('pointerleave',()=>aim(0,0));
window.addEventListener('pointerup',e=>{if(e.pointerType==='touch')aim(0,0)});
function setMotion(stop){
  still=stop;root.classList.toggle('still',stop);
  $('#toggle use').setAttribute('href',stop?'#play':'#pause');
  const label=stop?'Aktifkan gerak':'Jeda gerak';
  $('#toggle').setAttribute('aria-label',label);$('#toggle').title=label;
  if(stop){cancelAnimationFrame(frame);x=y=tx=ty=0;move()}
}
const pref=matchMedia('(prefers-reduced-motion: reduce)');
pref.addEventListener('change',()=>setMotion(pref.matches));
setMotion(pref.matches);
$('#toggle').onclick=()=>setMotion(!still);

const planes = {sky:'Langit',park:'Kota dan bianglala',market:'Kios',lights:'Lampu gantung',hero:'Remielle',fx:'Konfeti',cover:'Judul dan tiket'};
function layerPanel(show){
  $('#inspector').hidden=!show;
  $('#layers').setAttribute('aria-expanded',show);
}
$('#layers').onclick=()=>layerPanel($('#inspector').hidden);
$('#checks').innerHTML=Object.entries(planes).reverse().map(([key,label])=>'<label><input type="checkbox" checked value="'+key+'">'+label+'</label>').join('');
function updateLayers(){
  for(const box of document.querySelectorAll('#checks input')){
    const plane=$('#'+box.value);
    plane.classList.toggle('off',!box.checked);
    plane.inert=!box.checked||inside&&['hero','cover','lights'].includes(box.value);
    box.parentElement.hidden=inside&&['hero','cover','lights'].includes(box.value);
  }
}
$('#checks').onchange=updateLayers;
function resetLayers(){
  document.querySelectorAll('#checks input').forEach(b=>b.checked=true);
  updateLayers();
}
$('#restore').onclick=resetLayers;
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#layers,#inspector'))layerPanel(false)});

function choose(i){
  active=(i+5)%5;
  const w=Math.max(innerWidth*1.04,innerHeight*1.35);
  const narrow=w>innerWidth*1.16;
  root.classList.toggle('narrow',narrow);
  const pan=Math.sign(2-active)*Math.min((w-innerWidth)/2,w*.196*Math.abs(2-active));
  $('#market').style.setProperty('--pan',(narrow?pan:0)+'px');
  $('#selected').textContent=booths[active];
  [...$('#kiosks').children].forEach(b=>b.tabIndex=narrow?-1:0);
}
function showMarket(show){
  inside=show;
  root.classList.toggle('inside',show);
  $('#plaza').hidden=$('#back').hidden=!show;
  $('.identity').hidden=show;
  $('#kiosks').inert=!show;
  layerPanel(false); resetLayers();choose(2);
  (show?$('#back'):$('#enter')).focus({preventScroll:true});
}
function explore(i){
  const [title,text,details]=sections[i];
  $('#topic').textContent=title;
  $('#story').innerHTML='<p>'+text+'</p>'+details;
  if(i===3){
    function startRound(){
      const gold=Math.floor(Math.random()*3);
      $('#game').innerHTML=repeat(3,n=>'<button>Kantong '+(n+1)+'</button>');
      $('#result').textContent='';
      [...$('#game').children].forEach((b,n)=>b.onclick=()=>{
        [...$('#game').children].forEach(item=>item.disabled=true);
        b.setAttribute('aria-pressed','true');
        $('#result').textContent=n===gold?'Dapat ikan emas!':'Ikan emasnya di kantong '+(gold+1)+'.';
        const retry=document.createElement('button');
        retry.textContent='Main lagi';retry.onclick=()=>{startRound();$('#game button').focus()};
        $('#game').append(retry);retry.focus();
      });
    }
    startRound();
  }
  modal.showModal();
}
$('#kiosks').innerHTML=booths.map(label=>'<button><span>'+label+'</span></button>').join('');
[...$('#kiosks').children].forEach((b,i)=>b.onclick=()=>explore(i));
$('#enter').onclick=$('#tickets').onclick=()=>showMarket(true);
$('#back').onclick=()=>showMarket(false);
$('#prev').onclick=()=>choose(active-1);
$('#next').onclick=()=>choose(active+1);
$('#selected').onclick=()=>explore(active);
$('#dismiss').onclick=()=>modal.close();
modal.onclick=e=>{
  const r=modal.getBoundingClientRect();
  if(e.target===modal&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))modal.close();
};
window.addEventListener('resize',()=>choose(active));
let down;
scene.onpointerdown=e=>{down=e.clientX};
scene.onpointerup=e=>{
  if(inside && down!=null && root.classList.contains('narrow') && Math.abs(e.clientX-down)>35){
    choose(active+(down>e.clientX?1:-1));
    scene.addEventListener('click',block,{capture:true,once:true});
    function block(ev){ev.stopPropagation()}
    setTimeout(()=>scene.removeEventListener('click',block,true),320);
  }
  down=null;
};
document.addEventListener('keydown',e=>{
  if(modal.open)return;
  if(e.key==='Escape'){
    if(!$('#inspector').hidden){layerPanel(false);$('#layers').focus()}
    else if(inside)showMarket(false);
  }
  if(inside && root.classList.contains('narrow') && ['ArrowRight','ArrowLeft'].includes(e.key))choose(active+(e.key==='ArrowRight'?1:-1));
});
choose(2);
