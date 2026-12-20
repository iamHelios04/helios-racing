import test from 'node:test'
import assert from 'node:assert/strict'
import {Sound} from '../src/audio.js'
import {car} from '../src/car.js'
test('unlock routes engine echo through a gain node and plays a complete cue sequence',()=>{
  function param(){return {value:0,setTargetAtTime(){},setValueAtTime(){},exponentialRampToValueAtTime(){}}}
  function node(){return {connect(next){return next},gain:param(),delayTime:param(),frequency:param(),Q:param(),start(){},stop(){}}}
  globalThis.window=globalThis
  globalThis.AudioContext=class{
    currentTime=0
    sampleRate=8000
    resume(){}
    createGain=node
    createBiquadFilter=node
    createDynamicsCompressor=node
    createOscillator=node
    createBufferSource=node
    createDelay=node
    createBuffer(){return {getChannelData(){return new Float32Array(5)}}}
  }
  const audio=new Sound()
  audio.unlock()
  assert.ok(audio.echo)
  for(const event of ['go','shift','hit','radio','finish'])audio.cue(event)
  audio.update(car(),.5);audio.update(null)
})
