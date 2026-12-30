function luminance(hex){
  const [r,g,b]=hex.slice(1).match(/../g).map(pair=>{
    const c=parseInt(pair,16)/255
    return c<=.04045?c/12.92:((c+.055)/1.055)**2.4
  })
  return .2126*r+.7152*g+.0722*b
}
function contrast(a,b){
  return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)
}

export function setupLab(){
  const lab=document.querySelector('.lab')
  const preview=document.querySelector('.simulation')
  const compare=lab.querySelector('button[type=button]')
  const output=lab.querySelector('output')
  const colors=[...lab.querySelectorAll('[type=color]')]
  function render(comparing=false){
    const values={}
    for(const picker of colors){
      const color=comparing?picker.defaultValue:picker.value
      preview.style.setProperty('--'+picker.name,color)
      values[picker.name]=luminance(color)
    }
    const type=comparing?'Modern':lab.elements.type.value
    preview.dataset.type=type
    const {paper,text,action}=values
    preview.style.setProperty('--btn',action>.179?'black':'white')
    compare.disabled=lab.elements.type.value==='Modern' && colors.every(c=>c.value===c.defaultValue)
    compare.setAttribute('aria-pressed',String(comparing))
    compare.textContent=comparing?'Back to your design':'View original'
    const ratio=contrast(paper,text)
    const warnings=[]
    if(ratio<4.5)warnings.push('text')
    if(contrast(paper,action)<3)warnings.push('button')
    if(contrast(paper,values['accent-ui'])<3)warnings.push('planet')
    const note=warnings.length?'Increase contrast for '+warnings.join(', ')+'.':'Contrast is sufficient.'
    output.textContent=(comparing?'Original · ':'')+type+' · Text '+ratio.toFixed(1)+':1 · '+note
  }
  for(const picker of colors){
    const hex=picker.nextElementSibling
    picker.oninput=()=>{
      hex.value=picker.value
      hex.removeAttribute('aria-invalid')
      render()
    }
    hex.oninput=()=>{
      if(!/^#?[a-f0-9]{6}$/i.test(hex.value)){
        hex.setAttribute('aria-invalid','true')
        output.textContent='Enter six HEX digits, e.g. #ab72ff.'
        return
      }
      hex.removeAttribute('aria-invalid')
      picker.value='#'+hex.value.replace('#','')
      render()
    }
    hex.onblur=()=>{
      if(hex.hasAttribute('aria-invalid'))picker.oninput()
      else hex.value=picker.value
    }
  }
  lab.onsubmit=e=>e.preventDefault()
  lab.onchange=e=>{if(e.target.type==='radio')render()}
  lab.onreset=()=>setTimeout(()=>render(),0)
  compare.onclick=()=>render(compare.getAttribute('aria-pressed')!=='true')
  render()
}
