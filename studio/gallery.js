const projects=[
  ['STEMY','stemy','EdTech','Aku memimpin tim desain aplikasi belajar STEM untuk siswa SMA. Aku ikut menyederhanakan tombol dan membuat tur pengenalan. Tim kami meraih Best Accessibility Design di DIMAS-TI AMLI 2026.','React · TypeScript · Tailwind','STEMY','https://stemy-web.vercel.app/'],
  ['SIMAWA Mobile','simawa','Academya Arkavidia 11.0 · ITB','Aku ikut mewawancarai mahasiswa, menyusun user journey map bersama Maira, dan merancang antarmuka hi-fi serta prototipe interaktif untuk pengajuan beasiswa.','UX Research · UI Design · Prototyping',null,'https://www.figma.com/design/E5T15PiljfUKKSRy4Pxf3c/SIMAWA-Mobile?node-id=77-255'],
  ['Lumina','lumina','EdTech','Persiapan UTBK-SNBT lewat peta tujuh subtes. Siswa bisa mengikuti simulasi CBT, mempelajari kesalahan, dan menentukan materi yang perlu dilatih lagi.','React · TypeScript · Prisma','Lumina-Full-Web'],
  ['Atur.in','aturin','Produktivitas','Aku memisahkan mode demo dari login agar panitia bisa mencoba Atur.in tanpa membuat akun. Aku membagi ruang kerja menjadi tiga tingkat agar tugas pribadi, divisi, dan organisasi mudah dibedakan.','JavaScript · API · Monorepo','Web-Atur.in','https://atur-in-five.vercel.app'],
  ['TemanKampus','temankampus','Produktivitas','Satu ruang untuk mencatat tenggat tugas, memantau suasana hati, dan mengatur waktu fokus dengan timer Pomodoro.','React · Vite · Tailwind','web-temankampus'],
  ['GoldTech','goldtech','FinTech','Aku mengolah riwayat pembelian emas menjadi grafik dengan Recharts. Pengguna bisa melihat perkembangan tabungan tanpa menjumlahkan transaksi satu per satu dan menyimpan laporan dalam PDF.','React · Recharts · jsPDF','NabungEmas']
];
const previews=import.meta.glob('../beach/work/*.webp',{eager:true,query:'?url',import:'default'});
const src=id=>previews['../beach/work/'+id+'.webp'];
const $=selector=>document.querySelector(selector);
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
const last=projects.length-1;

export function createGallery({reduced,scrollTo,lock}){
 const hero=$('.hero'),intro=$('.intro'),pier=$('.pier'),rail=$('.rail'),dots=$('#markers');
 const detail=$('#detail'),inside=$('#inside'),pass=$('.pass'),cord=$('.cord');
 const cards=[], markers=[];
 let saved=new Set();
 try{saved=new Set(JSON.parse(localStorage.getItem('noya-favorites')||'[]').filter(n=>projects[n]))}catch{}
 function refreshCount(){
   $('#include').disabled=!saved.size;
   $('#include').checked=saved.size>0;
   $('#saved small').textContent=saved.size||'';
   $('#saved').setAttribute('aria-label','Proyek tersimpan, '+saved.size);
 }
 refreshCount();
 $('.postcard').onsubmit=e=>{
   e.preventDefault();
   const field=$('#draft');
   if(!field.value.trim()){field.focus();return}
   const text=field.value.trim()+($('#include').checked?'\n\nProyek yang menarik perhatianku: '+[...saved].map(i=>projects[i][0]).join(', '):'');
   location.href=$('.mail').getAttribute('href')+'?subject='+encodeURIComponent('Halo Noya!')+'&body='+encodeURIComponent(text);
 };
 function show(html){
   inside.innerHTML=html;
   if(!detail.open){lock(true);detail.showModal()}
   detail.scrollTop=0;
   $('.dismiss').focus({preventScroll:true});
 }
 function close(){detail.close()}
 $('.dismiss').onclick=close;
 $('.profile').onclick=()=>show('<h2 id="detailTitle">Hai, aku Noya!</h2><img class="person" alt="Noya Dzakwan Rahman" src="'+src('noya')+'"><p>Aku mahasiswa Sistem Informasi di UNNES. Aku merancang antarmuka dan mengembangkan produk digital dengan perhatian khusus pada aksesibilitas.</p><p>Di luar proyek, aku senang berburu foto dan mengeksplorasi desain web interaktif.</p><a href="'+$('.cv').href+'" target="_blank" rel="noopener">Lihat CV ↗</a>');
 $('.count').onclick=()=>{
   const missing=[...document.querySelectorAll('.find')].flatMap((el,i)=>el.hidden?[]:[['poster','piringan hitam','amplop'][i]]);
   show('<h2 id="detailTitle">Koleksi stiker</h2><div class="stickerbook">'+[...document.querySelectorAll('.find')].map(el=>'<svg class="'+(el.hidden?'found':'')+'"><use href="#sticker"/></svg>').join('')+'</div>'+(missing.length?'<p>Ketuk tiga stiker senyum untuk membuka poster. Masih ada di '+missing.join(', ')+'.</p>':'<p>Lengkap! Poster studio ini untukmu.</p><a href="/porto-folio.jpg" download="Noya-Porto-Folio.jpg">Simpan poster ↓</a>'));
 };
 detail.onclose=()=>lock(false);
 detail.addEventListener('click',e=>{
   const r=detail.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
 });
 function project(i,page=0){
   const [name,id,type,description,stack,repo,url]=projects[i];
   const slides=[['Situs',id],['Demo','stemy-demo'],['Sertifikat','dimas-ti-amli-2026']];
   const link=(text,href)=>'<a href="'+href+'" target="_blank" rel="noopener">'+text+' ↗</a>';
   show('<h2 id="detailTitle">'+name+'</h2><img id="preview" src="'+src(slides[page][1])+'" alt="'+slides[page][0]+' '+name+'">'+
     (i===0?'<div class="slides">'+slides.map(([title],n)=>'<button aria-pressed="'+(page===n)+'">'+title+'</button>').join('')+'</div>':'')+
     '<p>'+description+'</p><small>'+type+' · '+stack+'</small><button class="save"></button>'+
     (url?link('Buka situs',url):'')+(i===0?link('Coba demo','https://stemy-dimas-ti.vercel.app/#demo'):'')+
     link('GitHub','https://github.com/Mystxnla/'+repo));
   const slideButtons=inside.querySelectorAll('.slides button');
   slideButtons.forEach((button,n)=>button.onclick=()=>{
     $('#preview').src=src(slides[n][1]);
     $('#preview').alt=slides[n][0]+' '+name;
     slideButtons.forEach((b,index)=>b.setAttribute('aria-pressed',n===index));
   });
   const save=$('.save');
   function renderSave(){
     save.textContent=saved.has(i)?'★ Tersimpan':'☆ Simpan';
     save.setAttribute('aria-pressed',saved.has(i));
     refreshCount();
   }
   save.onclick=()=>{
     if(saved.has(i))saved.delete(i);else saved.add(i);
     try{localStorage.setItem('noya-favorites',JSON.stringify([...saved]))}catch{}
     renderSave();
   };
   renderSave();
 }
 $('.certificate').onclick=()=>project(0,2);
 $('#saved').onclick=()=>{
   show('<h2 id="detailTitle">Proyek tersimpan</h2>'+(saved.size?
   [...saved].map(i=>'<button class="list" data-item="'+i+'"><img alt="" src="'+src(projects[i][1])+'">'+projects[i][0]+' ↗</button>').join(''):
   '<p>Buka kartu proyek di galeri dan pilih Simpan. Favoritmu akan tersedia di browser ini.</p><a id="visit" href="#proyek">Ke galeri ↓</a>'));
   inside.querySelectorAll('.list').forEach(b=>b.onclick=()=>project(+b.dataset.item));
   if($('#visit'))$('#visit').onclick=e=>{e.preventDefault();close();setTimeout(()=>go(0),50)};
 };
 $('#light').onclick=()=>{
   const on=document.body.classList.toggle('night');
   $('#light').setAttribute('aria-pressed',on);
   $('#light').title=on?'Mode terang':'Mode malam';
   $('#light').setAttribute('aria-label',$('#light').title);
   $('#light svg').innerHTML=on?'<circle cx="12" cy="12" r="5"/><path d="M12 1V4M12 20V23M1 12H4M20 12H23M4 4L6 6M18 18L20 20M4 20L6 18M18 6L20 4"/>':'<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/>';
 };

 // The badge and cord share one attachment point. Horizontal displacement swings back on release.
 let hold=null,dragged=false;
 pass.onpointerdown=e=>{
   if(e.button!==0)return;
   hold=[e.clientX,e.clientY];dragged=false;pass.setPointerCapture(e.pointerId);
   pass.style.transition=cord.style.transition='none';
 };
 pass.onpointermove=e=>{
   if(!hold)return;
   const x=clamp(e.clientX-hold[0],-innerWidth*.23,innerWidth*.23);
   const y=clamp(e.clientY-hold[1],-80,100);
   if(Math.abs(x)+Math.abs(y)>5)dragged=true;
   pass.style.transform='translate('+x+'px,'+y+'px) rotate('+(-x*.18)+'deg)';
   cord.style.transform='translate('+x+'px,'+y+'px) rotate('+(x*.08)+'deg)';
 };
 pass.onlostpointercapture=()=>{
   hold=null;
   pass.style.transition=cord.style.transition='transform .75s cubic-bezier(.25,1.85,.44,.96)';
   pass.style.transform=cord.style.transform='';
 };
 pass.onclick=e=>{
   if(dragged&&e.detail){dragged=false;return}
   show('<h2 id="detailTitle">Remielle</h2><img alt="Remielle" src="'+$('.pass img').src+'"><p>Karakter favoritku dari Zenless Zone Zero.</p><small>Ilustrasi resmi © HoYoverse</small><a href="https://zenless.hoyoverse.com/en-us/news/165585" target="_blank" rel="noopener">Sumber wallpaper ↗</a>');
 };

 let first=0,travel=1,step=1,gap=1,current=-1,drag=null,skipClick=false,focusIndex=null;
 function measure(){
   first=$('#proyek').offsetTop;
   travel=hero.offsetHeight-$('.world').offsetHeight;
   step=Math.max(1,(travel-first-innerHeight*.2)/last);
   gap=cards[0].offsetWidth*1.14;
 }
 function go(i){
   if(reduced.matches){cards[i].scrollIntoView({block:'center'});return}
   scrollTo(first+step*clamp(i,0,last));
 }
 projects.forEach(([name,id,type],i)=>{
   const card=document.createElement('button');
   card.className='print';
   card.innerHTML='<img draggable="false" src="'+src(id)+'" alt=""><span>'+name+'<b>'+type+' ↗</b></span>';
   card.onclick=e=>{if((!skipClick||!e.detail)&&!detail.open)project(i)};
   rail.append(card);cards.push(card);
   const dot=document.createElement('button');
   dot.setAttribute('aria-label','Lihat '+name);
   dot.onclick=()=>go(i);
   dots.append(dot);markers.push(dot);
 });
 $('#previous').onclick=()=>go(current-1);
 $('#next').onclick=()=>go(current+1);
 document.querySelectorAll('a[href="#proyek"]').forEach(link=>{
   link.addEventListener('click',e=>{
     if(e.detail!==0)return;
     if(reduced.matches)cards[0].focus({preventScroll:true});
     else if(!pier.inert&&current===0)cards[0].focus({preventScroll:true});
     else focusIndex=0;
   });
 });
 pier.addEventListener('keydown',e=>{
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
     e.preventDefault();
     const focused=cards.indexOf(document.activeElement);
     const target=clamp((focused<0?current:focused)+(e.key==='ArrowRight'?1:-1),0,last);
     if(focused>=0)cards[target].focus({preventScroll:true});
     go(target);
   }
 });
 const world=$('.world');
 world.onpointerdown=e=>{
   skipClick=false;
   focusIndex=null;
   if(reduced.matches||e.button!==0||e.target.closest('.arrows,a,.pass,.find,.profile'))return;
   drag={start:e.clientX,y:window.scrollY,el:e.target.closest('.print')||world};
 };
 world.onpointermove=e=>{
   if(!drag)return;
   const dx=drag.start-e.clientX;
   if(Math.abs(dx)<6&&!skipClick)return;
   drag.el.setPointerCapture(e.pointerId);
   skipClick=true;
   const start=drag.y<first?drag.y/first-1:(drag.y-first)/step;
   const plane=clamp(start+dx/gap,-1,last);
   scrollTo(first+plane*(plane<0?first:step),true);
 };
 world.onpointerup=e=>{
   if(drag&&skipClick){
     if(window.scrollY<first*.5)scrollTo(0);
     else go(Math.round((window.scrollY-first)/step));
   }else if(drag && e.pointerType==='touch' && cards.includes(drag.el)){
     // A captured touch following a swipe can finish without a synthetic click.
     skipClick=true;
     project(cards.indexOf(drag.el));
   }
   drag=null;
 };
 world.onpointercancel=()=>{drag=null;skipClick=false};
 window.addEventListener('resize',measure);
 new ResizeObserver(measure).observe(hero);
 measure();

 return (y,px,py)=>{
   const quiet=reduced.matches;
   const t=quiet?1:clamp(y/first,0,1);
   const pos=clamp((y-first)/step,0,last);
   const index=Math.round(pos);
   $('.city').style.opacity=quiet||t>0?1:0;
   $('.skyline').style.translate=quiet?'0':' '+(7-pos*3+px*1.5)+'% 0';
   $('.roofs').style.translate=quiet?'0':' '+(9-pos*4.5+px*1.6)+'% 0';
   const open=t>.55;
   intro.inert=!quiet&&open;
   pier.inert=!open;
   if(open&&focusIndex===index){
     cards[index].focus({preventScroll:true});
     focusIndex=null;
   }
   // Slide the paper past the skyline without blending two sets of text together.
   intro.style.transform=quiet?'':'translate3d('+(-113*t)+'%,0,'+t*125+'px) rotateY('+t*18+'deg) rotateZ('+(-4*t)+'deg)';
   pier.style.opacity=quiet?1:clamp(t*3,0,1);
   pier.style.transform=quiet?'':'translate3d('+(1-t)*113+'%,0,'+(t-1)*240+'px) rotateY('+(t-1)*26+'deg)';
   if(current!==index){
     current=index;
     $('.gallery-title output').textContent='0'+(index+1)+' / 05';
     markers.forEach((m,i)=>m.setAttribute('aria-current',i===index));
     $('#previous').disabled=index===0;
     $('#next').disabled=index===last;
   }
   cards.forEach((card,i)=>{
     const d=i-pos;
     card.tabIndex=quiet||Math.abs(d)<.65?0:-1;
     card.style.zIndex=10-Math.round(Math.abs(d)*2);
     if(quiet){card.style.transform='';card.style.opacity=1;return}
     const distance=clamp(d,-1,1);
     const depth=Math.abs(distance);
     const swing=Math.sin(d*Math.PI)*6;
     card.style.transform='translate3d('+(d*gap-px*16)+'px,'+(-d*gap*.052+py*4)+'px,'+(-depth*gap*.32)+'px) rotateY('+(-distance*26+px*10)+'deg) rotateZ('+(-3+swing+px*4)+'deg) rotateX('+(-py*9)+'deg)';
     card.style.opacity=clamp(2.1-Math.abs(d),0,1);
   });
 };
}

export {projects,src}
