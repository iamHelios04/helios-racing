import * as T from 'three'
import {texture} from './mesh.js'
import {clearance} from './festival.js'
import {at,step,N,wall,length} from './track.js'

// Phong clear coat with a cheap reflected sky band. No environment capture pass.
export function finishBody(model,paint,lighting){
  const body=model.userData.body
  const attr=body.geometry.attributes.color
  const base=new T.Color(paint),helmet=new T.Color(0xffce31),visor=[],indices=[],c=new T.Color()
  for(let i=0;i<attr.count;i++){
    c.fromBufferAttribute(attr,i)
    if(Math.abs(c.r-helmet.r)+Math.abs(c.g-helmet.g)+Math.abs(c.b-helmet.b)<.00001)visor.push(i)
    if(Math.abs(c.r-base.r)+Math.abs(c.g-base.g)+Math.abs(c.b-base.b)<.00001)indices.push(i)
  }
  let lastHelmet=0xffce31
  model.userData.helmet=color=>{
    if(lastHelmet===color)return
    c.set(color);lastHelmet=color
    for(const i of visor)attr.setXYZ(i,c.r,c.g,c.b)
    attr.needsUpdate=true
  }
  let last=paint
  model.userData.repaint=color=>{
    if(color===last)return
    last=color;c.set(color)
    for(const i of indices)attr.setXYZ(i,c.r,c.g,c.b)
    attr.needsUpdate=true
  }
  body.material.shininess=95
  body.material.onBeforeCompile=shader=>{
    shader.uniforms.trackWeather=lighting.weather
    shader.uniforms.trackDetail=lighting.detail
    shader.vertexShader='varying vec3 coatPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ncoatPosition=position;')
    shader.fragmentShader='uniform vec3 trackWeather; uniform float trackDetail; varying vec3 coatPosition;\n'+shader.fragmentShader
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eye=normalize(vViewPosition);
      vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      float daylight=trackWeather.x, night=trackWeather.y, wet=trackWeather.z;
      float paint=max(vColor.r,max(vColor.g,vColor.b));
      float coat=mix(.19,1.,smoothstep(.019,.32,paint));
      float fresnel=.04+.96*pow(1.-clamp(dot(eye,normal),0.,1.),5.);
      vec3 zenith=mix(vec3(.16,.25,.42),vec3(.22,.38,.63),daylight);
      vec3 horizon=mix(vec3(.64,.48,.37),vec3(.60,.69,.76),daylight);
      horizon=mix(horizon,vec3(.30,.39,.49),wet*.7);
      vec3 reflection=mix(horizon,zenith,smoothstep(.02,.82,ray.y));
      reflection=mix(vec3(.10,.09,.08),reflection,smoothstep(-.14,.07,ray.y));
      reflection*=1.-.72*night;
      if(trackDetail>1.){
        vec3 sun=normalize(vec3(.734,.16+daylight*.48,.672));
        reflection+=vec3(1.,.72,.43)*pow(max(0.,dot(ray,sun)),60.)*(1.-max(night,wet*.8));
        float horizonLine=1.-smoothstep(.015,.115,abs(ray.y-.17));
        reflection*=.88+.16*horizonLine;
        if(paint<.019&&trackDetail>2.){
          vec2 weave=coatPosition.xz*490.;
          float resolved=1.-smoothstep(.7,2.9,length(fwidth(weave)));
          outgoingLight+=.006*resolved*sin(weave.x+weave.y)*sin(weave.x-weave.y);
        }
      }
      outgoingLight+=reflection*coat*(.065+.65*fresnel);
      #include <opaque_fragment>`)
  }
}

export function circuitDetails(scene,clusters){
  const box=new T.BoxGeometry(),dummy=new T.Object3D()
  function instances(geo,material,items){
    const m=new T.InstancedMesh(geo,material,items.length)
    items.forEach(([x,y,z,w,h,l,rot=0],i)=>{
      dummy.position.set(x,y,z);dummy.scale.set(w,h,l);dummy.rotation.set(0,rot,0)
      dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)
    })
    if(material.transparent)scene.add(m)
    else clusters.add(m)
    return m
  }
  const windows=texture(256,512,c=>{
    c.fillStyle='#181934';c.fillRect(0,0,256,512)
    for(let y=4;y<512;y+=13)for(let x=3;x<256;x+=12){
      const n=Math.sin(x*13+y*17)
      c.fillStyle=n>.82?'#ffc37e':n<-.73?'#859dd7':'#303451'
      c.fillRect(x,y,8,6)
    }
    c.fillStyle='#ff7567';c.fillRect(0,9,256,3)
    c.fillStyle='#905682';c.fillRect(0,0,3,512)
  })
  const city=[],beacons=[],fences=[],post=[],flares=[]
  // Districts outside the track, with gaps to preserve the sunset.
  for(const [x,z] of [[112,-503],[378,-521],[705,-310],[764,60],[469,460],[120,388],[379,-66]]){
    for(let i=0;i<17;i++){
      const a=x+Math.sin(6.9*i)*54,b=z+Math.cos(i*2.23)*47
      const h=18+32*(1+Math.sin(i*3.71+z))
      if(!clearance(a,b,53)||Math.abs(a-292)<22)continue
      city.push([a,h/2,b,12+i%5,h,13+(i%3)*3,.13])
      beacons.push([a,h+.36,b,.72,.8,.72])
    }
  }
  instances(box,new T.MeshBasicMaterial({map:windows,fog:false}),city)
  instances(box,new T.MeshBasicMaterial({color:0xff4525}),beacons)
  const net=texture(256,96,c=>{
    c.strokeStyle='#242c43';c.lineWidth=1
    for(let i=-96;i<352;i+=12){
      c.beginPath();c.moveTo(i,0);c.lineTo(i+96,96);c.moveTo(i,0);c.lineTo(i-96,96);c.stroke()
    }
    c.fillStyle='#2d314c';c.fillRect(0,0,256,3);c.fillRect(0,70,256,2)
  })
  for(let i=0;i<N;i+=4)for(const side of [-1,1]){
    const a=at(i*step,side*(wall+.34)),b=at((i+4)*step,side*(wall+.34))
    const dx=b.x-a.x,dz=b.z-a.z
    if((side===1&&i*step<215)||Math.abs(a.k)>.009){
      fences.push([(a.x+b.x)/2,2.26,(a.z+b.z)/2,Math.hypot(dx,dz),2.45,1,Math.atan2(-dz,dx)])
      post.push([a.x,2.27,a.z,.103,2.58,.103])
    }
    if(i%16===0){
      const lamp=at(i*step,side*12.8)
      flares.push([lamp.x,7.1,lamp.z,5.4,3.8,1])
    }
  }
  instances(box,new T.MeshBasicMaterial({color:0x30304b}),post)
  const mesh=instances(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:net,transparent:true,depthWrite:false,opacity:.43,side:T.DoubleSide,forceSinglePass:true}),fences)
  const halo=texture(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'#ffffff');g.addColorStop(.15,'#fff8d6a0');g.addColorStop(.4,'#ffbba32a');g.addColorStop(1,'#ffa28200')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  const lights=new T.MeshBasicMaterial({map:halo,blending:T.AdditiveBlending,depthWrite:false,transparent:true})
  lights.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
      vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
      mvPosition.xy+=transformed.xy*vec2(5.4,3.8);
      gl_Position=projectionMatrix*mvPosition;`)
  }
  const bulbs=instances(new T.PlaneGeometry(),lights,flares)
  return level=>{mesh.visible=bulbs.visible=level>1}
}
