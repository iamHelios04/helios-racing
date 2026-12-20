import {dashboard} from './pad.js'
import {wheelAngle} from './motion.js'
import {link} from './link.js'
const $=id=>document.getElementById(id)
const state={gas:false,brake:false,drs:false,start:false,steer:0}
let gain=1,dead=2
const update=dashboard((g,d)=>{gain=g;dead=d})
const send=link('pad',(up,code,transport)=>{
  if(location.search===''&&!new URLSearchParams(location.search).has('key')){
    $('status').textContent='SCAN NEW QR'
    $('hint').textContent='Use Phone on your Helios Racing screen to pair.'
    return
  }
  $('status').textContent=up?(transport==='HTTPS'?'● HTTPS':'● CONNECTED'):code===4001?'REPLACED':'RECONNECTING'
  $('status').style.color=up?'#57ffca':'#ff674d'
},update)
function tick(){
  try {if(!navigator.vibrate?.(15))$('tick').click()}catch{}
}
let angle,zero,manual,target=0,flipped=false
const portrait=()=>window.innerHeight>window.innerWidth
$('flip').onclick=()=>{
  flipped=!flipped;$('rig').classList.toggle('flipped',flipped)
  release()
}
function orient(e){
  const rotation=portrait()?(flipped?-90:90):(screen.orientation?.angle||window.orientation||90)
  const raw=wheelAngle(e.beta,e.gamma,rotation)
  if(raw==null)return
  angle=raw
  if(zero==null){zero=angle;$('hint').textContent='Tilt to steer • hold DRS'}
  const d=angle-zero
  target=Math.sign(d)*Math.min(1,Math.max(0,Math.abs(d)-dead)*gain/32)
}
$('motion').onclick=async()=>{
  try{
    const API=window.DeviceOrientationEvent
    if(!API || (API.requestPermission && await API.requestPermission()!=='granted'))throw Error()
    zero=angle=undefined
    window.addEventListener('deviceorientation',orient)
    $('motion').textContent='Motion on'
    $('hint').textContent='Hold level…'
    setTimeout(()=>{if(angle==null)$('hint').textContent='No sensor • drag to steer'},2000)
  }catch{$('hint').textContent='Motion blocked • drag to steer'}
}
$('center').onclick=()=>{zero=angle;target=0;state.steer=0;tick()}
let inverted=false
$('invert').onclick=()=>{
  inverted=!inverted
  $('invert').textContent=inverted?'Inverted':'Invert'
  $('invert').classList.toggle('active',inverted)
}
window.addEventListener('orientationchange',release)
window.addEventListener('blur',release)
const held=new Map()
for(const id of ['gas','brake','drs','start','up','down','pit','ers','wheel']){
  const el=$(id)
  function drag(e){
    const r=el.getBoundingClientRect()
    const axis=portrait()?(flipped?(r.bottom-e.clientY):(e.clientY-r.top))/r.height:(e.clientX-r.left)/r.width
    manual=Math.max(-1,Math.min(1,2*axis-1))
  }
  el.onpointerdown=e=>{
    el.setPointerCapture(e.pointerId)
    held.set(e.pointerId,id)
    if(id==='wheel')drag(e)
    else {state[id]=true;el.classList.add('active');tick()}
    send(state)
  }
  if(id==='wheel')el.onpointermove=e=>{if(held.has(e.pointerId))drag(e)}
  el.onlostpointercapture=el.onpointercancel=el.onpointerup=e=>{
    if(!held.delete(e.pointerId))return
    if([...held.values()].includes(id))return
    if(id==='wheel')manual=null
    else {state[id]=false;el.classList.remove('active')}
    send(state)
  }
}
document.onvisibilitychange=()=>{if(document.hidden)release()}
function release(){
  held.clear();manual=null;zero=angle=undefined;target=0
  lastNeedle=465;$('needle').style.left='46.5%'
  for(const key in state){state[key]=0;$(key)?.classList.remove('active')}
  send(state)
}
let lastNeedle=-1
setInterval(()=>{
  if(document.hidden)return
  state.steer+=((manual??(inverted?-target:target))-state.steer)*.32
  const needle=Math.round(465+state.steer*465)
  if(needle!==lastNeedle){
    $('needle').style.left=needle/10+'%'
    lastNeedle=needle
  }
  state.echo=performance.now()
  send(state)
},1000/60)
