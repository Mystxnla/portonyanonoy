// The foreground contours are in the 1672 × 941 coordinates of the masters.
// Keeping the masks and illustration in a single cover box preserves registration.
const edges = {
  contact: "M1228 941C1293 808 1488 674 1672 702V941Z"
}

// The nearest silk has independent geometry so it can move in front of the timer.
const glint = `<path fill="white" d="M-71 0Q-5 -2 -3 -5L0 -34 3 -5Q5 -2 71 0Q5 2 3 5L0 34 -3 5Q-5 2 -71 0"/>`
const silk = `
  <path d="M804 -40L459 1070" stroke="#6a0d27" stroke-width="8"/>
  <path d="M803 -40L458 1070" stroke="#e34750" stroke-width="4"/>
  <path d="M801 -40L456 1070" stroke="#ffc9b7" stroke-width="1.4"/>
  <g transform="translate(627 528) rotate(-73)">
    <g class="spark">${glint}</g>
  </g>`
const overlays={temankampus:silk}
const motifs = {
  temankampus: '<path d="M0 182L745 10L1100 510M27 941L566 0M-10 830L860 692"/>',
  contact: '<circle cx="420" cy="474" r="410"/><circle cx="420" cy="474" r="422"/><path d="M0 720L830 57M0 752L830 57"/>'
}

// Occlusion boundary, in half-resolution illustration coordinates. Light and
// passing objects disappear behind the silhouette instead of crossing a face.
const horizon = {
  temankampus:'M0 0H460Q395 78 395 166L355 190 337 227Q290 265 143 312L0 411Z M756 0H836V305L755 278Z',
  contact:'M0 0H462L396 129 211 167 235 240 437 303 469 470H0Z M656 0H836V61L711 114Z'
}
const objects = {
  temankampus:'<path d="M-920 240L920 -240" stroke="#fa5663" fill="none" stroke-width="5"/>'+glint,
  contact:'<path d="M0 -60Q2 -3 40 0Q3 3 0 60Q-3 4 -40 0Q-3 -3 0 -60" fill="#ffdda2"/>'
}

function atmosphere(frame,id){
  const shape=objects[id]
  frame.insertAdjacentHTML('beforeend',`<svg class="distance" viewBox="0 0 836 470" aria-hidden="true">
    <defs><clipPath id="sky-${id}"><path d="${horizon[id]}"/></clipPath></defs>
  <g clip-path="url(#sky-${id})"><g class="orbit-turn"><g class="drift">
      <path d="M-60 330Q260 -110 924 90M-60 349Q260 -104 924 97" stroke="currentColor" stroke-width="1" fill="none" opacity=".45"/>
  <g transform="translate(322 95) rotate(-18) scale(.46)">${shape}</g>
      <g transform="translate(768 70) rotate(30) scale(.22)">${shape}</g>
      ${Array.from({length:34},(_,i)=>`<circle cx="${(i*193)%865}" cy="${(i*i*17)%420}" r="${.6+i%3*.6}" fill="currentColor"/>`).join('')}
    </g></g></g></svg>`)
  if(id==='contact')
  frame.parentElement.insertAdjacentHTML('beforeend',`<div class="close-up" aria-hidden="true"><svg viewBox="-75 -75 150 150">${shape}</svg></div>`)
}

export function layerArt(container,id){
  const image=container.querySelector('img')
  const frame=document.createElement('div')
  frame.className='planes'
  container.prepend(frame)
  frame.innerHTML=`<svg class="depth-back" viewBox="0 0 1672 941" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">${motifs[id]}</svg>`
  frame.append(image)
  atmosphere(frame,id)
  const prop=edges[id] ? `<defs><clipPath id="edge-${id}"><path d="${edges[id]}"/></clipPath></defs>
    <image href="${image.getAttribute('src')}" width="1672" height="941" clip-path="url(#edge-${id})"/>` : overlays[id]
  frame.insertAdjacentHTML('beforeend',`<svg class="depth-front" viewBox="0 0 1672 941" aria-hidden="true"><g class="lift">${prop}</g></svg>`)

  const motion=matchMedia('(prefers-reduced-motion:no-preference)')
  const scene=container.parentElement
  const back=frame.querySelector('.depth-back')
  const front=frame.querySelector('.depth-front')
  const near=container.querySelector('.close-up')||front
  const far=frame.querySelector('.drift')
  function reset(){
    near.style.translate=far.style.translate=''
    front.style.scale=''
    back.style.translate=''
  }
  scene.addEventListener('pointermove',event=>{
    if(!motion.matches)return
    const box=scene.getBoundingClientRect()
    const x=(event.clientX-box.left)/box.width
    const y=(event.clientY-box.top)/box.height
    near.style.translate=`${(x-.5)*9}vw ${(y-.5)*9}vh`
    far.style.translate=`${(.5-x)*84}px ${(.5-y)*48}px`
    back.style.translate=`${(0.5-x)*6}% ${(0.5-y)*5}%`
    front.style.scale=String(1+(x+y)*.055)
  })
  scene.addEventListener('pointerleave',reset)
  scene.addEventListener('pointerup',event=>{if(event.pointerType==='touch')reset()})
  motion.addEventListener('change',reset)
}
