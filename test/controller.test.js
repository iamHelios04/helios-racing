import test from 'node:test'
import assert from 'node:assert/strict'
test('phone page permissions, simultaneous pedals, steering and recenter',async()=>{
  const els={},listeners={},timers=[]
  let requested=false,frame
  globalThis.location={protocol:'https:',host:'localhost:5173'}
  globalThis.document={getElementById(id){
    return els[id]??={style:{},classList:{add(){},remove(){},toggle(){}},setPointerCapture(){},click(){}}
  }}
  globalThis.window={
    DeviceOrientationEvent:{async requestPermission(){requested=true;return 'granted'}},
    addEventListener(name,fn){listeners[name]=fn}
  }
  globalThis.screen={orientation:{angle:90}}
  globalThis.WebSocket=class{
    readyState=1
    bufferedAmount=0
    constructor(){queueMicrotask(()=>this.onopen())}
    send(s){frame=JSON.parse(s)}
  }
  globalThis.setInterval=(fn,ms)=>timers.push({fn,ms})
  globalThis.setTimeout=()=>0
  await import('../src/controller.js')
  await els.motion.onclick()
  assert.ok(requested)
  listeners.deviceorientation({beta:2,gamma:75})
  listeners.deviceorientation({beta:20,gamma:75})
  els.gas.onpointerdown({pointerId:1})
  els.drs.onpointerdown({pointerId:2})
  const sample=timers.find(t=>t.ms<17).fn
  for(let i=0;i<10;i++)sample()
  assert.ok(frame.gas&&frame.drs&&frame.steer>.45&&frame.steer<.5)
  els.brake.onpointerdown({pointerId:3})
  els.gas.onpointerup({pointerId:1})
  els.center.onclick()
  sample()
  assert.ok(!frame.gas&&frame.brake&&frame.drs&&frame.steer===0)
  els.brake.onpointerdown({pointerId:3})
  listeners.orientationchange()
  assert.ok(!frame.brake&&!frame.drs&&frame.steer===0)
  els.gas.onpointerdown({pointerId:4})
  listeners.blur()
  assert.ok(!frame.gas&&frame.steer===0)
  els.gas.onpointerdown({pointerId:5})
  document.hidden=true
  document.onvisibilitychange()
  assert.ok(!frame.gas&&!frame.brake&&!frame.drs)
})
