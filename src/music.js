import {put} from './season.js'

// Original 120 BPM synth instrumental. Render eight bars once, then let the
// audio thread loop the buffer independently of animation and LAN traffic.
export function score(ctx){
  const rate=24000,beat=rate/2
  const buffer=ctx.createBuffer(1,beat*32,rate),out=buffer.getChannelData(0)
  const wave=new Float32Array(2048)
  for(let i=0;i<wave.length;i++)wave[i]=Math.sin(i*Math.PI/1024)
  const sin=phase=>wave[(phase*2048)&2047]
  const hz=n=>440*2**((n-69)/12)
  const chords=[[38,57,60,65,69],[34,53,57,62,65],[41,57,60,64,67],[36,55,59,62,67]]
  const arp=[1,3,2,4,3,2,4,2,1,3,4,2,3,1,2,4]
  let seed=391,prev=0
  for(let bar=0;bar<8;bar++){
    const notes=chords[bar%4].map(hz)
    for(let step=0;step<16;step++){
      const start=bar*beat*4+step*beat/4
      const lead=notes[arp[(step+(bar>3?5:0))%16]]
      for(let j=0;j<beat/4;j++){
        const i=start+j,t=j/rate,b=(i%beat)/rate,u=(i%(beat*4))/rate
        const side=Math.min(1,b*6,(.5-b)*30)
        const bass=notes[0]*(step%8===6?2:1)*b
        const pad=sin(notes[1]*u)+sin(notes[2]*u)+sin(notes[3]*1.002*u)+sin(notes[4]*u)
        const pluck=(sin(lead*t)+.24*sin(lead*2*t))*Math.min(1,t*240)*(1-t*8)**3
        const kick=sin(51*b+2.8*(1-1/(1+45*b)))*Math.max(0,1-4*b)**3
        seed=(Math.imul(seed,1664525)+1013904223)>>>0
        const noise=seed/2147483648-1
        const hat=(noise-prev)*Math.max(0,1-16*t)**3*(step%4===2?.048:.009)
        const snare=step%8===4?(noise+.5*sin(176*t))*(1-8*t)**3:0
        prev=noise
        const synth=side*(.123*sin(bass)+.033*sin(2*bass)+.025*pad)+.079*pluck
        out[i]+=synth+.24*kick+hat+.094*snare
        out[(i+beat*.75)%out.length]+=.022*pluck
      }
    }
  }
  return buffer
}

// Store one local File per Safari origin. Nothing is sent to the host.
function library(file){
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open('helios-radio',1)
    open.onupgradeneeded=()=>open.result.createObjectStore('songs')
    open.onerror=open.onblocked=()=>reject()
    open.onsuccess=()=>{
      const db=open.result
      try{
        const read=file===undefined
        const tx=db.transaction('songs',read?'readonly':'readwrite')
        const store=tx.objectStore('songs')
        const request=read?store.get('home'):file?store.put(file,'home'):store.delete('home')
        tx.oncomplete=()=>resolve(request.result)
        tx.onabort=()=>reject()
      }catch(e){reject(e)}finally{db.close()}
    }
  })
}

export function radio(sound,profile,toast){
  const $=id=>document.getElementById(id)
  const play=$('musicToggle'),input=$('songFile'),title=$('songTitle')
  const audio=new Audio()
  audio.loop=true
  let localURL,source,theme,media,running=false,changed=false,blocked=false
  const home=()=>document.body.dataset.phase==='menu'&&!document.hidden
  function label(){
    play.textContent=running?'Ⅱ':'▶'
    play.setAttribute('aria-label',running?'Pause menu music':'Play menu music')
    $('radioPlayer').classList.toggle('playing',running)
    $('removeSong').hidden=!localURL
  }
  function pause(){
    if(source){source.stop();source=null}
    audio.pause()
    running=false;label()
  }
  function update(on){
    const ctx=sound.ctx
    if(!on){if(running)pause();return}
    if(!ctx||blocked||running||!home())return
    running=true;label()
    if(localURL){
      if(!media){
        media=ctx.createMediaElementSource(audio)
        const gain=ctx.createGain();gain.gain.value=.61
        media.connect(gain).connect(sound.master)
      }
      const url=localURL
      audio.play().catch(error=>{
        if(url!==localURL||!running||error.name==='AbortError')return
        if(error.name==='NotAllowedError'){
          blocked=true;pause();toast('Press play to start your song')
        }else invalid()
      })
    }else{
      theme??=score(ctx)
      source=ctx.createBufferSource()
      source.buffer=theme;source.loop=true
      source.connect(sound.master);source.start()
    }
  }
  function setFile(file){
    pause()
    if(localURL)URL.revokeObjectURL(localURL)
    localURL=null;blocked=false
    if(file){
      localURL=URL.createObjectURL(file)
      audio.src=localURL
    }else audio.removeAttribute('src')
    title.textContent=title.title=file?file.name.replace(/\.[^.]+$/,'').replace(/_/g,' '):'Afterglow'
    $('songLabel').textContent=file?'LOCAL TRACK':'HELIOS ORIGINAL'
    label()
    update(profile.music)
  }
  function invalid(){
    if(!localURL||audio.currentSrc&&audio.currentSrc!==localURL)return
    setFile(null);library(null).catch(()=>{})
    toast('Cannot play that file. Try MP3 or AAC.')
  }
  audio.onerror=invalid
  function toggle(on){
    sound.unlock();blocked=false
    profile.music=on;put('driver',profile)
    update(on)
  }
  function choose(file){
    if(!file)return
    if(!file.type.startsWith('audio/')&&!/\.(mp3|m4a|wav|aac|flac|ogg)$/i.test(file.name)){
      toast('Choose an audio file');return
    }
    changed=true
    setFile(file);toggle(true)
    library(file).catch(()=>toast('Song available for this session only'))
  }
  play.onclick=()=>toggle(!running)
  $('addSong').onclick=()=>{sound.unlock();input.click()}
  input.onchange=()=>{choose(input.files[0]);input.value=''}
  $('removeSong').onclick=()=>{
    changed=true;setFile(null)
    library(null).catch(()=>toast('Could not clear saved track'))
  }
  window.addEventListener('dragover',e=>e.preventDefault())
  window.addEventListener('drop',e=>{
    e.preventDefault()
    if(home()&&!document.querySelector('dialog[open]'))choose(e.dataTransfer.files[0])
  })
  library().then(file=>{if(file&&!changed)setFile(file)}).catch(()=>{})
  label()
  return update
}
