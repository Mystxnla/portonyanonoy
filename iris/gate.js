const flowers=new Path2D('M0 -204C-6 -223 -12 -219 -32 -212Q-28 -234 -6 -220Q-19 -231 0 -243Q19 -231 6 -220Q28 -234 32 -212C12 -219 6 -223 0 -204Z')
const stems=new Path2D('M-82 -198Q-23 -187 0 -219Q23 -187 82 -198M-80 -192Q-25 -171 0 -218Q25 -171 80 -192')
const emblems={
  stemy:[0,-80,70,-120,163,-117,277,-104,220,0,156,73,123,88,54,107,0,80],
  lumina:[0,-178,85,-174,135,-210,112,-112,129,0,135,66,156,160,55,209,0,178],
  aturin:[0,-230,95,-193,77,-81,190,-141,238,0,191,94,76,73,116,185,0,230],
  temankampus:[0,-18,154,-240,192,-171,231,-92,210,0,231,92,192,171,154,240,0,18],
  goldtech:[0,-168,67,-168,131,-168,181,-85,224,0,168,57,112,111,56,171,0,230]
}
const circle=[0,-203,84,-203,144,-144,203,-84,203,0,203,84,144,144,84,203,0,203]

export function createGate(canvas,id){
  const context=canvas.getContext('2d')
  const state={scale:0,tilt:79,rotation:-98,morph:0,emblem:1,rim:0}
  function release(){
    if(canvas.width!==1 || canvas.height!==1){
      canvas.width=1
      canvas.height=1
    }
  }
  // This is the scroll-driven rendering boundary. A Rive renderer can consume the same state.
  function draw(progress){
    if(!context || progress<=0 || progress>=.78){release();return}
    const width=canvas.clientWidth,height=canvas.clientHeight
    if(!width || !height)return
    const density=Math.min(devicePixelRatio,width<700?1.15:1.5,Math.sqrt(1600000/(width*height)))
    const pixelWidth=Math.round(width*density),pixelHeight=Math.round(height*density)
    if(canvas.width!==pixelWidth || canvas.height!==pixelHeight){
      canvas.width=pixelWidth
      canvas.height=pixelHeight
    }
    const style=getComputedStyle(canvas)
    const x=parseFloat(style.getPropertyValue('--gx'))*width/100
    const y=parseFloat(style.getPropertyValue('--gy'))*height/100
    const unit=Math.max(width,height)*state.scale/1000
    const metal='#e7c486'
    context.setTransform(density,0,0,density,0,0)
    context.clearRect(0,0,width,height)
    context.translate(x,y)
    context.scale(unit*Math.cos(state.tilt*Math.PI/180),unit)
    context.rotate(state.rotation*Math.PI/180)
    if(state.emblem>.01){
      const shape=emblems[id].map((value,i)=>value+(circle[i]-value)*state.morph)
      context.globalAlpha=state.emblem
      context.beginPath()
      context.moveTo(shape[0],shape[1])
      for(let sign of [1,-1]){
        for(let i=2;i<shape.length;i+=4)
          context.quadraticCurveTo(shape[i]*sign,shape[i+1]*sign,shape[i+2]*sign,shape[i+3]*sign)
      }
      context.closePath()
      context.fillStyle='#342246'
      context.fill()
      context.strokeStyle=metal
      context.lineWidth=6
      context.stroke()
    }
    context.globalAlpha=state.rim
    const brass=context.createLinearGradient(-220,-150,220,150)
    brass.addColorStop(0,'#986342')
    brass.addColorStop(.3,'#fff0b8')
    brass.addColorStop(.55,'#b48254')
    brass.addColorStop(.82,'#ffe8aa')
    function ring(radius,weight,color){
      context.beginPath()
      context.arc(0,0,radius,0,Math.PI*2)
      context.lineWidth=weight
      context.strokeStyle=color
      context.stroke()
    }
    ring(203,33,'#261735')
    for(const [radius,weight] of [[185,6],[191,1],[220,4],[228,1]])ring(radius,weight,brass)
    context.setLineDash([1.2,5.08])
    ring(240,4,brass)
    context.setLineDash([])
    for(let i=0;i<8;i++){
      context.fillStyle=brass
      context.fill(flowers)
      context.strokeStyle=metal
      context.lineWidth=1
      context.stroke(stems)
      context.rotate(Math.PI/4)
    }
    context.globalAlpha=1
  }
  return {state,draw,release}
}
