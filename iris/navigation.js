export function navigation(){
  const nav=document.querySelector('.site-nav')
  const menu=nav.querySelector('button')
  const links=[...nav.querySelectorAll('a')]
  const sections=links.map(link=>document.querySelector(link.hash))
  // Native fragment navigation also needs a focusable target in reduced motion.
  for(const section of [...sections,...document.querySelectorAll('.album article')]){
    section.tabIndex=-1
  }
  const process=links.findIndex(link=>link.hash==='#process')
  const mobile=matchMedia('(max-width: 940px)')
  const expanded=()=>menu.getAttribute('aria-expanded')==='true'
  function setMenu(value){
    menu.setAttribute('aria-expanded',String(value))
    nav.classList.toggle('open',value)
  }
  menu.onclick=()=>setMenu(!expanded())
  document.addEventListener('pointerdown',event=>{
    if(expanded()&&!nav.contains(event.target))setMenu(false)
  })
  nav.addEventListener('click',event=>{
    if(event.target.closest('a') && expanded()){
      setMenu(false)
      menu.focus({preventScroll:true})
    }
  })
  nav.addEventListener('focusout',event=>{
    if(!nav.contains(event.relatedTarget))setMenu(false)
  })
  document.addEventListener('keydown',event=>{
    if(expanded() && event.key==='Escape'){
      setMenu(false)
      menu.focus({preventScroll:true})
    }
  })
  mobile.addEventListener('change',()=>setMenu(false))

  // Cache section starts so smooth scrolling only touches the active link.
  let starts=[],active,compact
  function update(){
    const here=scrollY+innerHeight*.31
    // The album's iris reveals the light study before its section reaches the top.
    const index=Math.max(0,starts.findLastIndex((y,i)=>here>=y-(i===process&&document.body.classList.contains('moving')?innerHeight*.27:0)))
    if(active!==links[index]){
      active?.removeAttribute('aria-current')
      active=links[index]
      active.setAttribute('aria-current','location')
      nav.classList.toggle('on-cream',active.hash==='#about'||active.hash==='#process')
    }
    const scrolled=scrollY>innerHeight*.08
    if(scrolled!==compact){
      compact=scrolled
      nav.classList.toggle('compact',compact)
    }
  }
  function measure(){
    starts=sections.map(section=>section.getBoundingClientRect().top+scrollY)
    update()
  }
  measure()
  new ResizeObserver(measure).observe(document.body)
  window.addEventListener('scroll',update,{passive:true})
  window.addEventListener('resize',measure)
}
