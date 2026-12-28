import * as T from 'three'

// Blend four scales of stone grain into a single tile, sampled with mipmaps.
function grain(){
  const size=512
  const data=new Uint8Array(size*size)
  let seed=711
  for(const cells of [8,16,32,64,128,256,512]){
    const grid=Float32Array.from({length:cells*cells},()=> (seed=seed*16807%2147483647)/2147483647)
    const sample=(x,y)=>grid[(y%cells)*cells+x%cells]
    const weight=66*Math.pow(8/cells,.33)
    for(let y=0;y<size;y++){
      const v=y*cells/size,iy=Math.floor(v),fy=v-iy
      for(let x=0;x<size;x++){
        const u=x*cells/size,ix=Math.floor(u),fx=u-ix
        const a=sample(ix,iy)*(1-fx)+sample(ix+1,iy)*fx
        const b=sample(ix,iy+1)*(1-fx)+sample(ix+1,iy+1)*fx
        data[y*size+x]+=Math.round((a*(1-fy)+b*fy)*weight)
      }
    }
  }
  const map=new T.DataTexture(data,size,size,T.RedFormat)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.needsUpdate=true
  return map
}

export function pavingMaterial(){
  const stone=new T.MeshStandardMaterial({color:0xf5c8c0,roughness:.46})
  const map=grain()
  stone.onBeforeCompile=shader=>{
    shader.uniforms.stoneGrain={value:map}
    shader.vertexShader='varying vec2 tileUV;\nvarying vec3 roadPoint;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n tileUV=uv;roadPoint=position;')
    shader.fragmentShader='varying vec2 tileUV;\nvarying vec3 roadPoint;\nuniform sampler2D stoneGrain;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        vec2 p=tileUV*vec2(3.,74.);
        p.x+=.5*mod(floor(p.y),2.);
        float tile=fract(sin(dot(floor(p),vec2(9.53,17.31)))*125.7);
        vec2 q=roadPoint.xz;
        float stoneNoise=texture2D(stoneGrain,q*.32).r;
        float grit=texture2D(stoneGrain,q*1.75).r;
        float vein=1.-smoothstep(.001,.026,abs(stoneNoise+.075*grit-.413));
        vec2 seam=min(fract(p),1.-fract(p));
        float f=min(seam.x,seam.y);
        float edge=min(tileUV.x,1.-tileUV.x);
        float joint=smoothstep(.003,.024,f+.009*(grit-.5));
        float inlay=1.-smoothstep(.003,.006,min(abs(edge-.049),abs(edge-.018)));
        vec3 slab=diffuseColor.rgb*(.21+.25*tile+.37*stoneNoise+.14*grit-.062*vein);
        diffuseColor.rgb=mix(vec3(.055,.023,.032),slab,.15+.85*joint);
        if(edge<.063)diffuseColor.rgb=vec3(.16,.061,.076);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.61,.22),inlay);
        diffuseColor.rgb*=.67+.33*smoothstep(0.,.19,edge);
        float relief=.0045*joint+.002*grit+.003*stoneNoise+.002*inlay;
      `)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=mix(.36+.29*grit,.24,inlay);
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
        vec3 a=cross(dy,normal),b=cross(normal,dx);
        float det=dot(dx,a);
        normal=normalize(max(abs(det),.0000001)*normal-sign(det)*(dFdx(relief)*a+dFdy(relief)*b));
      `)
      .replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        // The nearest lantern adds an amber pool and a view-dependent glint.
        float lamp=clamp(floor((-roadPoint.z-1.)/3.28+.5),0.,8.);
        float d=lamp*3.28+1.;
        float x=mix(2.65*sin(d*.31-.8)+.68*sin(d*.54),-1.25,smoothstep(18.,24.,d));
        vec3 source=vec3(x+(mod(lamp,2.)*2.-1.)*1.65,1.12+.5*sin(.24*d)+.26*cos(.51*d),-d);
        vec3 delta=source-roadPoint;
        vec3 l=normalize(mat3(viewMatrix)*delta);
        float gloss=pow(max(dot(normal,normalize(l+normalize(vViewPosition))),0.),26.);
        float spill=1.-smoothstep(1.,2.12,length(delta));
        totalEmissiveRadiance+=vec3(1.,.40,.105)*spill*(.24+gloss*1.8);
        totalEmissiveRadiance+=vec3(.29,.125,.038)*inlay;
      `)
  }
  return stone
}
