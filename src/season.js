import {circuitId} from './circuits.js'
export const rounds=8
export const modes={
  Quick:'Race the field over your chosen distance.',
  'Grand Prix':'Run a practice lap and qualifying lap to set your starting place, then race.',
  'Time Trial':'Clear track. Chase your best lap ghost.',
  Qualifying:'One timed lap against four target times for pole.',
  Elimination:'Last place drops out every 35 seconds. Stay ahead.',
  'Speed Challenge':'Reach the highest top speed in one lap.',
  'Overtake Challenge':'Pass as many rivals as possible in 90 seconds.',
  Survival:'Finish without contact or going off track.',
  Championship:'Eight rounds. Score 25, 18, 15, 12 or 10 points for a finish.',
  'Team Battle':'Four against four. Your team scores by finishing order.',
  'AI Showcase':'Watch a cinematic race. Press T to take over.',
  Practice:'Unlimited laps with no rivals. Esc twice to leave.',
  'Rain Master':'Race in heavy rain with DRS disabled.',
  'Judges Cup':'One lap, one shot. Enter initials to compete on this Mac.'
}
export const cleanName=s=>String(s||'').replace(/[^A-Za-z0-9 _-]/g,'').trim().toUpperCase().slice(0,12)
export const validColor=n=>Number.isInteger(n)&&n>=0&&n<=0xffffff
export function get(key,fallback){
  try{return JSON.parse(localStorage.getItem('helios-'+key))??fallback}catch{return fallback}
}
export function put(key,data){
  try{localStorage.setItem('helios-'+key,JSON.stringify(data))}catch{}
}
export const points=[25,18,15,12,10,8,6,4]
export function rules(o={}){
  const mode=Object.hasOwn(modes,o.mode)?o.mode:'Quick'
  const single=['Qualifying','Time Trial','Judges Cup','Speed Challenge'].includes(mode)
  const stage=mode==='Grand Prix'?o.stage||'Practice':'Race'
  const alone=single||mode==='Practice'||stage!=='Race'
  const laps=mode==='Practice'?Infinity:single||stage!=='Race'?1:mode==='Elimination'?8:[1,2,3,5,8].includes(o.laps)?o.laps:3
  const weather=mode==='Rain Master'?'Rain':o.weather||'Clear'
  const tyre=weather==='Rain'&&o.tyre==='Auto'?'Wet':o.tyre
  return {...o,track:circuitId(o.track),mode,laps,stage,weather,tyre,alone,standing:!!o.standing&&!alone,
    name:cleanName(o.name)||'YOU',number:Math.max(1,Math.min(99,Math.round(+o.number||7)))}
}
export function recordKey(o){
  return ['helios-mumbai',o.track,o.mode,o.stage,o.weather,o.laps,+o.standing].join('-')
}
export function archive(r){
  if(r.demo||r.lan||r.archived)return
  r.archived=true
  const history=get('mumbai-history',[])
  history.unshift({name:r.p.name,mode:r.options.mode,place:r.place,best:r.best,time:r.p.finished,track:r.options.track,top:r.p.top})
  put('mumbai-history',history.slice(0,24))
  const badges=new Set(get('badges',[]))
  if(r.p.finished){
    badges.add('Chequered flag')
    if(r.place===1&&r.cars.length>1)badges.add('Race winner')
    if(r.p.top*3.6>=300)badges.add('300 km/h club')
    if(!r.contacts&&!r.excursions)badges.add('Clean run')
    if(r.options.weather==='Rain')badges.add('Rain master')
  }
  if(r.options.mode==='Championship'){
    const season=get('mumbai-season',{round:0,scores:{}})
    if(season.round===(r.options.round??0)&&season.round<rounds){
      r.order.forEach((p,i)=>{
        const name=p.id?p.name:'YOU'
        season.scores[name]=(season.scores[name]||0)+(p.dnf?0:points[i])
      })
      season.round++
      if(season.round===rounds)badges.add('Mumbai series')
      put('mumbai-season',season)
    }
    r.season=season
  }
  put('badges',[...badges])
}
export function coaching(r){
  const ideal=r.sessionBest.reduce((n,v)=>n+v,0)
  const deltas=r.splits.map((s,i)=>s.value-r.sessionBest[i])
  const lost=Math.max(0,...deltas)
  if(r.contacts)return 'Leave more space on entry. Contact cost you speed '+r.contacts+' time'+(r.contacts>1?'s.':'.')
  if(r.excursions)return 'You left the track '+r.excursions+' time'+(r.excursions>1?'s.':'.')+' Brake before turning in.'
  if(lost>.05)return 'Sector '+(deltas.indexOf(lost)+1)+' was '+lost.toFixed(2)+' s slower than your best. Ideal lap '+ideal.toFixed(2)+' s.'
  const early=r.probes[0]
  if(early)return 'At '+early.s+' m you were braking '+early.margin+' km/h below the guide speed. Try carrying more speed on approach.'
  if(!r.boostSeconds)return 'Try ERS on the longest straight. You finished with unused boost.'
  if(r.maxSlip>.6)return 'Tyres slid under load. Use less steering as you accelerate.'
  return 'Clean line. '+r.boostSeconds.toFixed(1)+' s of ERS deployed.'
}
