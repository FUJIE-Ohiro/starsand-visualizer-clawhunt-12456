import {compile} from './model.js';
import {renderer,track} from './scene.js';
const $=s=>document.querySelector(s), canvas=$('canvas'), input=$('#frame'), msg=$('output');
async function load(url){
  const r=await fetch(url);
  if(!r.ok)throw Error(url);
  return r.text();
}
async function boot(){
  const data=JSON.parse(await load('input/bands.json'));
  const svg=new DOMParser().parseFromString(await load('input/heads.svg'),'image/svg+xml');
  const scores={main:compile(data.main),probe:compile(data.probe)};
  const draw=renderer(canvas,svg);
  let id='main',f=144,playing=false,raf,drag=null,state;
  const history=[];
  const snapshot=()=>({id,f});
  function paint(){
    state=scores[id].at(f);draw(state);
    if(document.activeElement!==input||!playing)input.value=f;
    $('#undo').disabled=!history.length;
    for(const key of Object.keys(scores))$('#'+key).setAttribute('aria-pressed',id===key);
    canvas.setAttribute('aria-label',(id==='main'?'主谱':'校准谱')+' 第 '+f+' 帧，存活 '+state.count+' 粒，拖动触发条定位');
  }
  function transport(run){
    playing=run;
    cancelAnimationFrame(raf);
    $('#play').setAttribute('aria-label',run?'暂停':'播放');
    $('#play path').setAttribute('d',run?'M5 4h5v16H5ZM14 4h5v16h-5Z':'M6 3 21 12 6 21Z');
  }
  function stop(){transport(false);msg.textContent=''}
  function remember(prev){
    if(prev.id!==id||prev.f!==f)history.push(prev);
  }
  function go(target,key=id){
    if(drag)return;
    stop();const prev=snapshot();
    id=key;f=Math.max(0,Math.min(scores[id].length-1,target));
    remember(prev);paint();
  }
  function toggle(){
    if(drag)return;
    if(playing){stop();paint();return}
    msg.textContent='';
    history.push(snapshot());
    const last=scores[id].length-1;
    if(f===last)f=0;
    const start=performance.now(),first=f;
    transport(true);paint();
    function update(time){
      const next=Math.min(last,first+Math.floor(Math.max(0,time-start)*data.fps/1000));
      if(next===last)transport(false);
      if(next!==f){f=next;paint()}
      if(playing)raf=requestAnimationFrame(update);
    }
    raf=requestAnimationFrame(update);
  }
  $('#play').onclick=toggle;
  $('#prev').onclick=()=>go(f-1);
  $('#next').onclick=()=>go(f+1);
  $('#reset').onclick=()=>go(0);
  for(const key of Object.keys(scores))$('#'+key).onclick=()=>{if(id!==key)go(0,key)};
  $('#undo').onclick=()=>{
    if(drag||!history.length)return;
    stop();({id,f}=history.pop());paint();
  };
  $('form').onsubmit=e=>{
    e.preventDefault();
    const raw=input.value.trim();
    if(!/^[+-]?\d+$/.test(raw)){
      stop();msg.textContent='请输入整数帧号，再试一次';input.select();return;
    }
    go(Number(raw));
  };
  $('#save').onclick=()=>{
    if(drag)return;
    stop();paint();
    const a=document.createElement('a');
    a.href=canvas.toDataURL();a.download=id+'-'+String(f).padStart(3,'0')+'.png';a.click();
  };
  function point(e){
    const r=canvas.getBoundingClientRect();
    return [(e.clientX-r.left)*1600/r.width,(e.clientY-r.top)*900/r.height];
  }
  function scrub(x){
    const ratio=(x-track.start)/track.width,n=scores[id].length;
    f=Math.max(0,Math.min(n-1,Math.floor(ratio*n)));paint();
  }
  canvas.onpointerdown=e=>{
    const [x,y]=point(e);
    if(drag||e.button!==0||x<track.start||x>track.start+track.width||y<track.top||y>track.bottom)return;
    stop();drag={start:snapshot(),pointer:e.pointerId};
    canvas.setPointerCapture(e.pointerId);scrub(x);
  };
  canvas.onpointermove=e=>{
    const [x,y]=point(e);
    canvas.style.cursor=y>=track.top&&y<=track.bottom&&x>=track.start&&x<=track.start+track.width?'ew-resize':'default';
    if(drag?.pointer===e.pointerId)scrub(x);
  };
  canvas.onpointerup=e=>{
    if(drag?.pointer!==e.pointerId)return;
    scrub(point(e)[0]);remember(drag.start);drag=null;paint();
  };
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{
    if(drag?.pointer===e.pointerId){f=drag.start.f;drag=null;paint()}
  };
  document.onkeydown=e=>{
    if(e.target===input||drag)return;
    if(e.ctrlKey&&e.key.toLowerCase()==='z')$('#undo').click();
    else if(e.key==='ArrowLeft')go(f-1);
    else if(e.key==='ArrowRight')go(f+1);
    else if(e.code==='Space'&&!e.repeat)toggle();
    else return;
    e.preventDefault();
  };
  paint();msg.textContent='';
  // 同一个画布和绘制入口供逐帧工具调用。
  window.viewer={
    show:(id,f)=>{go(f,id);return state.count},
    info:()=>({id,f,count:state.count,playing,depth:history.length,births:state.born[f]}),
    frames:data.main.rows.length,fps:data.fps
  };
}
boot().catch(e=>{msg.textContent='载入失败，请检查本地服务和输入文件';console.error(e)});
