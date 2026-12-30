// Selected screens from the team's milestone 2 prototype, in task order.
const screens=[
  ["Home", "At Academya Arkavidia 11.0 ITB, our team designed SIMAWA Mobile, a scholarship app concept. I worked on UX research, high-fidelity screens and the interactive prototype.", "Scholarship overview and upcoming deadlines"],
  ["Finding scholarships", "Students told us they relied on friends and social media to find scholarships. We brought programs together and added filters based on student profiles.", "Scholarship listings with filters and profile matches"],
  ["Checking eligibility", "Maira and I mapped the student journey. I focused on document preparation so students could check eligibility before gathering paperwork.", "Program requirements compared with semester, GPA and scholarship status"],
  ["Saving a draft", "One student lost a file after uploading the wrong format. We added a status for each document so students could see what was saved and what was missing.", "Four of five documents saved, with proof of income missing"],
  ["Tracking an application", "We asked four students to check their application status and respond to revision requests in our Android prototype. Applications needing attention appear above the history.", "Revision request, deadline and application history"],
  ["Replacing a document", "We placed the rejection reason and deadline next to the upload button. Students can replace the incorrect letter and keep the other four documents.", "Proof of income outside the accepted period and an option to replace it"]
]

export function simawaPrint(src){
  const images=[2,1,5].map(i=>`<img src="${src('simawa-'+i)}" loading="lazy" decoding="async" alt="" width="720" height="1560">`)
  return `<span class="phone-spread" aria-hidden="true">${images.join('')}</span>
    <span>Explore ${screens.length} screens ↗</span>`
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
    notes.querySelector('small').textContent='SIMAWA　 /　0'+(current+1)+'　of　0'+screens.length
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
