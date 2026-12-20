export function fireworks(canvas){
  const c=canvas.getContext('2d')
  let frame
  return enabled=>{
    cancelAnimationFrame(frame)
    canvas.hidden=!enabled
    if(!enabled)return
    canvas.width=innerWidth;canvas.height=innerHeight
    const sparks=[],start=performance.now()
    let burst=0
    function draw(now){
      const t=(now-start)/1000
      c.clearRect(0,0,canvas.width,canvas.height)
      if(t>=burst*.43&&burst<10){
        const x=canvas.width*(burst%2?.8:.06)+Math.random()*.13*canvas.width
        const y=canvas.height*(.12+Math.random()*.5)
        const color=['#ff7432','#ffdb70','#62ffc9','#e6acee'][burst++%4]
        for(let i=0;i<46;i++){
          const a=Math.random()*Math.PI*2,v=50+Math.random()*155
          sparks.push({x,y,t,color,dx:Math.cos(a)*v,dy:Math.sin(a)*v})
        }
      }
      for(const p of sparks){
        const age=t-p.t
        if(age>=1)continue
        c.fillStyle=p.color;c.globalAlpha=1-age
        c.fillRect(p.x+p.dx*age,p.y+p.dy*age+100*age*age,3,4)
      }
      if(t<5.2)frame=requestAnimationFrame(draw)
      else canvas.hidden=true
    }
    frame=requestAnimationFrame(draw)
  }
}
