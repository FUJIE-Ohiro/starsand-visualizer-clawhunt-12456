// 只生成整数包络。所有参数固定，不读取系统时间、音频或外部随机源。
import {writeFileSync} from 'node:fs';
const bands=['low','mid','high'];
function score(id, life, gain, rows) {
  return {id,life,gain,rows};
}
const probe=score('probe',[3,3,3],[4,3,2], [
  [100,0,0],[0,0,0],[0,100,0],[0,0,0],[0,0,0],[0,0,0]
]);
const clamp=x=>Math.min(100,Math.max(0,Math.round(x)));
function decay(f,step,offset,peaks,drop) {
  const t=f-offset;
  return t<0?0:Math.max(0,peaks[Math.floor(t/step)%peaks.length]-(t%step)*drop);
}
const main=score('main',[72,54,42],[3,4,5],Array.from({length:360},(_,f)=>{
  if(f>=288) return [0,0,0];
  const section=Math.floor(f/48), k=[65,82,100,92,100,76][section]/100;
  return [
    clamp(k*decay(f,16,0,[100,69,89,56,93,80],5)),
    clamp(k*decay(f,12,5,[79,95,48,85,66,96],7)),
    clamp(k*decay(f,8,2,[66,43,100,50,74,98,48,57],12))
  ];
}));
writeFileSync(new URL('bands.json',import.meta.url),JSON.stringify({fps:30,bands,main,probe})+'\n');
