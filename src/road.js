import * as T from 'three'
import {texture} from './mesh.js'
import {samples,N,half,wall,step,at} from './track.js'
export function road(scene){
  // Keep the two continuous textured surfaces in single batches. Split
  // trackside markings into short sections for camera frustum culling.
  const chunks=Array.from({length:Math.ceil(N/80)},()=>({pos:[],col:[],indices:[]}))
  const surface={pos:[],col:[],uv:[],indices:[]}
  let textured=true
  const c=new T.Color()
  function strip(left,right,y,paint,h=y){
    for(let i=0;i<N;i++){
      const color=typeof paint==='function'?paint(i):paint
      if(color==null)continue
      c.set(color)
      const a=samples[i],b=samples[(i+1)%N]
      const {pos,col,indices,uv}=textured?surface:chunks[Math.floor(i/80)]
      const start=pos.length/3
      function vertex(p,d,height,u,v){
        pos.push(p.x+p.rx*d,height,p.z+p.rz*d)
        col.push(c.r,c.g,c.b);if(uv)uv.push(u,v)
      }
      const v=i*step/12,t=(i+1)*step/12
      vertex(a,left,y,0,v);vertex(a,right,h,1,v);vertex(b,right,h,1,t)
      vertex(b,left,y,0,t)
      indices.push(start,start+1,start+2,start,start+2,start+3)
    }
  }
  strip(-half,half,0,0x656278)
  const baseCount=surface.indices.length
  const asphalt=texture(1024,1024,(ctx,w,h)=>{
    const image=ctx.createImageData(w,h)
    for(let x=0;x<w;x++){
      const band=Math.sin(x*7)*3+Math.random()*5
      const skid=[290,385,638,733].reduce((n,k)=>n+Math.exp(-(((x-k)/33)**2)),0)
      const base=162+band-skid*36-40*Math.pow(Math.abs(x-512)/512,5)
      for(let y=0;y<h;y++){
        const i=4*(x+y*w)
        const v=base+Math.random()*59
        image.data[i]=v;image.data[i+1]=v;image.data[i+2]=v+9;image.data[i+3]=255
      }
    }
    ctx.putImageData(image,0,0)
    for(let n=0;n<160;n++){
      ctx.fillStyle='rgba(20,18,25,.05)'
      ctx.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*3,Math.random()*500)
    }
  })
  asphalt.wrapT=T.RepeatWrapping;asphalt.anisotropy=4
  // Grass and gravel share one texture. Map grit across each shoulder instead
  // of repeating the much wider road pattern.
  for(const side of [-1,1]){
    strip(side*(half+1),side*wall,-.01,i=>side>0&&i*step<200?0x69697a:Math.abs(samples[i].k)>.006?0xb19482:0x367077)
  }
  textured=false
  const verge=texture(256,512,(ctx,w,h)=>{
    const img=ctx.createImageData(w,h)
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=4*(x+y*w)
      const v=157+Math.random()*90+14*Math.sin(y*Math.PI/128)-42*(x/w)**4
      img.data[i]=img.data[i+1]=img.data[i+2]=v
      img.data[i+3]=255
    }
    ctx.putImageData(img,0,0)
  })
  verge.wrapT=T.RepeatWrapping
  for(const side of [-1,1]){
    strip(side*(half-.19),side*half,.015,0xfff6ea)
    strip(side*half,side*(half+1),.02,i=>i%2?0xff6929:0xfff5da)
    strip(side*(half+1),side*(half+1.32),.014,0x138d82)
    strip(side*(half+1.32),side*(half+1.42),.014,0xf5eccb)
    strip(side*(wall-.13),side*(wall-.04),.001,0x1e1b2a)
    strip(side*wall,side*wall,-.07,i=>Math.floor(i/6)%2?0x202239:0x141a2c,1.05)
    strip(side*wall,side*(wall+.2),1.06,i=>i%24<8?0xff8429:i%24<16?0xffeedc:0x21a76e)
    strip(side*(half-1),side*(half-1.13),.018,i=>i%4===0?0xddd7cb:null)
  }
  for(let j=0;j<32;j++)strip(-half+j*17/32,-half+(j+1)*17/32,.025,i=>i<2?(i+j)%2?0x151122:0xffffff:null)
  function geometry({pos,col,uv,indices}){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(col,3))
    if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(indices)
    return g
  }
  const trim=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  for(const chunk of chunks)scene.add(new T.Mesh(geometry(chunk),trim))
  const g=geometry(surface)
  g.addGroup(0,baseCount,0)
  g.addGroup(baseCount,surface.indices.length-baseCount,1)
  const roadMat=new T.MeshBasicMaterial({map:asphalt,vertexColors:true,side:T.DoubleSide})
  roadMat.userData.wet={value:0}
  roadMat.onBeforeCompile=shader=>{
    shader.uniforms.wet=roadMat.userData.wet
    shader.vertexShader='varying vec3 apexWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n apexWorld=position;')
    shader.fragmentShader='uniform float wet; varying vec3 apexWorld;\n'+shader.fragmentShader
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      diffuseColor.rgb*=1.-.36*wet;
      float stripEdge=abs(vMapUv.x-.5)*2.;
      float lamp=pow(max(0.,cos(vMapUv.y*2.355)),5.)*pow(stripEdge,4.);
      diffuseColor.rgb+=vec3(.115,.109,.17)*lamp;
      diffuseColor.rgb+=vec3(.09,.018,.011)*pow(stripEdge,6.);
      vec3 ray=normalize(apexWorld-cameraPosition);
      float glint=pow(max(0.,dot(ray,vec3(.733,-.095,.673))),64.);
      float sheen=pow(max(0.,1.+ray.y),5.);
      float grain=smoothstep(.028,.105,diffuseColor.g);
      diffuseColor.rgb+=vec3(1.,.36,.12)*glint*(.038+.27*grain);
      float marks=abs(abs(vMapUv.x-.5+.035*sin(vMapUv.y*.64)+.011*sin(vMapUv.y*1.6))-.056);
      float braking=smoothstep(.12,.8,sin(.83*vMapUv.y));
      diffuseColor.rgb*=1.-.32*braking*(1.-smoothstep(.006,.02,marks));
      diffuseColor.rgb+=vec3(.052,.044,.076)*sheen*(.29+grain);
      float pool=pow(max(0.,cos(vMapUv.y*2.355-.28)),12.);
      float glimmer=pow(max(0.,1.-abs(stripEdge-.75)),8.);
      diffuseColor.rgb+=vec3(.15,.137,.125)*pool*glimmer*(.14+grain);
      if(wet>.01){
        float detail=grain+.045*sin(vMapUv.y*9.+vMapUv.x*11.);
        float streak=pow(max(0.,1.-abs(stripEdge-.76+detail*.07)),18.);
        diffuseColor.rgb+=wet*(vec3(.12,.16,.25)*sheen*(.35+detail)+vec3(.7,.68,.54)*streak*(.12+pool)*detail);
      }
    `)
  }
  const mesh=new T.Mesh(g,[roadMat,new T.MeshBasicMaterial({map:verge,vertexColors:true,side:T.DoubleSide})])
  scene.add(mesh)
  const grid=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0xc2bac7}),72)
  const dummy=new T.Object3D()
  let n=0
  for(let i=0;i<24;i++){
    const s=-8-i*7,d=(i%2?1:-1)*2.15
    for(const x of [-1.38,0,1.38]){
      const a=at(s+(x?-.68:0),d+x)
      dummy.position.set(a.x,.022,a.z);dummy.rotation.y=-a.angle
      dummy.scale.set(x?.1:2.85,.01,x?1.4:.1)
      dummy.updateMatrix();grid.setMatrixAt(n++,dummy.matrix)
    }
  }
  scene.add(grid)
  return mesh
}
