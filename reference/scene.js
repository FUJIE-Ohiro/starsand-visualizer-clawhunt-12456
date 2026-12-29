const W=1600,H=900,pi=Math.PI;
const flat=(ctx,x,y,w,h,paint)=>{ctx.fillStyle=paint;ctx.fillRect(x,y,w,h)};
function gradient(ctx,y0,y1,colors){
  const g=ctx.createLinearGradient(0,y0,0,y1);
  colors.forEach(([k,v])=>g.addColorStop(k,v));
  return g;
}
function glow(ctx,x,y,r,color,scale=1){
  ctx.save();ctx.translate(x,y);ctx.scale(1,scale);
  const g=ctx.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  flat(ctx,-r,-r,2*r,2*r,g);ctx.restore();
}
function stroke(ctx,c,w=1){
  ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();
}
function disc(ctx,x,y,r,c){
  ctx.beginPath();ctx.arc(x,y,r,0,2*pi);ctx.fillStyle=c;ctx.fill();
}
function paper(w,h){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;return canvas.getContext('2d',{willReadFrequently:true});
}
function hash(n){
  n=Math.imul(n^n>>>16,0x7feb352d);
  n=Math.imul(n^n>>>15,0x846ca68b);
  return ((n^n>>>16)>>>0)/4294967296;
}
// 远景只画一次。光点比粒头暗且小，无轨迹。
function landscape(){
  const c=paper(W,H);
  let seed=1729;
  const rand=()=>hash(seed++);
  flat(c,0,0,W,H,gradient(c,0,689,[
    [0,'#080e26'],[.36,'#172457'],[.64,'#434487'],[.79,'#98639a'],
    [.91,'#f48c88'],[1,'#ffd298']
  ]));
  glow(c,325,344,630,'#176b9673',.67);
  glow(c,1060,656,600,'#ffb272b0',.22);
  glow(c,1240,370,450,'#d4609960');
  // 排线云带
  for(let i=0;i<460;i++){
    const x=rand()*1950-150,y=420+rand()*212+36*Math.sin(x/219);
    const width=20+rand()*220;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+width,y-4-rand()*18);
    c.lineTo(x+width*.52,y-2);c.closePath();
    c.fillStyle=i%3?'#ffbfbd09':'#533b8312';c.fill();
  }
  for(let i=0;i<1550;i++){
    const x=rand()*W,y=rand()*575;
    disc(c,x,y,.25+rand()*.8,'rgba(216,225,255,'+(.05+rand()*.38)+')');
  }
  // 新月、轨道与刻度
  const mx=1360,my=233;
  glow(c,mx,my,185,'#ffe6bea0');glow(c,mx,my,78,'#ffe5b78f');
  for(const r of [72,86,344,350]){
    c.beginPath();c.arc(mx,my,r,0,2*pi);stroke(c,'#ffd8b02a',1);
  }
  for(let i=0;i<100;i++){
    const theta=i*2*pi/100, u=Math.cos(theta), v=Math.sin(theta),r=i%5?82:77;
    c.beginPath();c.moveTo(mx+86*u,my+86*v);c.lineTo(mx+r*u,my+r*v);stroke(c,'#ffdeba52');
  }
  c.save();c.translate(mx,my);c.rotate(-.57);
  c.beginPath();c.arc(0,0,43,-1.15,pi+1.15);
  c.bezierCurveTo(-54,26,54,26,43*Math.cos(-1.15),43*Math.sin(-1.15));
  c.fillStyle='#fff2cf';c.fill();c.restore();
  // 递归中点扰动山线，另绘针叶林的枝梢
  function ridge(points,shade,tall=0){
    const line=[];
    function split(x,y,u,v){
      if(u-x<2){line.push([x,y]);return}
      const m=(x+u)/2,n=(y+v)/2+(rand()-.5)*Math.pow(u-x,.79)*.65;
      split(x,y,m,n);split(m,n,u,v);
    }
    for(let i=1;i<points.length;i++)split(...points[i-1],...points[i]);
    c.beginPath();c.moveTo(0,905);
    for(const [x,y] of line)c.lineTo(x,y);
    c.lineTo(W,905);c.fillStyle=shade;c.fill();
    if(tall)for(const [x,y] of line){
      if(rand()<.45)continue;
      const h=tall*(.13+rand()*.87);
      c.beginPath();c.moveTo(x,y-h);c.lineTo(x-h*.13,y+3);c.lineTo(x+h*.13,y+3);c.fill();
    }
  }
  ridge([[0,535],[138,491],[324,568],[448,527],[622,614],[784,584],[927,638],[1230,557],[1320,585],[1521,515],[1600,501]],'#8c5780');
  ridge([[0,476],[230,572],[280,550],[485,618],[639,589],[842,651],[1009,619],[1089,636],[1360,528],[1600,591]],'#644678');
  ridge([[0,503],[230,612],[380,587],[620,651],[786,637],[897,669],[1179,626],[1420,565],[1600,465]],'#403561',6);
  ridge([[0,525],[125,541],[323,640],[501,618],[720,664],[930,684],[1296,626],[1457,561],[1600,506]],'#25264b',14);
  flat(c,0,677,W,223,gradient(c,677,810,[[0,'#bb7890'],[.27,'#635784'],[1,'#101c39']]));
  glow(c,936,677,338,'#ffcf8fe0',.27);
  for(let i=0;i<2700;i++){
    const x=rand()*W,y=677+rand()*115;
    flat(c,x,y,1+rand()**3*78,.4+rand()*1.3,rand()<.4?'#201c543d':'#ffb2aa40');
    if(i%9===0)flat(c,932+(rand()-.5)*(y-610)*1.3,y,rand()*43,rand()*1.7,'#ffdfa588');
  }
  function shore(x,y,w,h,side){
    c.save();c.translate(x,y);c.scale(side,1);
    c.beginPath();c.moveTo(0,0);c.lineTo(w,0);
    for(let a=w;a>=0;a-=2){
      const k=(1-a/w)**1.65;
      c.lineTo(a,-k*h-1-Math.sin(a/39)*k*15-rand()*(k*45+2));
    }
    c.closePath();c.fillStyle='#121c3a';c.fill();c.restore();
  }
  shore(0,695,779,119,1);shore(W,706,508,115,-1);
  ridge([[0,600],[185,708],[448,752],[631,786],[949,825],[1410,745],[1600,603]],'#0a122b',23);
  function pine(x,y,h){
    c.fillStyle='#070e21';flat(c,x-h*.009,y-h,h*.018,h);
    for(let j=0;j<60;j++){
      const k=(j+3)/65,top=y-h+h*k*.85;
      for(const d of [-1,1]){
        const w=h*d*(.28+rand()*.72)*(.02+.16*k);
        c.beginPath();c.moveTo(x,top-h*.06);c.lineTo(x+w,top+h*.05);
        c.lineTo(x+w*.48,top+h*.042);c.lineTo(x+w*.62,top+h*.06);
        c.lineTo(x,top+h*.036);c.closePath();c.fill();
      }
    }
  }
  for(const side of [1,-1])for(let i=0;i<104;i++){
    const x=rand()**2*439;
    pine(side>0?x:W-x,800,30+(360-x*.76)*(.16+rand()*.84));
  }
  flat(c,0,698,W,202,gradient(c,698,900,[[0,'#080d2000'],[.43,'#080e22f5'],[1,'#080e22']]));
  // 夜空微粒纸纹
  const data=c.getImageData(0,0,W,778);
  for(let i=0;i<data.data.length;i+=4){
    const noise=(rand()-.5)*6;
    for(let j=0;j<3;j++)data.data[i+j]+=noise;
  }
  c.putImageData(data,0,0);return c.canvas;
}
export const track={start:208,width:1152,top:762,bottom:888};
const names=['低频','中频','高频'];
const sans='"Microsoft YaHei","PingFang SC",sans-serif';
const mono='Consolas,monospace';
function label(c,text,x,y,font,color,align='left'){
  c.font=font;c.textAlign=align;c.fillStyle=color;c.fillText(text,x,y);
}
const white='#f4f3ed',silver='#b8c4de';
export function renderer(canvas,svg){
  const c=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
  const sky=landscape(),base=paper(W,H);
  const shapes=[...svg.querySelectorAll('path')].map(p=>{
    const color=p.getAttribute('fill'),sprite=paper(110,110);
    glow(sprite,55,55,54,color+'22');glow(sprite,55,55,26,color+'66');
    glow(sprite,55,55,11,color+'bd');
    return {color,head:new Path2D(p.getAttribute('d')),aura:sprite.canvas};
  });
  let current='';
  function back({id,born}){
    current=id;
    base.drawImage(sky,0,0);
    label(base,'星砂下落谱',60,82,'600 42px '+sans,white);
    base.letterSpacing='4px';
    label(base,'S T A R S A N D',62,115,'15px '+mono,silver);
    base.letterSpacing='0px';
    label(base,'存活量',1390,80,'22px '+sans,silver,'right');
    label(base,'本帧新生',60,758,'18px '+sans,silver);
    label(base,'触发条  /  '+(id==='main'?'主谱':'校准谱'),track.start,758,'18px '+sans,silver);
    label(base,'当前帧',1540,758,'18px '+sans,silver,'right');
    const step=track.width/born.length;
    shapes.forEach(({color},b)=>{
      const y=798+b*34;
      label(base,names[b],60,y,'20px '+sans,color);
      flat(base,track.start,y-1,track.width,1,color+'30');
      for(let i=0;i<born.length;i++){
        const n=born[i][b];
        if(!n) continue;
        const w=Math.min(38,step*.74);
        flat(base,track.start+step*(i+.5)-w/2,y-n*5,w,n*5,color);
      }
    });
  }
  function particle(p,probe){
    const {a,t,b,i,life}=p;
    const {color,head,aura}=shapes[b];
    const s=(t*32+b*8+i+47)*9;
    const k=probe?1.85:.44+hash(s)**2*.94;
    const start=probe?280+(i+(b===1?.5:0))*345:240+hash(s+1)*1090;
    const top=probe?198:148+hash(s+2)*91;
    const fall=probe?407:399+hash(s+3)*24;
    const drift=probe?88:75+hash(s+4)*95;
    const u=a/(life-1),v=Math.max(0,u-(probe?.18:.078+hash(s+5)*.19));
    const x=start-drift*u,y=top+fall*(u*.63+u*u*.37);
    const dx=drift*(u-v),dy=fall*((v-u)*.63+(v*v-u*u)*.37);
    c.save();c.translate(x,y);c.scale(k,k);
    c.globalAlpha=probe?1:Math.min(1,.52+a*.18, .42+(life-a-1)*.085);
    if(a>0){
      const line=c.createLinearGradient(0,0,dx/k,dy/k);
      line.addColorStop(0,color+'ef');line.addColorStop(.38,color+'73');line.addColorStop(1,color+'00');
      c.beginPath();c.moveTo(-1.7,0);c.lineTo(dx/k,dy/k);c.lineTo(1.7,0);
      c.closePath();c.fillStyle=line;c.fill();
    }
    c.drawImage(aura,-55,-55);c.fillStyle=color;c.fill(head);
    c.scale(.46,.46);c.fillStyle='#fffde8';c.fill(head);c.restore();
  }
  return state=>{
    const {id,f,born,slots,count}=state;
    if(current!==id)back(state);
    c.drawImage(base.canvas,0,0);
    for(let i=0;i<count;i++)particle(slots[i],id==='probe');
    label(c,String(count).padStart(3,'0'),1540,88,'bold 64px '+mono,white,'right');
    for(let b=0;b<3;b++)label(c,'+'+born[f][b],168,798+b*34,'bold 23px '+mono,white,'right');
    const x=track.start+(f+.5)*track.width/born.length;
    flat(c,x-.65,772,1.3,101,'#ffffff80');
    c.beginPath();c.moveTo(x-7,765);c.lineTo(x+7,765);c.lineTo(x,772);
    c.moveTo(x-7,880);c.lineTo(x+7,880);c.lineTo(x,873);c.fillStyle=white;c.fill();
    label(c,String(f).padStart(3,'0'),1540,818,'bold 52px '+mono,white,'right');
    label(c,'/ '+String(born.length-1).padStart(3,'0'),1540,857,'24px '+mono,silver,'right');
  };
}
