import {mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {spawn,execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {withPage} from './browser.mjs';

const out=resolve(process.argv[2]||'render');
const seq=join(out,'frames'),movie=join(out,'starsand.mp4');
const fps=30,n=360,hashes=[];
const ff=process.env.FFMPEG||'ffmpeg',probe=process.env.FFPROBE||'ffprobe';
for(const cmd of [ff,probe])console.log(execFileSync(cmd,['-version'],{encoding:'utf8'}).split('\n')[0]);
await mkdir(out);await mkdir(seq);
await withPage(async({run})=>{
  assert.equal(await run('viewer.frames'),n);
  assert.equal(await run('viewer.fps'),fps);
  for(let f=0;f<n;f++){
    const frame=String(f).padStart(3,'0');
    const {url,hash}=await run(`(async()=>{
      viewer.show('main',${f});
      const c=document.querySelector('canvas');
      const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      const buf=await crypto.subtle.digest('SHA-256',pixels);
      return {url:c.toDataURL(),hash:new Uint8Array(buf).toHex()};
    })()`);
    await writeFile(join(seq,frame+'.png'),Buffer.from(url.split(',')[1],'base64'));
    hashes.push(hash);
    if((f+1)%30===0)console.log('PNG',f+1,'/',n);
  }
});
const src=['-hide_banner','-loglevel','error','-framerate',String(fps),'-start_number','0','-i',join(seq,'%03d.png')];
// 逐帧解码磁盘上的 PNG，核对画布原始像素，再编码。
const size=1600*900*4;
const proc=spawn(ff,[...src,'-pix_fmt','rgba','-f','rawvideo','pipe:1'],{stdio:['ignore','pipe','inherit'],windowsHide:true});
const done=new Promise((ok,fail)=>proc.on('error',fail).on('close',ok));
let bytes=0,frame=0,digest=createHash('sha256');
for await(const buf of proc.stdout){
  for(let i=0;i<buf.length;){
    const take=Math.min(size-bytes,buf.length-i);
    digest.update(buf.subarray(i,i+take));i+=take;bytes+=take;
    if(bytes===size){
      assert.equal(digest.digest('hex'),hashes[frame],'PNG RGBA mismatch '+frame);
      frame++;bytes=0;digest=createHash('sha256');
    }
  }
}
assert.equal(await done,0);assert.equal(bytes,0);assert.equal(frame,n);
await writeFile(join(out,'rgba.json'),JSON.stringify(hashes,null,2)+'\n');
console.log('RGBA OK',frame);
execFileSync(ff,[...src,'-map','0:v:0','-an','-c:v','libx264','-preset','medium','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',movie],{stdio:'inherit'});
const info=JSON.parse(execFileSync(probe,['-v','error','-count_frames','-show_entries',
  'stream=codec_type,codec_name,width,height,r_frame_rate,avg_frame_rate,nb_read_frames,duration','-of','json',movie],{encoding:'utf8'}));
assert.equal(info.streams.length,1);
const s=info.streams[0];
assert.deepEqual([s.codec_type,s.codec_name,s.width,s.height,s.r_frame_rate,s.avg_frame_rate,+s.nb_read_frames,+s.duration],
  ['video','h264',1600,900,'30/1','30/1',360,12]);
console.log('MP4 OK',s);
const pts=JSON.parse(execFileSync(probe,['-v','error','-select_streams','v:0','-show_entries',
  'frame=pts_time','-of','json',movie],{encoding:'utf8'})).frames;
assert.equal(pts.length,n);
pts.forEach((p,f)=>assert.ok(Math.abs(Number(p.pts_time)-f/fps)<.000001,'时间戳错误 '+f));
console.log('PTS OK',pts.length);
