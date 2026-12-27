import {track,samples,zone,at,length} from './track.js'
import {coaching,archive,cleanName} from './season.js'
import {colors,time} from './race.js'
export const $=id=>document.getElementById(id)
const ctx=$('map').getContext('2d')
let mapPoint,path
export function refreshMap(){
const xs=samples.map(p=>p.x),zs=samples.map(p=>p.z)
const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...zs),b=Math.max(...zs)
const scale=Math.min(335/(r-l),342/(b-t))
mapPoint=p=>[(p.x-(r+l)/2)*scale+192,(p.z-(t+b)/2)*scale+195]
path=new Path2D()
samples.forEach((p,i)=>{if(i%6===0)path.lineTo(...mapPoint(p))})
path.closePath()
}
refreshMap()
function map(r){
  ctx.clearRect(0,0,384,390)
  ctx.lineJoin='round'
  ctx.lineWidth=15;ctx.strokeStyle='#080920af';ctx.stroke(path)
  ctx.lineWidth=7;ctx.strokeStyle='#fff9';ctx.stroke(path)
  for(let i=r.cars.length-1;i>=0;i--){
    const p=r.cars[i]
    ctx.fillStyle='#'+(p.paint??colors[i]).toString(16).padStart(6,'0')
    ctx.strokeStyle=p!==r.p?'#111':'white';ctx.lineWidth=p!==r.p?3:5
    ctx.beginPath();ctx.arc(...mapPoint(at(p.s)),p!==r.p?8:12,0,2*Math.PI);ctx.fill();ctx.stroke()
  }
}
function show(id,text){
  if($(id).textContent!==String(text))$(id).textContent=text
}
let timeout
export function toast(text){
  clearTimeout(timeout)
  show('toast',text);timeout=setTimeout(()=>show('toast',''),2000)
}
let lastTower='',mapAt=0
function updateTower(r){
  const key=(r.lan||r.demo||r.teams||r.options.mode==='Team Battle')?r.order.map(p=>p.id+p.name+p.paint+!!p.finished+!!p.dnf).join('|')+r.p.id+!!r.auto+!!r.spectator:''
  if(key===lastTower)return
  lastTower=key
  const tower=$('tower')
  tower.replaceChildren()
  if(!key)return
  r.order.forEach((p,i)=>{
    const row=document.createElement('div'),marker=document.createElement('i'),tag=document.createElement('em')
    marker.style.background='#'+(p.paint??colors[p.id]).toString(16).padStart(6,'0')
    row.className='leaderRow'+(r.p===p?' me':'')
    tag.textContent=p.finished?'FIN':p.dnf?'DNF':r.p===p?r.spectator?'LIVE':r.auto?'AI':'YOU':''
    row.append(String(i+1),marker,p.name,tag)
    tower.append(row)
  })
}
export function hud(r,stats){
  const p=r.p
  show('total',r.laps===Infinity?'∞':r.laps)
  show('fieldSize',r.cars.length)
  updateTower(r)
  show('lap',r.lap);show('pos',r.place)
  show('gap',(r.place===1?'LEAD  −':'GAP  +')+Math.abs(r.gap).toFixed(3)+' s')
  const mode=r.options.mode
  if(r.cars.length===1)show('gap',mode.toUpperCase())
  if(mode==='Elimination')show('gap','CUT IN　'+Math.ceil(r.eliminateAt-r.clock)+' s')
  if(mode==='Overtake Challenge')show('gap',r.passes+' PASSES　'+Math.ceil(90-r.clock)+' s')
  if(mode==='Speed Challenge')show('gap','PEAK　'+Math.round(p.top*3.6)+' KM/H')
  show('timer',time(r.current));show('best','BEST　'+time(Math.min(r.best,r.records.best??Infinity)))
  for(let i=0;i<3;i++){
    const el=$('splits').children[i],s=r.splits[i]
    const value=s?s.value.toFixed(3):'S'+(i+1)
    if(el.textContent!==value)el.textContent=value
    if(el.className!==(s?.color||''))el.className=s?.color||''
  }
  const lights=$('lights')
  if(lights.hidden!==(r.phase!=='lights'))lights.hidden=r.phase!=='lights'
  if(!lights.hidden)for(let i=0;i<lights.children.length;i++){
    lights.children[i].classList.toggle('on',i<r.lights)
  }
  const message=r.clock<r.until?r.radio:''
  if($('message').dataset.line!==message){
    $('message').dataset.line=message
    $('message').innerHTML=message?'<b>RADIO</b>'+message:''
  }
  const {bend,limit,dist}=r.next
  const brake=p.v>limit*1.12
  show('guide',p.boxing?(p.service?'SERVICE　'+p.service.toFixed(1)+' s':'PIT LIMIT　80 KM/H'):r.phase==='lights'?r.options.standing?'STANDING START':'ROLLING START':p.off?'OFF TRACK':brake?'BRAKE　'+(bend>0?'↱':'↰'):
    dist>30&&limit<78?(bend>0?'RIGHT':'LEFT')+'　'+Math.round(dist/10)*10+' M':'')
  $('guide').style.background=brake?'#e63213':''
  show('speed',Math.round(p.v*3.6));show('gear',p.gear)
  show('rpmValue',Math.round(p.rpm)+' RPM')
  show('shiftCue',p.rpm>=13900&&p.gear<8?'SHIFT ↑':'')
  $('rpm').firstElementChild.style.clipPath='inset(0 '+Math.max(0,(1-p.rpm/14700)*100)+'% 0 0)'
  show('wear','TYRE WEAR　'+Math.round(100*p.wear)+'%')
  $('drs').className=p.drs?'active':zone(p.s)&&p.wet<.48?'ready':''
  $('pedals').firstElementChild.style.width=p.brake*49+'%'
  $('pedals').lastElementChild.style.width=p.throttle*49+'%'
  const charge=Math.round((p.battery??1)*100)
  $('power').style.setProperty('--charge',charge+'%')
  show('power','ERS  '+charge+'%　'+(p.boost?'BOOST':p.draft>.15?'SLIPSTREAM':p.manual?'MANUAL':'AUTO'))
  show('sensors',(p.tyre||'Medium').toUpperCase()+' '+Math.round(p.tyreTemp||80)+'°　BRAKES '+Math.round(p.brakeTemp||0)+'°　'+(p.fuel||0).toFixed(1)+' kg')
  const flag=p.service?'PIT CREW':p.callPit?'BOX　/　'+p.nextTyre:p.puncture?'PUNCTURE':p.engineTemp>=118?'OVERHEAT':p.off||p.hit?'YELLOW FLAG':r.flag==='SAFETY CAR'?'SAFETY CAR　115 KM/H':r.flag==='BLUE'?'BLUE FLAG':p.penalty?'PENALTY +'+p.penalty+' s':p.wet>.48?'WET　/　DRS OFF':''
  show('marshal',flag)
  show('broadcast',r.fastestUntil>r.clock?'FASTEST LAP　 /　 '+time(r.best):r.spectator?'LIVE　•　'+p.name+'　 /　 ← → FOLLOW':r.auto?'HELIOS　 /　'+track.name.toUpperCase():r.options.mode==='Grand Prix'?r.options.stage.toUpperCase():'')
  if($('graphBox').style.display==='block')graph(p)
  show('stats',stats)
  if(performance.now()-mapAt>55){map(r);mapAt=performance.now()}
}
function graph(p){
  const canvas=$('scope'),c=canvas.getContext('2d')
  c.drawImage(canvas,-3,0);c.clearRect(347,0,3,96)
  for(const [v,color] of [[p.v/97,'#65ecd3'],[(p.accG||0)/10+.5,'#ff8840'],[(p.latG||0)/10+.5,'#b992ff']]){
    c.fillStyle=color;c.fillRect(347,92-88*v,3,3)
  }
  show('graphText','LONG '+(p.accG||0).toFixed(1)+' G　LAT '+(p.latG||0).toFixed(1)+' G　ENG '+Math.round(p.engineTemp||0)+'°　DMG '+Math.round((p.damage||0)*100)+'%')
}
export function overlay(r,pause,hosted=false){
  $('again').disabled=false;$('home').textContent='Main menu　 ESC'
  show('eventTitle',track.name.toUpperCase()+'　 /　 '+r.options.mode.toUpperCase())
  show('title',pause?'PAUSED':r.flag==='RED'?'RED FLAG　 /　 DNF':r.p.dnf?'RETIRED':r.demo?'DEMO　 P'+r.place:'FINISH　 P'+r.place)
  show('again',pause?'RESUME　 P':r.demo?'REPLAY DEMO　 R':r.options.stage==='Practice'?'QUALIFY　 →':r.options.stage==='Qualifying'?'START GP　 →':r.options.mode==='Championship'?'NEXT ROUND　 →':'RACE AGAIN　 R')
  if(pause){
    const driving=hosted?'CoMote　 Tilt or drag to steer. Use the wheel for pedals, gears, DRS, ERS and pit stops.':
      'WASD / Arrows　 Drive　 •　 Space　 DRS　 •　 E　 ERS boost<br>Mouse　 Hold left to accelerate, right to brake. Move sideways to steer.<br>J / K　 Downshift / Upshift　 •　 B　 Request or cancel pit stop'
    $('summary').innerHTML=driving+'<br>C　 Camera　 •　 X　 Look back　 •　 G　 Racing line　 •　 M　 Mute<br>H　 Telemetry　 •　 V　 Instant replay　 •　 1 / 2 / 3　 Quality<br>F　 Fullscreen　 •　 R　 Restart　 •　 Esc　 Main menu'
    return
  }
  archive(r)
  const ranked=r.order.filter(p=>!p.dnf)
  const podium=ranked.length>=3?'<div class="podium">'+[1,0,2].map(i=>'<div>P'+(i+1)+'　'+ranked[i].name+'</div>').join('')+'</div>':''
  const rows=r.order.map((p,i)=>'<tr class="'+(p.id?'':'me')+'"><td>P'+(i+1)+'</td><td>'+p.name+'</td><td>'+(p.dnf?'DNF':p.finished?time(p.finished):Math.max(0,Math.ceil(r.finish-p.s))+' m left')+'</td></tr>').join('')
  const extras=r.teams?'　 /　 RED '+r.teams[0]+' • BLUE '+r.teams[1]:r.season?'　 /　 MUMBAI　'+r.season.round+' OF 8　 '+r.season.scores.YOU+' pts':''
  const detail=(r.p.penalty?'<h3>TRACK LIMITS　 +'+r.p.penalty+' s</h3>':'')+podium+'<table>'+rows+'</table><h3>PEAK '+Math.round(r.p.top*3.6)+' KM/H　 •　 BEST '+time(r.best)+'　 •　 STOPS '+r.p.stops+extras+'</h3>'
  if(r.demo){$('summary').innerHTML=detail+'Demo race · Results are not saved';return}
  const records=(r.records.board||[]).map((a,i)=>{
    const code=a===r.entry?'<input id="initials" aria-label="Driver initials" placeholder="'+cleanName(a.code||'YOU')+'" maxlength="3" autocomplete="off">':cleanName(a.code||'YOU').slice(0,3)
    const metric=r.options.mode==='Speed Challenge'?Math.round(a.top*3.6)+' km/h':r.options.mode==='Overtake Challenge'?a.passes+' passes':time(Number(a.time))
    return '<tr><td>#'+(i+1)+'</td><td>'+code+'</td><td>P'+Number(a.pos)+'</td><td>Best '+time(Number(a.best))+'</td><td>'+metric+'</td></tr>'
  }).join('')
  $('summary').innerHTML=detail+'<div class="coach">ENGINEER　 /　 '+coaching(r)+'</div>'+(records?'<h3>LOCAL LEADERBOARD　 /　 '+r.options.mode.toUpperCase()+'</h3><table>'+records+'</table>':'')
  const field=$('initials')
  if(field&&r.options.mode==='Judges Cup')field.focus()
  if(field)field.oninput=()=>{field.value=r.setInitials(field.value)}
}
