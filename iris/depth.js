import * as T from 'three'

// The painted composition is calibrated to the centre view of a 1200px lens.
// Place each traced silhouette at its own distance along the original rays.
const W=1672,H=941,F=1200
export async function buildDepth(host){
  const loader=new T.TextureLoader()
  const [room,art]=await Promise.all(['/empty-room.png','/veranda.png'].map(url=>loader.loadAsync(url)))
  for(const tex of [room,art]){tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.MirroredRepeatWrapping}
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false})
  const screen=renderer.domElement
  screen.className='depth'
  const world=new T.Scene()
  const camera=new T.PerspectiveCamera(T.MathUtils.radToDeg(2*Math.atan(H/(2*F))),W/H,1,6000)
  const layers=new T.Group()
  world.add(layers)
  const materials=[room,art].map(map=>new T.MeshBasicMaterial({map,side:T.DoubleSide}))
  function cut(depth,outline,index=1,clampX=0){
    const pts=outline.trim().split(/\s+/).map(pair=>new T.Vector2(...pair.split(',').map(Number)))
    const geo=new T.ShapeGeometry(new T.Shape(pts))
    const {position:p,uv}=geo.attributes
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i)
      uv.setXY(i,(clampX ? clampX+(x-815)*(1050-clampX)/235 : x)/W,1-y/H)
      p.setXYZ(i,(x-W/2)*depth/F,(H/2-y)*depth/F,F-depth)
    }
    const mesh=new T.Mesh(geo,materials[index])
    layers.add(mesh)
    return mesh
  }
  cut(3400,'-300,-200 1972,-200 1972,1141 -300,1141',0)
  cut(3399,'815,0 1050,0 1050,630 815,630',0,934)
  cut(1690,'-150,-100 1500,-100 1200,0 928,80 928,660 -150,730',0)
  cut(1370,'-150,644 928,620 1300,615 1476,627 1476,651 1449,654 1449,704 1790,699 1790,1020 -150,1020',0)
  // Pool the shadows beneath the seated figure and the cat.
  function shadow(x,y,w,h,d){
    const mesh=new T.Mesh(new T.CircleGeometry(1,48),new T.MeshBasicMaterial({color:0x220e20,transparent:true,opacity:.42,depthWrite:false}))
    mesh.scale.set(w*d/F,h*d/F,1)
    mesh.position.set((x-W/2)*d/F,(H/2-y)*d/F,F-d)
    world.add(mesh)
  }
  shadow(757,819,410,32,1240)
  shadow(642,652,292,20,1238)
  cut(1200,`337,658 381,642 412,616 444,605 460,568 488,554 538,540 568,507 600,463 636,433
    666,374 711,299 702,274 706,246 726,226 742,207 751,225 789,214 819,225 816,216 839,236
    851,269 846,311 826,351 843,395 869,436 897,423 932,421 930,427 940,429 905,481
    911,490 903,505 920,530 944,542 960,565 979,613 1008,690 1035,746 1080,772 1142,780
    1192,801 1144,810 1061,824 1002,810 1008,840 988,849 960,849 932,840 907,817 897,797
    851,825 802,837 709,836 632,844 568,847 502,836 445,841 360,832 390,817 472,795
    449,768 459,720 491,672`)
  cut(1220,'991,620 1013,613 1011,570 1015,566 1057,567 1058,611 1078,620 1075,629 1000,630')
  const lamp=cut(1000,'347,-10 353,-10 353,13 385,16 386,30 414,40 427,72 426,132 411,157 384,169 384,184 321,185 319,168 291,157 274,135 273,74 285,46 312,32 312,17 347,12')
  const pivot=new T.Group()
  pivot.position.set((350-W/2)*1000/F,H/2*1000/F,200)
  world.add(pivot)
  world.updateMatrixWorld()
  pivot.attach(lamp)
  const leftIris=cut(820,'0,685 12,681 32,646 53,637 82,657 75,681 115,663 142,678 154,713 151,738 143,711 120,694 75,754 52,747 86,822 119,767 132,785 172,792 193,775 184,820 221,818 248,764 254,778 229,832 190,859 178,915 249,862 287,858 317,889 348,915 363,959 416,906 450,887 420,941 0,941')
  const rightIris=cut(734,'1338,941 1392,925 1416,901 1461,902 1480,888 1528,912 1547,855 1577,846 1561,799 1590,822 1611,834 1607,768 1574,777 1590,745 1631,721 1657,749 1654,670 1673,656 1672,712 1672,941')
  // Three-dimensional glints float at different distances in front of the shop.
  const sparks=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffdb96,transparent:true,opacity:.8}),65)
  const dummy=new T.Object3D()
  world.add(sparks)
  const pointer=new T.Vector2(),smooth=new T.Vector2()
  const move=e=>{
    if(e.pointerType==='mouse')pointer.set(e.clientX/innerWidth-.5,.5-e.clientY/innerHeight)
  }
  function resize(){
    const ratio=Math.min(1.3,host.clientWidth*devicePixelRatio/W)
    renderer.setSize(Math.round(W*ratio),Math.round(H*ratio),false)
  }
  resize()
  const observer=new ResizeObserver(resize)
  observer.observe(host)
  window.addEventListener('pointermove',move)
  const canvas=host.querySelector('canvas')
  canvas.before(screen)
  let x=0,y=0,z=0
  function project(c,d){
    const scale=d/(d-z)
    c.translate(W/2+x*F*(1/(F-z)-1/(d-z)),H/2-y*F*(1/(F-z)-1/(d-z)))
    c.scale(scale,scale)
    c.translate(-W/2,-H/2)
  }
  function render(t,progress){
    smooth.lerp(pointer,.064)
    x=170*(progress-.5)+smooth.x*112+10*Math.sin(t*.52)
    y=18*Math.cos(progress*Math.PI)+smooth.y*48+4*Math.sin(t*.35)
    z=93+54*progress+6*Math.sin(t*.45)
    camera.position.set(x,y,F-z)
    camera.setViewOffset(W,H,-x*F/(F-z),y*F/(F-z),W,H)
    leftIris.position.x=68+5*Math.sin(t*1.2)
    rightIris.position.x=-62+6*Math.sin(t*.9)
    pivot.rotation.z=.038*Math.sin(t*1.48)+.012*Math.sin(t*2.4)
    for(let i=0;i<sparks.count;i++){
      dummy.position.set(740*Math.sin(76*i)+22*Math.sin(t+i),((i*93+t*14)%818)-409,450*Math.sin(i*56))
      dummy.scale.setScalar(.8+.65*Math.sin(t*2+i))
      dummy.updateMatrix()
      sparks.setMatrixAt(i,dummy.matrix)
    }
    sparks.instanceMatrix.needsUpdate=true
    renderer.render(world,camera)
  }
  return {render,project,dispose(){
    observer.disconnect()
    window.removeEventListener('pointermove',move)
    world.traverse(node=>{node.geometry?.dispose();node.material?.dispose()})
    sparks.dispose()
    room.dispose()
    art.dispose()
    renderer.dispose()
    screen.remove()
  }}
}
