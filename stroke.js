// 한글 자모 획 교정: 획 데이터, 채점, 쓰기 칸(Board)
// 획순 기준: 「한글 자음과 모음 쓰기 워크시트」. 가로획은 모두 왼쪽→오른쪽.
(function(){
const ring=(cx,cy,r,n=32)=>{const p=[];for(let i=0;i<=n;i++){const t=i/n*Math.PI*2;p.push([cx-r*Math.sin(t),cy-r*Math.cos(t)]);}return p;};
const JAMO=[
 {ch:'ㄱ',name:'기역',ex:'가방',t:'c',s:[[[20,24],[78,24],[76,52],[68,72],[56,86]]]},
 {ch:'ㄴ',name:'니은',ex:'나무',t:'c',s:[[[26,18],[26,78],[82,78]]]},
 {ch:'ㄷ',name:'디귿',ex:'다리',t:'c',s:[[[24,22],[78,22]],[[24,22],[24,78],[80,78]]]},
 {ch:'ㄹ',name:'리을',ex:'라면',t:'c',s:[[[22,20],[76,20],[76,48]],[[24,48],[76,48]],[[24,48],[24,80],[80,80]]]},
 {ch:'ㅁ',name:'미음',ex:'모자',t:'c',s:[[[26,22],[26,78]],[[26,22],[74,22],[74,78]],[[26,78],[74,78]]]},
 {ch:'ㅂ',name:'비읍',ex:'바다',t:'c',s:[[[28,18],[28,80]],[[72,18],[72,80]],[[28,48],[72,48]],[[28,80],[72,80]]]},
 {ch:'ㅅ',name:'시옷',ex:'사과',t:'c',s:[[[50,16],[44,48],[20,84]],[[46,46],[80,84]]]},
 {ch:'ㅇ',name:'이응',ex:'우유',t:'c',s:[ring(50,50,30)]},
 {ch:'ㅈ',name:'지읒',ex:'자전거',t:'c',s:[[[22,22],[74,22],[54,50],[20,84]],[[52,50],[80,84]]]},
 {ch:'ㅊ',name:'치읓',ex:'치마',t:'c',s:[[[40,14],[60,14]],[[22,28],[74,28],[56,54],[20,86]],[[52,52],[82,86]]],
  vars:[[[[50,8],[50,20]],[[22,28],[74,28],[56,54],[20,86]],[[52,52],[82,86]]]]},
 {ch:'ㅋ',name:'키읔',ex:'커피',t:'c',s:[[[20,24],[78,24],[76,52],[68,72],[56,86]],[[24,52],[76,52]]]},
 {ch:'ㅌ',name:'티읕',ex:'토마토',t:'c',s:[[[24,22],[78,22]],[[24,50],[74,50]],[[24,22],[24,78],[80,78]]]},
 {ch:'ㅍ',name:'피읖',ex:'포도',t:'c',s:[[[18,22],[82,22]],[[38,22],[35,76]],[[62,22],[65,76]],[[16,76],[84,76]]]},
 {ch:'ㅎ',name:'히읗',ex:'하나',t:'c',s:[[[40,14],[60,14]],[[24,30],[76,30]],ring(50,62,19)],
  vars:[[[[50,8],[50,20]],[[24,30],[76,30]],ring(50,62,19)]]},
 {ch:'ㅏ',name:'아',ex:'아이',t:'v',s:[[[42,12],[42,88]],[[42,50],[68,50]]]},
 {ch:'ㅑ',name:'야',ex:'야구',t:'v',s:[[[40,12],[40,88]],[[40,38],[66,38]],[[40,62],[66,62]]]},
 {ch:'ㅓ',name:'어',ex:'어머니',t:'v',s:[[[32,50],[58,50]],[[58,12],[58,88]]]},
 {ch:'ㅕ',name:'여',ex:'여우',t:'v',s:[[[34,38],[60,38]],[[34,62],[60,62]],[[60,12],[60,88]]]},
 {ch:'ㅗ',name:'오',ex:'오이',t:'v',s:[[[50,40],[50,64]],[[12,64],[88,64]]]},
 {ch:'ㅛ',name:'요',ex:'요리',t:'v',s:[[[38,40],[38,64]],[[62,40],[62,64]],[[12,64],[88,64]]]},
 {ch:'ㅜ',name:'우',ex:'우산',t:'v',s:[[[12,38],[88,38]],[[50,38],[50,64]]]},
 {ch:'ㅠ',name:'유',ex:'유리',t:'v',s:[[[12,38],[88,38]],[[38,38],[38,64]],[[62,38],[62,64]]]},
 {ch:'ㅡ',name:'으',ex:'그림',t:'v',s:[[[12,50],[88,50]]]},
 {ch:'ㅣ',name:'이',ex:'이',t:'v',s:[[[50,12],[50,88]]]}
];
const BY=Object.fromEntries(JAMO.map(j=>[j.ch,j]));
const NUM='①②③④⑤⑥';

const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const plen=p=>{let L=0;for(let i=1;i<p.length;i++)L+=dist(p[i-1],p[i]);return L;};
const isLoop=s=>s.length>8&&dist(s[0],s[s.length-1])<1;
function resample(p,n){
  if(p.length<2||plen(p)<1e-6) return Array.from({length:n},()=>[p[0][0],p[0][1]]);
  const step=plen(p)/(n-1), pts=p.map(q=>[q[0],q[1]]), out=[[pts[0][0],pts[0][1]]]; let D=0;
  for(let i=1;i<pts.length;i++){
    const d=dist(pts[i-1],pts[i]);
    if(d>0&&D+d>=step){const t=(step-D)/d;const q=[pts[i-1][0]+t*(pts[i][0]-pts[i-1][0]),pts[i-1][1]+t*(pts[i][1]-pts[i-1][1])];out.push(q);pts.splice(i,0,q);D=0;}
    else D+=d;
  }
  while(out.length<n) out.push([pts[pts.length-1][0],pts[pts.length-1][1]]);
  return out.slice(0,n);
}
const md=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=dist(a[i],b[i]);return s/a.length;};
const centroid=p=>{let x=0,y=0;p.forEach(q=>{x+=q[0];y+=q[1];});return [x/p.length,y/p.length];};
function bbox(strokes){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;strokes.forEach(s=>s.forEach(([x,y])=>{x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}));return {x0,y0,x1,y1,w:x1-x0,h:y1-y0,cx:(x0+x1)/2,cy:(y0+y1)/2};}
function ringInfo(p){const c=centroid(p);const ds=p.map(q=>dist(q,c));const r=ds.reduce((a,b)=>a+b,0)/ds.length;const sd=Math.sqrt(ds.reduce((a,d)=>a+(d-r)*(d-r),0)/ds.length);return {c,r,sd};}
function area(p){let A=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];A+=a[0]*b[1]-b[0]*a[1];}return A/2;}
function perms(n){const out=[];(function rec(a,used){if(a.length===n){out.push(a.slice());return;}for(let i=0;i<n;i++)if(!used[i]){used[i]=1;a.push(i);rec(a,used);a.pop();used[i]=0;}})([],[]);return out;}
const PERM={};for(let n=1;n<=6;n++)PERM[n]=perms(n);
function dirWord(a,b){const dx=b[0]-a[0],dy=b[1]-a[1];
  if(Math.abs(dx)>2.2*Math.abs(dy)) return dx>0?'왼쪽에서 오른쪽으로':'오른쪽에서 왼쪽으로';
  if(Math.abs(dy)>2.2*Math.abs(dx)) return dy>0?'위에서 아래로':'아래에서 위로';
  return dx<0?'오른쪽 위에서 왼쪽 아래로':'왼쪽 위에서 오른쪽 아래로';}
function strokeDir(r){const f=dirWord(r[0],r[1]);if(r.length>2){const l=dirWord(r[r.length-2],r[r.length-1]);if(l!==f)return f+' 쓴 다음 '+l;}return f;}
const dense=s=>resample(s,Math.max(2,Math.round(plen(s))));

function prep(J,U){
  const R=J.s, rb=bbox(R), ub=bbox(U);
  const rs=Math.max(rb.w,rb.h), us=Math.max(ub.w,ub.h,1), k=rs/us;
  const N=U.map(s=>s.map(p=>[rb.cx+(p[0]-ub.cx)*k,rb.cy+(p[1]-ub.cy)*k]));
  const Rr=R.map(s=>resample(s,32)), Ur=N.map(s=>resample(s,32));
  const loops=R.map(isLoop), rings=R.map(s=>isLoop(s)?ringInfo(s):null);
  const cost=Ur.map(u=>Rr.map((r,j)=>{
    if(loops[j]){const ri=ringInfo(u);return dist(ri.c,rings[j].c)+u.reduce((a,q)=>a+Math.abs(dist(q,rings[j].c)-rings[j].r),0)/u.length;}
    return Math.min(md(u,r),md(u.slice().reverse(),r));}));
  let match=new Array(U.length).fill(-1), total=0;
  if(U.length===R.length){
    let best=null,bv=1e9;PERM[R.length].forEach(p=>{let v=0;p.forEach((j,i)=>v+=cost[i][j]);if(v<bv){bv=v;best=p;}});
    match=best.slice();total=bv/R.length;
  } else {
    const pairs=[];cost.forEach((row,i)=>row.forEach((c,j)=>pairs.push([c,i,j])));pairs.sort((a,b)=>a[0]-b[0]);
    const usedR=new Set();let cnt=0;
    pairs.forEach(([c,i,j])=>{if(c<28&&match[i]<0&&!usedR.has(j)){match[i]=j;usedR.add(j);total+=c;cnt++;}});
    total=(cnt?total/cnt:40)+12*Math.abs(U.length-R.length);
  }
  return {R,rb,ub,rs,us,N,Rr,Ur,loops,rings,cost,match,total};
}
function analyze(J,U){
  let best=null;
  [J.s,...(J.vars||[])].forEach(set=>{const r=analyzeOne(Object.assign({},J,{s:set}),U);if(!best||r.score>best.score)best=r;});
  return best;
}
function analyzeOne(J,U){
  const P=prep(J,U), R=P.R, items=[]; let score=100;
  const bad=new Set(), badU=new Set(), jo=J.t==='c'?'은':'는';
  let bestJ=null,bestV=1e9;
  if(U.length===R.length)JAMO.forEach(o=>{if(o.s.length!==U.length)return;const v=prep(o,U).total;if(v<bestV){bestV=v;bestJ=o;}});
  if(bestJ&&bestJ.ch!==J.ch&&bestV<P.total*0.65&&P.total>12){
    R.forEach((_,i)=>bad.add(i));U.forEach((_,i)=>badU.add(i));
    return {score:20,bad,badU,items:[{lv:'err',title:'다른 글자처럼 보여요',ko:`지금 글씨는 ${bestJ.ch}에 더 가까워요. 써야 할 글자는 ${J.ch}${J.t==='c'?'이에요':'예요'}. 바른 움직임을 보고 다시 써 보세요.`,strokes:R.map((_,i)=>i)}]};
  }
  const ratio=P.us/P.rs, off=Math.hypot(P.ub.cx-P.rb.cx,P.ub.cy-P.rb.cy);
  if(ratio<0.55){score-=8;items.push({lv:'warn',title:'글자 크기',ko:'글자가 너무 작아요. 칸을 넉넉하게 채워 써 보세요.',strokes:[]});}
  else if(ratio>1.3){score-=6;items.push({lv:'warn',title:'글자 크기',ko:'글자가 칸보다 커요. 조금 작게 써 보세요.',strokes:[]});}
  if(off>14){score-=5;items.push({lv:'warn',title:'글자 위치',ko:'칸의 가운데에 맞춰 써 보세요. 점선이 만나는 곳이 가운데예요.',strokes:[]});}
  if(U.length!==R.length){
    score-=20;
    items.push({lv:'err',title:'획 수',ko:`${J.ch}${jo} ${R.length}획이에요. 지금 ${U.length}획으로 썼어요.`+(U.length<R.length?' 펜을 떼야 하는 곳이 있어요.':' 한 번에 이어 써야 하는 획이 있어요.'),strokes:R.map((_,i)=>i).filter(j=>!P.match.includes(j))});
    R.forEach((_,j)=>{if(!P.match.includes(j))bad.add(j);});
    P.match.forEach((j,i)=>{if(j<0)badU.add(i);});
  }
  const pairs=P.match.map((j,i)=>[i,j]).filter(p=>p[1]>=0), seq=pairs.map(p=>p[1]), sorted=seq.slice().sort((a,b)=>a-b);
  if(seq.some((v,i)=>v!==sorted[i])){
    score-=15;const wrong=seq.filter((v,i)=>v!==sorted[i]);wrong.forEach(j=>bad.add(j));
    items.push({lv:'err',title:'획순',ko:`${J.ch}${jo} ${R.map((_,i)=>NUM[i]).join(' → ')} 순서로 써요. 지금은 ${P.match.map(j=>j>=0?NUM[j]:'?').join(' → ')} 순서로 썼어요.`,strokes:wrong.sort((a,b)=>a-b)});
  }
  const goodStrokes=[];
  pairs.sort((a,b)=>a[1]-b[1]).forEach(([i,j])=>{
    const msgs=[];let hasErr=false;const r=R[j];
    if(P.loops[j]){
      const u=P.N[i], ri=ringInfo(P.Ur[i]), ref=P.rings[j];
      if(Math.sign(area(u))!==Math.sign(area(r))&&Math.abs(area(u))>ref.r*ref.r*0.8){hasErr=true;score-=10;msgs.push('방향이 반대예요. 맨 위에서 시작해 왼쪽으로(시계 반대 방향) 돌려요.');}
      else if(u[0][1]>ri.c[1]-ri.r*0.45){score-=5;msgs.push('동그라미는 맨 위에서 시작해요.');}
      if(dist(u[0],u[u.length-1])>ri.r*0.55){score-=5;msgs.push('끝을 시작점에 이어서 동그라미를 닫아 주세요.');}
      if(ri.sd/ri.r>0.2){score-=5;msgs.push('조금 더 동그랗게 써 보세요.');}
      const sr=ri.r/ref.r;
      if(sr<0.7){score-=5;msgs.push('동그라미를 조금 더 크게 써요.');}
      else if(sr>1.4){score-=5;msgs.push('동그라미를 조금 더 작게 써요.');}
      const dy=ri.c[1]-ref.c[1];if(Math.abs(dy)>9){score-=4;msgs.push(dy>0?'동그라미를 조금 더 위에 써요.':'동그라미를 조금 더 아래에 써요.');}
    } else {
      const ur=P.Ur[i], rr=P.Rr[j], f=md(ur,rr), b=md(ur.slice().reverse(),rr);
      let rev=false;
      if(b<f*0.7&&f-b>4){rev=true;hasErr=true;score-=10;msgs.push(`방향이 반대예요. ${strokeDir(r)} 써요.`);}
      const uo=rev?ur.slice().reverse():ur, uc=centroid(uo), rc=centroid(rr), dx=uc[0]-rc[0], dy=uc[1]-rc[1];
      if(Math.abs(dy)>9){score-=5;msgs.push(dy>0?'조금 더 위에 써요.':'조금 더 아래에 써요.');}
      if(Math.abs(dx)>9){score-=5;msgs.push(dx>0?'조금 더 왼쪽에 써요.':'조금 더 오른쪽에 써요.');}
      const lr=plen(P.N[i])/plen(r);
      if(lr<0.7){score-=5;msgs.push('획을 조금 더 길게 그어요.');}
      else if(lr>1.4){score-=5;msgs.push('획을 조금 더 짧게 그어요.');}
      if(r.length===2&&plen(P.N[i])>5){
        const ar=Math.atan2(r[1][1]-r[0][1],r[1][0]-r[0][0]), a2=Math.atan2(uo[31][1]-uo[0][1],uo[31][0]-uo[0][0]);
        let d=(a2-ar)*180/Math.PI;d=((d+540)%360)-180;
        if(Math.abs(d)>13&&!rev){score-=5;const hz=Math.abs(r[1][1]-r[0][1])<1, vt=Math.abs(r[1][0]-r[0][0])<4;
          msgs.push(hz?'가로획이 기울었어요. 수평으로 반듯하게 그어요.':vt?'세로획이 기울었어요. 똑바로 내려 그어요.':'획의 기울기를 견본과 맞춰 보세요.');}
      }
      if(!msgs.length&&Math.min(f,b)>16){score-=5;msgs.push('모양이 견본과 많이 달라요. 움직임을 다시 보고 써 보세요.');}
    }
    if(msgs.length){bad.add(j);badU.add(i);items.push({lv:hasErr?'err':'warn',title:`${NUM[j]}번 획`,ko:msgs.join(' '),strokes:[j]});}
    else goodStrokes.push(j);
  });
  P.match.forEach((j,i)=>{if(j>=0&&bad.has(j))badU.add(i);});
  score=Math.max(0,Math.min(100,Math.round(score)));
  if(goodStrokes.length&&items.length) items.push({lv:'ok',title:'잘 쓴 획',ko:`${goodStrokes.sort((a,b)=>a-b).map(j=>NUM[j]).join(' ')} 획은 잘 썼어요.`,strokes:goodStrokes});
  if(!items.length) items.push({lv:'ok',title:'아주 좋아요!',ko:'획 수, 획순, 방향, 모양이 모두 좋아요. 다음 글자도 써 볼까요?',strokes:[]});
  const order={err:0,warn:1,ok:2};items.sort((a,b)=>order[a.lv]-order[b.lv]);
  return {items,score,bad,badU};
}

// 번호 위치: 시작점 주변에서 다른 번호, 획과 겹치지 않는 자리
const BPOS={};
function badgePos(strokes,key){
  if(key&&BPOS[key])return BPOS[key];
  const all=[];strokes.forEach(s=>dense(s).forEach(p=>all.push(p)));
  const placed=[];
  const out=strokes.map(s=>{
    const a=s[0],b=s[Math.min(3,s.length-1)],base=Math.atan2(a[1]-b[1],a[0]-b[0]);
    let best=null,bv=1e9;
    [0,45,-45,90,-90,135,-135,180].forEach((off,oi)=>[7.5,10].forEach(r=>{
      const t=base+off*Math.PI/180,x=a[0]+Math.cos(t)*r,y=a[1]+Math.sin(t)*r;
      let v=oi*0.6+(r-7.5)*1.5;
      if(x<5||x>95||y<5||y>95)v+=1000;
      placed.forEach(q=>{const d=Math.hypot(q[0]-x,q[1]-y);if(d<9)v+=500+(9-d)*50;});
      let dm=1e9;all.forEach(q=>{const d=Math.hypot(q[0]-x,q[1]-y);if(d<dm)dm=d;});
      if(dm<5)v+=(5-dm)*40;
      if(v<bv){bv=v;best=[x,y];}
    }));
    placed.push(best);return best;
  });
  if(key)BPOS[key]=out;return out;
}

const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const stars=s=>s>=90?3:s>=70?2:s>=50?1:0;

// ---------- 쓰기 칸 ----------
function Board(root,opts){
  opts=opts||{};
  const S={tab:'v',ch:opts.start||'ㅏ',mode:'trace',strokes:[],cur:null,result:null,anim:null,showModel:false};
  let best={};try{best=JSON.parse(localStorage.getItem('kfs-stroke-best')||'{}')||{};}catch(e){best={};}
  const saveBest=()=>{try{localStorage.setItem('kfs-stroke-best',JSON.stringify(best));}catch(e){}};
  S.tab=BY[S.ch].t;
  root.innerHTML=`
  <div class="sb">
    <div class="seg" role="group" aria-label="쓰기 방법">
      <button data-mode="trace" aria-pressed="true">따라 쓰기</button>
      <button data-mode="look" aria-pressed="false">보고 쓰기</button>
    </div>
    <div class="seg small" role="tablist">
      <button data-t="v" aria-pressed="true">모음</button>
      <button data-t="c" aria-pressed="false">자음</button>
    </div>
    <div class="sb-keys"></div>
    <div class="sb-card">
      <div class="sb-glyph"></div>
      <div class="sb-meta"><div class="sb-nm"></div><div class="sb-ex"></div>
        <button class="chip sb-say" type="button">소리 듣기</button></div>
      <svg class="sb-mini" viewBox="0 0 100 100" aria-label="획순 그림"></svg>
    </div>
    <div class="sb-cvwrap"><canvas aria-label="글자를 쓰는 칸"></canvas><div class="sb-hint"></div></div>
    <div class="sb-controls">
      <button class="btn" data-act="undo">한 획 지우기</button>
      <button class="btn" data-act="clear">다시 쓰기</button>
      <button class="btn" data-act="order">획순 보기</button>
      <button class="btn primary" data-act="check">검사하기</button>
    </div>
    <div class="sb-result" aria-live="polite"></div>
  </div>`;
  const q=sel=>root.querySelector(sel);
  const cv=q('canvas'), ctx=cv.getContext('2d');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const J=()=>BY[S.ch];
  const col=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  function path(p){ctx.beginPath();ctx.moveTo(p[0][0],p[0][1]);if(p.length===1)ctx.lineTo(p[0][0]+0.01,p[0][1]);for(let i=1;i<p.length;i++)ctx.lineTo(p[i][0],p[i][1]);ctx.stroke();}
  function badge(pos,start,n,fill,txt){
    const [x,y]=pos;
    ctx.fillStyle=fill;ctx.beginPath();ctx.arc(start[0],start[1],1.7,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.arc(x,y,3.8,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=txt;ctx.font='700 4.6px "IBM Plex Sans KR",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(n),x,y+0.2);
  }
  function arrow(p,q2,c){const a=Math.atan2(q2[1]-p[1],q2[0]-p[0]);ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(q2[0]+Math.cos(a)*4,q2[1]+Math.sin(a)*4);ctx.lineTo(q2[0]+Math.cos(a+2.4)*4.2,q2[1]+Math.sin(a+2.4)*4.2);ctx.lineTo(q2[0]+Math.cos(a-2.4)*4.2,q2[1]+Math.sin(a-2.4)*4.2);ctx.closePath();ctx.fill();}
  function render(now){
    const W=cv.width;if(!W)return;const k=W/100, j=J();
    const C={surface:col('--surface'),grid:col('--grid'),guide:col('--guide'),ink:col('--ink'),user:col('--user'),fix:col('--fix'),model:col('--model'),sc:['--s1','--s2','--s3','--s4','--s1','--s2'].map(col)};
    const BP=badgePos(j.s,j.ch);
    ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle=C.surface;ctx.fillRect(0,0,W,W);
    ctx.setTransform(k,0,0,k,0,0);ctx.lineCap='round';ctx.lineJoin='round';
    ctx.strokeStyle=C.grid;ctx.lineWidth=0.35;ctx.setLineDash([1.6,1.6]);
    path([[50,0],[50,100]]);path([[0,50],[100,50]]);ctx.setLineDash([]);
    if(S.mode==='trace'&&!S.result){
      ctx.strokeStyle=C.guide;ctx.lineWidth=7.5;j.s.forEach(s=>path(s));
      j.s.forEach((s,i)=>badge(BP[i],s[0],i+1,C.sc[i],C.surface));
    }
    ctx.lineWidth=S.result?5:5.5;
    S.strokes.forEach((s,i)=>{
      if(S.result){ctx.globalAlpha=S.result.badU.has(i)?0.75:0.45;ctx.strokeStyle=S.result.badU.has(i)?C.fix:C.user;}
      else{ctx.globalAlpha=1;ctx.strokeStyle=C.ink;}
      path(s);
    });
    ctx.globalAlpha=1;
    if(S.cur){ctx.strokeStyle=C.ink;ctx.lineWidth=5.5;path(S.cur);}
    if(S.showModel){
      const A=S.anim, D=j.s.map(dense), list=A?A.list:j.s.map((_,i)=>i);
      let e=A?now-A.start:Infinity, done=true;
      if(A&&A.only){ctx.globalAlpha=0.18;ctx.strokeStyle=C.model;ctx.lineWidth=4;j.s.forEach((s,i)=>{if(!list.includes(i))path(s);});ctx.globalAlpha=1;}
      for(let n=0;n<list.length;n++){
        const i=list[n], d=D[i], dur=A?A.durs[n]:1;
        const fr=A?Math.max(0,Math.min(1,e/dur)):1; e-=dur+260;
        if(fr<1)done=false; if(fr<=0)break;
        const pts=d.slice(0,Math.max(2,Math.ceil(fr*d.length)));
        if(S.result&&S.result.bad.has(i)){ctx.globalAlpha=0.22;ctx.strokeStyle=C.fix;ctx.lineWidth=13;path(pts);ctx.globalAlpha=1;}
        ctx.strokeStyle=C.sc[i];ctx.lineWidth=4.6;path(pts);
        badge(BP[i],d[0],i+1,C.sc[i],C.surface);
        if(fr<1&&pts.length>3)arrow(pts[pts.length-4],pts[pts.length-1],C.sc[i]);
      }
      if(A&&done)S.anim=null;
    }
  }
  function loop(now){render(now);if(S.anim)requestAnimationFrame(loop);}
  function play(list,only){
    S.showModel=true;
    if(reduce.matches){S.anim=null;render(performance.now());return;}
    S.anim={list,only:!!only,start:performance.now()+150,durs:list.map(i=>380+plen(J().s[i])*10)};
    requestAnimationFrame(loop);
  }
  function fit(){const r=cv.getBoundingClientRect(),d=window.devicePixelRatio||1,s=Math.round(r.width*d);if(s&&cv.width!==s){cv.width=s;cv.height=s;}render(performance.now());}
  function pt(e){const r=cv.getBoundingClientRect();return [(e.clientX-r.left)/r.width*100,(e.clientY-r.top)/r.height*100];}
  function resetAttempt(){S.strokes=[];S.cur=null;S.result=null;S.anim=null;S.showModel=false;showResult();}
  cv.addEventListener('pointerdown',e=>{e.preventDefault();if(S.result)resetAttempt();S.anim=null;S.showModel=false;try{cv.setPointerCapture(e.pointerId);}catch(_){}S.cur=[pt(e)];updHint();render(performance.now());});
  cv.addEventListener('pointermove',e=>{if(!S.cur)return;const ce=e.getCoalescedEvents?e.getCoalescedEvents():[];const evs=ce.length?ce:[e];evs.forEach(ev=>{const p=pt(ev),l=S.cur[S.cur.length-1];if(dist(p,l)>0.4)S.cur.push(p);});render(performance.now());});
  function endStroke(){if(!S.cur)return;S.strokes.push(S.cur);S.cur=null;updButtons();render(performance.now());}
  cv.addEventListener('pointerup',endStroke);cv.addEventListener('pointercancel',endStroke);

  function buildKeys(){
    q('.sb-keys').innerHTML=JAMO.filter(j=>j.t===S.tab).map(j=>{const st=stars(best[j.ch]||0);
      return `<button class="sb-key" data-ch="${j.ch}" aria-current="${j.ch===S.ch}" aria-label="${j.ch} ${j.name}"><b>${j.ch}</b><small>${best[j.ch]!=null?'★'.repeat(st)+'☆'.repeat(3-st):''}</small></button>`;}).join('');
    root.querySelectorAll('[data-t]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===S.tab));
  }
  function updCard(){
    const j=J();
    q('.sb-glyph').textContent=j.ch;
    q('.sb-nm').textContent=j.name;
    q('.sb-ex').textContent=`${j.ex} · ${j.s.length}획`;
    const BP=badgePos(j.s,j.ch);
    q('.sb-mini').innerHTML=j.s.map((s,i)=>`<path d="M${s.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' L')}" fill="none" stroke="var(--s${i%4+1})" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`).join('')+
      j.s.map((s,i)=>{const [x,y]=BP[i];return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.6" fill="var(--s${i%4+1})" stroke="var(--surface)" stroke-width="1"/><text x="${x.toFixed(1)}" y="${(y+2).toFixed(1)}" text-anchor="middle" font-size="6" font-weight="700" fill="var(--surface)">${i+1}</text>`;}).join('');
  }
  function updHint(){q('.sb-hint').textContent=(!S.strokes.length&&!S.cur&&!S.result)?(S.mode==='trace'?'흐린 견본 위에 번호 순서대로 따라 써 보세요':'칸 안에 글자를 써 보세요'):'';}
  function updButtons(){q('[data-act=undo]').disabled=!S.strokes.length||!!S.result;q('[data-act=check]').disabled=!S.strokes.length;updHint();}
  function showResult(){
    const box=q('.sb-result');
    if(!S.result){box.innerHTML='<p class="muted">글자를 쓰고 <b>검사하기</b>를 누르세요.</p>';updButtons();return;}
    const r=S.result, st=stars(r.score);
    box.innerHTML=`<div class="scorebox"><div class="score">${r.score}<small>점</small></div><div class="stars" aria-label="별 ${st}개">${'★'.repeat(st)}${'☆'.repeat(3-st)}</div><button class="chip" data-replay="all">전체 획 다시 보기</button></div>`+
     `<ul class="fb-items">${r.items.map((it,n)=>`<li class="fb-item ${it.lv}"><div class="fb-top"><b>${esc(it.title)}</b><span class="tag">${it.lv==='err'?'꼭 고쳐요':it.lv==='warn'?'다듬어요':'잘했어요'}</span></div><p>${esc(it.ko)}</p>${it.strokes.length&&it.lv!=='ok'?`<button class="linkbtn" data-replay="${n}">이 획 움직임 보기</button>`:''}</li>`).join('')}</ul>`;
    box.querySelectorAll('[data-replay]').forEach(b=>b.onclick=()=>{const v=b.dataset.replay;play(v==='all'?J().s.map((_,i)=>i):r.items[+v].strokes,v!=='all');});
    updButtons();
  }
  function setLetter(ch){S.ch=ch;S.tab=BY[ch].t;resetAttempt();buildKeys();updCard();render(performance.now());}
  function check(){
    if(!S.strokes.length)return;
    S.result=analyze(J(),S.strokes);
    best[S.ch]=Math.max(best[S.ch]||0,S.result.score);saveBest();
    buildKeys();showResult();play(J().s.map((_,i)=>i));
  }
  q('.sb-keys').addEventListener('click',e=>{const b=e.target.closest('.sb-key');if(b)setLetter(b.dataset.ch);});
  root.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{S.tab=b.dataset.t;buildKeys();});
  root.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{S.mode=b.dataset.mode;root.querySelectorAll('[data-mode]').forEach(x=>x.setAttribute('aria-pressed',x===b));resetAttempt();render(performance.now());});
  q('[data-act=undo]').onclick=()=>{S.strokes.pop();updButtons();render(performance.now());};
  q('[data-act=clear]').onclick=()=>{resetAttempt();render(performance.now());};
  q('[data-act=order]').onclick=()=>play(J().s.map((_,i)=>i));
  q('[data-act=check]').onclick=check;
  q('.sb-say').onclick=()=>opts.say&&opts.say(S.ch);
  const ro=new ResizeObserver(fit);ro.observe(cv);
  buildKeys();updCard();showResult();requestAnimationFrame(fit);
  return {destroy(){ro.disconnect();S.anim=null;}, rerender(){render(performance.now());}};
}

window.Stroke={JAMO,BY,analyze,Board};
})();
