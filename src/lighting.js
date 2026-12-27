import * as T from 'three'
import {texture,plane,batch} from './mesh.js'

// A small moving shadow map follows the player's car. Other cars and the
// world use their existing contact shadows, so the city stays out of this pass.
export function carShadow(scene,car,lighting,renderer){
  const light=scene.children.find(object=>object.isDirectionalLight)
  const shadow=light.shadow
  shadow.mapSize.set(512,512)
  Object.assign(shadow.camera,{left:-5.75,right:5.75,bottom:-4.75,top:4.75,near:.4,far:28})
  shadow.camera.updateProjectionMatrix()
  shadow.bias=-.00025;shadow.normalBias=.018;shadow.radius=2
  if(renderer.shadowMap)renderer.shadowMap.type=T.PCFShadowMap
  car.userData.body.castShadow=true
  for(const wheel of car.userData.wheels)wheel.children[0].castShadow=true
  const ground=new T.Mesh(new T.PlaneGeometry(25,25).rotateX(-Math.PI/2),
    new T.ShadowMaterial({opacity:.36,depthWrite:false}))
  ground.receiveShadow=true
  ground.name='Car sun shadow'
  scene.add(light.target,ground)
  const direction=new T.Vector3()
  return (level,bright)=>{
    const enabled=level===3&&bright
    if(renderer.shadowMap)renderer.shadowMap.enabled=enabled
    light.castShadow=ground.visible=enabled
    direction.set(.734,.16+lighting.weather.value.x*.48,.672).normalize()
    light.target.position.copy(car.position)
    light.position.copy(car.position).addScaledVector(direction,12)
    if(enabled)ground.position.set(car.position.x,.031,car.position.z)
  }
}

// Lit wheel display for the driver view. Redraw its small texture only at a
// change in the live readings.
export function dash(parent){
  const column=new T.Group(),trim=batch(true)
  const carbon=0x151522
  column.position.set(0,.841,-.526)
  column.rotation.order='YXZ'
  column.rotation.x=-.31
  for(const s of [-1,1]){
    // Fingers curl around the rubber grips. Raised seams follow the glove
    // backs and stop at the flexible joint of the thumb.
    const fabric=0x252937,palm=0x12151c,seam=0xff5823
    trim.ball(.202*s,-.007,.041,.043,.068,.037,fabric)
    for(let j=0;j<4;j++){
      const y=.044-.024*j,x=.213+.005*Math.sin(j)
      trim.rod([s*x,y,.05],[s*(x+.011),y,.009],.014,palm,.012,8)
      trim.rod([s*x,y+.006,.052],[s*(x+.011),y+.006,.014],.003,seam)
      trim.ball(s*x,y,.054,.021,.012,.016,0x383d47)
    }
    trim.rod([s*.196,-.013,.058],[s*.163,.021,.064],.023,palm,.016,10)
    trim.rod([s*.163,.021,.064],[s*.158,.043,.053],.016,palm,.014,10)
    trim.ball(s*.158,.043,.053,.014,.014,.014,palm)
    trim.rod([s*.19,-.007,.077],[s*.157,.026,.077],.004,seam)
    trim.rod([s*.157,.026,.077],[s*.153,.046,.063],.004,seam)
    trim.rod([s*.203,-.051,.04],[s*.258,-.175,.104],.04,fabric,.059,12)
    trim.rod([s*.216,-.073,.051],[s*.223,-.089,.06],.049,palm,.05,12)
    trim.rod([s*.221,-.086,.059],[s*.223,-.09,.061],.051,seam,.051,12)
    for(let j=0;j<3;j++)trim.box(s*(.206+j*.005),.022-j*.009,.079,.022,.004,.002,0xf9f9f8,0,0,-s*.43)
    trim.box(.183*s,0,0,.048,.168,.059,carbon,0,0,s*.13)
    trim.rod([.175*s,.073,0],[.106*s,.076,0],.018,carbon)
    trim.rod([.175*s,-.069,0],[.102*s,-.078,0],.019,carbon)
    for(let j=0;j<3;j++){
      const y=.044-.04*j
      trim.rod([s*.142,y,.018],[s*.142,y,.031],.013,0x545862,.013,16)
      trim.rod([s*.142,y,.031],[s*.142,y,.036],.011,palm,.01,16)
      trim.rod([s*.142,y,.036],[s*.142,y,.039],.009,[0xff3520,0x2bdeea,0xffd445][j],.008,16)
      trim.box(s*.142,y,.039,.009,.002,.001,0xffffff)
    }
    for(const y of [-.074,.078]){
      trim.rod([s*.121,y,.022],[s*.121,y,.024],.004,0x8b909d,.003,8)
      trim.rod([s*.121,y,.024],[s*.121,y,.025],.0019,palm,.0019,6)
    }
  }
  trim.box(0,0,0,.305,.166,.044,carbon)
  for(const y of [-.068,.076])trim.box(0,y,.022,.259,.002,.002,0x68717b)
  column.scale.setScalar(.93)
  const face=texture(384,192,()=>{})
  face.generateMipmaps=false;face.minFilter=T.LinearFilter
  const screen=plane(column,face,.256,.137,0,.004,.024,0,0,0,{transparent:false,depthWrite:true})
  screen.name='Wheel display'
  column.add(trim.finish(new T.MeshPhongMaterial({vertexColors:true,shininess:19,specular:0x20222a})))
  parent.add(column)
  column.visible=false
  const c=face.image.getContext('2d')
  let last=''
  return (p,enabled)=>{
    column.visible=enabled
    if(!enabled)return
    column.rotation.z=-p.steer*.32
    const rpm=Math.round(p.rpm),kmh=Math.round(p.v*3.6),count=Math.round(rpm/925)
    const shift=rpm>=13900&&p.gear<8
    const battery=Math.round((p.battery??1)*100)
    const current=[kmh,rpm,p.gear,!!p.drs,battery,!!p.boost].join('-')
    if(current===last)return
    last=current
    c.fillStyle='#081019';c.fillRect(0,0,384,192)
    c.fillStyle='#202a37'
    c.fillRect(0,28,384,2);c.fillRect(0,150,384,2)
    for(const x of [128,252])c.fillRect(x,36,2,108)
    for(let i=0;i<16;i++){
      c.fillStyle=shift?'#a6ffde':i>=count?'#2e3141':i<7?'#62ffc7':i<13?'#ff4931':'#bb83ff'
      c.beginPath();c.arc(12+i*24,13,8,0,7);c.fill()
      c.fillStyle='#ffffff47';c.fillRect(9+i*24,8,6,2)
    }
    c.textAlign='center'
    c.fillStyle=shift?'#55ffbf':'#fb4d29';c.fillRect(137,34,106,113)
    c.fillStyle='#100b17';c.fillRect(141,38,98,105)
    c.fillStyle=shift?'#6fffd1':'#fff';c.font='900 113px Arial';c.fillText(p.gear,190,131)
    c.fillStyle='#fff';c.font='900 64px Arial';c.fillText(kmh,68,101,123)
    c.font='900 41px Arial';c.fillText(rpm,313,98,128)
    c.font='bold 26px Arial';c.fillStyle='#b3c6dd'
    c.fillText('KM/H',68,134);c.fillText('RPM',313,134)
    c.font='bold 24px Arial';c.fillStyle=p.drs?'#62ffc7':'#a2acba';c.fillText('DRS',68,179)
    c.fillStyle=shift?'#71ffcc':'#ff9461';c.fillText(shift?'SHIFT':'HELIOS',190,179)
    c.fillStyle='#75efed';c.fillText(p.boost?'BOOST':'ERS '+battery+'%',313,179,128)
    face.needsUpdate=true
  }
}

// Light scattered by the low sun. A small additive billboard is depth tested
// against the buildings and follows the same direction as the panorama.
export function sunlight(scene){
  const halo=texture(256,256,c=>{
    const g=c.createRadialGradient(128,128,0,128,128,128)
    g.addColorStop(0,'#fffce2cf');g.addColorStop(.17,'#ffcc7580')
    g.addColorStop(.39,'#ff904320');g.addColorStop(1,'#ff803300')
    c.fillStyle=g;c.fillRect(0,0,256,256)
  })
  const sun=new T.Sprite(new T.SpriteMaterial({map:halo,fog:false,depthWrite:false,transparent:true,blending:T.AdditiveBlending}))
  sun.scale.set(118,118,1)
  scene.add(sun)
  const direction=new T.Vector3(.734,.099,.672).normalize(),v=new T.Vector3()
  return (cam,level)=>{
    const dot=cam.getWorldDirection(v).dot(direction)
    sun.visible=level>1&&dot>.46
    if(!sun.visible)return
    sun.material.opacity=.40*Math.min(1,(dot-.46)*2)
    sun.position.copy(cam.position).addScaledVector(direction,421)
  }
}
