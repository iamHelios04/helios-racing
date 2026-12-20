// Safari can leave a socket OPEN across Wi-Fi changes. Test the complete
// round trip, discard late callbacks and keep HTTPS alive during retries.
export function link(role,status,receive,key=new URLSearchParams(location.search).get('key')||''){
  if(location.protocol==='file:')return ()=>{}
  let socket,latest,poll,blocked=false,active=false,attempting=false,failures=0
  let lastStatus='',generation=0
  const isPad=role==='pad'
  function report(ok,code,transport){
    const id=String(ok)+code+transport
    if(lastStatus===id)return
    lastStatus=id;status(ok,code,transport)
  }
  async function fallback(){
    if(blocked||active||attempting||!failures||(isPad&&!latest))return
    attempting=true
    const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),700),version=generation
    try{
      const res=await fetch('/input?key='+encodeURIComponent(key),{method:isPad?'POST':'GET',cache:'no-store',
        body:isPad?JSON.stringify(latest):undefined,signal:abort.signal})
      if(!res.ok)throw Error()
      const data=isPad?null:await res.json()
      if(!active&&!blocked&&version===generation){
        if(data)receive(data)
        report(true,0,'HTTPS')
      }
    }catch{if(!active&&!blocked&&version===generation)report(false)}
    finally{clearTimeout(timer);attempting=false}
  }
  function retry(code){
    active=false
    blocked=code===4001||code===4003
    if(!failures||blocked)report(false,code)
    failures++
    if(blocked){clearInterval(poll);poll=null;return}
    if(!poll){poll=setInterval(fallback,33);fallback()}
    setTimeout(connect,failures>2?4500:950)
  }
  function connect(){
    try{socket=new WebSocket('wss://'+location.host+'/drive')}
    catch{return retry()}
    const s=socket
    let heard=performance.now()
    function end(code){
      if(socket!==s)return
      clearInterval(timer);socket=null;generation++
      retry(code)
    }
    const timer=setInterval(()=>{
      const age=performance.now()-heard
      if(age>(active?900:1600)){
        end();s.close()
      }else if(s.readyState===1&&s.bufferedAmount<1024)s.send('{"ping":true}')
    },300)
    s.onopen=()=>{
      if(socket!==s)return
      clearInterval(poll);poll=null;active=true;failures=0;generation++
      heard=performance.now()
      s.send(JSON.stringify({role,key}));report(true,0,'WSS')
    }
    s.onmessage=e=>{
      if(socket!==s)return
      heard=performance.now()
      const data=JSON.parse(e.data)
      if(!data.pong)receive?.(data)
    }
    s.onclose=e=>end(e.code)
  }
  connect()
  return data=>{
    latest=data
    if(active&&socket.readyState===1&&socket.bufferedAmount<1024)socket.send(JSON.stringify(data))
  }
}
