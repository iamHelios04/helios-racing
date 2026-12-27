const $=id=>document.getElementById(id)
export function pairing(key,hosted=false,inRoom=()=>false){
  let selected=hosted?'keyboard':'phone',pair,online=false,shown
  if(location.protocol==='file:'){
    $('pair').hidden=$('lan').hidden=true
    return {mode:()=> 'keyboard',update(){}}
  }
  const choices=hosted?['keyboard','phone']:['phone','keyboard','comote']
  const preference=hosted?'heliosRoomControls':'apexMode'
  try{if(choices.includes(sessionStorage[preference]))selected=sessionStorage[preference]}catch{}
  const mode=()=>hosted&&!inRoom()?'comote':selected
  if(hosted){
    $('modeTabs').hidden=true
    $('wheelChoice').querySelector('[value="comote"]').remove()
  }
  function refresh(){
    const modeName=shown=mode()
    const native=modeName==='comote',keys=modeName==='keyboard'
    const title=native?'CoMote':keys?'Keyboard':'Phone gyro'
    const tip=keys?'WASD or arrows. Hold Space for DRS.':native?
      'Scan with CoMote v3. Start streaming and open WebView. Turn sideways, flip if needed, then recenter.':
      'Scan with Camera. Open in Safari, enable motion and recenter.'
    const ready=online||keys
    $('wheelChoice').value=selected
    document.querySelectorAll('[data-mode]').forEach(e=>e.classList.toggle('selected',e.dataset.mode===modeName))
    $('connection').classList.toggle('on',online)
    $('device').textContent=online?title.toUpperCase()+' LINKED':hosted&&!keys?title.toUpperCase()+' REQUIRED':'KEYBOARD'
    $('pairTitle').textContent=title.toUpperCase()+(online?' LINKED':'')
    $('pairTip').textContent=online?'Connected. Test the pedals and tilt.':keys?tip:native?'Scan inside the CoMote app':'Scan for Safari steering'
    $('address').textContent=keys?'':native?'Enlarge QR  ↗':'Show pairing steps  ↗'
    $('padState').textContent=ready?'● '+title+' ready':'Waiting for '+title
    $('padState').style.color=ready?'#7bfdce':'#ffab91'
    $('how').textContent=$('pairSteps').textContent=tip
    $('pairHeading').textContent=title
    $('zoomQR').hidden=$('wheelQR').hidden=keys
    $('keyArt').hidden=!keys
    if(!pair)return
    $('lanURL').textContent=pair.base
    const source=native?pair.nativeQR:pair.qr
    for(const id of ['qr','wheelQR','largeQR'])if(source&&$(id).src!==source)$(id).src=source
    if(native&&!pair.nativeReady)$('pairTip').textContent=$('how').textContent=hosted?'CoMote unavailable. Reload to try again.':'CoMote port unavailable. Use Phone or Keys.'
  }
  function select(next){
    if(!choices.includes(next))return
    selected=next;online=false
    try{sessionStorage[preference]=selected}catch{}
    refresh()
  }
  for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>select(b.dataset.mode)
  $('wheelChoice').onchange=e=>select(e.target.value)
  $('zoomQR').onclick=$('address').onclick=()=>$('pairLarge').showModal()
  $('address').onkeydown=e=>{if(e.key==='Enter')$('pairLarge').showModal()}
  $('closeQR').onclick=()=>$('pairLarge').close()
  $('wheelQR').onclick=()=>$('pairLarge').showModal()
  refresh()
  async function loadPair(){
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),3500)
    try{
      const r=await fetch('/pair.json?key='+key,{cache:'no-store',signal:controller.signal})
      if(!r.ok)throw Error()
      pair=await r.json();refresh()
    }catch{
      if(mode()!=='keyboard')$('pairTip').textContent='Pairing unavailable. Retrying…'
      setTimeout(loadPair,3000)
    }finally{clearTimeout(timer)}
  }
  loadPair()
  let last=0
  return {mode,update(input,now){
    if(input.online!==online||shown!==mode()){online=input.online;refresh()}
    if((online||$('lobby').open)&&now-last>40){
      last=now
      const pedals=[input.brake?'BRAKE':'',input.gas?'GAS':'',input.drs?'DRS':'',input.ers?'ERS':'',input.up?'↑':'',input.down?'↓':''].filter(Boolean).join(' ')
      if(online&&document.body.dataset.phase==='menu'){
        const percent=Math.round(Math.abs(input.steer)*100)
        const turn=percent?(input.steer<0?'◀ ':'▶ ')+percent+'%':'CENTER'
        $('pairTip').textContent=turn+'  ·  '+(pedals||'Test pedals')
      }
      if(!$('lobby').open)return
      $('testWheel').firstElementChild.style.left=(50+input.steer*48)+'%'
      $('pedalTest').textContent=pedals||'TEST STEERING & PEDALS'
    }
  }}
}
