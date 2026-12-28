import gsap from 'gsap'
import * as T from 'three'

const {PI,sin,cos}=Math
const {lerp,smoothstep}=T.MathUtils

const waterVertex=`
 varying vec3 surface;
 void main(){
   surface=(modelMatrix*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(surface,1.);
 }`
const waterFragment=`
 varying vec3 surface;
 uniform vec2 resolution;
 uniform sampler2D reflection;
 uniform float time;
 float hash(vec2 p){
   vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
   q+=dot(q,q.yzx+33.33);
   return fract((q.x+q.y)*q.z);
 }
 float noise(vec2 p){
   vec2 a=floor(p),f=fract(p);
   f=f*f*(3.-2.*f);
   return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),
     mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
 }
 void main(){
   vec2 q=surface.xz;
   float t=time*.62;
   vec2 uv=gl_FragCoord.xy/resolution;
   uv.y=1.-uv.y;
   float dist=length(cameraPosition-surface);
   float near=1.-smoothstep(6.,38.,dist);
   float swell=sin(q.y*4.+sin(q.x*1.4+t)-t*1.85);
   float chop=noise(q*vec2(1.3,6.)+vec2(t,-t*.67))-.5;
   float fine=noise(q*vec2(4.,28.)+vec2(-t,t*1.8))-.5;
   float d=length(q-vec2(0.,-5.));
   float ring=sin(d*9.-t*3.2+chop)*exp(-.19*d);
   vec2 slope=vec2(.45*chop+fine*.2,.25*swell+chop+.6*fine+ring*.3);
   uv+=slope*(.008+.062*near);
   vec3 mirror=texture2D(reflection,clamp(uv,.002,.998)).rgb;
   float fresnel=pow(1.-abs(normalize(cameraPosition-surface).y),3.);
   vec3 c=mix(vec3(.028,.016,.064),mirror,.41+.54*fresnel);
   float streak=exp(-abs(q.x+.64*chop)*1.24);
   c+=vec3(.77,.63,1.)*streak*(.064+smoothstep(.36,.73,slope.y)*.75);
   c+=vec3(.14,.11,.21)*smoothstep(.54,.78,slope.y)*near;
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`

// NASA Scientific Visualization Studio, CGI Moon Kit, LROC color map.
// https://science.nasa.gov/svs/cgi-moon-kit/
const moonVertex=`
 varying vec2 st;
 varying vec3 norm;
 void main(){
   st=uv;
   norm=normalMatrix*normal;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`
const moonFragment=`
 varying vec2 st;
 varying vec3 norm;
 uniform sampler2D lunar;
 void main(){
   float albedo=texture2D(lunar,st).r;
   vec3 n=normalize(norm);
   float phase=dot(n,normalize(vec3(-.52,.32,.84)));
   float light=smoothstep(-.34,.72,phase);
   vec3 glow=mix(vec3(.17,.13,.26),vec3(.97,.9,1.),light);
   vec3 c=glow*clamp(.115+albedo*1.91,.25,1.06);
   c+=vec3(.13,.12,.23)*pow(1.-abs(n.z),3.);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`

function haloTexture(){
  const c=document.createElement('canvas')
  c.width=c.height=256
  const ctx=c.getContext('2d')
  const g=ctx.createRadialGradient(128,128,0,128,128,128)
  for(const [p,color] of [[0,'#f1e6fffa'],[.24,'#d9cafa88'],[.42,'#c6a8ec33'],[1,'#a481de00']])g.addColorStop(p,color)
  ctx.fillStyle=g
  ctx.fillRect(0,0,256,256)
  return new T.CanvasTexture(c)
}

// Carve the flutes into the surface. Bands and carved moldings share a single
// axis so the capitals and bases stay concentric at narrow aspect ratios.
function profile(points,fluted=false){
  const segments=fluted?128:48
  const geo=new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),segments)
  if(fluted){
    const p=geo.attributes.position
    for(let i=0;i<p.count;i++){
      const a=Math.floor(i/points.length)*2*PI/segments
      const r=1-.061*Math.pow(.5+.5*cos(16*a),.6)
      p.setXYZ(i,p.getX(i)*r,p.getY(i),p.getZ(i)*r)
    }
    geo.computeVertexNormals()
  }
  return geo
}
function marble(){
  const m=new T.MeshPhongMaterial({color:0xb9a6ac,specular:0x755e54,shininess:23})
  m.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 stoneP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstoneP=position;')
    s.fragmentShader='varying vec3 stoneP;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 p=stoneP;
      float w=sin(7.*p.y+4.*p.z+sin(16.*p.x+9.*p.y+.4*sin(32.*p.z)));
      float band=abs(sin(12.*p.x+5.*p.y+9.*p.z+1.4*w+.09*sin(73.*p.y)));
      float vein=1.-smoothstep(0.,.15,band);
      float ao=.58+.42*smoothstep(0.,1.28,p.y);
      diffuseColor.rgb*=ao*(.96+.046*w-.16*vein);
    `)
  }
  return m
}

export function createTemple(stage,grove){
  const canvas=document.createElement('canvas')
  const context=canvas.getContext('webgl2',{antialias:true,alpha:true})
  if(!context){stage.classList.add('fallback');return}
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  const scene=new T.Scene()
  if(grove)scene.add(grove)
  const camera=new T.PerspectiveCamera(45,1,.08,160)
  const mirror=camera.clone()
  const target=new T.WebGLRenderTarget(1,1)
  stage.insertBefore(canvas,stage.querySelector('.role'))
  const loader=new T.TextureLoader()
  const skyReady=loader.loadAsync('/salon/iris-horizon.webp')
  const sky=new T.Texture()
  sky.colorSpace=T.SRGBColorSpace
  const moonReady=loader.loadAsync('/salon/moon.webp')
  const lunar=new T.Texture()
  const add=(geo,mat)=>{
    const mesh=new T.Mesh(geo,mat)
    scene.add(mesh)
    return mesh
  }
  const vista=add(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:sky,color:0xe2ddff,fog:false}))
  scene.fog=new T.FogExp2(0x9d86b2,.033)
  const key=new T.DirectionalLight(0xeddcf9,2.45)
  key.position.set(-10,8,-7)
  key.castShadow=true
  Object.assign(key.shadow.camera,{left:-16,right:16,top:14,bottom:-14,near:.25,far:38})
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.mapSize.set(1024,1024)
  key.shadow.bias=-.00022
  key.shadow.normalBias=.022
  key.shadow.radius=2
  const bounce=new T.PointLight(0xd0b4ff,48,18)
  bounce.position.set(0,2.4,-4)
  scene.add(key,bounce,new T.HemisphereLight(0xffe2fc,0x765074,.69))
  const stone=marble()
  const gilt=new T.MeshPhongMaterial({color:0xb99c8d,specular:0xe7d6cd,shininess:42})
  const rows=[10,4,-2,-8,-14]
  const columns=[]
  function repeat(geometry,material,offset=0){
    const mesh=new T.InstancedMesh(geometry,material,rows.length*2)
    mesh.castShadow=mesh.receiveShadow=true
    columns.push({mesh,offset})
    scene.add(mesh)
  }
  repeat(profile([[.86,-.05],[.86,.19],[.81,.24],[.74,.25],[.74,.31],[.67,.34],[.63,.42],[.64,.52],[.71,.55],[.71,.63],[.58,.67],[.53,.78],[.48,.87],[.48,.94]]),stone)
  repeat(profile([[.48,.88],[.49,1.2],[.48,2.2],[.445,4.25],[.405,5.61]],true),stone)
  repeat(profile([[.416,5.55],[.48,5.68],[.46,5.81],[.54,5.98],[.66,6.1],[.82,6.16],[.82,6.42]]),stone)
  for(const [y,r] of [[.27,.762],[.62,.72],[.94,.499],[5.53,.432],[5.74,.49],[6.13,.76],[6.4,.84]]){
    repeat(new T.CylinderGeometry(r,r,.048,48),gilt,y)
  }
  repeat(new T.BoxGeometry(1.84,.2,1.84),stone,.06)
  repeat(new T.BoxGeometry(1.78,.26,1.78),stone,6.49)
  const arches=[]
  for(const z of rows){
    for(const [radius,thickness,mat] of [[4.4,.39,stone],[4.04,.042,gilt],[4.77,.045,gilt]]){
      const arch=add(new T.TorusGeometry(radius,thickness,16,72,PI),mat)
      arch.position.set(0,6.56,z)
      arch.castShadow=arch.receiveShadow=true
      arches.push(arch)
    }
  }
  const orb=add(new T.SphereGeometry(1,96,64),new T.ShaderMaterial({
    vertexShader:moonVertex,fragmentShader:moonFragment,uniforms:{lunar:{value:lunar}}
  }))
  orb.position.set(0,grove?4.55:2.45,-5)
  orb.rotation.set(.04,-PI/2,-.16)
  const halo=new T.Sprite(new T.SpriteMaterial({map:haloTexture(),blending:T.AdditiveBlending,opacity:.8,depthWrite:false,fog:false}))
  halo.position.copy(orb.position)
  halo.position.z-=.5
  scene.add(halo)
  const uniforms={reflection:{value:target.texture},time:{value:0},resolution:{value:new T.Vector2()}}
  const pool=add(new T.PlaneGeometry(190,190),new T.ShaderMaterial({uniforms,vertexShader:waterVertex,fragmentShader:waterFragment}))
  pool.rotation.x=-PI/2

  let t=0,running=false,disposed=false,ready=false,dirty=true
  let visible=!grove,still=false
  let lastDraw=-1
  function draw(time){
    if(!dirty && time-lastDraw<1/30-.001)return
    lastDraw=time
    uniforms.time.value=time
    if(dirty){
      const travel=smoothstep(t,.12,.87)
      const arrive=smoothstep(t,.77,.98)
      const z=grove?lerp(19,8,t):lerp(18,7.1,travel)-arrive*6.2
      const y=grove?lerp(2.8,1.45,t):lerp(3.55,1.24,travel)
      const aim=grove?lerp(2.16,3.04,t):lerp(2.72,1.92,travel)+arrive*.53
      const x=grove?sin(t*PI*2)*Math.min(camera.aspect,1)*.63:0
      camera.position.set(x,y,z)
      camera.lookAt(0,aim,-5)
      // Mirror across the horizontal plane. Only the ripples change at rest.
      mirror.position.set(x,-y,z)
      mirror.lookAt(0,-aim,-5)
      pool.visible=false
      renderer.setRenderTarget(target)
      renderer.render(scene,mirror)
      renderer.setRenderTarget(null)
      pool.visible=true
      dirty=false
    }
    renderer.render(scene,camera)
    if(still)wake()
  }
  function wake(){
    const active=ready&&!disposed&&!document.hidden&&visible&&(!still||dirty)&&(!!grove || t>0&&t<.96)
    if(active===running)return
    running=active
    if(active)gsap.ticker.add(draw)
    else gsap.ticker.remove(draw)
  }
  function resize(){
    const w=stage.clientWidth,h=stage.clientHeight
    if(!w||!h)return
    const aspect=w/h
    camera.aspect=mirror.aspect=aspect
    camera.updateProjectionMatrix()
    mirror.updateProjectionMatrix()
    const spread=Math.min(1,.13+aspect*.66)
    const size=Math.min(1,.32+aspect*.56)
    const matrix=new T.Matrix4()
    for(const {mesh,offset} of columns){
      rows.forEach((z,i)=>[-1,1].forEach((side,k)=>{
        matrix.makeScale(size,1,size).setPosition(4.4*spread*side,offset,z)
        mesh.setMatrixAt(i*2+k,matrix)
      }))
      mesh.instanceMatrix.needsUpdate=true
      mesh.computeBoundingSphere()
    }
    for(const arch of arches)arch.scale.x=spread
    if(grove){
      grove.scale.x=spread
      grove.scale.y=.94
    }
    renderer.shadowMap.needsUpdate=true
    orb.scale.setScalar((grove?1.48:1.72)*Math.min(1,.24+aspect*.82))
    halo.scale.setScalar(orb.scale.x*8)
    vista.position.set(0,18,-65)
    vista.scale.set(Math.max(112,aspect*72),39,1)
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(1120000/(w*h))))
    renderer.setSize(w,h,false)
    renderer.getDrawingBufferSize(uniforms.resolution.value)
    target.setSize(Math.ceil(canvas.width*.42),Math.ceil(canvas.height*.42))
    dirty=true
    wake()
  }
  resize()
  const observer=new ResizeObserver(resize)
  observer.observe(stage)
  document.addEventListener('visibilitychange',wake)
  Promise.all([renderer.compileAsync(scene,camera),skyReady,moonReady]).then(([,skyMap,moonMap])=>{
    if(disposed)return
    sky.image=skyMap.image
    sky.needsUpdate=true
    lunar.image=moonMap.image
    lunar.needsUpdate=true
    ready=true
    wake()
    stage.classList.add('ready')
  }).catch(()=>stage.classList.add('fallback'))
  return {
    setVisible(on,reduced){visible=on;still=reduced;wake()},
    seek(value){if(t!==value)dirty=true;t=value;wake()},
    dispose(){
      disposed=true
      wake()
      observer.disconnect()
      document.removeEventListener('visibilitychange',wake)
      scene.traverse(o=>{
        o.geometry?.dispose()
        o.material?.map?.dispose()
        o.material?.dispose()
        if(o.isInstancedMesh)o.dispose()
      })
      key.shadow.dispose()
      target.dispose()
      lunar.dispose()
      renderer.dispose()
      canvas.remove()
      stage.classList.remove('ready','fallback')
    }
  }
}

