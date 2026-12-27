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
  const column=new T.Group(),trim=batch()
  const carbon=0x151522
  column.position.set(0,.841,-.526)
  column.rotation.order='YXZ'
  column.rotation.x=-.31
  for(const s of [-1,1]){
    // Gloves turn with the column, with a raised thumb and stitched cuff.
    trim.ball(.19*s,-.002,.034,.045,.071,.045,0x161922)
    trim.ball(.167*s,.029,.054,.023,.042,.019,0xf3461c)
    trim.rod([.19*s,-.044,.038],[.255*s,-.175,.106],.041,0x222533,.062)
    trim.rod([.204*s,-.068,.051],[.211*s,-.084,.06],.049,0xff5629)
    for(let j=0;j<3;j++)trim.box(s*.202,.037-j*.021,.068,.032,.006,.007,0xd6d9e6)
    trim.box(.183*s,0,0,.048,.168,.059,carbon,0,0,s*.13)
    trim.rod([.175*s,.073,0],[.106*s,.076,0],.018,carbon)
    trim.rod([.175*s,-.069,0],[.102*s,-.078,0],.019,carbon)
    for(let j=0;j<3;j++){
      trim.rod([s*.144,.044-.04*j,.018],[s*.144,.044-.04*j,.032],.011,[0xff3520,0x2bdeea,0xffd445][j])
    }
  }
  trim.box(0,0,0,.287,.168,.044,carbon)
  const face=texture(384,192,()=>{})
  face.generateMipmaps=false;face.minFilter=T.LinearFilter
  const screen=plane(column,face,.256,.137,0,.004,.024,0,0,0,{transparent:false,depthWrite:true})
  screen.name='Wheel display'
  column.add(trim.finish())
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
    c.fillStyle='#07111b';c.fillRect(0,0,384,192)
    for(let i=0;i<16;i++){
      c.fillStyle=shift?'#a6ffde':i>=count?'#2e3141':i<7?'#62ffc7':i<13?'#ff4931':'#bb83ff'
      c.fillRect(5+i*24,6,18,16)
    }
    c.textAlign='center'
    c.fillStyle=shift?'#55ffbf':'#fb4d29';c.fillRect(137,32,106,117)
    c.fillStyle=shift?'#07111b':'#fff';c.font='900 113px Arial';c.fillText(p.gear,190,131)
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
