import test from 'node:test'
import assert from 'node:assert/strict'
import {dashboard} from '../src/pad.js'

test('phone vibration builds with revs, pauses on shifts and respects the player setting',t=>{
  const pulses=[],elements=new Map()
  let now=0
  const globals={
    document:{hidden:false,getElementById(id){
      if(!elements.has(id))elements.set(id,{style:{},classList:{toggle(){}}})
      return elements.get(id)
    }},
    window:{addEventListener(){}},
    navigator:{vibrate(pattern){pulses.push(pattern);return true}},
    performance:{now:()=>now},
    setTimeout:()=>0
  }
  for(const [name,value] of Object.entries(globals)){
    const original=Object.getOwnPropertyDescriptor(globalThis,name)
    Object.defineProperty(globalThis,name,{configurable:true,value})
    t.after(()=>{if(original)Object.defineProperty(globalThis,name,original);else delete globalThis[name]})
  }
  const update=dashboard(()=>{})
  const sample=(time,rpm,options={})=>{
    now=time
    update({dash:{rpm,v:115,throttle:1,gear:3,...options}})
  }
  sample(0,6000)
  assert.deepEqual(pulses,[])
  sample(200,10200)
  sample(420,15000)
  assert.ok(pulses[0]>0&&pulses[1]>pulses[0]*2)
  sample(480,14900,{gear:4,shifting:true})
  sample(550,14100,{gear:4})
  assert.equal(pulses.length,3)
  assert.ok(pulses[2]<pulses[0])
  sample(675,14100,{gear:4})
  assert.equal(pulses.length,4)
  sample(715,14100,{gear:4,hit:true})
  assert.deepEqual(pulses.at(-1),[55,28,34])
  const setting=elements.get('haptics')
  setting.checked=false
  setting.onchange()
  sample(1000,15000,{gear:4})
  assert.equal(pulses.length,6)
  assert.equal(pulses.at(-1),0)
})
