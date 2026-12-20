import * as T from 'three'
import {texture} from './mesh.js'
// Two small blur passes at quarter resolution, then one full-screen composite.
export function bloom(renderer){
  const full=new T.WebGLRenderTarget(1,1,{samples:0})
  const small=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  const blur=small.clone()
  const camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const scene=new T.Scene()
  const quad=new T.Mesh(new T.PlaneGeometry(2,2))
  scene.add(quad)
  const shader=(src,frag,x,y)=>new T.ShaderMaterial({
    uniforms:{src:{value:src.texture},glow:{value:blur.texture},axis:{value:new T.Vector2(x,y)}},
    depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 coord; void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform sampler2D src,glow; uniform float rush;
      uniform vec2 axis;
      varying vec2 coord;
      void main(){`+frag+'\n}'
  })
  const smooth=`
    vec2 stepUV=axis/vec2(textureSize(src,0));
    vec3 light=vec3(0.);
    for(int i=-3;i<=3;i++){
      vec3 c=texture2D(src,coord+float(i)*stepUV).rgb;
      light+=c*(4.-abs(float(i)))/16.;
    }`
  const horizontal=shader(full,smooth+'gl_FragColor=vec4(max(light-.33,vec3(0.)),1.);',4,0)
  const vertical=shader(small,smooth+'gl_FragColor=vec4(light,1.);',0,1)
  const composite=shader(full,`
    vec2 offset=coord-.5;
    float blur=rush*smoothstep(.23,.65,length(offset));
    vec3 base=texture2D(src,coord).rgb;
    if(blur>.001)base=base*.6+.25*texture2D(src,coord-offset*blur).rgb+.15*texture2D(src,coord-offset*blur*2.).rgb;
    gl_FragColor=vec4(base+texture2D(glow,coord).rgb*.38,1.);
    #include <colorspace_fragment>
  `,0,0)
  composite.uniforms.rush={value:0}
  const passes=[[horizontal,small],[vertical,blur],[composite,null]]
  return {
    dispose(){
      full.dispose();small.dispose();blur.dispose();quad.geometry.dispose()
      for(const [mat] of passes)mat.dispose()
    },
    size(w,h,level){
      // Shrinking also disposes the multisampled target when quality drops.
      if(level!==3)w=h=1
      full.samples=level===3?2:0
      full.setSize(w,h);small.setSize(Math.ceil(w/4),Math.ceil(h/4));blur.setSize(small.width,small.height)
    },
    draw(world,cam,speed=0){
      composite.uniforms.rush.value=Math.max(0,speed-57)*.00038
      renderer.setRenderTarget(full);renderer.render(world,cam)
      for(const [mat,target] of passes){
        quad.material=mat;renderer.setRenderTarget(target);renderer.render(scene,camera)
      }
    }
  }
}
export function particles(scene){
  const smoke=texture(64,64,c=>{
    const g=c.createRadialGradient(32,32,0,32,32,32)
    g.addColorStop(0,'#ffffffab');g.addColorStop(1,'#ffffff00')
    c.fillStyle=g;c.fillRect(0,0,64,64)
  })
  const items=[]
  const sparks=new T.InstancedMesh(new T.BoxGeometry(.025,.028,.25),new T.MeshBasicMaterial(),26)
  sparks.frustumCulled=false
  sparks.instanceMatrix.setUsage(T.DynamicDrawUsage)
  for(let i=0;i<26;i++)sparks.setColorAt(i,new T.Color(i%2?0xffb228:0xffefac))
  scene.add(sparks)
  for(let i=0;i<42;i++){
    const spark=i<26
    const m=spark?new T.Object3D():
      new T.Sprite(new T.SpriteMaterial({map:smoke,depthWrite:false,transparent:true}))
    if(!spark)scene.add(m)
    m.visible=false
    items.push({m,v:new T.Vector3(),life:0,spark})
  }
  let lastHit=0
  return (p,model,dt)=>{
    sparks.count=0
    let emit=p.v>10&&(p.slip>.58||p.off)&&Math.random()<dt*28
    for(const a of items){
      const {m,v,spark}=a
      if(spark?p.hit>lastHit:emit&&a.life<=0){
        a.life=spark?.16+Math.random()*.42:.59
        const side=Math.random()<.5?-1:1
        m.position.set(side*.89,.14,1.65).applyQuaternion(model.quaternion).add(model.position)
        v.set(side*Math.random()*3,1+Math.random()*(spark?5:1),spark?10:2).applyQuaternion(model.quaternion)
        m.rotation.copy(model.rotation)
        if(!spark)emit=false
      }
      a.life-=dt;m.visible=a.life>0
      if(!m.visible)continue
      m.position.addScaledVector(v,dt)
      if(spark){
        v.y-=14*dt;m.rotation.x+=dt*3
        m.updateMatrix()
        sparks.setMatrixAt(sparks.count++,m.matrix)
      }
      else {m.scale.setScalar(.33+(.6-a.life)*2.9);m.material.opacity=a.life*.8}
    }
    sparks.visible=sparks.count>0
    if(sparks.visible)sparks.instanceMatrix.needsUpdate=true
    lastHit=p.hit
  }
}
