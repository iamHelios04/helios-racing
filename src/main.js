import {Poses} from './poses.js'
import {inputs} from './input.js'
import {view} from './view.js'
import {Race,time} from './race.js'
import {length,wrap,track,selectTrack} from './track.js'
import {radio} from './music.js'
import {Sound} from './audio.js'
import {driverKey,createLAN,SharedRace,results} from './lan.js'
import {pairing} from './pair.js'
import {$,toast,overlay,hud,refreshMap} from './ui.js'
import {garage,profile,setup} from './garage.js'
import {get,put,rounds} from './season.js'
import {cameras,Replay} from './director.js'
import {fireworks} from './celebrate.js'

let last=0,bank=0,count=0,elapsed=0,lastUI=0
let phase='menu',camera=0,guide=true,quality=get('quality',2),fps=60
const hosted=document.body.dataset.hosted==='true'
let roomActive=false
const inRoom=()=>roomActive||$('lobby').open
if(hosted){
  $('lan').firstChild.textContent='ROOM RACE '
  $('roomNetwork').textContent='MULTIPLAYER　/　ONLINE ROOMS'
  $('driveHint').textContent='CoMote · Solo steering and pedals'
  $('drsHint').hidden=true
}
if(![1,2,3].includes(quality))quality=2
const qualityNames=['','Low','Balanced','High']
$('qualityName').textContent=qualityNames[quality]
let race,display,returnTo,camBefore,prevVoice='',lastPhone=0
const replay=new Replay(),orbit=[0,.38,12]
const sound=new Sound(),celebrate=fireworks($('celebrate'))
const menuMusic=radio(sound,profile,toast)
function loadTrack(id){
  if(display&&track.id===id)return
  const renderer=display?.renderer
  display?.dispose()
  selectTrack(id);refreshMap()
  try{display=view($('view'),renderer)}
  catch(error){
    $('toast').textContent='3D view unavailable. Check WebGL 2 in Safari and reload.'
    throw error
  }
  if(quality!==2)display.quality(quality)
}
function menu(){
  const o=setup()
  loadTrack(o.track)
  race=new Race(undefined,false,o)
  $('venueTitle').textContent=$('headerTrack').textContent=track.name.toUpperCase()
  $('country').textContent=track.country.toUpperCase()
  $('specs').textContent=(length/1000).toFixed(2)+' KM　 •　 '+(o.laps===Infinity?'UNLIMITED':o.mode==='Overtake Challenge'?'90 SEC':o.mode==='Elimination'?'LAST CAR':o.mode==='Grand Prix'?'RACE WEEKEND':o.laps+' LAP'+(o.laps===1?'':'S'))+'　 •　 '+o.weather.toUpperCase()
  $('startLabel').textContent=o.mode==='Quick'?'SOLO RACE':o.mode.toUpperCase()
  $('record').textContent=race.records.best?'BEST　'+time(race.records.best):'ENTER　 /　 QUICK START'
  if(o.name)$('nickname').value=o.name
  document.title='Helios Racing • '+track.name
}
menu()
const dress=garage(menu)
const key=driverKey(),pair=pairing(key,hosted,inRoom)
const read=inputs(action,key,pair.mode,()=>!hosted||inRoom())
const lan=location.protocol==='file:'?null:createLAN(key,read,pair.mode,(state,entering)=>{
  roomActive=!!state
  if(!state||state.phase==='lobby'){
    if(state?.settings)loadTrack(state.settings.track)
    if(!state){if(phase==='menu')menu();camera=0}
    else if(race.lan){race=new Race({},false,state.settings);camera=0}
    if(phase!=='menu')change('menu')
    return
  }
  loadTrack(state.settings?.track??0)
  if(state.phase==='results'){
    if(entering||phase!=='results')change('results')
    results(state)
    return
  }
  if(!race.lan||race.round!==state.round||race.code!==state.code){
    race=new SharedRace(state);camera=state.spectator?7:0
    replay.clear()
  }else race.receive(state)
  if(phase!==race.phase)change(race.phase)
},toast,()=>({...profile,track:setup().track}),hosted)
function playing(){return phase==='race'||phase==='lights'}
function change(value){
  if(value==='lights'||phase==='pause'||phase==='replay'){count=elapsed=bank=0}
  if(value==='menu'&&phase!=='menu'&&!lan?.state){menu();camera=0}
  phase=value;document.body.dataset.phase=value
  $('pilot').hidden=!race.demo||!!race.spectator
  $('replayBar').hidden=phase!=='replay'
  $('replayButton').hidden=replay.count<2||!!lan?.state
  if(race.demo)pilotLabel()
  if(value==='pause'||value==='results'&&!lan?.state)overlay(race,value==='pause',hosted)
  if(!playing()){$('rush').style.opacity=0;sound.update(null);window.speechSynthesis?.cancel()}
  celebrate(value==='results'&&!lan?.state&&race.place===1&&!race.p.dnf&&profile.motion)
  if(value!=='menu')menuMusic(false)
}
function pilotLabel(){
  $('pilot').textContent=race.auto?'AI DRIVING　 /　 T  TAKE OVER':'YOU DRIVE　 /　 T  AUTO'
}
function soloReady(){
  if(!hosted||read.connected())return true
  toast('LINK COMOTE TO DRIVE SOLO')
  if(phase==='menu'&&!$('pairLarge').open)$('pairLarge').showModal()
  return false
}
function start(demo=false,restart=false){
  let o=setup()
  if(restart)o=race.options
  else if(demo)o={...o,mode:'AI Showcase',laps:3,stage:'Race'}
  else if(phase==='results'&&race.options.mode==='Grand Prix'){
    if(race.options.stage==='Practice')o={...profile,stage:'Qualifying'}
    if(race.options.stage==='Qualifying')o={...profile,stage:'Race',position:race.place}
  }
  if(!demo&&o.mode!=='AI Showcase'&&!soloReady())return
  if(o.mode==='Championship'&&!restart&&get('mumbai-season',{}).round===rounds)put('mumbai-season',{round:0,scores:{}})
  loadTrack(o.track)
  race=new Race(undefined,demo,o)
  camera=race.demo?7:0
  replay.clear();prevVoice=''
  change('lights');sound.cue('beep')
}
function setQuality(n,automatic=false){
  if(!automatic)put('quality',n)
  quality=n;display.quality(n)
  $('qualityName').textContent=qualityNames[n]
  toast((automatic?'AUTO　':'QUALITY　')+qualityNames[n].toUpperCase())
}
function toggleReplay(){
  if(lan?.state)return toast('Replay available in solo events')
  if(phase==='replay'){
    camera=camBefore;change(returnTo);return
  }
  if(phase==='menu'||!replay.begin(race))return
  returnTo=phase;camBefore=camera;camera=7
  $('holdReplay').textContent='Pause';$('rate').textContent='1×'
  change('replay')
}
function action(key,remote=false){
  if(!remote)sound.unlock()
  if(remote&&key==='Enter'&&$('pairLarge').open)$('pairLarge').close()
  if($('pairLarge').open||$('lobby').open||$('garage').open)return
  if(key==='KeyC'&&(playing()||phase==='replay')){
    camera=(camera+1)%cameras.length
    toast(cameras[camera].toUpperCase()+(camera===8?'　 /　 DRAG + SCROLL':''));return
  }
  if(key==='KeyV')return toggleReplay()
  if(phase==='replay'){
    if(key==='Escape')toggleReplay()
    if(key==='Space')$('holdReplay').click()
    return
  }
  if(lan?.state){
    if(race.spectator&&(key==='ArrowLeft'||key==='ArrowRight'))lan.follow(key==='ArrowRight'?1:-1)
    if(key==='Escape'&&(phase==='results'||race.spectator||confirm('Leave this LAN race? Other drivers will continue.')))lan.command('leave')
    if((key==='Enter'||key==='KeyR')&&phase==='results'&&!lan.state.spectator)lan.command(lan.state.host?'reset':'vote')
    if(key==='KeyP')toast('LAN RACE　 /　 ESC TO LEAVE')
    if(['KeyR','KeyP','Escape','Enter'].includes(key))return
  }
  if(key==='KeyM'){
    sound.muted=!sound.muted;sound.volume()
    if(sound.muted)window.speechSynthesis?.cancel()
    $('mute').classList.toggle('off',sound.muted)
    toast(sound.muted?'MUTED':'SOUND ON')
  }
  if(key==='KeyF'){
    if(document.fullscreenElement)document.exitFullscreen?.()
    else document.documentElement.requestFullscreen?.()?.catch(()=>toast('Use Safari fullscreen'))
  }
  if(key==='KeyH')$('graphBox').style.display=$('graphBox').style.display==='block'?'none':'block'
  if(key==='KeyG'){guide=!guide;toast(guide?'RACING LINE ON':'RACING LINE OFF')}
  if(/^Digit[123]$/.test(key))setQuality(+key.at(-1))
  if(key==='KeyT'&&!lan?.state){
    if(phase==='menu')start(true)
    else if(playing()&&race.demo){
      if(race.auto&&!soloReady())return
      race.auto=!race.auto;race.pilotInput=null;race.p.name=race.auto?'HELIOS AI':'YOU'
      if(!race.auto)camera=0
      pilotLabel()
    }
    return
  }
  if(key==='KeyR')start(race.demo,phase!=='menu'&&phase!=='results')
  else if(key==='Enter'&&['results','menu'].includes(phase))start(phase==='results'&&race.demo)
  else if(key==='Escape'){if(playing())change('pause');else change('menu')}
  else if(key==='KeyP'||key==='Enter'&&phase==='pause'){
    if(phase==='pause')change(race.phase)
    else if(playing())change('pause')
  }
}
$('start').onclick=()=>action('Enter')
$('demo').onclick=$('pilot').onclick=()=>action('KeyT')
$('again').onclick=()=>action('Enter')
$('home').onclick=()=>lan?.state?lan.command('leave'):change('menu')
$('full').onclick=()=>action('KeyF')
$('mute').onclick=()=>action('KeyM')
$('volume').oninput=e=>{sound.unlock();sound.level=e.target.value/100;sound.volume()}
$('replayButton').onclick=$('closeReplay').onclick=toggleReplay
$('holdReplay').onclick=()=>{
  if(replay.cursor>=replay.duration)replay.cursor=0
  replay.paused=!replay.paused;$('holdReplay').textContent=replay.paused?'Play':'Pause'
}
$('seek').oninput=e=>{replay.cursor=+e.target.value/1000*replay.duration}
$('rate').onclick=()=>{replay.rate=replay.rate===1?.5:replay.rate===.5?.25:1;$('rate').textContent=replay.rate+'×'}
$('angle').onclick=()=>action('KeyC')
$('view').addEventListener('pointermove',e=>{
  if(camera!==8||!e.buttons)return
  orbit[0]+=e.movementX*.009
  orbit[1]=Math.min(1.52,Math.max(.06,orbit[1]+e.movementY*.005))
})
$('view').addEventListener('wheel',e=>{if(camera===8)orbit[2]=Math.max(4,Math.min(135,orbit[2]+e.deltaY*.04))})
$('view').addEventListener('webglcontextlost',e=>{
  e.preventDefault();if(playing()&&!race.lan)change('pause')
  toast('Graphics interrupted. Restoring…')
})
$('view').addEventListener('webglcontextrestored',()=>{display.quality(quality);toast('Graphics restored')})
window.addEventListener('pointerdown',event=>{
  // A click on Play must unlock and toggle in the same event. Starting on
  // pointerdown would make the following click immediately pause the song.
  if(!event.target.closest?.('#radioPlayer'))sound.unlock()
})
document.onvisibilitychange=()=>{
  last=performance.now()
  if(document.hidden){
    menuMusic(false)
    if(playing()&&!race.lan)change('pause')
    else sound.update(null)
  }
}
change('menu')
if(location.hash==='#demo'&&!$('lobby').open){
  if(location.protocol!=='file:')history.replaceState(null,'',location.pathname)
  start(true);toast('AI TEST　 /　 CLICK TRACK FOR SOUND')
}
const dt=1/120,poses=new Poses()
function frame(now){
  requestAnimationFrame(frame)
  const elapsedFrame=last?Math.max(0,(now-last)/1000):0
  const delta=Math.min(.12,elapsedFrame)
  last=now
  if(document.hidden)return
  if(phase==='replay'){
    const r=replay.sample(replay.cursor+(replay.paused?0:delta*replay.rate))
    if(!replay.paused&&replay.cursor>=replay.duration){
      replay.paused=true;$('holdReplay').textContent='Restart'
    }
    $('seek').value=1000*replay.cursor/replay.duration
    r.orbit=orbit
    display.draw(r,false,camera,replay.paused?0:delta*replay.rate,r.clock,false)
    return
  }
  if(!playing()&&phase!=='menu')return
  const input=read()
  pair.update(input,now)
  // Input expiry releases the remote controls. A packet gap never changes race phase.
  if(playing()){
    if(race.lan)race.advance(now,delta)
    else{
      bank+=delta
      while(bank>=dt){
        if(bank<2*dt)poses.save(race)
        race.step(input,dt);bank-=dt
      }
    }
    if(phase!==race.phase)change(race.phase)
    for(const e of race.events)sound.cue(e)
    if(profile.voice&&race.radio&&race.radio!==prevVoice){sound.radio(race.radio);prevVoice=race.radio}
    race.events.length=0
    const s=wrap(race.p.s)
    if(playing()){
      sound.update(race.p,Math.max(0,1-Math.min(s,length-s)/200),race.cars)
      if(!race.lan)replay.capture(race)
      if(input.online&&now-lastPhone>=48){read.telemetry?.(race.p);lastPhone=now}
    }
    if(elapsedFrame>0&&elapsedFrame<.35){elapsed+=elapsedFrame;count++}
    if(elapsed>=2){
      fps=Math.round(count/elapsed)
      if(fps<40&&quality>1)setQuality(quality-1,true)
      else display.adapt(fps)
      elapsed=count=0
    }
    if(now-lastUI>32){
      const signal=input.signalLost&&!race.auto&&!race.spectator?
        hosted&&!race.lan?'COMOTE OFFLINE · RECONNECT　　':'CONTROLLER OFFLINE · WASD　　':''
      hud(race,signal+fps+' FPS　/　Q'+quality+(race.lan?'　　'+(hosted?'ROOM ':'LAN ')+race.code+'　'+lan.status+'　 ESC EXIT':'　　P  PAUSE　 V  REPLAY'))
      $('rush').style.opacity=profile.motion?Math.max(0,(race.p.v-68)*.008):0
      lastUI=now
    }
  }else{
    race.dress=dress();menuMusic(profile.music)
  }
  race.orbit=orbit
  const scene=playing()&&!race.lan?poses.sample(race,bank/dt):race
  if(playing()||phase==='menu')display.draw(scene,phase==='menu',input.rear?9:camera,delta,now/1000,guide&&!race.spectator,$('lobby').open||$('pairLarge').open||$('garage').open&&!race.dress)
}
requestAnimationFrame(frame)
