// Shared by the HTTPS controller and the native WebView (inlined locally).
export function dashboard(onAdjust){
  const el=id=>document.getElementById(id)
  let gear,hit,kerb,shifting,nextPulse=0,quietUntil=0,wake,expiry
  const vibration=typeof navigator!=='undefined'&&typeof navigator.vibrate==='function'
  const preference='helios-phone-vibration'
  const control=el('haptics')
  control.disabled=!vibration
  try{control.checked=vibration&&localStorage.getItem(preference)!=='off'}catch{control.checked=vibration}
  el('testBuzz').disabled=!vibration
  if(!vibration)el('hapticStatus').textContent='Vibration unavailable in this browser'
  function vibrate(pattern){
    if(!control.checked||document.hidden)return false
    try{return navigator.vibrate(pattern)}catch{return false}
  }
  function stop(){if(vibration)try{navigator.vibrate(0)}catch{}}
  control.onchange=()=>{
    try{localStorage.setItem(preference,control.checked?'on':'off')}catch{}
    if(!control.checked)stop()
  }
  document.addEventListener?.('visibilitychange',()=>{if(document.hidden)stop()})
  async function awake(){
    try{if(!wake||wake.released)wake=await navigator.wakeLock?.request('screen')}catch{}
  }
  window.addEventListener('pointerdown',awake)
  el('tune').onclick=()=>{el('options').hidden=!el('options').hidden}
  el('done').onclick=()=>{el('options').hidden=true}
  const adjust=()=>{
    const sensitivity=Number(el('range').value)||100,dead=Number(el('dead').value)||0
    el('cal').textContent=sensitivity+'% gain  /  '+dead+'° deadzone'
    el('rig').classList.toggle('swap',!!el('swap').checked)
    onAdjust(sensitivity/100,dead)
  }
  for(const id of ['range','dead','swap'])el(id).oninput=adjust
  el('testBuzz').onclick=()=>{
    quietUntil=performance.now()+530
    el('hapticStatus').textContent=vibrate([18,65,38,65,76,155,12])?'':
      control.checked?'Vibration was blocked on this device':'Turn on race vibration to test it'
  }
  // The wheel icon follows the car. The orange pointer reads the phone directly.
  function render(p){
    el('rim').style.transform='rotate('+Math.round((p?.steer||0)*55)+'deg)'
    const shift=p?.rpm>=13900&&p.gear<8
    el('km').textContent=(p?.v??0)+' KM/H'
    el('gearNow').textContent=p?.gear??'N'
    el('rpmNow').textContent=(p?.rpm??0)+' RPM'
    el('charge').textContent=p?(p.box?'BOX':p.battery+'% ERS')+'  /  '+p.wear+'% WEAR':'AWAITING RACE'
    el('leds').style.clipPath='inset(0 '+Math.max(0,100-(p?.rpm??0)/148)+'% 0 0)'
    el('tele').classList.toggle('shift',shift)
    el('shift').textContent=shift?'SHIFT ↑':'GEAR'
    el('drs').classList.toggle('ready',!!p?.zone)
    el('drs').classList.toggle('open',!!p?.drs)
    el('ers').classList.toggle('ready',!!p?.boost)
    el('pit').classList.toggle('ready',!!p?.box)
  }
  function update(data){
    if(!data?.dash)return
    const p=data.dash
    render(p)
    clearTimeout(expiry)
    expiry=setTimeout(()=>{render(null);gear=hit=kerb=shifting=undefined;stop()},1500)
    if(p.echo)el('delay').textContent=Math.max(0,Math.round(performance.now()-p.echo))+' ms'
    const now=performance.now()
    const shift=(p.shifting&&!shifting)||(gear!=null&&p.gear!==gear&&!shifting)
    if(p.hit&&!hit){
      vibrate([55,28,34]);nextPulse=now+205
    }else if(shift){
      vibrate(12);quietUntil=now+175
    }else if(now>=nextPulse&&now>=quietUntil){
      if(p.kerb&&!kerb){vibrate([17,18,17]);nextPulse=now+140}
      else if(!p.shifting&&p.throttle>.18&&p.v>5&&p.rpm>8200){
        const rev=Math.min(1,(p.rpm-8200)/6600)
        // The API exposes pulse length and cadence, rather than motor strength.
        vibrate(Math.round(10+70*rev*rev*p.throttle));nextPulse=now+245-112*rev
      }
    }
    gear=p.gear;kerb=p.kerb;hit=p.hit;shifting=p.shifting
  }
  update.tap=()=>{if(performance.now()>=quietUntil)vibrate(12)}
  return update
}
