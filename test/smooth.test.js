import {test} from 'node:test'
import assert from 'node:assert/strict'
import {rooms} from '../rooms.mjs'
import {Poses} from '../src/poses.js'
import {SharedRace,stale,socketHealth} from '../src/lan.js'
import {score} from '../src/music.js'
import {Race} from '../src/race.js'
import {link} from '../src/link.js'

const key='a'.repeat(24)
test('render interpolation preserves physics, car identity and replay data',()=>{
  const r=new Race({}),poses=new Poses()
  assert.equal(poses.sample(r,.2),r)
  poses.save(r)
  const before=r.p.s
  r.p.s+=.5;r.p.yaw=.1;r.p.d=2
  const frame=poses.sample(r,.4)
  assert.equal(frame.p,frame.cars[0])
  assert.equal(frame.p.s,before+.2)
  assert.ok(Math.abs(frame.p.yaw-.04)<1e-9)
  assert.equal(r.p.s,before+.5)
  assert.equal(poses.sample(r,.6),frame)
  assert.equal(poses.sample(r,1).p.s,r.p.s)
  const replacement=new Race({})
  assert.equal(poses.sample(replacement,.1),replacement)
})
test('delayed WSS cannot overwrite newer HTTPS inputs or reset the lobby',()=>{
  const server=rooms()
  const call=(op,data={})=>structuredClone(server.handle({key,op,...data},500))
  call('create',{settings:{fill:true}})
  const lights=call('start')
  for(let i=0;i<420;i++)server.tick(1/120,500)
  call('drive',{round:1,sequence:11,input:{gas:true}})
  call('drive',{round:1,sequence:10,input:{brake:true}})
  for(let i=0;i<24;i++)server.tick(1/120,500)
  const race=call('sync')
  assert.ok(race.cars[0].throttle>.5&&race.cars[0].brake===0)
  assert.ok(stale(race,lights))
  const lobby=call('reset')
  assert.ok(stale(lobby,race))
  assert.ok(!stale(lobby,call('start')))
})
test('stalled race freezes after 100 ms and uses HTTPS before controls time out',()=>{
  const server=rooms()
  server.handle({key,op:'create',settings:{fill:true}})
  const packet=structuredClone(server.handle({key,op:'start'}))
  const r=new SharedRace(packet),base=r.received
  for(let i=1;i<=90;i++)r.advance(base+i*16,.016)
  assert.equal(r.p.s,packet.cars[0].s+packet.cars[0].v*.1)
  assert.equal(r.clock,packet.clock+.1)
  assert.equal(socketHealth(210,0,110,true).fallback,false)
  assert.equal(socketHealth(285,0,110,true).fallback,true)
  assert.equal(socketHealth(1800,0,110,true).expired,true)
  assert.equal(socketHealth(1800,0,1795,true).fallback,false)
})
test('phone link detects an unresponsive connection and rejects stale callbacks',async t=>{
  const dates=[],intervals=[],timeouts=[],sockets=[],data=[],states=[]
  const mock={location:{protocol:'https:',host:'localhost:5173'},performance:{now:()=>dates.length*300},
    WebSocket:class{
      readyState=1
      bufferedAmount=0
      constructor(){sockets.push(this)}
      send(){}
      close(){this.readyState=3}
    },
    setInterval(fn,ms){intervals.push({fn,ms});return intervals.length},
    setTimeout(fn,ms){timeouts.push({fn,ms});return timeouts.length},
    clearTimeout(){},clearInterval(){},
    fetch:async()=>({ok:true,json:async()=>({steer:.2})})}
  for(const [k,v] of Object.entries(mock)){
    const descriptor=Object.getOwnPropertyDescriptor(globalThis,k)
    Object.defineProperty(globalThis,k,{value:v,configurable:true})
    t.after(()=>{if(descriptor)Object.defineProperty(globalThis,k,descriptor);else delete globalThis[k]})
  }
  link('race',(ok,code,method)=>states.push([ok,method]),p=>data.push(p),key)
  sockets[0].onopen()
  const pulse=intervals.find(t=>t.ms===300).fn
  for(let i=0;i<4;i++){dates.push(i);pulse()}
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(sockets[0].readyState,3)
  assert.deepEqual(states.at(-1),[true,'HTTPS'])
  assert.deepEqual(data,[{steer:.2}])
  timeouts.find(t=>t.ms===950).fn()
  sockets[1].onopen()
  sockets[0].onmessage({data:'{"steer":1}'})
  sockets[1].onmessage({data:'{"pong":true}'})
  assert.equal(data.length,1)
  assert.deepEqual(states.at(-1),[true,'WSS'])
})
test('local eight-bar music loop contains audio and stays below clipping',()=>{
  const ctx={createBuffer(channels,size,sampleRate){
    const values=new Float32Array(size)
    return {duration:size/sampleRate,getChannelData:()=>values}
  }}
  const music=score(ctx)
  assert.equal(music.duration,16)
  let peak=0
  for(const n of music.getChannelData(0))peak=Math.max(peak,Math.abs(n))
  assert.ok(peak>.2&&peak<1)
})
