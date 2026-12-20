import * as T from 'three'
import {track,at,samples} from './track.js'
import {batch,texture,plane} from './mesh.js'

// Keep procedural landmarks and grandstands clear of the next leg of road.
export function clearance(x,z,r){
  const limit=(r+1.2)**2
  for(let i=0;i<samples.length;i+=5){
    const p=samples[i]
    if((p.x-x)**2+(p.z-z)**2<limit)return false
  }
  return true
}
export function festival(scene){
  const chopper=new T.Group(),frame=batch(true)
  frame.ball(0,0,0,1.02,1.15,2.42,0x272a3b)
  frame.ball(0,.16,-1.18,.91,.83,1.48,0x78a2b2)
  frame.rod([0,.18,1.8],[0,.85,7],.46,0xf45124,.13)
  frame.box(0,1.19,6.74,.12,1.9,.58,0xff7032,-.41)
  for(const side of [-1,1]){
    frame.rod([side*.82,-1.32,-1.63],[side*.82,-1.32,1.68],.09,0x292737)
    frame.rod([side*.82,-1.32,0],[side*.45,-.36,0],.09,0x292737)
  }
  frame.rod([0,1,0],[0,1.4,0],.12,0x222235)
  const rotor=new T.Mesh(new T.BoxGeometry(12,.055,.27),new T.MeshBasicMaterial({color:0x15152c}))
  rotor.position.y=1.4;chopper.add(frame.finish(),rotor);scene.add(chopper)
  const marshals=batch(true),flags=new T.InstancedMesh(new T.PlaneGeometry(1.5,.94),new T.MeshBasicMaterial({side:T.DoubleSide}),12)
  const flagSpots=[]
  for(let i=0;i<12;i++){
    const a=at(i*track.length/12,(i%2?-1:1)*16.2)
    marshals.box(a.x,1.46,a.z,.54,.86,.42,0xfa6017)
    marshals.ball(a.x,2.08,a.z,.235,.255,.235,0xf6f4ea)
    marshals.rod([a.x,1.61,a.z],[a.x,3.45,a.z],.046,0x343039)
    flagSpots.push(a)
  }
  scene.add(marshals.finish(),flags)
  flags.frustumCulled=false
  const dummy=new T.Object3D(),car=new T.Group(),body=batch(true)
  body.box(0,.55,0,1.94,.72,4.58,0xdfe0ea)
  body.box(0,1,.2,1.71,.63,2.38,0x172139)
  body.box(0,1.34,.2,1.7,.12,2.32,0xeeeeff)
  for(const x of [-1,1])for(const z of [-1.41,1.42])body.rod([x*.68,.39,z],[x*1.06,.39,z],.38,0x111728,.38,12)
  const lamps=new T.Mesh(new T.BoxGeometry(1.26,.19,.34),new T.MeshBasicMaterial({color:0xff9614}))
  lamps.position.y=1.48;car.add(body.finish(),lamps)
  plane(car,texture(256,64,c=>{
    c.fillStyle='#172136';c.fillRect(0,0,256,64)
    c.font='bold 36px Arial';c.fillStyle='#ffbe4c';c.fillText('SAFETY CAR',12,45,232)
  }),1.7,.42,0,.63,2.3)
  scene.add(car)
  return (r,now,level,menu)=>{
    chopper.visible=level>1
    if(chopper.visible){
      const flight=at(190+now*16,34)
      chopper.position.set(flight.x,31+Math.sin(now*.52)*4,flight.z)
      chopper.rotation.set(0,-flight.angle,.12)
      rotor.rotation.y=now*35
    }
    const danger=!menu&&(r.flag==='YELLOW'||r.flag==='SAFETY CAR')
    flags.material.color.set(danger?0xffd126:!menu&&r.flag==='BLUE'?0x3878ff:0x34db9a)
    for(let i=0;i<flagSpots.length;i++){
      const a=flagSpots[i],angle=-a.angle+.37*Math.sin(now*6+i)
      dummy.position.set(a.x+.72*Math.cos(angle),3,a.z-.72*Math.sin(angle))
      dummy.rotation.set(.13*Math.sin(now*7+i),angle,.18*Math.sin(now*4+i))
      dummy.updateMatrix();flags.setMatrixAt(i,dummy.matrix)
    }
    flags.instanceMatrix.needsUpdate=true
    car.visible=!menu&&r.flag==='SAFETY CAR'
    if(car.visible){
      const a=at(Math.max(...r.cars.filter(q=>!q.dnf&&!q.finished).map(q=>q.s),r.p.s)+24)
      car.position.set(a.x,0,a.z);car.rotation.y=-a.angle
      lamps.material.color.set(Math.floor(now*9)%2?0xffb532:0xff5b00)
    }
  }
}
