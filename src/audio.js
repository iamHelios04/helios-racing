import {length,wrap} from './track.js'
export class Sound{
  level=.6
  muted=false
  unlock(){
    if(this.ctx){if(this.ctx.state!=='running')this.ctx.resume();return}
    if(!window.AudioContext)return
    const c=this.ctx=new AudioContext()
    c.resume()
    this.master=c.createGain()
    const limiter=c.createDynamicsCompressor()
    this.master.connect(limiter).connect(c.destination)
    this.volume()
    const buffer=c.createBuffer(1,c.sampleRate*2,c.sampleRate)
    const values=buffer.getChannelData(0)
    for(let i=0;i<values.length;i++)values[i]=Math.random()*2-1
    this.buffer=buffer
    const voice=(type,cutoff,q=1)=>{
      const g=c.createGain(),f=c.createBiquadFilter()
      g.gain.value=0
      f.type=type==='noise'?'bandpass':'lowpass'
      f.frequency.value=cutoff;f.Q.value=q
      const src=type==='noise'?c.createBufferSource():c.createOscillator()
      if(type==='noise'){src.buffer=buffer;src.loop=true}
      else src.type=type
      src.connect(f).connect(g).connect(this.master)
      src.start()
      return {src,output:g,vol:g.gain,hz:f.frequency}
    }
    this.engine=[voice('sawtooth',1600),voice('triangle',2300),voice('sawtooth',2700),voice('sine',1200)]
    this.wind=voice('noise',430,.65)
    this.crowd=voice('noise',1060,2.6)
    this.tyres=voice('noise',1650,12)
    this.air=voice('noise',3500,.6)
    this.turbo=voice('sine',5000)
    this.box=voice('triangle',3500)
    this.rival=voice('sawtooth',1050)
    this.kerb=voice('square',140)
    const delay=c.createDelay(.2)
    delay.delayTime.value=.096
    this.echo=c.createGain();this.echo.gain.value=0
    this.engine[1].output.connect(delay).connect(this.echo).connect(this.master)
  }
  volume(){
    if(this.ctx)this.master.gain.setTargetAtTime(this.muted?0:this.level,this.ctx.currentTime,.03)
  }
  cue(event){
    if(!this.ctx||this.muted||!this.level)return
    if(event==='finish'){
      const c=this.ctx
      ;[220,277.18,329.63,440,554.37,659.26].forEach((f,i)=>{
        const src=c.createOscillator(),g=c.createGain(),at=c.currentTime+i*.127
        src.type='triangle';src.frequency.value=f;g.gain.setValueAtTime(.15,at)
        g.gain.exponentialRampToValueAtTime(.0001,at+.87)
        src.connect(g).connect(this.master);src.start(at);src.stop(at+.89)
      })
    }
    const [freq,duration,level]={
      shift:[0,.07,.21],hit:[0,.25,.36],beep:[477,.135,.25],go:[955,.38,.28],
      radio:[1450,.05,.08],finish:[1175,.6,.28]
    }[event]
    const c=this.ctx,t=c.currentTime,g=c.createGain(),f=c.createBiquadFilter()
    const src=freq?c.createOscillator():c.createBufferSource()
    if(freq)src.frequency.value=freq
    else {src.buffer=this.buffer;f.frequency.value=event==='shift'?850:460}
    if(freq)f.frequency.value=3600
    src.connect(f).connect(g).connect(this.master)
    g.gain.setValueAtTime(level,t)
    g.gain.exponentialRampToValueAtTime(.001,t+duration)
    src.start(t);src.stop(t+duration)
  }
  radio(text){
    if(!window.speechSynthesis||this.muted||!this.level||!text)return
    const voice=speechSynthesis.getVoices().find(v=>v.localService&&v.lang.startsWith('en'))
    if(!voice)return
    const line=new SpeechSynthesisUtterance(text)
    line.voice=voice;line.rate=1.08;line.volume=this.level*.78
    speechSynthesis.cancel();speechSynthesis.speak(line)
  }
  update(p,crowd,cars=[]){
    if(!this.ctx)return
    const t=this.ctx.currentTime
    const set=(param,x)=>param.setTargetAtTime(x,t,.03)
    if(!p){
      for(const v of [...this.engine,this.wind,this.crowd,this.tyres,this.kerb,this.air,this.turbo,this.rival,this.box])set(v.vol,0)
      return
    }
    let distance=80,neighbor=null,relative=0
    for(const q of cars){
      if(q===p||q.finished||q.dnf)continue
      const gap=wrap(q.s-p.s+length/2)-length/2
      const m=Math.hypot(gap,q.d-p.d)
      if(m<distance){distance=m;neighbor=q;relative=Math.sign(gap)*(p.v-q.v)}
    }
    set(this.rival.vol,neighbor?.14/(1+.16*distance):0)
    if(neighbor)set(this.rival.src.frequency,(neighbor.rpm?neighbor.rpm/24:190+neighbor.v*4)*(1+relative/343))
    const load=p.throttle,v=p.v/93
    set(this.echo.gain,crowd*.34)
    if(p.wet>.7&&t>(this.thunderAt||0)){
      this.thunderAt=t+18+Math.random()*22
      const src=this.ctx.createBufferSource(),filter=this.ctx.createBiquadFilter(),amp=this.ctx.createGain()
      filter.type='lowpass';filter.frequency.value=120;src.buffer=this.buffer
      amp.gain.setValueAtTime(.74,t);amp.gain.exponentialRampToValueAtTime(.001,t+1.8)
      src.connect(filter).connect(amp).connect(this.master);src.start(t);src.stop(t+1.85)
    }
    set(this.turbo.src.frequency,780+p.rpm*.12);set(this.turbo.vol,.014*v*load)
    set(this.box.src.frequency,Math.max(120,p.v*20));set(this.box.vol,.021*v)
    set(this.air.vol,(p.wet||0)*.135+(p.service?.43:0))
    this.engine.forEach(({src,vol,hz},i)=>{
      set(src.frequency,p.rpm/60*[1.5,3,6.018,.5][i])
      set(vol,[.117,.21,.044,.145][i]*(.48+.52*load)*(p.shift?.35:1))
      set(hz,720+load*1250+p.rpm*.048)
    })
    set(this.wind.vol,.29*v*v+(p.off?.22:0));set(this.wind.hz,160+v*510)
    set(this.crowd.vol,.024+crowd*.185)
    set(this.tyres.vol,p.slip*.65+(p.spin||0)*.25)
    set(this.tyres.hz,920+p.slip*580+Math.sin(t*21)*105)
    set(this.kerb.vol,p.kerb?.13*v:0)
    set(this.kerb.src.frequency,24+p.v*.77)
  }
}
