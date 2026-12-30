import gsap from 'gsap'
import { sipDuration } from './cafe-pose.js'

// Locally synthesized, non-musical room tone. No audio work before opt-in.
function ambience(){
  let context,gain,filter
  return async (enabled,petals)=>{
    if(!context && !enabled)return
    if(!context){
      context=new AudioContext()
      const noise=context.createBuffer(1,context.sampleRate*4,context.sampleRate)
      const data=noise.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
      const source=context.createBufferSource()
      source.buffer=noise
      source.loop=true
      filter=context.createBiquadFilter()
      filter.type='lowpass'
      gain=context.createGain()
      gain.gain.value=0
      source.connect(filter).connect(gain).connect(context.destination)
      source.start()
    }
    filter.frequency.setTargetAtTime(petals?390:2450,context.currentTime,.12)
    gain.gain.setTargetAtTime(enabled ? .065 : 0,context.currentTime,.03)
    if(enabled)await context.resume()
    else await context.suspend()
  }
}

function reactionPose(time){
  if(time<1.16)return 'reach'
  if(time<1.53)return 'grip'
  if(time<2.84)return 'lift'
  if(time<3.64)return 'sip'
  if(time<4.94)return 'lower'
  if(time<5.22)return 'release'
  return 'return'
}

export function prepareInterlude(){
  const scene=document.querySelector('.study')
  const get=q=>scene.querySelector(q)
  const controls=Object.fromEntries([...scene.querySelectorAll('[data-cafe]')].map(b=>[b.dataset.cafe,b]))
  const {cup,lamp,weather,help,pause,sound,reset}=controls
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const audio=ambience()
  const pressed=(el,value)=>el.setAttribute('aria-pressed',String(value))
  const report=text=>{get('.cafe-status').textContent=text}
  const params=new URLSearchParams(location.search)
  const cast=import.meta.env.DEV && params.get('cast')
  const city=cast==='evelyn' && params.get('idle')==='city'
  const realtime=cast==='evelyn' && params.get('idle')==='realtime'
  const rainEntry=!city && cast!=='velina'
  const filmMode=rainEntry && !realtime
  if(filmMode)scene.classList.add('film-mode')
  for(let i=0;!filmMode && i<48;i++){
    const drop=document.createElement('i')
    drop.style.cssText='left:'+i*23%101+'%;animation-delay:-'+i*.419+'s;--speed:'+(1+i%5*.17)
    drop.style.setProperty('--rest-y',9+i*19%44+'%')
    get('.cafe-weather').append(drop)
  }
  let renderer,active=false,paused=false,busy=false,lit=true,petals=false,muted=true
  let hints=true,manualHints=false,seconds=0,elapsed=0,progress=0,lastDraw=0
  let readingTime=0
  if(rainEntry){
    cup.remove()
    help.remove()
    get('.cafe-hint').remove()
  }
  function cameraPath(){
    const p=gsap.utils.clamp(0,1,scene.cameraProgress??0)
    return rainEntry && !renderer?.baked ? .36+.64*p : p
  }
  const playing=()=>Boolean(renderer && active && !document.hidden && !paused)
  const smooth=gsap.parseEase('sine.inOut')
  let lastShot=-1
  function draw(force=false){
    if(!renderer)return
    if(renderer.clip){
      renderer.draw(progress)
      return
    }
    const reduced=reduce.matches
    const travel=renderer.baked && busy ? .8 : 0
    const time=reduced && busy ? 3.2 : Math.max(0,Math.min(sipDuration,elapsed-travel))
    const path=reduced || realtime ? .36 : progress
    // Stay at the side of the counter through the grip, then follow the lift.
    const start=renderer.baked ? 0 : 1.28*gsap.utils.clamp(0,1,(path-.7)/.14)
    const zoom=Math.min((time-start)/1.23,(sipDuration-start-time)/1.23)
    const blend=travel ? Math.min(elapsed,sipDuration+2*travel-elapsed)/travel : zoom
    let focus=busy ? smooth(gsap.utils.clamp(0,1,blend)) : 0
    if(reduced)focus=renderer.baked && busy ? 1 : 0
    if(realtime)focus=0
    const point=renderer.draw({time,seconds,lit,progress:path,focus,busy,reduced,play:playing() && !reduced})
    if(!rainEntry && !busy && (force || path!==lastShot || renderer.film)){
      lastShot=path
      cup.style.setProperty('--cup-size',point.diameter+'px')
      cup.classList.toggle('distant',path<.25)
      cup.style.left='clamp(32px,'+(50+50*point.x)+'%,100% - 32px)'
      cup.style.top=(50-50*point.y)+'%'
    }
    const pose=busy ? reactionPose(time) : !renderer.film && path>=.59 && path<=.62 ? 'eating' : 'reading'
    if(scene.dataset.shot!==String(path))scene.dataset.shot=String(path)
    if(scene.dataset.pose!==pose)scene.dataset.pose=pose
  }
  function tick(now){
    const dt=Math.min(.25,now-lastDraw)
    lastDraw=now
    const target=cameraPath()
    progress+=(target-progress)*(1-Math.exp(-dt*17))
    if(Math.abs(target-progress)<.00015)progress=target
    if(!reduce.matches)seconds+=dt
    if(rainEntry && !busy && !reduce.matches){
      readingTime+=dt
      if(readingTime >= (renderer.readDuration ?? 6)){
        readingTime=0
        busy=true
        scene.classList.add('sipping')
        draw()
        return
      }
    }
    const reacting=busy
    if(busy){
      if(renderer.film && !reduce.matches)elapsed=renderer.elapsed
      else elapsed+=dt
      const duration=reduce.matches ? 2.5 : sipDuration+(renderer.baked?1.6:0)
      if(renderer.film && !reduce.matches ? renderer.done : elapsed>=duration){
        busy=false
        elapsed=0
        scene.classList.remove('sipping')
        if(!rainEntry)report('Evelyn returns to her book.')
        sync()
      }
    }
    if(!manualHints && seconds>7 && hints)showHints(false)
    if(reduce.matches){
      if(reacting && !busy)draw()
    }else draw()
  }
  function showHints(value){
    hints=value
    scene.classList.toggle('show-hints',hints)
    pressed(help,hints)
  }
  function sync(){
    const play=playing()
    if(renderer?.clip && play && !reduce.matches)renderer.resume()
    if(!play || reduce.matches)renderer?.pause?.()
    gsap.ticker.remove(tick)
    if(renderer?.continuous)draw()
    else if(play && (!reduce.matches || busy)){
      lastDraw=gsap.ticker.time
      gsap.ticker.add(tick)
    }
    scene.classList.toggle('cafe-playing',play && !reduce.matches)
    scene.classList.toggle('dimmed',!lit)
    scene.classList.toggle('petals',petals)
    pause.textContent=paused?'Resume':'Pause animation'
    cup.setAttribute('aria-disabled',String(!renderer||paused||busy))
    lamp.querySelector('span').textContent=lit?'Light':'Dim'
    weather.querySelector('span').textContent=petals?'Petals':'Rain'
    weather.setAttribute('aria-label',petals?'Switch to rain':'Switch to petals')
    pressed(lamp,lit)
    pressed(sound,!muted)
    sound.textContent=muted?'Sound off':'Sound on'
    if(filmMode){
      pause.title=pause.textContent
      sound.title=muted?'Enable sound':'Mute'
      pause.setAttribute('aria-pressed',String(paused))
    }
    audio(!muted && play,petals).catch(()=>{
      muted=true
      sound.textContent='Sound off'
      pressed(sound,false)
      report('Audio is unavailable in this browser.')
    })
  }
  function restart(){
    paused=busy=petals=manualHints=false
    lit=muted=true
    renderer?.rewind?.()
    seconds=elapsed=readingTime=0
    progress=cameraPath()
    scene.classList.remove('sipping')
    showHints(true)
    sync()
    draw()
  }
  cup.onclick=()=>{
    if(!renderer)return report('Loading the café…')
    if(paused)return report('Resume the animation to use the cup.')
    if(busy)return report('Evelyn is still drinking.')
    busy=true
    scene.classList.add('sipping')
    report('Evelyn takes a sip…')
    draw()
    sync()
  }
  lamp.onclick=()=>{lit=!lit;sync();draw();report(lit?'Warm light on.':'Lights dimmed.')}
  weather.onclick=()=>{petals=!petals;sync();report(petals?'Petals are falling.':'It’s raining outside.')}
  sound.onclick=()=>{muted=!muted;sync()}
  pause.onclick=()=>{
    paused=!paused
    sync()
    report(paused?'Animation paused.':busy && !rainEntry?'Evelyn takes a sip…':'Animation resumed.')
  }
  help.onclick=()=>{manualHints=true;showHints(!hints);report('')}
  reset.onclick=()=>{restart();report('Café reset.')}
  reduce.addEventListener('change',restart)
  document.addEventListener('visibilitychange',sync)
  restart()

  async function masterReady(){
    if(!import.meta.env.DEV || !filmMode || busy || paused)return false
    try{
      const status=await fetch('/__cafe/rain/status.json',{cache:'no-store'})
      if(!status.ok || !(await status.json()).finished)return false
      const {rainFilm}=await import('./rain-film.js')
      if(busy || paused)return false
      const film=await rainFilm(scene)
      renderer?.pause?.()
      renderer?.dispose?.()
      renderer=film
      scene.querySelectorAll('.cafe-camera > canvas,.cafe-camera > video').forEach(el=>el.hidden=true)
      draw(true)
      sync()
      return true
    }catch(error){
      console.warn('Rain master unavailable',error)
      return false
    }
  }
  async function checkRender(){
    if(!active || document.hidden || !await masterReady())setTimeout(checkRender,60000)
  }
  async function load(){
    if(city || cast==='velina'){
      const video=get('video')
      const fan=params.get('idle')!=='afk'
      const name=city?'Evelyn':'Velina'
      const file=city?'evelyn-city':fan?'velina-fan':'velina-preview'
      video.loop=video.muted=true
      await new Promise((resolve,reject)=>{
        video.onloadeddata=resolve
        video.onerror=reject
        video.src='/animasi%20skott/'+file+'.webm'
        video.load()
      })
      scene.classList.add(city?'city-idle':'velina','clip-preview','cafe-ready')
      scene.dataset.pose=city?'idle-city':fan?'idle-fan':'idle-afk'
      get('canvas').hidden=cup.hidden=true
      video.hidden=false
      video.removeAttribute('aria-hidden')
      video.setAttribute('aria-label',city?'Evelyn waits at Iris Café.':'Velina waves her fan at Iris Café.')
      get('.cafe-panel small').textContent=city?'Evelyn · Idle City / miHoYo · Skowt':fan?'Velina · Fan / miHoYo · Skowt':'Velina · Idle (AFK) / miHoYo · Skowt'
      get('.cafe-hint').textContent='Scroll for a closer look at '+name+'.'
      renderer={
        clip:true,
        pause:()=>video.pause(),
        resume:()=>video.play().catch(()=>report('Your browser paused the video.')),
        rewind:()=>{video.currentTime=0},
        draw:p=>{
          // Keep the portrait clip near native resolution on large displays.
          const zoom=city ? Math.min(.16,Math.max(0,video.videoHeight/video.clientHeight-1)) : .18
          video.style.transform='scale('+(reduce.matches?1:1+zoom*p)+')'
        }
      }
      draw()
      sync()
      return
    }
    const canvas=get('canvas')
    if(!await masterReady()){
      if(rainEntry && !realtime){
        try{
          const {rainFilm}=await import('./rain-film.js')
          renderer=await rainFilm(scene,true)
          const loop=renderer
          loop.onTime(()=>{
            if(renderer!==loop || !playing() || reduce.matches)return
            busy=!loop.resting
            scene.dataset.pose=busy?reactionPose(loop.elapsed):'reading'
          })
          canvas.hidden=true
        }catch(error){console.warn('Rain clips unavailable',error)}
        if(import.meta.env.DEV)setTimeout(checkRender,60000)
      }
      if(!renderer){
        const {createCafe,renderedCafe}=await import('./cafe-scene.js')
        if(import.meta.env.DEV)try{
          renderer=await createCafe(canvas,realtime)
          if(realtime){
            scene.classList.add('rain-ready')
            renderer.readDuration=3
            scene.dataset.renderer='webgl'
          }
        }catch(error){
          if(realtime)throw error
        }
        if(!renderer)renderer=await renderedCafe(canvas,get('video'))
      }
    }
    new ResizeObserver(()=>{
      renderer.resize()
      draw(true)
    }).observe(get('.cafe-frame'))
    progress=cameraPath()
    draw()
    scene.classList.add('cafe-ready')
    sync()
  }
  const preload=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)return
    preload.disconnect()
    load().catch(error=>{
      console.warn('Cafe unavailable',error)
      report('The scene could not load. Select Reset to retry.')
      reset.onclick=()=>{report('');reset.onclick=restart;preload.observe(scene)}
    })
  },{rootMargin:'90% 0px'})
  preload.observe(scene)
  new IntersectionObserver(([entry])=>{
    active=entry.isIntersecting && entry.intersectionRatio>=.25
    sync()
  },{threshold:.25}).observe(scene)
}
