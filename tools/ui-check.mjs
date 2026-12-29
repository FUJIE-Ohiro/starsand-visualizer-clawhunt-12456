import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {withPage} from './browser.mjs';

const out=resolve(process.argv[2]||'shots');
const render=process.argv[3];
const hashes=render?JSON.parse(await readFile(join(render,'rgba.json'),'utf8')):null;
await mkdir(out);
await withPage(async({call,run})=>{
  await call('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:out});
  const status=()=>run('viewer.info()');
  const hash=()=>run(`(async()=>{
    const c=document.querySelector('canvas');
    const px=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    return new Uint8Array(await crypto.subtle.digest('SHA-256',px)).toHex()
  })()`);
  async function expect(id,f,count){
    const s=await status();
    assert.deepEqual([s.id,s.f,s.count,s.playing],[id,f,count,false]);
    console.log(id,f,s.count,'depth',s.depth);
  }
  async function shot(name){
    const r=await call('Page.captureScreenshot',{format:'png'});
    await writeFile(join(out,name+'.png'),Buffer.from(r.data,'base64'));
  }
  async function point(sel,u=.5,v=.5){
    return run(`(()=>{let r=document.querySelector('${sel}').getBoundingClientRect();
      return {x:r.left+r.width*${u},y:r.top+r.height*${v}}})()`);
  }
  const mouse=(type,pos)=>call('Input.dispatchMouseEvent',{type,...pos,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1});
  async function click(sel){
    const pos=await point('#'+sel);
    await mouse('mousePressed',pos);await mouse('mouseReleased',pos);
  }
  async function seek(value){
    await click('frame');await run("document.querySelector('#frame').select()");
    await call('Input.insertText',{text:String(value)});
    await click('jump');
  }
  async function ended(){
    for(let i=0;i<100;i++){if(!(await status()).playing)return;await delay(25)}
    throw Error('播放未停止');
  }
  await expect('main',144,231);const initial=await hash();
  await shot('preview-144');
  await click('probe');await expect('probe',0,4);const first=await hash();
  await seek(2);await expect('probe',2,7);const two=await hash();await shot('probe-2');
  await click('next');await expect('probe',3,3);const three=await hash();await shot('probe-3');
  await seek(5);await expect('probe',5,0);const end=await hash();await shot('probe-5');
  await click('undo');await expect('probe',3,3);assert.equal(await hash(),three);
  await click('reset');await expect('probe',0,4);assert.equal(await hash(),first);await shot('reset-0');
  await click('play');await ended();await expect('probe',5,0);assert.equal(await hash(),end);
  await click('play');await ended();await expect('probe',5,0);assert.equal(await hash(),end);
  await click('undo');await expect('probe',5,0);await click('undo');await expect('probe',0,4);
  const depth=(await status()).depth;
  await click('prev');await seek(-7);await expect('probe',0,4);
  for(const invalid of ['  ','1.5','NaN']){
    await seek(invalid);await expect('probe',0,4);
    assert.ok(await run("document.querySelector('output').textContent.includes('整数')"));
    assert.equal((await status()).depth,depth);
  }
  await seek(999);await click('next');await expect('probe',5,0);
  assert.equal((await status()).depth,depth+1);
  await click('undo');await expect('probe',0,4);
  await seek('1.5');await shot('retry');
  await seek(2);await expect('probe',2,7);
  assert.equal(await run("document.querySelector('output').textContent"),'');
  await click('undo');await expect('probe',0,4);
  await seek(5);
  const pos=k=>point('canvas',(208+1152*(k+.5)/6)/1600,820/900);
  await mouse('mousePressed',await pos(0));
  for(const i of [3,4,1,2])await mouse('mouseMoved',await pos(i));
  await mouse('mouseReleased',await pos(2));await expect('probe',2,7);
  assert.equal((await status()).depth,depth+2);assert.equal(await hash(),two);
  await click('undo');await expect('probe',5,0);
  await click('main');await expect('main',0,1);
  await click('undo');await expect('probe',5,0);
  await click('main');await click('play');await delay(260);
  assert.ok((await status()).playing);await click('play');
  const paused=await status();assert.ok(!paused.playing&&paused.f>0&&paused.f<359);
  await delay(90);assert.deepEqual(await status(),paused);
  const pauseHash=await hash();
  if(hashes)assert.equal(pauseHash,hashes[paused.f]);
  console.log('play/pause',paused.f,pauseHash.slice(0,12));
  await click('undo');await expect('main',0,1);
  await click('play');await delay(170);await click('reset');await expect('main',0,1);
  await click('undo');const restored=await status();assert.ok(restored.f>0&&!restored.playing);
  for(const f of [359,71,0,287,358,42,54,72,288,144]){
    await seek(f);const digest=await hash();
    if(hashes)assert.equal(digest,hashes[f],'导出不一致 '+f);
    if(f===144)assert.equal(digest,initial);
    console.log('seek',f,digest.slice(0,12));
  }
  await expect('main',144,231);
  await click('prev');await click('next');assert.equal(await hash(),initial);
  await seek(paused.f);assert.equal(await hash(),pauseHash);
  await seek(350);await click('play');await ended();await expect('main',359,0);
  if(hashes)assert.equal(await hash(),hashes[359]);
  await seek(144);
  await click('save');
  // 浏览器自动保存的文件使用三位帧号。
  const download=join(out,'main-144.png');
  for(let i=0;i<100;i++){
    try{await readFile(download);break}catch{await delay(25)}
  }
  const got=await readFile(download);
  const expected=render?await readFile(join(render,'frames','144.png')):
    Buffer.from((await run("document.querySelector('canvas').toDataURL()")).split(',')[1],'base64');
  assert.ok(got.equals(expected),'保存 PNG 与画布不一致');
  if(hashes){
    // 137 和 360 互素。重排所有帧，另核对画布中实际写出的四个计数。
    const data=JSON.parse(await readFile(new URL('../input/bands.json',import.meta.url),'utf8')).main;
    const total=(b,f)=>Math.floor(data.rows.slice(0,Math.max(0,f+1))
      .reduce((sum,row)=>sum+row[b]*data.gain[b],0)/100);
    await run(`(()=>{
      const ctx=document.querySelector('canvas').getContext('2d');
      const draw=ctx.fillText.bind(ctx);
      window.labels=[];
      ctx.fillText=(text,...args)=>{window.labels.push(String(text));draw(text,...args)};
    })()`);
    for(let i=0;i<360;i++){
      const f=(137*i+83)%360;
      const actual=await run(`(labels.length=0,viewer.show("main",${f}),labels.slice(-6))`);
      const live=data.life.reduce((s,l,b)=>s+total(b,f)-total(b,f-l),0);
      const births=data.gain.map((_,b)=>'+'+(total(b,f)-total(b,f-1)));
      assert.deepEqual(actual,[String(live).padStart(3,'0'),...births,String(f).padStart(3,'0'),'/ 359']);
      assert.equal(await hash(),hashes[f],'乱序复现失败 '+f);
    }
    console.log('All 360 shuffled RGBA and labels OK');
  }
  console.log('UI OK. main 144 SHA-256',initial);
});
