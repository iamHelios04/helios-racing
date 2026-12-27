import * as T from 'three'
import {batch,texture,plane} from './mesh.js'
import {at} from './track.js'
import {clearance} from './festival.js'

const ivory=0xffe6bb,sand=0xc58458,steel=0x393749
function gateway(scene){
  const b=batch(true)
  // A broad, pointed stone arch, with four chhatris and a stepped parapet.
  for(const side of [-1,1]){
    const x=side*21
    b.box(x,10,0,11,20,8,sand)
    for(let i=-1;i<=1;i++){
      b.box(x+i*3,9,4.05,2.2,10,.16,0x693944)
      b.ball(x+i*3,14,4.1,1.1,1.8,.16,0x693944)
    }
    for(const z of [-4,4]){
      b.rod([x,0,z],[x,23,z],2.28,sand,1.65,8)
      for(const y of [16,21,24])b.rod([x,y,z],[x,y+.43,z],2.36,ivory,2.36,8)
      for(const dx of [-1,1])b.rod([x+dx,21,z],[x+dx,24,z],.27,sand)
      b.ball(x,24.5,z,2.19,2.47,2.19,ivory)
      b.rod([x,26,z],[x,28.5,z],.32,0xffae32,.035)
    }
    for(let i=0;i<21;i++){
      const u=(i+.5)/21,y=10+9.2*Math.sqrt(1-u)
      b.box(side*u*15.5,(20+y)/2,0,.755,20-y,7.94,sand)
      b.box(side*u*15.5,y,4,.76,.5,.35,ivory,0,0,-side*Math.atan(.3/Math.sqrt(1-u)))
    }
  }
  b.box(0,21.25,0,52,3.5,8,sand)
  for(const y of [20,23])b.box(0,y,0,53,.32,8.75,ivory)
  for(let x=-24;x<=24;x+=2)b.box(x,23.6,0,1,1,7.9,sand)
  const group=new T.Group(),p=at(300)
  group.add(b.finish());group.position.set(p.x,0,p.z);group.rotation.y=-p.angle
  plane(group,texture(1024,128,c=>{
    c.fillStyle='#502939';c.fillRect(0,0,1024,128);c.fillStyle='#ffdfa2'
    c.font='bold 79px sans-serif';c.textAlign='center';c.fillText('मुंबई    •    MUMBAI',512,94)
  }),18,2.23,0,21.55,4.1,0,0,0,{transparent:false,depthWrite:true})
  scene.add(group)
}

export function waterfront(scene,lighting){
  gateway(scene)
  const sea=texture(512,512,c=>{
    const grad=c.createLinearGradient(0,0,512,0)
    grad.addColorStop(0,'#536976');grad.addColorStop(.44,'#667985');grad.addColorStop(.56,'#70848e');grad.addColorStop(1,'#536976')
    c.fillStyle=grad;c.fillRect(0,0,512,512)
    for(let i=0;i<4600;i++){
      c.fillStyle=i%4?'#182b3441':'#d5e1dc65'
      c.fillRect(Math.random()*512,Math.random()*512,Math.random()*24+1,1)
    }
  })
  sea.wrapS=sea.wrapT=T.RepeatWrapping;sea.repeat.set(3,10)
  const water=plane(scene,sea,770,1400,-411,-.032,0,-Math.PI/2,0,0,{transparent:false,depthWrite:true})
  water.material.onBeforeCompile=shader=>{
    shader.uniforms.trackWeather=lighting.weather
    shader.uniforms.trackDetail=lighting.detail
    shader.uniforms.waterTime=lighting.time
    shader.vertexShader='varying vec3 waterPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nwaterPoint=(modelMatrix*vec4(position,1.)).xyz;')
    shader.fragmentShader='uniform vec3 trackWeather; uniform float trackDetail,waterTime; varying vec3 waterPoint;\n'+shader.fragmentShader
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float daylight=trackWeather.x, night=trackWeather.y, wet=trackWeather.z;
      vec3 eye=normalize(cameraPosition-waterPoint);
      diffuseColor.rgb*=.66+.30*daylight-.44*night;
      diffuseColor.rgb+=pow(1.-clamp(eye.y,0.,1.),4.)*mix(vec3(.12,.14,.17),vec3(.037,.054,.087),night);
      if(trackDetail>1.){
        vec2 point=waterPoint.xz;
        float longWave=sin(dot(point,vec2(.27,.75))-waterTime*1.6);
        float shortWave=sin(dot(point,vec2(-1.06,1.44))-waterTime*2.1);
        vec3 normal=normalize(vec3(.06*longWave+.055*shortWave,1.,.11*longWave-.075*shortWave));
        vec3 sun=normalize(vec3(.734,.16+.48*daylight,.672));
        float sparkle=pow(max(0.,dot(reflect(-eye,normal),sun)),45.);
        float alias=1.-smoothstep(.5,1.6,length(fwidth(point)));
        diffuseColor.rgb+=vec3(.95,.59,.30)*sparkle*(.22+.46*alias)*(1.-night)*(1.-wet);
      }
    `)
  }
  const bridge=batch(true),cables=batch(true)
  bridge.box(-108,10,-140,16,1.77,880,steel)
  for(let z=-555;z<290;z+=41)bridge.box(-108,5,z,5,10,3,0x86676e)
  for(const z of [-351,-178,0,177]){
    for(const side of [-1,1]){
      bridge.rod([-108+side*9,8,z],[-108+side*1.2,57,z],1.83,ivory,1.08)
      for(let i=1;i<=10;i++)for(const d of [-1,1]){
        cables.rod([-108+side*1.27,58-i*1.6,z],[-108+side*7.5,11,z+d*(83-i*7)],.095,0xe99c86)
      }
    }
  }
  for(let i=0;i<14;i++){
    const x=-45-i%4*12,z=-459+i*46
    bridge.box(x,.49,z,3,1,8,i%2?0xe25a31:0x165482)
    bridge.rod([x,1,z],[x,8,z],.064,steel)
    bridge.box(x,3,z,1.6,2.9,3,ivory)
  }
  scene.add(bridge.finish(),cables.finish(new T.MeshBasicMaterial({vertexColors:true})))
}

// Twin elevated tracks cross four parts of the lap. Piers are placed only
// where their full footprint clears the race barriers.
export function localLine(scene){
  const b=batch(true)
  b.box(292,9.75,0,10,1.36,1560,0x675769)
  for(const side of [-1,1]){
    b.box(292+side*4.86,10.58,0,.28,.75,1560,ivory)
    for(const dx of [1.4,3.1])b.box(292+side*dx,10.43,0,.16,.24,1560,steel)
  }
  for(let z=-770;z<780;z+=29){
    if(clearance(292,z,21)){
      b.box(292,4.55,z,2.9,9.3,2.7,0x8c7470)
      b.box(292,8.66,z,9,1.1,3,0xb09c93)
    }
    for(const side of [-1,1])b.box(292+side*4.7,13.32,z,.11,5.8,.12,steel)
    b.box(292,16.15,z,10,.13,.13,steel)
  }
  for(const side of [-1,1])b.box(292+side*2.25,15.5,0,.049,.049,1560,steel)
  scene.add(b.finish())
  const paint=texture(1024,192,c=>{
    c.fillStyle='#ede3d0';c.fillRect(0,0,1024,192)
    c.fillStyle='#8d296b';c.fillRect(0,118,1024,62);c.fillRect(0,12,1024,9)
    for(let x=12;x<1010;x+=84){
      c.fillStyle='#46344a';c.fillRect(x,42,69,59)
      c.fillStyle=x%5?'#ffbc70':'#ffdb96';c.fillRect(x+4,46,61,51)
      c.fillStyle='#59415a'
      for(let i=0;i<3;i++)c.fillRect(x+8+18*i,75+Math.sin(i+x)*6,11,23)
      c.fillRect(x,79,69,3);c.fillRect(x+33,42,3,61)
    }
    for(const x of [82,464,845]){
      c.fillStyle='#573955';c.fillRect(x,27,100,154)
      c.fillStyle='#bdb7b9';c.fillRect(x+5,30,43,149);c.fillRect(x+52,30,43,149)
      c.fillStyle='#3e394d';c.fillRect(x+12,48,29,51);c.fillRect(x+59,48,29,51)
    }
    c.fillStyle='white';c.font='bold 34px sans-serif';c.fillText('मुंबई लोकल',235,159);c.fillText('MUMBAI LOCAL',587,160)
  })
  const car=batch(true)
  car.box(0,2.08,0,3.5,3.16,19.74,0xf6be35)
  car.box(0,3.72,0,3.56,.22,19.78,0xb6a7ac)
  car.box(0,.46,0,2.5,.8,17.4,steel)
  for(const side of [-1,1]){
    car.box(0,2.43,side*9.89,3,1.22,.07,0x302940)
    car.box(0,1.23,side*9.89,2.95,.24,.1,ivory)
  }
  const model=car.finish(),skin=new T.MeshBasicMaterial({map:paint})
  const trains=[-1,1].map(side=>{
    const train=new T.Group()
    const cars=new T.InstancedMesh(model.geometry,model.material,9)
    const panels=new T.InstancedMesh(new T.PlaneGeometry(19.72,3.15),skin,18)
    for(let i=0;i<9;i++){
      const z=(i-4)*20.2
      cars.setMatrixAt(i,new T.Matrix4().makeTranslation(0,0,z))
      for(const j of [0,1]){
        const d=j*2-1
        panels.setMatrixAt(i*2+j,new T.Matrix4().makeRotationY(d*Math.PI/2).setPosition(d*1.76,2.08,z))
      }
    }
    train.add(cars,panels);train.name='Mumbai Local'
    train.position.set(292+side*2.25,10.55,0);scene.add(train)
    return train
  })
  // Run on race time so replays and all LAN drivers see the same crossings.
  const wrap=z=>((z+720)%1440+1440)%1440-720
  return t=>{
    trains[0].position.z=wrap(t*17.4-602)
    trains[1].position.z=wrap(282-t*19)
  }
}
