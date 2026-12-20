// Shared by the HTTPS controller and the native WebView (inlined locally).
export function dashboard(onAdjust){
  const el=id=>document.getElementById(id)
  let gear,hit,kerb,last=0,wake,expiry
  function haptic(ms){
    try{if(!navigator.vibrate?.(ms))el('tick')?.click()}catch{}
  }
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
  el('testBuzz').onclick=()=>haptic(45)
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
  return data=>{
    if(!data?.dash)return
    const p=data.dash
    render(p)
    clearTimeout(expiry)
    expiry=setTimeout(()=>{render(null);gear=null},1500)
    if(p.echo)el('delay').textContent=Math.max(0,Math.round(performance.now()-p.echo))+' ms'
    const now=performance.now()
    if(now-last>85&&((p.hit&&!hit)||(p.kerb&&!kerb)||(gear&&p.gear!==gear))){
      haptic(p.hit?65:p.kerb?28:12);last=now
    }
    gear=p.gear;kerb=p.kerb;hit=p.hit
  }
}
