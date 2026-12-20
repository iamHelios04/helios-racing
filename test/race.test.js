import test from 'node:test'
import assert from 'node:assert/strict'
import {Race} from '../src/race.js'
import {length,at,zone,curvature} from '../src/track.js'
import {car,drive} from '../src/car.js'
const dt=1/120, gas={gas:true,steer:0,brake:false,drs:true}
test('continuous circuit, timing gates and rolling start',()=>{
  assert.deepEqual(at(0),at(length))
  assert.ok(zone(-1)&&zone(0)&&!zone(401))
  const r=new Race({})
  for(let i=0;i<420;i++)r.step(gas,dt)
  assert.equal(r.phase,'race')
  assert.equal(r.p.s,0)
  assert.equal(r.place,5)
  assert.equal(r.events.filter(x=>x==='beep').length,4)
  for(let i=0;i<9;i++){
    r.p.s=length*(i+1)/3-1
    for(let j=0;j<24;j++)r.step(gas,dt)
    assert.equal(r.sector,i+1)
  }
  assert.equal(r.phase,'results')
  assert.equal(r.records.board.length,1)
  assert.ok(r.records.best>0)
  assert.ok(r.records.trace.length>0)
})
test('8 gears, slip, grass and wall recovery',()=>{
  const p=car()
  for(let i=0;i<2400;i++)drive(p,gas,dt,0)
  assert.equal(p.gear,8)
  assert.ok(p.wear>0)
  const speed=p.v
  p.d=13.35;p.yaw=.4
  for(let i=0;i<10;i++)drive(p,gas,dt,0)
  assert.ok(p.hit>0 && p.v<speed && p.yaw<0)
})
test('complete AI race and bounded player dynamics',()=>{
  const r=new Race({})
  for(let i=0;i<36000;i++){
    r.step({...gas,steer:Math.sin(i/70)},dt)
    assert.ok(Number.isFinite(r.p.s)&&Math.abs(r.p.d)<14)
  }
  console.log('AI finish times',r.cars.slice(1).map(c=>c.finished?.toFixed(1)),r.phase,r.p.s)
  assert.ok(r.cars.slice(1).every(c=>c.finished>100))
})
test('three unbroken laps with discrete steering inputs and replay',()=>{
  const r=new Race({})
  let input=gas,replayed=false
  for(let i=0;i<36000&&r.phase!=='results';i++){
    if(i%22===0){
      const p=r.p
      const k=curvature(p.s+p.v*.42)
      const target=k*p.v*1.18-p.d*.13-p.yaw*2.1-p.lateral*.036
      const brake=p.v>r.next.limit*1.15
      input={gas:!brake,brake,steer:Math.abs(target)>.38?Math.sign(target):0,drs:true}
    }
    r.step(input,dt)
    if(r.lap>1&&r.ghost)replayed=true
  }
  assert.ok(replayed)
  assert.equal(r.phase,'results')
  assert.ok(r.p.wear>.3&&r.best>35&&r.best<85)
  assert.equal(r.sector,9)
  assert.equal(r.records.board.length,1)
  assert.equal(r.records.best,r.best)
  assert.ok(r.place<=3)
  const restart=new Race(r.records)
  assert.equal(restart.phase,'lights')
  assert.equal(restart.p.wear,0)
  assert.ok(restart.records.trace.length>100)
})
test('AI demo drives three laps on track without changing player records',()=>{
  const records={best:60,board:[{time:182}]}
  const r=new Race(records,true)
  let contact=0,off=0,drs=false,braked=false
  for(let i=0;i<36000&&r.phase!=='results';i++){
    r.step({steer:1,brake:true},dt)
    if(r.p.hit>0)contact++
    if(r.p.off)off++
    drs||=r.p.drs
    braked||=r.p.brake>.5
  }
  console.log('Demo time',r.p.finished,'place',r.place,'contact frames',contact,'off track',off)
  assert.equal(r.phase,'results')
  assert.equal(r.sector,9)
  assert.ok(drs&&braked&&r.p.wear>0)
  assert.equal(off,0)
  assert.equal(contact,0)
  assert.equal(r.records.board,undefined)
  assert.deepEqual(records,{best:60,board:[{time:182}]})
})
test('a demo driver can take over and return control to the AI',()=>{
  const r=new Race({},true)
  for(let i=0;i<600;i++)r.step({},dt)
  r.auto=false
  const speed=r.p.v
  for(let i=0;i<80;i++)r.step({brake:true,steer:0},dt)
  assert.ok(r.p.v<speed)
  r.auto=true
  for(let i=0;i<120;i++)r.step({},dt)
  assert.ok(r.p.throttle>.9)
})
