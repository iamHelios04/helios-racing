import test from 'node:test'
import assert from 'node:assert/strict'
import {inputs} from '../src/input.js'

for(const source of ['phone','comote']){
  test(source+' releases stale controls, keeps local input and recovers without a pause command',t=>{
    let now=5000,socket,mode=source,desktop=true
    const actions=[]
    const globals={
      window:{},innerWidth:1000,location:{protocol:'https:',host:'localhost:5173'},
      performance:{now:()=>now},setInterval:()=>0,
      WebSocket:class {
        constructor(){socket=this}
        send(){}
      }
    }
    for(const [key,value] of Object.entries(globals)){
      const old=Object.getOwnPropertyDescriptor(globalThis,key)
      Object.defineProperty(globalThis,key,{value,configurable:true})
      t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key]})
    }
    const read=inputs(code=>actions.push(code),'a'.repeat(24),()=>mode,()=>desktop)
    socket.onopen()
    const send=frame=>socket.onmessage({data:JSON.stringify(frame)})
    const live=state=>send({online:true,source,...state})
    assert.equal(read().signalLost,false)
    live({up:true,pit:true})
    live({up:false,pit:false})
    const tap=read()
    assert.ok(tap.up&&tap.pit)
    assert.ok(!read().up&&!read().pit)
    live({gas:true,steer:.55,up:true,drs:true,ers:true,pit:true})
    now+=source==='comote'?649:349
    assert.equal(read().steer,.55)
    assert.ok(read().gas&&read().drs&&read().up&&read().ers&&read().pit)
    now++
    const stale=read()
    assert.equal(stale.steer,0)
    for(const key of ['online','gas','brake','up','down','ers','drs','pit','signalLost'])assert.equal(stale[key],false)
    window.onkeydown({code:'KeyW',target:{},repeat:true})
    assert.equal(read().gas,true)
    window.onkeyup({code:'KeyW'})
    assert.equal(read().gas,false)
    now+=600
    live({brake:true,steer:-.6,down:true})
    assert.ok(read().online&&read().brake&&read().down&&!read().signalLost)
    send({online:false})
    assert.equal(read().brake,false)
    now+=1001
    send({online:false})
    assert.equal(read().signalLost,true)
    mode='keyboard'
    assert.equal(read().signalLost,false)
    mode=source
    live({gas:true,steer:.3})
    assert.equal(read().signalLost,false)
    assert.equal(read().steer,.3)
    assert.deepEqual(actions,[])
    if(source==='comote'){
      desktop=false
      send({online:false})
      window.onkeydown({code:'KeyW',target:{},repeat:true})
      window.onpointerdown({target:{id:'view'},buttons:1,clientX:500})
      assert.equal(read().gas,false)
      live({gas:true,start:true})
      assert.ok(read.connected()&&read().gas)
      assert.deepEqual(actions,['Enter'])
      send({online:false})
      desktop=true
      assert.equal(read().gas,true)
    }
  })
}
