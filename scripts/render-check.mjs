// CPU-only renderer audit. Count Three.js geometry after camera culling.
// These counters exclude textures, driver memory and the cost of shaders.
import * as T from 'three'
import {view} from '../src/view.js'
import {Race} from '../src/race.js'
import {length} from '../src/track.js'
const ctx=new Proxy({},{get(o,k){return o[k]||(()=>ctx)}})
ctx.createImageData=(w,h)=>({data:new Uint8Array(w*h*4)})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
globalThis.window={addEventListener(){}}
Object.assign(globalThis,{innerWidth:1440,innerHeight:900,devicePixelRatio:2})
const storage=new Set()
const frustum=new T.Frustum()
let frames=0,tris=0,calls=0
const renderer={setDrawingBufferSize(){},setRenderTarget(){},render(scene,cam){
  if(!cam.isPerspectiveCamera)return
  cam.updateMatrixWorld()
  scene.updateMatrixWorld()
  frustum.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  scene.traverse(obj=>{
   const geo=obj.geometry
   if(!geo)return
   for(const attr of [...Object.values(geo.attributes),geo.index,obj.instanceColor,obj.instanceMatrix])if(attr)storage.add(attr.array.buffer)
  })
  scene.traverseVisible(obj=>{
    const g=obj.geometry
    if(!g||obj.frustumCulled&&!(obj.isSprite?frustum.intersectsSprite(obj):frustum.intersectsObject(obj)))return
    const count=Math.min(g.drawRange.count,g.index?.count??g.attributes.position.count)/3*(obj.isInstancedMesh?obj.count:1)
    tris+=count
    calls+=Array.isArray(obj.material)?g.groups.length:1
  })
  frames++
}}
const r=new Race({})
const t=performance.now()
const v=view({},renderer)
const quality=Number(process.argv[2]||2)
v.quality(quality)
const build=performance.now()-t
for(let i=0;i<120;i++){
 for(const p of r.cars){p.s=i*length/120+p.id*12;p.v=50}
 v.draw(r,false,false,.016,i/60,true)
}
console.table({
  'Quality':quality,
  'Camera positions':frames,
  'Geometry buffers (MB)':([ ...storage ].reduce((a,b)=>a+b.byteLength,0)/1e6).toFixed(2),
  'Average triangles':Math.round(tris/frames),
  'Average draw calls':(calls/frames).toFixed(1),
  'Scene setup (ms, mock canvas)':Math.round(build)
})
