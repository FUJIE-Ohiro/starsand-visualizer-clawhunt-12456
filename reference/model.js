// 每个出生帧保留三批描述。只扫描最大寿命内的批次，复用粒子槽。
export function compile(score) {
  const {id,rows,gain,life}=score;
  const carry=[0,0,0];
  const born=rows.map(row=>row.map((value,b)=>{
    const amount=carry[b]+value*gain[b];
    carry[b]=amount%100;
    return Math.floor(amount/100);
  }));
  const span=Math.max(...life);
  // 余量 < 100，故每带每帧最多 gain[b] 粒。
  const capacity=gain.reduce((sum,g,b)=>sum+g*life[b],0);
  const slots=Array.from({length:capacity},()=>({}));
  function at(f) {
    if (!Number.isInteger(f)||f<0||f>=rows.length) throw RangeError('帧号越界');
    let count=0;
    for(let t=Math.max(0,f-span+1);t<=f;t++){
      const a=f-t;
      for(let b=0;b<3;b++){
        if(a>=life[b]) continue;
        for(let i=0;i<born[t][b];i++){
          const p=slots[count++];
          p.b=b; p.t=t; p.a=a; p.i=i; p.n=born[t][b]; p.life=life[b];
        }
      }
    }
    return {id,f,slots,count,born}; // 仅 [0,count) 有效，下一次 at 会复写
  }
  return {at, length:rows.length, id};
}
