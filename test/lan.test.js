import test from 'node:test'
import assert from 'node:assert/strict'
import {rooms} from '../rooms.mjs'
import {decoder,settings} from '../comote.mjs'
import {SharedRace} from '../src/lan.js'
import {corner,curvature} from '../src/track.js'
const keys=Array.from({length:9},(_,i)=>i.toString().padStart(24,'0'))

test('private CoMote QR and v3 gravity, buttons, recenter and expiry',()=>{
  const config=new URL(settings('192.168.1.42',5174,keys[0]))
  assert.equal(config.protocol,'comote:')
  assert.equal(config.searchParams.get('ws-url'),'ws://192.168.1.42:5174/wheel/'+keys[0])
  assert.equal(config.searchParams.get('webview'),'http://192.168.1.42:5174/wheel')
  const frame=decoder()
  const base={source:'comote',api:'v3',gravity:{x:9.8,y:0,z:0}}
  assert.equal(frame(base,1000).steer,0)
  const angle={...base,gravity:{x:8,y:4,z:0}}
  assert.ok(frame({...angle,control:{gas:'1',drs:'1'}},1016).steer>.18)
  const data=frame({...base,controls:{brake:1,gas:'0'}},1032)
  assert.ok(!data.gas&&data.brake&&data.drs)
  const cleared=frame(base,2000)
  assert.ok(!cleared.gas&&!cleared.brake&&!cleared.drs)
  assert.equal(frame({api:'v2'}),null)
})
test('eight cars, isolated rooms, host permissions, expiry, spectator rejection',()=>{
  const server=rooms()
  const call=(i,op,code)=>server.handle({op,key:keys[i],code,name:'Driver '+i},1)
  const {code}=call(0,'create')
  assert.ok(call(1,'join','NOPE').error)
  for(let i=1;i<=7;i++)assert.equal(call(i,'join',code).me,i)
  assert.match(call(8,'join',code).error,/full/)
  assert.ok(call(2,'start').error)
  assert.equal(call(0,'start').cars.length,8)
  assert.equal(call(8,'create').players.length,1)
  call(0,'leave')
  assert.ok(call(1,'sync').host)
  server.clean(35000)
  assert.equal(call(1,'sync').left,true)
})
test('eight drivers complete three laps, share results and start a rematch',()=>{
  const server=rooms()
  let now=0
  const call=(i,op,params)=>server.handle({op,key:keys[i],...params},now)
  const {code}=call(0,'create')
  for(let i=1;i<8;i++)call(i,'join',{code})
  let packet=call(0,'start')
  const client=new SharedRace(structuredClone(call(7,'sync')))
  for(let i=0;i<36000&&packet.phase!=='results';i++){
    if(i%10===0){
      for(const p of packet.cars){
        const k=curvature(p.s+p.v*.38)
        const steer=Math.max(-1,Math.min(1,k*p.v*1.22-p.d*.13-p.yaw*2-p.lateral*.04))
        const brake=p.v>corner(p.s).limit*(1.12-p.id*.012)
        packet=call(p.id,'drive',{round:1,input:{steer,gas:!brake,brake,drs:true}})
      }
    }
    server.tick(1/120,now)
    now+=1000/120
  }
  assert.equal(packet.phase,'results')
  assert.ok(packet.cars.every(c=>c.finished&&c.sector===9))
  client.receive(structuredClone(packet))
  assert.equal(client.p.id,7)
  assert.equal(client.cars.length,8)
  const scores=packet.cars.map(p=>p.finished)
  for(let i=0;i<8;i++)assert.deepEqual(call(i,'sync').cars.map(p=>p.finished),scores)
  assert.equal(call(0,'reset').phase,'lobby')
  assert.equal(call(0,'start').round,2)
})

test('compact race updates keep local telemetry and smooth seven remote cars',()=>{
  const server=rooms()
  const call=(i,op,code)=>server.handle({op,key:keys[i],compact:true,code,name:'Driver '+i},10)
  const {code}=call(0,'create')
  for(let i=1;i<8;i++)assert.equal(call(i,'join',code).players.length,i+1)
  call(0,'start')
  for(let i=0;i<8;i++){
    const packet=JSON.parse(JSON.stringify(call(i,'sync')))
    assert.equal(packet.players,undefined)
    assert.ok(Array.isArray(packet.cars[i].splits))
    assert.equal(packet.cars[(i+1)%8].splits,undefined)
    const sim=new SharedRace(packet)
    sim.advance(sim.received+20,.02)
    assert.equal(sim.p.id,i)
    assert.ok(sim.cars.every(c=>[c.s,c.d,c.yaw,c.v].every(Number.isFinite)))
  }
})

test('CoMote keeps neutral through a Wi-Fi gap in a corner and clears the pedals',()=>{
  const decode=decoder()
  const sample=y=>({source:'comote',api:'v3',gravity:{x:9,y}})
  decode(sample(0),1000)
  assert.ok(decode({...sample(5),control:{gas:1}},1016).steer>.4)
  const resumed=decode(sample(5),1850)
  assert.ok(resumed.steer>.4&&!resumed.gas)
  assert.equal(decode({...sample(5),control:{center:1}},1866).steer,0)
})
