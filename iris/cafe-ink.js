import * as T from 'three'

// Keep the highlight attached to the fringe when the head bends and turns.
const vertexShader = /* glsl */`
  #include <common>
  #include <morphtarget_pars_vertex>
  #include <skinning_pars_vertex>
  varying vec2 texCoord;
  varying vec3 viewNormal;
  varying vec3 viewPosition;
  varying vec3 rest;
  void main(){
    texCoord = uv;
    rest = position;
    #include <morphinstance_vertex>
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <defaultnormal_vertex>
    #include <begin_vertex>
    #include <morphtarget_vertex>
    #include <skinning_vertex>
    #include <project_vertex>
    viewNormal = normalize(transformedNormal);
    viewPosition = -mvPosition.xyz;
    #ifdef OUTLINE
      gl_Position.xy -= viewNormal.xy * vec2(projectionMatrix[0][0], projectionMatrix[1][1])
        * min(.012, .00085 * gl_Position.w);
      gl_Position.z += .000035 * gl_Position.w;
    #endif
  }
`

const fragmentShader = /* glsl */`
  uniform sampler2D paint;
  uniform float opacity;
  uniform float daylight;
  uniform int surface;
  varying vec2 texCoord;
  varying vec3 viewNormal;
  varying vec3 viewPosition;
  varying vec3 rest;

  void main(){
    vec3 base = texture2D(paint,texCoord).rgb;
    vec3 n = normalize(viewNormal) * (gl_FrontFacing ? 1.0 : -1.0);
    vec3 v = normalize(viewPosition);
    vec3 key = mat3(viewMatrix) * normalize(vec3(-.45,.82,.58));
    vec3 halfLight = normalize(key + v);
    float facing = max(dot(n,v),0.0);
    float light = dot(n,key);
    float tone = smoothstep(.03,.17,light);
    float sheen = max(dot(n,halfLight),0.0);
    float edge = smoothstep(.62,.95,1.0-facing);
    vec3 color = base * mix(vec3(.59,.56,.72),vec3(1.06,1.03,1.07),tone);

    if(surface == 1){
      // Preserve the painted eyes, freckles, brows and mouth.
      color = base * vec3(1.1,1.09,1.18);
    }else if(surface == 2){
      float bangs = smoothstep(19.5,19.78,rest.y + rest.x * .29);
      color = base * mix(vec3(.86,.76,.73),vec3(.69,.51,.54),bangs);
      color *= mix(vec3(.87,.79,.84),vec3(1.),smoothstep(-.46,-.25,light));
    }else if(surface == 3){
      color = base * mix(vec3(.6,.43,.5),vec3(.93,.82,.78),tone);
    }else if(surface == 4){
      float band = rest.y + .11*abs(rest.x) + .055*n.y + .05*n.x;
      float strand = .022*sin(28.*rest.x+14.*rest.z) + .016*sin(19.*rest.z);
      float breaks = .5+.5*sin(27.*rest.x + 8.*rest.z + 10.*n.y+sin(49.*rest.x-13.*rest.z));
      float glint = 1.-smoothstep(.008,.04,abs(band-20.69+strand)-breaks*.048);
      float crown = smoothstep(19.68,20.95,rest.y);
      color = base * vec3(.74,.68,.63) * mix(.68,.99,tone);
      color += vec3(.086,.071,.048)*crown;
      color += vec3(.15,.122,.08)*pow(sheen,18.)*crown;
      color += vec3(.15,.11,.085)*glint*(.19+.73*breaks)*smoothstep(.03,.55,light);
      color += vec3(.55,.48,.3)*edge*max(.0,n.y+.24);
    }else if(surface == 5){
      color += vec3(.175,.103,.126)*pow(sheen,22.);
      color += vec3(.034,.025,.035)*smoothstep(.66,.73,sheen);
    }else if(surface == 6){
      color *= vec3(.95,1.02,1.13);
      color += vec3(.024,.026,.035)*tone;
    }else if(surface == 7){
      color += vec3(.53,.38,.18)*smoothstep(.87,.93,sheen);
    }
    if(surface != 1 && surface != 2){
      color += vec3(.077,.084,.12)*edge*max(n.x,0.);
      color *= 1.0 - .36*(1.0-smoothstep(.02,.19,facing));
    }
    if(surface==0 || surface==6) color*=vec3(.68,.65,.72);
    vec3 rim = mat3(viewMatrix)*normalize(vec3(.7,.52,-.8));
    if(surface!=1) color += vec3(.24,.31,.54)*edge*smoothstep(.12,.86,dot(n,rim));
    #ifdef STUDIO
    if(surface!=1){
      float wrap=smoothstep(-.65,.94,dot(n,normalize(vec3(-.72,.48,.56))));
      color*=mix(vec3(.51,.48,.62),vec3(1.14,1.02,.93),wrap);
      float back=pow(1.-facing,2.4)*smoothstep(.24,.84,dot(n,normalize(vec3(.84,.55,-.12))));
      color+=vec3(.75,1.22,2.3)*back;
      vec3 h=normalize(v+normalize(vec3(-.83,.48,.37)));
      float gloss=pow(max(dot(n,h),0.),surface==4?38.:24.);
      color+=vec3(1.,.67,.36)*gloss*(surface==4?.62:surface==5?.23:.055);
    }
    #endif
    color *= mix(vec3(.59,.62,.83),vec3(1.),daylight);
    gl_FragColor = vec4(color,opacity);
    #include <colorspace_fragment>
  }
`

const surfaces = ['coat','features','face','skin','hair','suit','silk','gold']

export function lightCharacter(model,studio=false){
  const daylight={value:1}
  const outline=new T.ShaderMaterial({
    vertexShader, defines:{OUTLINE:1}, side:T.BackSide,
    fragmentShader:'void main(){gl_FragColor=vec4(.115,.069,.117,1.);}'
  })
  const contours=[]
  model.traverse(mesh=>{
    if(!mesh.isSkinnedMesh)return
    mesh.frustumCulled=false
    mesh.castShadow=!mesh.material.transparent
    const original=mesh.material
    const name=original.name
    const surface=surfaces.indexOf(name)
    mesh.material=new T.ShaderMaterial({
      vertexShader,fragmentShader,
      defines:studio?{STUDIO:1}:{},
      uniforms:{
        paint:{value:original.map},opacity:{value:original.opacity},
        surface:{value:surface},daylight
      },
      transparent:original.transparent,depthWrite:!original.transparent,side:T.DoubleSide
    })
    if(surface>1){
      const stroke=mesh.clone(false)
      stroke.castShadow=false
      stroke.material=outline
      stroke.morphTargetInfluences=mesh.morphTargetInfluences
      contours.push(stroke)
    }
    original.dispose()
  })
  model.add(...contours)
  return lit=>{daylight.value=lit?1:0}
}
