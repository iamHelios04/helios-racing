import test from 'node:test'
import assert from 'node:assert/strict'
import {wheelAngle,axis} from '../src/motion.js'
test('landscape steering supports both orientations and upright wrapping',()=>{
  for(const angle of [90,-90,270]){
    const sign=angle===90?1:-1
    assert.ok(Math.abs(wheelAngle(23*sign,0,angle)-23)<.001)
    assert.ok(Math.abs(wheelAngle(157*sign,0,angle)-23)<.001)
  }
  assert.equal(wheelAngle(null,10,90),null)
  assert.equal(wheelAngle(0,18,0),18)
  assert.equal(axis(20,19),0)
  assert.equal(axis(38,20),.5)
  assert.equal(axis(-70,10),-1)
})
