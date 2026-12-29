import {createServer} from 'node:http';
import {readFile,mkdtemp,rm,access} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join,extname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';

export async function serve(port=0) {
  const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
  const server=createServer(async(req,res)=>{
    try{
      const path=req.url==='/'?'index.html':req.url.slice(1);
      if(!/^(index\.html|reference\/[\w-]+\.(js|css)|input\/(bands\.json|heads\.svg))$/.test(path))throw Error();
      const content=await readFile(new URL('../'+path,import.meta.url));
      res.writeHead(200,{'Content-Type':types[extname(path)]+'; charset=utf-8','Cache-Control':'no-store'});
      res.end(content);
    }catch{res.writeHead(404);res.end()}
  });
  await new Promise((ok,fail)=>server.on('error',fail).listen(port,'127.0.0.1',ok));
  return {url:'http://127.0.0.1:'+server.address().port+'/',close:()=>server.close()};
}
if(resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const site=await serve(Number(process.argv[2]||8080));console.log(site.url);
}
async function chrome(){
  if(process.env.CHROME)return process.env.CHROME;
  const options=process.platform==='win32'?
    [process.env.ProgramFiles,process.env.LOCALAPPDATA].filter(Boolean).map(d=>join(d,'Google/Chrome/Application/chrome.exe')):
    ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium'];
  for(const path of options)try{await access(path);return path}catch{}
  throw Error('请将环境变量 CHROME 设为浏览器可执行文件。');
}
async function connect(dir,proc){
  for(let i=0;i<150;i++){
    if(proc.exitCode!==null)throw Error('浏览器提前退出 '+proc.exitCode);
    try{
      const port=parseInt(await readFile(join(dir,'DevToolsActivePort'),'utf8'),10);
      const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
      const wsUrl=tabs.find(t=>t.type==='page')?.webSocketDebuggerUrl;
      if(wsUrl){
        const ws=new WebSocket(wsUrl);
        await new Promise((ok,fail)=>{ws.onopen=ok;ws.onerror=fail});
        return ws;
      }
    }catch{}
    await delay(100);
  }
  throw Error('未能连接独立浏览器');
}
export async function withPage(task) {
  const exe=await chrome(),profile=await mkdtemp(join(tmpdir(),'starsand-')),site=await serve();
  const proc=spawn(exe,['--headless=new','--disable-gpu','--disable-background-networking','--no-first-run',
    '--no-default-browser-check','--disable-sync','--disable-extensions','--hide-scrollbars','--remote-debugging-port=0',
    '--user-data-dir='+profile,site.url],{stdio:'ignore',windowsHide:true});
  let ws,seq=0;
  const pending=new Map();
  function call(method,params={}){
    return new Promise((ok,fail)=>{
      const id=++seq;
      const timer=setTimeout(()=>{pending.delete(id);fail(Error(method+' 超时'))},30000);
      pending.set(id,m=>{clearTimeout(timer);m.error?fail(Error(m.error.message)):ok(m.result)});
      ws.send(JSON.stringify({id,method,params}));
    });
  }
  async function run(expression){
    const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
    return r.result.value;
  }
  try{
    ws=await connect(profile,proc);
    ws.onmessage=({data})=>{const m=JSON.parse(data);pending.get(m.id)?.(m);pending.delete(m.id)};
    await call('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
    for(let n=0;n<120;n++){
      if(await run('!!window.viewer')){
        console.log((await call('Browser.getVersion')).product,process.version);
        return await task({call,run,site});
      }
      await delay(100);
    }
    throw Error('页面未就绪');
  }finally{
    if(ws?.readyState===1){ws.send(JSON.stringify({method:'Browser.close',id:++seq}));ws.close()}
    site.close();
    for(let i=0;proc.exitCode===null&&i<50;i++)await delay(100);
    if(proc.exitCode===null)proc.kill();
    await rm(profile,{recursive:true,force:true,maxRetries:6,retryDelay:200});
  }
}
