import * as T from 'three'
import {texture} from './mesh.js'
import {samples,N,half,wall,step,at} from './track.js'
import {randomizer} from './world.js'
export function road(scene,lighting){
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
  strip(-half,half,0,0x73747a)
  const baseCount=surface.indices.length
  const rand=randomizer()
  const asphalt=texture(512,512,(ctx,w,h)=>{
    const image=ctx.createImageData(w,h)
    const mortar=Array.from({length:h},(_,y)=>4*Math.sin(y/h*Math.PI*6)+2*Math.cos(y/h*Math.PI*16))
    for(let x=0;x<w;x++){
      const u=x/w
      const wheelTracks=[.29,.38,.62,.71].reduce((amount,center)=>amount+Math.exp(-(((u-center)/.044)**2)),0)
      const base=169+3*Math.sin(x*.51)-wheelTracks*13-25*Math.pow(Math.abs(u-.5)*2,5)
      for(let y=0;y<h;y++){
        const i=4*(x+y*w)
        const grit=rand(),v=base+mortar[y]+(grit-.53)*47+(grit>.97?18:0)
        image.data[i]=v;image.data[i+1]=v;image.data[i+2]=v+3;image.data[i+3]=255
      }
    }
    ctx.putImageData(image,0,0)
    for(let n=0;n<90;n++){
      ctx.fillStyle=n%3?'rgba(18,18,20,.065)':'rgba(215,212,206,.075)'
      ctx.fillRect(rand()*w,rand()*h,.4+rand()*2,3+rand()*215)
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
  roadMat.onBeforeCompile=shader=>{
    shader.uniforms.trackWeather=lighting.weather
    shader.uniforms.trackDetail=lighting.detail
    shader.vertexShader='varying vec3 apexWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n apexWorld=position;')
    shader.fragmentShader='uniform vec3 trackWeather; uniform float trackDetail; varying vec3 apexWorld;\n'+shader.fragmentShader
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float daylight=trackWeather.x, night=trackWeather.y, wet=trackWeather.z;
      float edge=abs(vMapUv.x-.5)*2.;
      float lamp=pow(max(0.,cos(vMapUv.y*2.355)),8.);
      vec3 look=normalize(cameraPosition-apexWorld);
      float fresnel=pow(1.-clamp(look.y,0.,1.),5.);
      vec3 sky=mix(vec3(.13,.16,.22),vec3(.20,.29,.40),daylight);
      sky=mix(sky,vec3(.045,.067,.124),night);
      diffuseColor.rgb*=1.-.39*wet-.45*night;
      diffuseColor.rgb+=sky*fresnel*(.19+.58*wet);
      diffuseColor.rgb+=vec3(.17,.115,.075)*edge*edge*lamp*(.20+.52*night);
      if(trackDetail>1.){
        float path=abs(abs(vMapUv.x-.5+.069*sin(vMapUv.y*.58))-.056);
        diffuseColor.rgb*=1.-.25*smoothstep(.16,.81,sin(vMapUv.y*.89))*(1.-smoothstep(.005,.019,path));
        vec3 sun=normalize(vec3(.734,.16+.48*daylight,.672));
        vec3 reflection=vec3(-look.x,look.y,-look.z);
        float glint=pow(max(0.,dot(reflection,sun)),mix(25.,92.,wet));
        diffuseColor.rgb+=vec3(1.,.67,.35)*glint*(.055+.43*wet)*(1.-night)*(1.-.55*wet);
        if(wet>.01){
          float patches=smoothstep(-.33,.62,sin(vMapUv.y*1.38)*sin(vMapUv.x*25.));
          float streak=pow(max(0.,1.-abs(edge-.73)),9.);
          diffuseColor.rgb+=wet*patches*(sky*.2+vec3(.33,.23,.13)*lamp*streak)*(.33+fresnel*.67);
        }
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
