import { build } from 'vite'
import {nativeServer,settings} from './comote.mjs'
import {validKey} from './rooms.mjs'
import { relay } from './relay.mjs'
import QRCode from 'qrcode'
import { networkInterfaces } from 'node:os'
import { mkdirSync, readFileSync, readFile } from 'node:fs'
import { execFileSync, execFile } from 'node:child_process'
import { createServer as createHTTPServer } from 'node:http'
import { createServer as createHTTPSServer, get } from 'node:https'
import { X509Certificate } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { extname } from 'node:path'

const publicURL = process.env.HELIOS_PUBLIC_URL || process.env.RENDER_EXTERNAL_URL
const publicOrigin = publicURL && new URL(publicURL).origin
if(publicOrigin&&!publicOrigin.startsWith('https://'))throw Error('Set HELIOS_PUBLIC_URL to your public HTTPS address.')
const interfaces = networkInterfaces()
const ips = Object.entries(interfaces).sort(([a],[b]) => Number(b==='en0')-Number(a==='en0'))
  .flatMap(([,entries])=>entries.filter(i=>!i.internal && i.family==='IPv4').map(i=>i.address))
const host = process.env.HELIOS_HOST || process.env.APEX_HOST || ips[0] || '127.0.0.1'
const port = Number(process.env.PORT || 5173)
const base = publicOrigin || 'https://' + host + ':' + port
const nativePort=Number(process.env.COMOTE_PORT||port+1)
const link = base + '/controller.html'
const qr = await QRCode.toDataURL(link,{margin:4,width:296})
function localTLS(){
  mkdirSync('.apex',{recursive:true,mode:0o700})
  const keyFile='.apex/key.pem', certFile='.apex/cert.pem'
  try{
    const cert=readFileSync(certFile)
    const x=new X509Certificate(cert)
    if(x.checkIP(host)&&Date.parse(x.validTo)>Date.now()+86400000)return {cert,key:readFileSync(keyFile)}
  }catch{}
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','60','-subj','/CN=Helios Racing local',
    '-addext','subjectAltName=DNS:localhost,IP:127.0.0.1,IP:'+host,
    '-keyout',keyFile,'-out',certFile],{stdio:'pipe'})
  return {cert:readFileSync(certFile),key:readFileSync(keyFile)}
}
const tls=publicOrigin?null:localTLS()
await build({logLevel:'warn'})
const hostedPage=publicOrigin&&readFileSync('dist/index.html','utf8').replace('<body ','<body data-hosted="true" ')
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'}
async function serveGame(req,res){
  const path=req.url.split('?')[0]
  res.setHeader('Cache-Control','no-store')
  if(publicOrigin&&(path==='/wheel'||path.startsWith('/wheel/')))return native.emit('request',req,res)
  if(path==='/input'||path==='/lan')return http(req,res)
  if(path==='/invite.svg'){
    const code=new URLSearchParams(req.url.split('?')[1]).get('code')
    if(!/^[A-Z0-9]{5}$/.test(code||''))return res.writeHead(400).end()
    try{
      const svg=await QRCode.toString(base+'/?join='+code,{type:'svg',margin:4,width:320})
      return res.writeHead(200,{'Content-Type':'image/svg+xml'}).end(svg)
    }catch{return res.writeHead(500).end()}
  }
  if(path==='/pair.json'){
    res.setHeader('Content-Type','application/json')
    const key=new URLSearchParams(req.url.split('?')[1]).get('key')
    if(!key)return res.end(JSON.stringify({link,qr,base}))
    if(!validKey(key))return res.writeHead(400).end()
    const phone=link+'?key='+key
    const comote=settings(host,nativePort,key,true,publicOrigin)
    const image=text=>QRCode.toDataURL(text,{margin:4,width:410,errorCorrectionLevel:'M'})
    try{
      return res.end(JSON.stringify({base,link:phone,qr:await image(phone),comote,nativeQR:await image(comote),nativeReady:!!publicOrigin||native.listening}))
    }catch{return res.writeHead(500).end()}
  }
  if(hostedPage&&(path==='/'||path==='/index.html'))return res.writeHead(200,{'Content-Type':'text/html'}).end(hostedPage)
  if(!/^\/(?:index\.html|controller\.html|assets\/[\w.-]+)?$/.test(path)) return res.writeHead(404).end()
  const file='dist'+(path==='/'?'/index.html':path)
  readFile(file,(err,data)=>err?res.writeHead(404).end():res.writeHead(200,{'Content-Type':types[extname(file)]}).end(data))
}
export const server=publicOrigin?createHTTPServer(serveGame):createHTTPSServer(tls,serveGame)
const pads=relay(server,publicOrigin)
export const {http,wss}=pads
export const native=nativeServer(pads,publicOrigin)
native.on('error',err=>console.error('CoMote unavailable on port '+nativePort,err.message))
if(publicOrigin){
  server.on('upgrade',(req,socket,head)=>{
    if(req.url==='/drive')return wss.handleUpgrade(req,socket,head,peer=>wss.emit('connection',peer,req))
    if(/^\/(wheel|display)\//.test(req.url))return native.emit('upgrade',req,socket,head)
    socket.destroy()
  })
  server.on('close',()=>wss.close())
}

// Check the actual home page over TLS using this game's certificate. An
// unrelated service on the same port must never count as a running game.
export function checkGame(hostname,createConnection){
  return new Promise((resolve,reject)=>{
    const req=get({hostname,port,ca:tls.cert,createConnection,headers:{connection:'close'},
      signal:AbortSignal.timeout(3000)},res=>{
      let html=''
      res.setEncoding('utf8')
      res.on('error',reject)
      res.on('data',chunk=>{html+=chunk})
      res.on('end',()=>{
        if(res.statusCode===200&&html.includes('Helios Racing • Mumbai Street GP'))resolve()
        else reject(new Error('Mumbai Street GP did not load on port '+port))
      })
    })
    req.on('error',reject)
  })
}

async function openGame(){
  let url='https://localhost:'+port
  try{await checkGame('localhost')}
  catch{
    url='https://127.0.0.1:'+port
    await checkGame('127.0.0.1')
  }
  console.log('  Verified game page at '+url)
  if(process.env.HELIOS_SAFARI==='1')execFile('open',['-a','Safari',url],err=>{
    if(err)console.log('Open '+url+' in Safari.')
  })
}

server.on('error',async err=>{
  if(publicOrigin){console.error(err.message);process.exitCode=1;return}
  if(err.code==='EADDRINUSE'){
    try{await openGame();return}
    catch{console.error('Another service is using port '+port+'. Try PORT=5180 npm run dev.')}
  }else if(['EPERM','EACCES'].includes(err.code)){
    console.error('This environment blocked port '+port+'. Run Play Helios Racing.command in Finder on the Mac.')
  }else console.error(err.message)
  process.exitCode=1
})
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)server.listen(port,'0.0.0.0',()=>{
  if(publicOrigin){console.log('  HELIOS RACING    '+base);return}
  // macOS can resolve localhost to ::1 first. Accept that address locally
  // while keeping LAN hosting on IPv4 and using the same relay for both.
  const local=createHTTPSServer(tls,serveGame)
  local.on('upgrade',(...args)=>server.emit('upgrade',...args))
  local.on('error',err=>console.warn('IPv6 localhost unavailable. Use https://127.0.0.1:'+port,err.message))
  local.listen(port,'::1')
  server.on('close',()=>local.close())
  native.listen(nativePort,'0.0.0.0',()=>console.log('  CoMote   ws://'+host+':'+nativePort+' (scan individual QR)'))
  console.log('  HELIOS RACING    Mumbai Street GP\n  LAN     '+base+'\n  Phone   Scan the QR on your own screen.')
  openGame().catch(err=>console.error('Game page check failed.',err.message))
})
