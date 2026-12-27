import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const {lerp,smoothstep}=T.MathUtils

function foilTitle(cover){
  const plate=document.createElement('canvas')
  plate.width=1024
  plate.height=512
  const ctx=plate.getContext('2d')
  ctx.textAlign='center'
  ctx.font='italic 150px Georgia'
  ctx.letterSpacing='-8px'
  const gradient=ctx.createLinearGradient(0,55,0,464)
  gradient.addColorStop(0,'#c9aa82')
  gradient.addColorStop(.5,'#f7f1e8')
  gradient.addColorStop(1,'#ead8cf')
  ctx.fillStyle=gradient
  ctx.shadowColor='#551f27'
  ctx.shadowOffsetY=4
  const words=cover.querySelector('h2').textContent.trim().split(/\s+/)
  words.forEach((word,i)=>ctx.fillText(word,524,216+i*134))
  ctx.font='500 25px "Space Grotesk Variable", sans-serif'
  ctx.letterSpacing='3.8px'
  ctx.fillText(cover.querySelector('span').textContent.toUpperCase(),524,426)
  const face=new T.CanvasTexture(plate)
  face.colorSpace=T.SRGBColorSpace
  return face
}

// The camera uses the HTML cover's measured dimensions so both covers occupy
// the same rectangle when the orbit finishes, including after a resize.
export async function bookCamera(host,cover){
  const loader=new T.TextureLoader()
  const maps=await Promise.allSettled(['/salon/iris-binding.webp','/salon/evelyn-desktop.webp'].map(url=>loader.loadAsync(url)))
  if(maps.some(r=>r.status==='rejected')){
    maps.forEach(r=>r.value?.dispose())
    throw new Error('Missing desk texture')
  }
  const [binding,wood]=maps.map(r=>r.value)
  let renderer
  try{
    renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})
  }catch(error){
    binding.dispose()
    wood.dispose()
    throw error
  }
  const canvas=renderer.domElement
  host.append(canvas)
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(32,1,.05,60)
  const f=1/Math.tan(T.MathUtils.degToRad(camera.fov/2))
  const book=new T.Group()
  scene.add(book)
  for(const map of [wood,binding]){
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
  }
  const light=new T.PointLight(0xf2dcff,14,12)
  const rim=new T.DirectionalLight(0xe6deff,1.35)
  rim.position.set(-3,-2,5)
  const ambient=new T.HemisphereLight(0xdccfed,0xbaa1d5,1.36)
  scene.add(light,rim,ambient)
  const brass=new T.MeshPhongMaterial({color:0xc9aa82,specular:0xfff6c0,shininess:39})
  const leather=new T.MeshPhongMaterial({color:0x561632,specular:0x793245,shininess:13})
  const paper=new T.MeshPhongMaterial({color:0xe0c7bb,specular:0xdf955b,shininess:24})
  function mesh(parent,shape,mat,x=0,y=0,z=0){
    const m=new T.Mesh(shape,mat)
    parent.add(m)
    m.position.set(x,y,z)
    return m
  }
  const edge=(x,y,z,r)=>new RoundedBoxGeometry(x,y,z,2,r)
  const skin=new T.MeshPhongMaterial({map:binding,specular:0x512e19,shininess:26})
  mesh(book,edge(1.6,2,.03,.013),leather,0,0,-.018)
  mesh(book,edge(1.6,2,.031,.013),leather,0,0,-.157)
  mesh(book,edge(1.556,1.953,.11,.013),paper,-.006,0,-.087)
  mesh(book,new T.PlaneGeometry(1.598,1.998),skin)
  for(let i=1;i<8;i++){
    mesh(book,new T.BoxGeometry(1.557,1.955,.0025),brass,-.006,0,-.033-i*.013)
  }
  const foil=foilTitle(cover)
  foil.anisotropy=binding.anisotropy
  const title=mesh(book,new T.PlaneGeometry(1.6,.8),new T.MeshBasicMaterial({
    map:foil,transparent:true,depthWrite:false
  }),0,0,.001)
  const spine=mesh(book,new T.CylinderGeometry(.085,.085,2,32),leather,-.737,0,-.086)
  for(const y of [-.89,-.68,.68,.89]){
    mesh(spine,new T.CylinderGeometry(.088,.088,.018,32),brass,0,y)
  }
  // A fixed desk plane underneath the album. Source only the plain grain
  // during the orbit so the props at the edge cannot cross the camera twice.
  const deskUniforms={
    travel:{value:0},frameSize:{value:new T.Vector2()},ornament:{value:0},
    portraitCrop:{value:new T.Vector2(1,0)},lamp:{value:1}
  }
  const floor=new T.MeshBasicMaterial({map:wood,transparent:true,depthWrite:false})
  floor.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,deskUniforms)
    shader.fragmentShader=`
      uniform float travel, ornament, lamp;
      uniform vec2 frameSize, portraitCrop;
    `+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 screen=gl_FragCoord.xy/frameSize;
      vec2 point=(vMapUv-.5)*64.;
      vec2 grain=abs(fract(point*vec2(.052,.1)+.25)*2.-1.);
      vec3 walnut=texture2D(map,.5+(grain-.5)*vec2(.52,.55)).rgb;
      float lightPool=exp(-.14*dot(point-vec2(2.,1.),point-vec2(2.,1.)));
      walnut*=vec3(.59,.66,.99)+vec3(.35,.22,.32)*lightPool*lamp;
      vec2 detail=vec2(screen.x*portraitCrop.x+portraitCrop.y,screen.y);
      vec3 overhead=texture2D(map,detail).rgb;
      // Match the translucent plum wash over the static desktop.
      vec3 paint=mix(sRGBTransferOETF(vec4(overhead,1.)).rgb,
        mix(vec3(.184,.051,.153),vec3(.161,.059,.149),screen.y),.2);
      // Same channel mix as the lilac-nocturne filter on the HTML desk.
      vec3 cool=vec3(dot(paint,vec3(.76,.15,.04)),dot(paint,vec3(.13,.66,.16)),
        dot(paint,vec3(.34,.20,.55)))+vec3(.003,.006,.035);
      overhead=sRGBTransferEOTF(vec4(cool,1.)).rgb;
      diffuseColor.rgb=mix(walnut,overhead,ornament);
      diffuseColor.a*=1.-smoothstep(travel,travel+.16,screen.y);
    `)
  }
  const table=mesh(scene,new T.PlaneGeometry(64,64),floor,0,0,-.176)
  table.renderOrder=-3
  function shadow(){
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,

      vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 v;  void main(){vec2 q=abs(v-.5)-.34; float d=length(max(q,0.)); gl_FragColor=vec4(.055,.013,.042,.76*(1.-smoothstep(0.,.095,d)));}'
    })
    const shade=mesh(scene,new T.PlaneGeometry(1,1),m,0,0,-.174)
    shade.renderOrder=-1
    return shade
  }
  const contact=shadow()
  const dust=new T.BufferGeometry()
  const coords=Array.from({length:96},(_,i)=>[Math.sin(i*19.24)*3.6,Math.cos(i*1.324)*2.3,.2+(i%11)*.085])
  dust.setAttribute('position',new T.Float32BufferAttribute(coords.flat(),3))
  const sparkles=new T.Points(dust,new T.PointsMaterial({color:0xe4caff,size:.012,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  scene.add(sparkles)
  let width,height,ratio,finalHeight,finalWidth
  function resize(){
    width=host.clientWidth
    height=host.clientHeight
    ratio=width/height
    finalHeight=cover.offsetHeight/height
    finalWidth=cover.offsetWidth/height
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.8,Math.sqrt(1600000/(width*height))))
    renderer.setSize(width,height,false)
    renderer.getDrawingBufferSize(deskUniforms.frameSize.value)
    const crop=ratio<=1?ratio/1.7768:1
    deskUniforms.portraitCrop.value.set(crop,.95*(1-crop))
    const w=2*finalWidth/finalHeight
    book.scale.x=w/1.6
    title.scale.y=w/1.6
    contact.position.set(-.027,-.026,-.174)
    contact.scale.set(w*1.47,2.96,1)
  }
  resize()
  const corner=new T.Vector3()
  const white=new T.Color(0xffffff)
  // Fit all eight corners during the low sweep. Camera distance changes
  // with foreshortening, while the book and its shadow stay on the desk.
  function compose(yaw,tilt,size,cx,cy){
    camera.clearViewOffset()
    camera.aspect=ratio
    camera.updateProjectionMatrix()
    let d=f/size
    let midX,midY
    for(let pass=0;pass<3;pass++){
      camera.position.set(Math.sin(yaw)*Math.sin(tilt)*d,-Math.cos(yaw)*Math.sin(tilt)*d,Math.cos(tilt)*d)
      camera.up.set(-Math.sin(yaw),Math.cos(yaw),0)
      camera.lookAt(0,0,0)
      camera.updateMatrixWorld()
      let left=Infinity,right=-Infinity,low=Infinity,high=-Infinity
      for(let i=0;i<8;i++){
        corner.set((i&1?1:-1)*finalWidth/finalHeight,i&2?1:-1,i&4?0:-.173).project(camera)
        left=Math.min(left,corner.x)
        right=Math.max(right,corner.x)
        low=Math.min(low,corner.y)
        high=Math.max(high,corner.y)
      }
      midX=(left+right)/4
      midY=(low+high)/4
      const fit=Math.max((right-left)/(4*Math.min(cx-.035,.965-cx)),
                         (high-low)/(4*Math.min(cy-.084,.967-cy)))
      if(fit<=1.001)break
      d*=fit
    }
    camera.setViewOffset(width,height,(.5+midX-cx)*width,(.5-midY-cy)*height,width,height)
  }
  function draw(t,seconds,dim,travel){
    const portrait=ratio<=1
    const push=smoothstep(t,.025,.91)
    const sweep=smoothstep(t,.035,.51)
    const settle=smoothstep(t,.51,.927)
    const tilt=1.18*(1-smoothstep(t,.146,.907))
    const yaw=lerp(.36,portrait?-.62:-.98,sweep)*(1-settle)
    const room= smoothstep(ratio,1,1.77)
    const startSize=portrait?Math.min(.45,ratio*.65):lerp(.38,.51,room)
    const size=lerp(startSize,finalHeight,push)+(portrait?0:.12)*Math.sin(Math.PI*push)
    const turn=smoothstep(t,.02,.61)
    const x=lerp(portrait ? .395 : lerp(.51,.613,room),.5,turn)-.045*Math.sin(turn*Math.PI)
    const y=lerp(portrait ? .893 : .793,.5,turn)
    compose(yaw,tilt,size,x,y)
    deskUniforms.travel.value=travel
    deskUniforms.ornament.value=smoothstep(t,.71,.939)
    deskUniforms.lamp.value=dim?.27:1
    floor.opacity=smoothstep(t,.025,.14)
    title.material.opacity=lerp(.73,1,smoothstep(t,.06,.48))
    light.position.set(2.7-push*3,1.6+Math.sin(seconds*.53)*.12,2.7)
    const fade=smoothstep(t,.47,.91)
    light.intensity=lerp(dim?3.6:11,1,fade)+Math.sin(seconds*1.12)*.3
    ambient.intensity=lerp(dim?.7:1.36,1.72,fade)
    ambient.color.set(0xdccfed).lerp(white,fade)
    rim.color.set(0xe6deff).lerp(white,fade)
    sparkles.rotation.z=seconds*.026+yaw*.33
    sparkles.position.y=Math.sin(seconds*.25)*.12
    sparkles.material.opacity=.54*(1-push)
    renderer.render(scene,camera)
  }
  return {draw,resize,dispose(){
    const resources=new Set([binding,wood,foil])
    scene.traverse(obj=>{
      if(obj.geometry)resources.add(obj.geometry)
      if(obj.material)resources.add(obj.material)
    })
    resources.forEach(item=>item.dispose())
    renderer.dispose()
    canvas.remove()
  }}
}

