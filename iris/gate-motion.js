// Shared units for the WebGL hinges, camera and the opening onto the HTML hall.
export const leafWidth=1.55
export const doorHeight=3.84
export const fov=53
export function ease(value,start,end){
  const t=Math.max(0,Math.min(1,(value-start)/(end-start)))
  return t*t*(3-2*t)
}

export function gateMotion(progress,aspect){
  const angle=ease(progress,.31,.78)*Math.PI/2
  const approach=Math.max(8.55,5.65/aspect)
  const threshold=Math.max(6.15,4.05/aspect)
  const distance=approach-(approach-threshold)*ease(progress,0,.34)-(threshold+1.43)*ease(progress,.34,1)
  return {angle,distance}
}

export function hallOpening(progress,aspect){
  if(progress<=.31)return 'inset(0 50%)'
  if(progress>=1)return 'none'
  // The free edges recede as each leaf swings away from the visitor.
  const {angle,distance}=gateMotion(progress,aspect)
  const depth=distance+leafWidth*Math.sin(angle)
  const height=2*depth*Math.tan(fov*Math.PI/360)
  const gap=leafWidth*(1-Math.cos(angle))
  const x=Math.max(0,50-100*gap/(height*aspect))
  const y=Math.max(0,50-50*doorHeight/height)
  return 'inset('+y+'% '+x+'%)'
}
