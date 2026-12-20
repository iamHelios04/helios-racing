import {circuits} from './circuits.js'
import {circuit} from './track.js'
import {modes,get,put,rules,cleanName,rounds} from './season.js'
import {time} from './race.js'
const $=id=>document.getElementById(id)
const hex=n=>'#'+Number(n).toString(16).padStart(6,'0')
export const profile={mode:'Quick',laps:3,weather:'Clear',light:'Circuit',tyre:'Auto',name:'',number:7,
  paint:0xff3514,helmet:0xffce31,manual:false,tc:true,abs:true,standing:false,damage:false,
  sensitivity:1,voice:false,music:true,motion:true,...get('driver',{}),track:0}
export function setup(){
  const round=get('mumbai-season',{round:0}).round
  return rules({...profile,round:round%rounds})
}
const fields={
  mode:['Event',Object.keys(modes)],laps:['Distance',[1,2,3,5,8]],weather:['Weather',['Clear','Rain','Changing']],
  light:['Light',['Circuit','Day','Sunset','Night','Transition']],tyre:['Tyres',['Auto','Soft','Medium','Hard','Intermediate','Wet']],
  standing:['Start',['Rolling','Standing']],manual:['Gearbox',['Automatic','Manual']],sensitivity:['Steering',[.65,.85,1,1.15,1.3]],
  tc:['Traction control',['Off','On']],abs:['ABS',['Off','On']],damage:['Damage',['Off','On']],voice:['Local radio voice',['Off','On']],
  music:['Menu music',['Off','On']],motion:['Speed effects',['Off','On']]
}
function preview(id){
  const m=circuit(id),xs=m.samples.map(p=>p.x),ys=m.samples.map(p=>p.z)
  const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y
  const shape=m.samples.filter((_,i)=>i%5===0).map(p=>Math.round(p.x)+','+Math.round(p.z)).join(' ')
  $('preview').innerHTML='<svg viewBox="'+[x-38,y-38,w+76,h+76].join(' ')+'"><polygon points="'+shape+'"/><polygon class="trace" points="'+shape+'"/><circle r="21" fill="#ff652e" stroke="white" stroke-width="7"/></svg>'
  $('venue').textContent=m.name
  $('distance').textContent=m.country+'  /  '+(m.length/1000).toFixed(2)+' KM  /  '+m.light
}
export function garage(onSave){
  const dialog=$('garage')
  const edit={...profile}
  let tab=0
  const tabs=['Race','Driver','Assists','Records']
  const choose=index=>{
    tab=index
    Array.from($('garageTabs').children).forEach((e,i)=>e.classList.toggle('selected',tab===i))
    Array.from($('garagePages').children).forEach((e,i)=>e.hidden=tab!==i)
    $('circuitPanel').hidden=tab===1
    dialog.classList.toggle('paintMode',tab===1)
    if(tab===3){
      const data=get('mumbai-history',[]),season=get('mumbai-season',{round:0,scores:{}})
      const scores=Object.entries(season.scores).sort((a,b)=>b[1]-a[1])
      $('log').textContent=(get('badges',[]).join('   •   ')||'Finish a race to earn your first badge.')+'\n\nMUMBAI SERIES     '+season.round+' / 8\n'+
        scores.map(([name,value])=>name+'    '+value+' pts').join('   ·   ')+'\n\nRECENT RACES\n'+data.slice(0,10).map(item=>'P'+item.place+'    '+item.name+'    '+circuits[item.track].name+'    '+(item.time?time(item.time):'DNF')).join('\n')
    }
  }
  tabs.forEach((t,i)=>{
    const b=document.createElement('button')
    b.textContent=t;b.onclick=()=>choose(i);$('garageTabs').append(b)
  })
  function refresh(){
    const round=get('mumbai-season',{round:0}).round
    const tour=edit.mode==='Championship'
    preview(0)
    $('objective').textContent=(tour?'ROUND '+(round%rounds+1)+'   /   ':'')+modes[edit.mode]
    $('setting-laps').disabled=!['Grand Prix','Quick','Championship','Survival','Team Battle','AI Showcase','Rain Master'].includes(edit.mode)
    $('setting-weather').disabled=edit.mode==='Rain Master'
    $('setting-standing').disabled=rules(edit).alone&&edit.mode!=='Grand Prix'
  }
  for(const [key,[title,list]] of Object.entries(fields)){
    const label=document.createElement('label'),select=document.createElement('select')
    select.id='setting-'+key
    list.forEach((v,i)=>select.add(new Option(v,i)))
    select.onchange=()=>{
      edit[key]=typeof profile[key]==='boolean'?!!select.selectedIndex:list[select.selectedIndex]
      if(key==='mode')refresh()
    }
    label.append(title,select)
    $(['mode','laps','weather','light','tyre','standing'].includes(key)?'raceFields':'assistFields').append(label)
  }
  function dress(){
    for(const key of ['paint','helmet','number']){
      edit[key]=key==='number'?Math.max(1,Math.min(99,Math.trunc(+$(key).value||7))):parseInt($(key).value.slice(1),16)
    }
  }
  for(const key of ['paint','helmet','number'])$(key).oninput=dress
  $('custom').onclick=()=>{
    Object.assign(edit,profile)
    for(const [key,[,list]] of Object.entries(fields))$('setting-'+key).selectedIndex=typeof edit[key]==='boolean'?+edit[key]:list.indexOf(edit[key])
    $('driver').value=edit.name
    $('number').value=edit.number
    $('paint').value=hex(edit.paint);$('helmet').value=hex(edit.helmet)
    refresh();choose(0);dialog.showModal()
  }
  $('exitGarage').onclick=()=>dialog.close()
  $('apply').onclick=()=>{
    dress()
    Object.assign(profile,edit,{name:cleanName($('driver').value)})
    put('driver',profile)
    dialog.close();onSave()
  }
  return ()=>dialog.open&&tab===1?edit:null
}
