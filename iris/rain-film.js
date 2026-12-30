// Both clips share the same camera. Use the movie clock so buffering can't
// unlock the cup while the character is still holding it.
export async function rainFilm(scene,partial=false){
  const base='/__cafe/rain/'
  const names=partial?['tea-release']:['idle','sip']
  const videos=await Promise.all(names.map(name=>new Promise((resolve,reject)=>{
    const el=document.createElement('video')
    el.muted=el.playsInline=true
    el.loop=name===names[0]
    el.preload='auto'
    el.onloadeddata=()=>resolve(el)
    el.onerror=()=>reject(new Error('Cannot load '+name))
    el.src=partial?import.meta.env.BASE_URL+'salon/after-hours.mp4':base+name+'.mp4'
  })))
  const [idle,sip]=videos
  if(partial)idle.playbackRate=.9
  const frame=scene.querySelector('.cafe-camera')
  const group=document.createElement('div')
  group.className='rain-film'
  group.setAttribute('role','img')
  group.setAttribute('aria-label','Evelyn reads and sips tea at Iris Café.')
  if(sip)sip.className='coffee-render'
  group.append(...videos)
  frame.prepend(group)
  scene.classList.add('rain-ready')
  let current=idle, failed=false
  // Show the first frame while the page finishes its initial layout.
  let warming=partial, requested=false
  if(partial){
    let last=performance.now(), steady=0
    const deadline=last+600
    requestAnimationFrame(function ready(now){
      steady=now-last<25?steady+1:0
      last=now
      if(steady<4 && now<deadline)return requestAnimationFrame(ready)
      warming=false
      if(requested)playCurrent()
    })
  }
  const pause=()=>{
    requested=false
    videos.forEach(el=>el.pause())
  }
  const rewind=()=>{
    pause()
    failed=false
    current=idle
    for(const el of videos)el.currentTime=0
    if(sip)sip.style.opacity='0'
  }
  function playCurrent(){
    if(warming || !current.paused || current.ended || failed)return
    const selected=current
    current.play().catch(error=>{
      if(current===selected && error.name!=='AbortError')failed=true
    })
  }
  function draw({busy,play,reduced}){
    const next=busy && sip?sip:idle
    if(next!==current){
      current.pause()
      current=next
      current.currentTime=reduced && busy?3.2:0
      sip.style.opacity=busy?'1':'0'
      failed=false
    }
    requested=play
    if(play)playCurrent()
    else pause()
  }
  rewind()
  // The preview includes half a second of rest on either side of the seam.
  if(partial)return {film:true,continuous:true,onTime(fn){idle.ontimeupdate=fn},draw,rewind,pause,resize(){},
    get elapsed(){return idle.currentTime-.5},
    get resting(){return idle.currentTime<.5 || idle.currentTime>=idle.duration-.5}}
  return {film:true,readDuration:idle.duration,draw,rewind,pause,resize(){},get elapsed(){return sip.currentTime},
    get done(){return sip.ended||failed||!!sip.error}}
}
