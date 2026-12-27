import * as T from 'three'
import {clearance} from './festival.js'
import {at,curvature,length,step,N,wall} from './track.js'
import {texture,batch,plane} from './mesh.js'
export function randomizer(){
  let seed=718
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
function skyline(c,w,h){
  const rand=randomizer(),mid=h/2
  const gradient=c.createLinearGradient(0,0,0,mid)
  for(const [t,color] of [[0,'#273a55'],[.40,'#486080'],[.70,'#808694'],[.84,'#c0a39b'],[.95,'#e6bb94'],[1,'#e7c5a4']])gradient.addColorStop(t,color)
  c.fillStyle=gradient;c.fillRect(0,0,w,h)
  const sun=w*.132,sy=mid-65
  const glow=c.createRadialGradient(sun,sy,11,sun,sy,293)
  glow.addColorStop(0,'#fff7dd');glow.addColorStop(.27,'#ffd29b70');glow.addColorStop(1,'#ffb37200')
  c.fillStyle=glow;c.fillRect(0,0,w,h)
  c.fillStyle='#fff8e4';c.beginPath();c.arc(sun,sy,12,0,7);c.fill()
  for(let band=0;band<6;band++){
    const height=mid-52-band*34
    for(let i=0;i<32;i++){
      const x=rand()*w,y=height+(rand()-.5)*35,l=40+rand()*187
      const warm=Math.abs(x-sun)<565
      c.save();c.translate(x,y);c.scale(l,2+rand()*6)
      const cloud=c.createRadialGradient(0,0,0,0,0,1)
      cloud.addColorStop(0,warm?'#f7ceb832':'#c7ccda23')
      cloud.addColorStop(.5,warm?'#e3b4a822':'#bfc4d014')
      cloud.addColorStop(1,'#bfc4d000')
      c.fillStyle=cloud;c.fillRect(-1,-1,2,2);c.restore()
    }
  }
  for(let j=0;j<3;j++){
    c.fillStyle=['#a58f91','#877d86','#686570'][j]
    c.beginPath();c.moveTo(0,h)
    for(let x=0;x<=w;x+=4){
      const a=x/w*Math.PI*2
      const rise=39+16*Math.sin(a*15+j)+13*Math.sin(a*24)+6*Math.cos(a*65+j)+rand()*4
      c.lineTo(x,mid-rise*(1-.23*j))
    }
    c.lineTo(w,h);c.fill()
  }
  for(let i=0;i<490;i++){
    const x=rand()*w,bw=5+rand()*16,top=mid-(rand()**2*64+9)*(Math.abs(x-sun)<73?.36:1)
    c.fillStyle=rand()>.5?'#57535f':'#514f5b'
    c.fillRect(x,top,bw,100)
    if(i%6===0){
      c.fillRect(x+3,top-12,1,14)
      c.fillStyle='#ff5b58';c.fillRect(x+3,top-12,1.8,2)
    }
    for(let row=top+2;row<mid;row+=4)for(let col=x+1;col<x+bw-1;col+=3){
      if(rand()>.64){c.fillStyle=rand()>.4?'#ffb680':'#97b5e6';c.fillRect(col,row,1.5,1)}
    }
  }
  c.fillStyle='#524f58';c.fillRect(0,mid,w,mid)
}
function board(c,w,h){
  c.fillStyle='#151428';c.fillRect(0,0,w,h)
  c.fillStyle='#ff4624'
  for(let i=-1;i<8;i++){
    c.beginPath();c.moveTo(i*150,0);c.lineTo(i*150+38,0);c.lineTo(i*150-52,h);c.lineTo(i*150-90,h);c.fill()
  }
  c.fillStyle='#10111d';c.fillRect(202,0,620,h)
  c.fillStyle='white';c.font='italic 1000 134px Arial';c.textAlign='center';c.fillText('HELIOS',508,142,584)
}
function crowd(c,w,h){
  const rand=randomizer()
  for(let y=0;y<h;y+=12){
    c.fillStyle='#151423';c.fillRect(0,y,w,12)
    for(let x=0;x<w;x+=8){
      c.fillStyle=['#344974','#dc503f','#a38b76','#a9c3eb','#615680','#49344b'][Math.floor(rand()*6)]
      c.fillRect(x,y+5,7,7)
      c.fillStyle=rand()>.3?'#bc937d':'#594554';c.fillRect(x+1,y,4,5)
    }
  }
}
export function world(scene,clusters){
  const skyMap=texture(2048,512,c=>{c.scale(.5,.5);skyline(c,4096,1024)})
  const sky=new T.Mesh(new T.CylinderGeometry(430,430,675,128,1,true),
    new T.MeshBasicMaterial({map:skyMap,side:T.BackSide,fog:false,depthWrite:false}))
  sky.renderOrder=9;scene.add(sky)
  const land=new T.Mesh(new T.PlaneGeometry(2000,2000),new T.MeshBasicMaterial({color:0x575151}))
  land.rotation.x=-Math.PI/2;land.position.y=-.045;scene.add(land)
  const solids=batch(),glow=batch()
  const sign=texture(1024,192,board),people=texture(1024,192,crowd)
  const copies=new Map()
  const dummy=new T.Object3D()
  function repeat(key,geometry,material,x,y,z,rx,ry,rz,w,h,l){
    let group=copies.get(key)
    if(!group){
      group={geometry,material,matrices:[]};copies.set(key,group)
    }
    dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.scale.set(w,h,l)
    dummy.updateMatrix();group.matrices.push(dummy.matrix.clone())
  }
  const flat=new T.PlaneGeometry(),cube=new T.BoxGeometry()
  const steel=new T.MeshBasicMaterial({color:0x26233c}),light=new T.MeshBasicMaterial({color:new T.Color(2.5,2.3,2.1)})
  const ads=new T.MeshBasicMaterial({map:sign}),fan=new T.MeshBasicMaterial({map:people})
  fan.onBeforeCompile=shader=>{
    shader.uniforms.crowdTime=sky.userData.crowdTime={value:0}
    shader.fragmentShader='uniform float crowdTime;\n'+shader.fragmentShader.replace('#include <map_fragment>',
      'vec2 fanUV=vMapUv;fanUV.y+=.006*sin(crowdTime+floor(vMapUv.x*100.)*.76);diffuseColor*=texture2D(map,fanUV);')
  }
  const stands=[[2475,-1],[2541,-1]]
  for(const [s,side] of stands){
    const a=at(s,side*25),rot=-a.angle-side*Math.PI/2
    if(s>300&&[...Array(9)].some((_,j)=>!clearance(a.x+Math.sin(a.angle)*(j-4)*8,a.z-Math.cos(a.angle)*(j-4)*8,15)))continue
    repeat('stands',flat,fan,a.x,4.3,a.z,-.72,rot,0,65,11,1)
    for(const y of [1.1,9.7]){
      repeat('roof',cube,steel,a.x,y,a.z,0,rot,0,65.9,.48,13)
      const edge=at(s,side*17.4)
      repeat('rim',cube,light,edge.x,y+.1,edge.z,0,rot,0,65.7,.12,.15)
    }
    for(let j=-3;j<=3;j++){
      const b=at(s+j*10,side*28)
      solids.box(b.x,4.8,b.z,.42,9.7,.4,0x28263b)
    }
  }
  for(let i=0;i<N;i+=4){
    const s=i*step
    for(const side of [-1,1]){
      if(i%16===0){
        const a=at(s,side*(wall+.8)),b=at(s,side*12.8)
        const height=7.1
        repeat('pole',cube,steel,a.x,height/2,a.z,0,-a.angle,0,.14,height,.14)
        const reach=Math.hypot(b.x-a.x,b.z-a.z)
        repeat('pole',cube,steel,(a.x+b.x)/2,height-.15,(a.z+b.z)/2,0,-a.angle,
          -side*Math.atan2(.3,reach),Math.hypot(reach,.3),.16,.16)
        repeat('lamp',cube,light,b.x,height,b.z,0,-a.angle,0,.8,.19,2.25)
      }
      if(i%12===0){
        const a=at(s+3.5,side*(wall-.29))
        repeat('ads',flat,ads,a.x,.557,a.z,0,-a.angle-side*Math.PI/2,0,6.6,.93,1)
      }
    }
  }
  for(const [s,title] of [[0,'MUMBAI  GP'],[length/3,'SECTOR  2'],[2*length/3,'SECTOR  3'],[length-135,'DRS']]){
    const a=at(s)
    for(const side of [-1,1]){
      const b=at(s,side*14.89)
      solids.box(b.x,3.65,b.z,.54,7.3,.56,0x292437)
    }
    solids.box(a.x,6.89,a.z,30,2.04,.73,0x121323,0,-a.angle)
    glow.box(a.x,5.86,a.z,29,.085,.78,title==='DRS'?0x50ffcf:0xff4925,0,-a.angle)
    const map=texture(1536,160,(ctx,w,h)=>{
      ctx.fillStyle=title==='DRS'?'#34dcac':'#f23a22';ctx.fillRect(0,0,w,h)
      ctx.fillStyle=title==='DRS'?'#132b34':'#ffffff';ctx.textAlign='center';ctx.font='italic 1000 130px Arial'
      ctx.fillText(title,w/2,128,780)
      ctx.font='italic 900 46px Arial';ctx.fillText(s===0?'MARINE DRIVE':s===length/3?'LOCAL LINE':title==='DRS'?'HELIOS':'GULLY MARKET',226,99,389)
      ctx.fillText('HELIOS   /   RACING',1310,99,382)
    })
    plane(scene,map,20,2,a.x-Math.sin(a.angle)*.4,6.89,a.z+Math.cos(a.angle)*.4,0,-a.angle,0,{transparent:false,depthWrite:true})
  }
  const labels={}
  for(const s of [350,880,1140,1580,1760,2370,2660,3060,3210]){
    for(const offset of [100,50]){
      const a=at(s-offset,curvature(s)>0?-10.7:10.7)
      labels[offset]??=new T.MeshBasicMaterial({map:texture(128,96,c=>{
        c.fillStyle='white';c.fillRect(0,0,128,96);c.fillStyle='#131522';c.font='900 65px Arial';c.textAlign='center';c.fillText(offset,64,74)
      })})
      repeat('marker'+offset,flat,labels[offset],a.x,1.2,a.z,0,-a.angle,0,1.8,1.35,1)
    }
  }
  for(const {geometry,material,matrices} of copies.values()){
    const inst=new T.InstancedMesh(geometry,material,matrices.length)
    matrices.forEach((m,i)=>inst.setMatrixAt(i,m));clusters.add(inst)
  }
  scene.add(solids.finish(),glow.finish(new T.MeshBasicMaterial({vertexColors:true})))
  return sky
}
