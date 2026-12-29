import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {compile} from '../reference/model.js';
const read=p=>readFile(new URL(p,import.meta.url),'utf8');
const {main,probe}=JSON.parse(await read('../input/bands.json'));
// 独立判据。累计能量整除的差给新生数，两段累计量之差给存活量。
function oracle({rows,life,gain}){
  const sum=[[0,0,0]];
  for(const row of rows)sum.push(row.map((x,b)=>sum.at(-1)[b]+x*gain[b]));
  const total=(end,b)=>Math.floor(sum[Math.max(0,end)][b]/100);
  return rows.map((row,f)=>({
    live:row.map((_,b)=>total(f+1,b)-total(f+1-life[b],b)),
    born:row.map((_,b)=>total(f+1,b)-total(f,b))
  }));
}
export function check(score){
  const expected=oracle(score),model=compile(score);
  const series=[];
  let peak=0;
  for(let f=0;f<expected.length;f++){
    const {slots,count,born}=model.at(f);
    const live=[0,0,0],ids=new Set();
    for(const p of slots.slice(0,count)){
      live[p.b]++;ids.add([p.t,p.b,p.i].join('/'));
      assert.ok(p.a===f-p.t&&p.a>=0&&p.a<score.life[p.b]);
      assert.ok(p.i>=0&&p.i<expected[p.t].born[p.b]);
    }
    assert.equal(ids.size,count);assert.deepEqual(live,expected[f].live);
    assert.deepEqual(born[f],expected[f].born);
    peak=Math.max(peak,count);series.push(count);
    if(score===probe||[0,1,42,54,71,72,144,287,288,358,359].includes(f))
      console.log(score.id,f,'+',born[f].join('/'),'live',live.join('/'),'=',count);
  }
  console.log(score.id,series.length,'frames OK, peak',peak);
  return series;
}
const expected=[4,4,7,3,3,0];
assert.deepEqual(check(probe),expected);
check(main);
// 只在内存中把有效窗扩大一格，同时把到期比较改成严格大于。
const source=await read('../reference/model.js');
const bad=source.replace('f-span+1','f-span').replace('a>=life[b]','a>life[b]');
const mutant=(await import('data:text/javascript;base64,'+Buffer.from(bad).toString('base64'))).compile(probe);
const wrong=expected.map((_,i)=>mutant.at(i).count);
const failures=wrong.flatMap((v,i)=>v===expected[i]?[]:[i]);
assert.deepEqual(wrong,[4,4,7,7,3,3]);assert.deepEqual(failures,[3,5]);
console.log('Mutant rejected',wrong,'at',failures);
