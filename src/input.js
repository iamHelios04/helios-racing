import {zone} from './track.js'
import {link} from './link.js'
import {controlTimeout} from './motion.js'
export function inputs(action,key,mode=()=> 'phone',desktopControls=()=>true){
  const keys=new Set()
  const taps=new Set()
  let pad={},last=0,lastSource,buttons=0,x=0
  const send=link('race',ok=>{if(!ok){pad={};taps.clear()}},data=>{
    if(!data.online||data.source!==pad.source||mode()!==data.source)taps.clear()
    const start=mode()===data.source&&data.online&&data.start&&!pad.start
    if(data.online){
      last=performance.now()
      lastSource=data.source
      // A burst can contain both edges of a gear or pit tap between two frames.
      if(mode()===data.source)for(const id of ['up','down','pit']){
        if(data[id]&&!pad[id])taps.add(id)
      }
    }
    pad=data
    if(start)action('Enter',true)
  },key)
  window.onkeydown=e=>{
    if(e.target.closest?.('dialog'))return
    if(e.target.closest?.('#radioPlayer')&&['Space','Enter'].includes(e.code))return
    if(e.target.tagName==='INPUT'&&e.target.type!=='range'){
      if(e.code==='Enter'||e.code==='Escape')e.target.blur()
      return
    }
    if(e.target.type==='range')e.target.blur()
    if(e.code==='Enter')e.preventDefault()
    if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault()
    keys.add(e.code)
    if(!e.repeat)action(e.code)
  }
  window.onkeyup=e=>keys.delete(e.code)
  window.onblur=()=>{keys.clear();buttons=0}
  window.oncontextmenu=e=>e.preventDefault()
  const mouse=e=>{
    if(e.target.id!=='view')return
    buttons=e.buttons
    x=Math.min(1,Math.max(-1,(e.clientX/innerWidth-.5)*3))
  }
  window.onpointerdown=window.onpointermove=mouse
  window.onpointerup=e=>buttons=e.buttons
  const connected=(source,age)=>pad.online&&age<controlTimeout(source)&&source===pad.source
  const read=()=>{
    const source=mode(),age=performance.now()-last
    let remote=connected(source,age)?pad:{}
    if(remote.online&&taps.size){
      remote={...remote}
      for(const id of taps)remote[id]=true
    }
    taps.clear()
    // Ignore momentary dropouts in the HUD, but never extend held pedals.
    const signalLost=source===lastSource&&age>=1000
    const desktop=desktopControls(),mouseButtons=desktop?buttons:0
    const down=(a,b)=>desktop&&(keys.has(a)||keys.has(b))
    const steer=Number(down('KeyD','ArrowRight'))-Number(down('KeyA','ArrowLeft'))
    return {online:!!remote.online,signalLost,steer:steer||(mouseButtons?x:remote.steer||0),
      gas:!!(mouseButtons&1||down('KeyW','ArrowUp')||remote.gas),brake:!!(mouseButtons&2||down('KeyS','ArrowDown')||remote.brake),
      ers:!!(down('KeyE')||remote.ers),pit:!!(down('KeyB')||remote.pit),
      up:!!(down('KeyK')||remote.up),down:!!(down('KeyJ')||remote.down),rear:!!(keys.has('KeyX')||remote.rear),
      drs:!!(mouseButtons&4||down('Space','ShiftLeft')||remote.drs)}
  }
  read.connected=()=>!!connected(mode(),performance.now()-last)
  read.telemetry=p=>send({dash:{v:Math.round(p.v*3.6),gear:p.gear,rpm:Math.round(p.rpm),
    steer:Math.round(p.steer*100)/100,drs:!!p.drs,boost:!!p.boost,zone:p.wet<.48&&zone(p.s),wear:Math.round(p.wear*100),battery:Math.round(p.battery*100),box:!!(p.callPit||p.boxing),
    hit:p.hit>0,kerb:p.kerb,echo:pad.echo}})
  return read
}
