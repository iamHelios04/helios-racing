import * as T from 'three'
import {festival} from './festival.js'
import {track,at} from './track.js'
import {clamp} from './car.js'
import {batch,texture} from './mesh.js'

export function atmosphere(scene,sky,lighting,main){
  const animate=festival(scene)
  const hemisphere=scene.children.find(o=>o.isHemisphereLight)
  const sun=scene.children.find(o=>o.isDirectionalLight)
  const points=new Float32Array(780*6)
  for(let i=0;i<points.length;i+=6){
    points[i]=points[i+3]=Math.random()*42-21
    points[i+1]=Math.random()*16;points[i+4]=points[i+1]-.65
    points[i+2]=points[i+5]=Math.random()*42-21
    points[i+3]+=.14
  }
  const rainGeo=new T.BufferGeometry()
  rainGeo.setAttribute('position',new T.BufferAttribute(points,3))
  const drops=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xd5e6ff,transparent:true,depthWrite:false}))
  drops.frustumCulled=false
  const mist=texture(96,64,c=>{
    const g=c.createRadialGradient(48,32,0,48,32,45)
    g.addColorStop(0,'#deeaffbd');g.addColorStop(1,'#dfe7ff00')
    c.fillStyle=g;c.fillRect(0,0,96,64)
  })
  const sprays=Array.from({length:8},()=>new T.Sprite(new T.SpriteMaterial({map:mist,transparent:true,depthWrite:false})))
  scene.add(drops,...sprays)
  const garage=new T.Group(),crew=[]
  for(const z of [-1.6,1.6])for(const side of [-1,1]){
    const b=batch(true)
    b.ball(0,1.16,0,.158,.181,.166,0xff5d20)
    b.box(-side*.125,1.17,0,.09,.095,.23,0x132033)
    b.box(0,.76,0,.29,.47,.38,0xff4e24,0,0,side*-.23)
    for(const d of [-1,1]){
      b.rod([0,.63,d*.1],[side*.12,.08,d*.22],.094,0x161c30)
      b.rod([0,.9,d*.19],[-side*.42,.54,d*.15],.073,0x25283f)
    }
    b.rod([-.39*side,.47,0],[-.59*side,.47,0],.302,0x11131d,.302,14)
    const worker=b.finish();worker.position.z=z;garage.add(worker);crew.push({side,worker})
  }
  const pad=batch()
  pad.box(0,.023,0,4.3,.02,6.6,0x24243b)
  for(const side of [-1,1])pad.box(side*1.98,.039,0,.12,.01,6.6,0xff7e29)
  garage.add(pad.finish())
  const bay=at(103,11.3)
  garage.position.set(bay.x,0,bay.z);garage.rotation.y=-bay.angle;scene.add(garage)
  const flame=new T.Mesh(new T.ConeGeometry(.075,.44,8).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:0xffac49}))
  flame.position.set(0,.446,2.44);main.add(flame)
  const twilight=new T.Color(0xb9a2a0),dark=new T.Color(0x252c41),storm=new T.Color(0x626e78),day=new T.Color(0xb8cadc)
  const tint=new T.Color()
  return (r,cam,level,now,menu)=>{
    animate(r,now,level,menu)
    if(sky.userData.crowdTime)sky.userData.crowdTime.value=now*5
    const p=r.p,wet=p.wet||0
    const preset=r.options?.light
    const light=!preset||preset==='Circuit'?track.light:preset
    const night=light==='Transition'?clamp((r.clock-38)/85,0,1):light==='Night'?1:0
    const daylight=light==='Day'?1:light==='Transition'?clamp(1-r.clock/38,0,1):0
    sky.material.color.setRGB(1-night*.84,1-night*.79,1-night*.60)
    if(daylight)sky.material.color.lerp(tint.setRGB(.83,1.08,1.29),daylight)
    sky.material.color.lerp(tint.setRGB(.54,.67,.77),wet*.86)
    hemisphere.intensity=1.34+Number(daylight)*.46-night*.22
    sun.color.setHex(0xffd3a3).lerp(tint.setHex(0xfff0d9),daylight).lerp(tint.setHex(0xc9dcff),Math.max(wet*.8,night))
    sun.intensity=2.34*(1-.63*night)*(1-.46*wet)
    scene.fog.color.copy(twilight).lerp(day,daylight).lerp(dark,night).lerp(storm,wet)
    scene.fog.far=440-wet*158
    lighting.weather.value.set(daylight,night,wet)
    lighting.detail.value=level
    lighting.time.value=now
    drops.visible=wet>.015
    if(drops.visible){
      const a=drops.geometry.attributes.position
      drops.position.copy(cam.position)
      drops.material.opacity=wet*.51
      rainGeo.setDrawRange(0,level===1?420:level===2?960:1560)
      for(let i=0;i<rainGeo.drawRange.count*3;i+=6){
        points[i+1]=((i*3.871-now*17)%16+16)%16-2
        points[i+4]=points[i+1]-.65
      }
      a.needsUpdate=true
    }
    for(let i=0;i<8;i++){
      const q=r.cars[i],m=sprays[i]
      m.visible=!!q&&!menu&&wet>.1&&q.v>18&&!q.dnf&&!q.finished
      if(!m.visible)continue
      const b=at(q.s-3.6,q.d)
      m.position.set(b.x,.42,b.z)
      m.scale.set(4.6,1.35+.21*Math.sin(now*23+i),1)
      m.material.opacity=wet*Math.min(.54,q.v/140)
    }
    for(const {side,worker} of crew){
      worker.visible=!!p.boxing
      worker.position.x=side*(p.service?1.56+.11*Math.sin(now*11):2.54)
      worker.rotation.z=p.service?side*.32:0
    }
    flame.visible=!menu&&p.shift>.049&&p.v>26&&p.throttle>.48
    return Math.max(wet,night)<.6
  }
}
