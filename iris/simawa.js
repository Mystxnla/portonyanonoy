// Selected screens from the team's milestone 2 prototype, in task order.
const screens=[
  ['Beranda','Di Academya Arkavidia 11.0 ITB, tim kami merancang SIMAWA Mobile, konsep aplikasi beasiswa. Aku terlibat dari riset UX hingga desain hi-fi dan prototipe interaktif.','Ringkasan program beasiswa dan daftar tenggat terdekat'],
  ['Mencari beasiswa','Dari wawancara, kami tahu mahasiswa mencari informasi lewat teman dan media sosial. Kami mengumpulkan program di satu tempat dan menambahkan filter sesuai profil.','Katalog beasiswa dengan filter dan penanda kesesuaian profil'],
  ['Cek kelayakan','Saat menyusun user journey map bersama Maira, aku memetakan tahap persiapan berkas. Di layar ini, mahasiswa bisa membandingkan syarat dengan profilnya sebelum mengurus dokumen.','Perbandingan semester, IPK, dan status beasiswa dengan syarat program'],
  ['Menyimpan draf','Seorang responden pernah salah mengunggah format berkas dan kehilangan file. Kami menampilkan status setiap dokumen agar mahasiswa tahu apa yang tersimpan dan apa yang masih kurang.','Empat dari lima dokumen tersimpan, surat penghasilan belum diunggah'],
  ['Melacak pengajuan','Dalam uji prototipe di Android, empat mahasiswa diminta memeriksa status dan menindaklanjuti permintaan perbaikan. Pengajuan yang perlu tindakan muncul di atas riwayat.','Permintaan perbaikan dengan tenggat dan riwayat pengajuan'],
  ['Memperbaiki berkas','Di prototipe ini, alasan penolakan dan tenggat muncul di dekat tombol ganti berkas. Mahasiswa cukup mengganti surat yang keliru. Empat dokumen lainnya tetap tersimpan.','Surat penghasilan di luar periode yang diterima dan tombol pilih berkas pengganti']
]

export function simawaPrint(src){
  const images=[2,1,5].map(i=>`<img src="${src('simawa-'+i)}" loading="lazy" decoding="async" alt="" width="720" height="1560">`)
  return `<span class="phone-spread" aria-hidden="true">${images.join('')}</span>
    <span>Jelajahi ${screens.length} layar ↗</span>`
}

export function setupSimawa(dialog,src,setZoom){
  const notes=dialog.querySelector('.screen-notes')
  const viewport=dialog.querySelector('.viewport')
  const image=viewport.querySelector('img')
  let current=0
  function show(index){
    current=(index+screens.length)%screens.length
    const [title,text,alt]=screens[current]
    image.src=src('simawa-'+(current+1))
    image.alt=alt
    notes.querySelector('small').textContent='SIMAWA　 /　0'+(current+1)+'　dari　0'+screens.length
    notes.querySelector('h3').textContent=title
    notes.querySelector('p').textContent=text
    setZoom(false)
  }
  const [prev,next]=notes.querySelectorAll('button')
  prev.onclick=()=>show(current-1)
  next.onclick=()=>show(current+1)
  dialog.addEventListener('keydown',event=>{
    if(notes.hidden || dialog.classList.contains('enlarged'))return
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
      event.preventDefault()
      show(current+(event.key==='ArrowLeft'?-1:1))
    }
  })
  let start
  viewport.addEventListener('touchstart',event=>{
    start=event.touches.length===1?event.touches[0]:null
  },{passive:true})
  viewport.addEventListener('touchend',event=>{
    if(!start||notes.hidden||dialog.classList.contains('enlarged'))return
    const end=event.changedTouches[0]
    const dx=end.clientX-start.clientX
    if(Math.abs(dx)>Math.max(45,Math.abs(end.clientY-start.clientY)*1.6))show(current+(dx<0?1:-1))
    start=null
  },{passive:true})
  return enabled=>{
    dialog.classList.toggle('simawa-preview',enabled)
    notes.hidden=!enabled
    if(enabled)show(0)
  }
}
