import test from 'node:test'
import assert from 'node:assert/strict'
import {Race} from '../src/race.js'
import {circuit,selectTrack,track} from '../src/track.js'
import {circuits} from '../src/circuits.js'
import {prep,strategy} from '../src/strategy.js'
import {car} from '../src/car.js'
import {Replay} from '../src/director.js'
import {rooms} from '../rooms.mjs'
import {rules,modes,recordKey} from '../src/season.js'
const dt=1/120,gas={gas:true,brake:false,steer:0}
test('Mumbai is the sole venue and AI finishes wet and dry laps',()=>{
  assert.equal(circuits.length,1)
  const [route]=circuits
  for(const weather of ['Clear','Rain']){
    selectTrack(route.id)
    const r=new Race({},true,{track:route.id,laps:1,weather})
    assert.deepEqual(track.at(0),track.at(track.length))
    for(let n=0;n<22000&&r.phase!=='results';n++)r.step({},dt)
    console.log(track.name,r.p.finished?.toFixed(2),r.contacts,r.excursions)
    assert.ok(r.p.finished>20&&r.p.finished<175,route.name)
    assert.equal(r.sector,3)
  }
  selectTrack(0)
})
test('strategy, regenerative braking, pit service and launch',()=>{
  const p=prep(car(),{manual:true,weather:'Rain'})
  for(let i=0;i<300;i++)strategy(p,{...gas,ers:true,drs:true},dt,[p],1,'Rain')
  assert.equal(p.gear,1);assert.equal(p.drs,false);assert.equal(p.tyre,'Wet')
  assert.ok(p.battery<.85)
  const low=p.battery
  strategy(p,{...gas,up:true},dt,[p],1,'Rain')
  assert.equal(p.gear,2)
  for(let i=0;i<40;i++)strategy(p,{brake:true},dt,[p],1,'Rain')
  assert.ok(p.battery>low)
  p.s=8;p.wear=.88;p.damage=.43
  strategy(p,{pit:true},dt,[p],1,'Clear')
  assert.ok(p.boxing)
  for(let i=0;i<3000&&p.boxing;i++)strategy(p,{},dt,[p],1,'Clear')
  assert.equal(p.boxing,false);assert.equal(p.stops,1);assert.equal(p.wear,0);assert.equal(p.damage,0)
  const r=new Race({},false,{standing:true})
  for(let i=0;i<420;i++)r.step(gas,dt)
  assert.equal(r.p.s,0);assert.equal(r.p.v,0)
  r.step(gas,dt);assert.ok(r.p.throttle>0)
})
test('mode specific rules, ranking and independent record keys',()=>{
  assert.equal(Object.keys(modes).length,14)
  const trial=rules({mode:'Judges Cup',track:1})
  assert.equal(trial.laps,1)
  assert.notEqual(recordKey(trial),recordKey(rules({mode:'Time Trial',track:1})))
  const practice=new Race({},false,{mode:'Practice'})
  assert.equal(practice.laps,Infinity);assert.equal(practice.cars.length,1)
  const survival=new Race({},false,{mode:'Survival'})
  survival.phase='race';survival.clock=0;survival.p.d=12;survival.step(gas,dt)
  assert.ok(survival.p.dnf)
  const teams=new Race({},false,{mode:'Team Battle'})
  assert.equal(teams.cars.length,8);teams.end(120);assert.ok(teams.teams[0]>0&&teams.teams[1]>0)
})
test('bounded replay wraps without Mutating live race state',()=>{
  const r=new Race({}),rec=new Replay()
  for(let i=0;i<690;i++){r.clock=i*.05;r.p.s=i;rec.capture(r)}
  assert.ok(rec.begin(r));assert.equal(rec.count,401)
  assert.ok(Math.abs(rec.duration-20)<.001)
  assert.ok(Math.abs(rec.sample(.025).p.s-289.5)<.01)
  assert.equal(r.p.s,689);assert.equal(rec.sample(20).p.s,689)
})
test('spectators, driver readiness, team points, AI fill, sync and retired track fallback',()=>{
  const server=rooms(),keys=Array.from({length:5},(_,i)=>String(i).padStart(24,'0'))
  let now=0
  const call=(id,op,msg={})=>server.handle({key:keys[id],op,...msg},now)
  const {code}=call(0,'create',{settings:{ready:true,fill:true,track:2,teams:true,laps:1,weather:'Rain'}})
  call(1,'join',{code})
  assert.ok(call(0,'start').error)
  call(1,'ready')
  assert.equal(call(0,'start').cars.length,8)
  const second=call(3,'create',{settings:{track:6,fill:true}})
  call(3,'start')
  assert.ok(call(2,'watch',{code}).spectator)
  assert.ok(call(2,'reset').error)
  for(let i=0;i<720;i++){now+=1000*dt;server.tick(dt,now)}
  const frame=call(2,'drive',{round:1,focus:4,compact:true,input:{gas:true}})
  assert.equal(frame.cars[0].v,call(0,'sync').cars[0].v.toFixed(2)*1)
  assert.equal(frame.me,4);assert.equal(frame.cars[4].wet,.95)
  assert.equal(call(3,'sync').settings.track,0);assert.notEqual(code,second.code)
  assert.equal(track.id,0);assert.equal(circuit(2),circuit(6))
  call(3,'leave')
  for(let i=0;i<24000;i++){
    if(i%120===0){call(0,'sync');call(1,'sync')}
    now+=1000*dt;server.tick(dt,now)
  }
  assert.equal(call(0,'sync').phase,'results')
  assert.equal(call(1,'vote').votes,1)
  const lobby=call(0,'reset')
  assert.equal(lobby.players.length,2)
  call(0,'leave');assert.equal(call(1,'sync').host,true)
  call(1,'leave');assert.equal(call(2,'sync').left,true)
})

test('eight championship rounds score independently of the single map and legacy data',async t=>{
  const {archive}=await import('../src/season.js')
  const store=new Map([['helios-season','{"round":6}'],['helios-history','[{"track":6}]']])
  globalThis.localStorage={getItem:key=>store.get(key),setItem:(key,data)=>store.set(key,data)}
  t.after(()=>delete globalThis.localStorage)
  for(let round=0;round<8;round++){
    const r=new Race({},false,{mode:'Championship',track:6,round})
    assert.equal(r.options.track,0)
    assert.match(r.recordKey,/^helios-mumbai-/)
    r.p.finished=180
    r.order=r.cars
    archive(r);archive(r)
    assert.equal(r.season.round,round+1)
    assert.equal(r.season.scores.YOU,25*(round+1))
  }
  assert.equal(JSON.parse(store.get('helios-mumbai-history')).length,8)
  assert.equal(store.get('helios-season'),'{"round":6}')
  assert.equal(store.get('helios-history'),'[{"track":6}]')
})
