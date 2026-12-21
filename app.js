(function(){
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const UNITS=window.UNITS, TABS=window.TABS, H=window.HANGUL, PERSONAS=window.PERSONAS;
let P=null;try{const pid=localStorage.getItem('kfs-persona');P=PERSONAS.find(p=>p.id===pid)||null;}catch(e){P=null;}
const SCRIPT=window.buildScript();
const HID={};SCRIPT.filter(r=>r.id.startsWith('h_')).forEach(r=>{if(!HID[r.text])HID[r.text]=r.id;});

// ---------- 소리: 녹음 파일이 있으면 파일, 없으면 기기 음성 ----------
let token=0;
const Sound=(function(){
  const rec=new Set();
  const ready=fetch('audio/manifest.json').then(r=>r.ok?r.json():[]).then(a=>{(a||[]).forEach(x=>rec.add(x));}).catch(()=>{});
  let cur=null;
  function stop(){token++;try{speechSynthesis.cancel();}catch(e){} if(cur){try{cur.pause();}catch(e){} cur=null;}}
  function tts(text,spk){return new Promise(res=>{
    try{
      if(!('speechSynthesis' in window))return res();
      const u=new SpeechSynthesisUtterance(text);u.lang='ko-KR';u.rate=0.85;
      const vs=speechSynthesis.getVoices().filter(v=>/^ko/i.test(v.lang||''));
      if(vs.length){const re=spk==='M'?/male|남|injoon|hyunsu|minsu|jinho/i:/female|여|sunhi|heami|yuna|seoyeon|jimin/i;u.voice=vs.find(x=>re.test(x.name))||vs[0];}
      u.pitch=spk==='M'?0.7:1.1;
      let done=false;const fin=()=>{if(!done){done=true;res();}};
      u.onend=fin;u.onerror=fin;speechSynthesis.speak(u);setTimeout(fin,1800+text.length*260);
    }catch(e){res();}
  });}
  function file(id){return new Promise((res,rej)=>{const a=new Audio('audio/'+id+'.mp3');cur=a;a.onended=()=>res();a.onerror=()=>rej();a.play().catch(rej);});}
  async function play(id,text,spk){await ready;if(id&&rec.has(id)){try{await file(id);return;}catch(e){}}await tts(text,spk);}
  return {play,stop,recorded:()=>rec.size};
})();
if(window.speechSynthesis)try{speechSynthesis.getVoices();}catch(e){}
const wait=ms=>new Promise(r=>setTimeout(r,ms));

// ---------- 진도 ----------
const SECS=[['words','단어'],['dialog','대화'],['grammar','문법'],['listen','듣기'],['read','읽기'],['write','쓰기'],['culture','문화'],['test','평가']];
let PROG={};try{PROG=JSON.parse(localStorage.getItem('kfs-progress')||'{}')||{};}catch(e){PROG={};}
function mark(uid,sec){PROG[uid]=PROG[uid]||{};if(PROG[uid][sec])return;PROG[uid][sec]=1;try{localStorage.setItem('kfs-progress',JSON.stringify(PROG));}catch(e){}
  const c=document.querySelector(`.chips [data-sec="${sec}"]`);if(c)c.classList.add('done');toast(`${SECS.find(s=>s[0]===sec)?SECS.find(s=>s[0]===sec)[1]:'연습'} 완료!`);}
const doneCount=uid=>SECS.filter(s=>PROG[uid]&&PROG[uid][s[0]]).length;
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,1800);}

// ---------- 공통: 고르기 문제 ----------
function mcq(el,items,prompt,onAll,onFirst){
  const ok=new Set(), first=new Set();
  el.insertAdjacentHTML('beforeend',items.map((it,n)=>`<div class="q" data-n="${n}"><p class="q-text"><span class="q-no">${n+1}</span>${prompt(it)}</p><div class="opts">${it.o.map((o,k)=>`<button class="opt" data-k="${k}">${esc(o)}</button>`).join('')}</div><p class="q-fb" aria-live="polite"></p></div>`).join(''));
  el.querySelectorAll('.q').forEach(qe=>{
    const n=+qe.dataset.n, it=items[n];
    qe.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{
      if(ok.has(n))return;
      const k=+b.dataset.k, fb=qe.querySelector('.q-fb');
      if(!first.has(n)){first.add(n);if(onFirst)onFirst(n,k===it.a);}
      if(k===it.a){b.classList.add('right');ok.add(n);fb.textContent='정답이에요!';fb.className='q-fb good';qe.querySelectorAll('.opt').forEach(x=>x.disabled=true);if(ok.size===items.length&&onAll)onAll();}
      else{b.classList.add('wrong');b.disabled=true;fb.textContent='다시 생각해 보세요.';fb.className='q-fb bad';}
    });
  });
}

// ---------- 처음 화면 ----------
function home(){
  const total=UNITS.length*SECS.length, done=UNITS.reduce((a,u)=>a+doneCount(u.id),0);
  $('#app').innerHTML=`
  <header class="hero">
    <p class="eyebrow">한글부터 1급까지</p>
    <h1>한국어 첫걸음</h1>
    <p class="lead">듣고, 읽고, 쓰면서 한국 생활에 필요한 한국어를 배워요.</p>
    <div class="meter" role="img" aria-label="전체 진도 ${done}/${total}"><span style="width:${(done/total*100).toFixed(1)}%"></span></div>
    <p class="meter-l">전체 진도 ${done} / ${total}</p>
  </header>
  ${(()=>{const dn=dueKeys().length,tot=Object.keys(REV).length;return `<a class="review-card" href="#review"><span class="rc-n">${dn}</span><span class="rc-t"><b>오늘의 복습</b><small>${dn?`지금 복습할 문제가 ${dn}개 있어요.`:tot?`다음 복습은 ${nextDueText()}.`:'틀린 문제와 배운 단어가 여기에 모여요.'}</small></span><span class="go">${dn?'시작':'보기'}</span></a>`;})()}
  <section class="who" aria-labelledby="who-h">
    <h2 id="who-h">나는 누구예요? <span class="en" lang="en">Who are you?</span></h2>
    <p class="muted">고르면 나에게 맞는 공부 순서를 보여 줘요. 언제든지 바꿀 수 있어요.<br><span class="en" lang="en">Pick one to see your learning path. You can change it anytime.</span></p>
    <div class="pgrid">${PERSONAS.map(p=>`<button class="pcard" data-p="${p.id}" aria-pressed="${P&&P.id===p.id}"><span class="emo" aria-hidden="true">${p.img}</span><b>${esc(p.name)}</b><span class="en" lang="en">${esc(p.en)}</span><small>${esc(p.desc)}</small><small class="en" lang="en">${esc(p.enDesc)}</small></button>`).join('')}</div>
    ${P?`<p class="tip">${esc(P.tip)}</p>`:''}
  </section>
  ${P?`
  <section class="tab-sec"><h2>${esc(P.name)} 추천 순서</h2><ol class="ulist path">
    <li><span class="step">1</span>${hangulCard()}</li>
    ${P.path.map((id,k)=>{const i=UNITS.findIndex(u=>u.id===id);return `<li><span class="step">${k+2}</span>${ucard(UNITS[i],i)}</li>`;}).join('')}
  </ol></section>
  ${UNITS.some(u=>!P.path.includes(u.id))?`<section class="tab-sec"><h2>다른 단원</h2><div class="ulist">${UNITS.map((u,i)=>[u,i]).filter(([u])=>!P.path.includes(u.id)).map(([u,i])=>ucard(u,i)).join('')}</div></section>`:''}
  `:`
  ${hangulCard()}
  ${TABS.map(t=>`<section class="tab-sec"><h2>${t.name}</h2><p class="muted">${t.desc}</p><div class="ulist">${
    UNITS.map((u,i)=>[u,i]).filter(([u])=>u.tab===t.id).map(([u,i])=>ucard(u,i)).join('')
  }</div></section>`).join('')}`}
  <footer class="foot">
    <p>모든 단원은 「한국어 표준 교육과정」 1급 성취기준과 국립국어원 초급 어휘를 바탕으로 만들었어요.</p>
    <p>${Sound.recorded()?'':'지금은 기기 음성으로 들려요. 녹음 파일을 넣으면 실제 목소리로 바뀌어요. '}<a href="#script">녹음 대본 보기 (제작용)</a></p>
    <p><a href="#record">내 학습 기록 보내기</a>: 공부한 기록을 선생님에게 보낼 수 있어요.</p>
  </footer>`;
  document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{
    const id=b.dataset.p;P=(P&&P.id===id)?null:PERSONAS.find(p=>p.id===id);
    hTouched=false;try{localStorage.setItem('kfs-persona',P?P.id:'');}catch(e){}
    home();if(P)document.querySelector('.who').scrollIntoView({block:'start'});
  });
}
function hangulCard(){return `<a class="hangul-card" href="#hangul">
    <span class="hg">ㄱㅏ</span>
    <span><b>한글 기초</b><small>${P&&P.hangulFirst==='signs'?'간판 읽기, 글자 듣기, 소리 구별':'모음, 자음, 받침, 간판 읽기, 쓰기 교정'}</small></span>
    <span class="go">시작</span>
  </a>`;}
function ucard(u,i){return `<a class="ucard" href="#${u.id}"><span class="uno">${i+1}과</span><span class="ut"><b>${esc(u.title)}</b><small>${esc(u.place)}</small></span><span class="dots" aria-label="${doneCount(u.id)}/${SECS.length} 완료">${SECS.map(s=>`<i class="${PROG[u.id]&&PROG[u.id][s[0]]?'on':''}"></i>`).join('')}</span></a>`;}

// ---------- 한글 기초 ----------
// 교재 QR용 단독 페이지(hangul.html)에서는 window.KFS_ONLY='hangul' 이 켜져 한글 기초만 보여 줌
const ONLY=window.KFS_ONLY||null;
let board=null, hSec='listen', hTouched=false;
if(ONLY){const q=new URLSearchParams(location.search).get('sec');if(q)hSec=q;}
const H_SECS=[['listen','글자 듣기'],['signs','간판 읽기'],['contrast','소리 구별'],['pick','듣고 고르기'],['make','글자 만들기'],['write','쓰기 교정']];
// 교재 QR에 ?sec=listen 처럼 파트가 들어 있으면 그 파트만 보여 줌 (다른 활동은 교재 종이에서)
const H_PART=ONLY?H_SECS.find(s=>s[0]===hSec&&new URLSearchParams(location.search).get('sec')===hSec):null;
if(ONLY&&!H_SECS.some(s=>s[0]===hSec))hSec='listen';
function hangul(){
  $('#app').innerHTML=`${ONLY?'':'<header class="bar"><a href="#" class="back">← 처음으로</a></header>'}
  <section class="unit-head"><p class="eyebrow">${ONLY?'일주일 단기 완성 여행 한국어: ㄱㄴㄷ 배우기':'한글 기초'}</p><h1>${H_PART?H_PART[1]:ONLY?'ㄱㄴㄷ 쓰고 말하기':'한글 익히기'}</h1>${H_PART?'':'<p class="goal">자음과 모음의 소리를 듣고, 글자를 만들고, 바르게 써요.</p>'}</section>
  ${H_PART?'':`<nav class="chips" id="secs">${H_SECS.map(s=>`<button data-h="${s[0]}" aria-pressed="${s[0]===hSec}">${s[1]}</button>`).join('')}</nav>`}
  <section id="sec" class="sec"></section>`;
  document.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>{hSec=b.dataset.h;hTouched=true;Sound.stop();if(board){board.destroy();board=null;}hangul();});
  const el=$('#sec');
  if(hSec==='signs'){
    el.innerHTML=`<p class="muted">거리, 역, 가게에서 자주 보는 글자예요. 간판을 누르면 소리가 나와요.</p>
    <div class="sgrid">${H.signs.map((s,i)=>`<button class="plate" data-i="${i}"><span class="emo" aria-hidden="true">${s[1]}</span><b>${esc(s[0])}</b></button>`).join('')}</div>
    <h3>그림에 맞는 글자 고르기</h3><div class="pick sign-q"><p class="pick-st"></p><div class="sign-pic" aria-live="polite"></div><div class="opts grid2"></div><p class="q-fb"></p></div>`;
    el.querySelectorAll('.plate').forEach(b=>b.onclick=async()=>{const i=+b.dataset.i;Sound.stop();b.classList.add('on');await Sound.play('h_s'+pad(i+1),H.signs[i][0],'F');b.classList.remove('on');});
    let round=0,score=0,tried=false;const order=shuffle(H.signs.map((_,i)=>i)).slice(0,6);
    const box=el.querySelector('.sign-q');
    const next=()=>{
      if(round>=order.length){box.innerHTML=`<p class="big-score">${score} / ${order.length}</p><p>${score>=5?'간판을 잘 읽어요!':'간판을 다시 눌러 보고 한 번 더 해 볼까요?'}</p><button class="btn primary" data-again>다시 하기</button>`;box.querySelector('[data-again]').onclick=()=>hangul();return;}
      const ai=order[round++];tried=false;
      const opts=shuffle([ai,...shuffle(H.signs.map((_,i)=>i).filter(i=>i!==ai)).slice(0,3)]);
      box.querySelector('.pick-st').textContent=`${round}번 문제`;
      box.querySelector('.sign-pic').textContent=H.signs[ai][1];
      box.querySelector('.q-fb').textContent='';
      box.querySelector('.opts').innerHTML=opts.map(i=>`<button class="opt" data-i="${i}">${esc(H.signs[i][0])}</button>`).join('');
      box.querySelectorAll('.opts .opt').forEach(o=>o.onclick=()=>{const fb=box.querySelector('.q-fb');
        if(+o.dataset.i===ai){o.classList.add('right');if(!tried)score++;fb.textContent='정답이에요!';fb.className='q-fb good';box.querySelectorAll('.opts .opt').forEach(x=>x.disabled=true);Sound.play('h_s'+pad(ai+1),H.signs[ai][0],'F');setTimeout(next,1100);}
        else{tried=true;o.classList.add('wrong');o.disabled=true;fb.textContent='다시 골라 보세요.';fb.className='q-fb bad';}});
    };
    next();
  }
  if(hSec==='listen'){
    const grp=[['모음',[...H.vowels,['ㅐ','애'],['ㅔ','에']],'h_v'],['자음',H.consonants,'h_c'],['쌍자음',H.doubles,'h_d'],['받침',H.finals,'h_f']];
    el.innerHTML=`<p class="muted">글자를 누르면 소리가 나와요. 자음은 ㅏ와 같이 읽어요.</p>`+grp.map(([n,list,pre])=>`<h3>${n}</h3><div class="lgrid">${list.map((x,i)=>`<button class="lcard" data-id="${pre}${pad(i+1)}" data-t="${x[1]}"><b>${x[0]}</b><small>${x[1]}</small></button>`).join('')}</div>`).join('');
    el.querySelectorAll('.lcard').forEach(b=>b.onclick=async()=>{Sound.stop();b.classList.add('on');await Sound.play(b.dataset.id,b.dataset.t,'F');b.classList.remove('on');});
  }
  else if(hSec==='contrast'){
    el.innerHTML=`<p class="muted">소리를 듣고 어떤 글자인지 골라 보세요. 비슷한 소리를 구별하는 연습이에요.</p>`+H.contrasts.map((set,si)=>`<div class="cset" data-si="${si}"><div class="cset-top"><b>${set.join(', ')}</b><button class="btn primary sm" data-play>문제 듣기</button></div><div class="opts">${set.map(s=>`<button class="opt big" data-s="${s}" disabled>${s}</button>`).join('')}</div><p class="q-fb"></p></div>`).join('');
    el.querySelectorAll('.cset').forEach(c=>{
      const set=H.contrasts[+c.dataset.si];let ans=null;
      c.querySelector('[data-play]').onclick=async()=>{ if(!ans){ans=set[Math.floor(Math.random()*set.length)];c.querySelectorAll('.opt').forEach(o=>{o.disabled=false;o.className='opt big';});c.querySelector('.q-fb').textContent='';c.querySelector('[data-play]').textContent='다시 듣기';}
        Sound.stop();await Sound.play(HID[ans],ans,'F');};
      c.querySelectorAll('.opt').forEach(o=>o.onclick=()=>{const fb=c.querySelector('.q-fb');
        if(o.dataset.s===ans){o.classList.add('right');fb.textContent='정답이에요! "문제 듣기"로 다음 문제를 풀어요.';fb.className='q-fb good';c.querySelectorAll('.opt').forEach(x=>x.disabled=true);ans=null;c.querySelector('[data-play]').textContent='문제 듣기';}
        else{o.classList.add('wrong');o.disabled=true;fb.textContent='다시 들어 보세요.';fb.className='q-fb bad';}});
    });
  }
  else if(hSec==='pick'){
    const pool=[...H.vowels.map(x=>x[1]),...H.consonants.map(x=>x[1]).filter(t=>t!=='아')];
    let round=0,score=0,ans=null,tried=false;
    el.innerHTML=`<p class="muted">소리를 듣고 알맞은 글자를 골라요. 모두 10문제예요.</p><div class="pick"><p class="pick-st"></p><button class="btn primary" data-play>문제 듣기</button><div class="opts grid4"></div><p class="q-fb"></p></div>`;
    const next=()=>{
      if(round>=10){el.querySelector('.pick').innerHTML=`<p class="big-score">${score} / 10</p><p>${score>=8?'아주 잘했어요!':'한 번 더 해 볼까요?'}</p><button class="btn primary" data-again>다시 하기</button>`;el.querySelector('[data-again]').onclick=()=>{hangul();};return;}
      round++;tried=false;ans=pool[Math.floor(Math.random()*pool.length)];
      const opts=shuffle([ans,...shuffle(pool.filter(p=>p!==ans)).slice(0,3)]);
      el.querySelector('.pick-st').textContent=`${round}번 문제`;
      el.querySelector('.opts').innerHTML=opts.map(o=>`<button class="opt big" data-s="${o}">${o}</button>`).join('');
      el.querySelector('.q-fb').textContent='';
      el.querySelectorAll('.opts .opt').forEach(o=>o.onclick=()=>{const fb=el.querySelector('.q-fb');
        if(o.dataset.s===ans){o.classList.add('right');if(!tried)score++;fb.textContent='정답이에요!';fb.className='q-fb good';el.querySelectorAll('.opts .opt').forEach(x=>x.disabled=true);setTimeout(()=>{next();play();},900);}
        else{tried=true;o.classList.add('wrong');o.disabled=true;fb.textContent='다시 들어 보세요.';fb.className='q-fb bad';}});
    };
    const play=async()=>{Sound.stop();await Sound.play(HID[ans],ans,'F');};
    el.querySelector('[data-play]').onclick=play;
    next();
  }
  else if(hSec==='make'){
    const L='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'.split(''), V='ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'.split('');
    const CS=[...H.consonants.map(x=>x[0]),...H.doubles.map(x=>x[0])], VS=H.vowels.map(x=>x[0]);
    let c='ㄱ',v='ㅏ';
    el.innerHTML=`<p class="muted">자음과 모음을 하나씩 골라 글자를 만들어요.</p><div class="make"><div class="made" aria-live="polite"></div><button class="btn primary" data-say>소리 듣기</button></div>
      <h3>자음</h3><div class="opts grid7" data-c>${CS.map(x=>`<button class="opt" data-x="${x}">${x}</button>`).join('')}</div>
      <h3>모음</h3><div class="opts grid5" data-v>${VS.map(x=>`<button class="opt" data-x="${x}">${x}</button>`).join('')}</div>`;
    const syl=()=>String.fromCharCode(0xAC00+(L.indexOf(c)*21+V.indexOf(v))*28);
    const upd=()=>{el.querySelector('.made').innerHTML=`<span class="part">${c}</span>+<span class="part">${v}</span>=<b>${syl()}</b>`;
      el.querySelectorAll('[data-c] .opt').forEach(o=>o.setAttribute('aria-pressed',o.dataset.x===c));el.querySelectorAll('[data-v] .opt').forEach(o=>o.setAttribute('aria-pressed',o.dataset.x===v));};
    el.querySelectorAll('[data-c] .opt').forEach(o=>o.onclick=()=>{c=o.dataset.x;upd();Sound.stop();Sound.play(HID[syl()],syl(),'F');});
    el.querySelectorAll('[data-v] .opt').forEach(o=>o.onclick=()=>{v=o.dataset.x;upd();Sound.stop();Sound.play(HID[syl()],syl(),'F');});
    el.querySelector('[data-say]').onclick=()=>{Sound.stop();Sound.play(HID[syl()],syl(),'F');};
    upd();
  }
  else if(hSec==='write'){
    const say=ch=>{const v=H.vowels.find(x=>x[0]===ch), c=H.consonants.find(x=>x[0]===ch);const t=(v||c)[1];Sound.stop();Sound.play(HID[t],t,'F');};
    board=window.Stroke.Board(el,{start:'ㅏ',say});
  }
}

// ---------- 단원 ----------
const uSec={};
function unit(id){
  const u=UNITS.find(x=>x.id===id), idx=UNITS.indexOf(u), tab=TABS.find(t=>t.id===u.tab);
  const sec=uSec[id]||'words';
  const prev=UNITS[idx-1], next=UNITS[idx+1];
  $('#app').innerHTML=`<header class="bar"><a href="#" class="back">← 처음으로</a><span class="crumb">${tab.name}</span></header>
  <section class="unit-head"><p class="eyebrow">${idx+1}과 ${esc(u.place)}</p><h1>${esc(u.title)}</h1><p class="goal">${esc(u.goal)}</p></section>
  <nav class="chips" id="secs">${SECS.map(s=>`<button data-sec="${s[0]}" aria-pressed="${s[0]===sec}" class="${PROG[id]&&PROG[id][s[0]]?'done':''}">${s[1]}</button>`).join('')}</nav>
  <section id="sec" class="sec"></section>
  <nav class="pager">${prev?`<a href="#${prev.id}">← ${idx}과 ${esc(prev.title)}</a>`:'<span></span>'}${next?`<a href="#${next.id}">${idx+2}과 ${esc(next.title)} →</a>`:'<span></span>'}</nav>`;
  document.querySelectorAll('#secs [data-sec]').forEach(b=>b.onclick=()=>{uSec[id]=b.dataset.sec;Sound.stop();KB.close();unit(id);});
  const el=$('#sec');
  ({words:secWords,dialog:secDialog,grammar:secGrammar,listen:secListen,read:secRead,write:secWrite,culture:secCulture,test:secTest})[sec](el,u);
}
const wid=(u,i)=>u.id+'_w'+pad(i+1), did=(u,i)=>u.id+'_d'+pad(i+1);

function secWords(el,u){
  const heard=new Set();
  el.innerHTML=`<div class="row"><p class="muted">단어를 누르면 소리가 나와요. 모든 단어를 들어 보세요.</p><button class="btn primary sm" data-all>모두 듣기</button></div>
  <div class="wgrid">${u.words.map((w,i)=>`<button class="wcard" data-i="${i}"><span class="emo" aria-hidden="true">${w[1]}</span><span class="wt"><b>${esc(w[0])}</b>${(u.sit||[]).includes(w[0])?'<small class="sit">상황 어휘</small>':''}</span></button>`).join('')}</div>${(u.sit||[]).length?'<p class="muted note-sit">‘상황 어휘’는 1급보다 어렵지만 이 상황에서 꼭 필요한 말이에요.</p>':''}`;
  const one=async i=>{const c=el.querySelector(`[data-i="${i}"]`);c.classList.add('on');await Sound.play(wid(u,i),u.words[i][0],'M');c.classList.remove('on');c.classList.add('heard');heard.add(i);if(heard.size===u.words.length){mark(u.id,'words');seedWords(u);}};
  el.querySelectorAll('.wcard').forEach(c=>c.onclick=()=>{Sound.stop();one(+c.dataset.i);});
  el.querySelector('[data-all]').onclick=async()=>{Sound.stop();const my=token;for(let i=0;i<u.words.length;i++){if(token!==my)return;await one(i);await wait(350);}};
}
function dialogBox(el,u,showText){
  el.insertAdjacentHTML('beforeend',`<ol class="dlg">${u.dialog.map((d,i)=>`<li class="dl ${d[0]}" data-i="${i}"><span class="who">${esc(u.speakers[d[0]])}</span><button class="line">${showText?esc(d[1]):'<span class="hidden-line">● ● ●</span>'}</button></li>`).join('')}</ol>`);
  const lis=el.querySelectorAll('.dl');
  const one=async i=>{lis.forEach(l=>l.classList.toggle('on',+l.dataset.i===i));await Sound.play(did(u,i),u.dialog[i][1],u.dialog[i][0]);lis[i].classList.remove('on');};
  lis.forEach(l=>l.querySelector('.line').onclick=()=>{Sound.stop();one(+l.dataset.i);});
  return async()=>{Sound.stop();const my=token;for(let i=0;i<u.dialog.length;i++){if(token!==my)return false;await one(i);await wait(300);}return token===my;};
}
function secDialog(el,u){
  let show=false;
  const draw=shadow=>{
    el.innerHTML=`<p class="scene">${esc(u.place)}<br>나오는 사람: ${esc(u.speakers.M)}(남), ${esc(u.speakers.F)}(여)</p>
    <div class="row"><button class="btn primary" data-all>대화 듣기</button><button class="btn" data-text>${show?'글 숨기기':'글 보기'}</button><button class="btn" data-shadow>${shadow?'그만하기':'따라 하기'}</button></div>
    <p class="muted">${shadow?'한 문장을 듣고, 막대가 줄어드는 동안 소리 내어 따라 말해요.':show?'문장을 누르면 그 문장만 다시 들을 수 있어요.':'먼저 글을 보지 말고 들어 보세요. 그다음에 글을 보면서 다시 들어요.'}</p>`;
    const playAll=dialogBox(el,u,show);
    el.querySelector('[data-all]').onclick=async()=>{const ok=await playAll();if(ok)mark(u.id,'dialog');};
    el.querySelector('[data-text]').onclick=()=>{Sound.stop();show=!show;draw();};
    el.querySelector('[data-shadow]').onclick=()=>{Sound.stop();if(shadow){draw(false);return;}show=true;draw(true);shadowing();};
  };
  // 따라 하기: 한 문장 듣기 → 따라 말할 시간 (녹음, 채점 없음)
  const shadowing=async()=>{
    const my=token, lis=el.querySelectorAll('.dl');
    for(let i=0;i<u.dialog.length;i++){
      lis.forEach(l=>l.classList.toggle('on',+l.dataset.i===i));lis[i].scrollIntoView({block:'nearest',behavior:'smooth'});
      await Sound.play(did(u,i),u.dialog[i][1],u.dialog[i][0]);if(token!==my)return;
      const ms=Math.max(1800,u.dialog[i][1].replace(/\s/g,'').length*400);
      lis[i].insertAdjacentHTML('beforeend',`<div class="rep"><span>따라 말해 보세요</span><i style="animation-duration:${ms}ms"></i></div>`);
      await wait(ms);const r=lis[i].querySelector('.rep');if(r)r.remove();lis[i].classList.remove('on');if(token!==my)return;
    }
    mark(u.id,'dialog');toast('따라 하기를 마쳤어요!');draw(false);
  };
  draw(false);
}
function secGrammar(el,u){
  const items=[];u.grammar.forEach(g=>g.q.forEach(x=>items.push(x)));
  el.innerHTML=u.grammar.map(g=>`<article class="gcard"><h3>${esc(g.t)}</h3><p>${esc(g.d)}</p><ul class="ex">${g.ex.map(e=>`<li>${esc(e)}</li>`).join('')}</ul></article>`).join('')+`<h3 class="qh">확인 문제</h3><p class="muted">빈칸에 알맞은 것을 고르세요.</p><div class="qs"></div>`;
  mcq(el.querySelector('.qs'),items.map(x=>({o:x.o,a:x.a,s:x.s})),it=>esc(it.s).replace('___','<span class="blank">　</span>'),()=>mark(u.id,'grammar'),(n,ok)=>{if(!ok)addReview({t:'g',u:u.id,i:n});});
}
function secListen(el,u){
  el.innerHTML=`<p class="muted">대화를 듣고 질문에 알맞은 답을 고르세요. 여러 번 들어도 괜찮아요.</p><div class="row"><button class="btn primary" data-all>대화 듣기</button></div><div class="dlg-hidden"></div><div class="qs"></div>`;
  const hidden=el.querySelector('.dlg-hidden');
  const playAll=dialogBox(hidden,u,false);
  el.querySelector('[data-all]').onclick=()=>playAll();
  mcq(el.querySelector('.qs'),u.listen,it=>esc(it.q),()=>mark(u.id,'listen'),(n,ok)=>{if(!ok)addReview({t:'l',u:u.id,i:n});});
}
function readHTML(r){
  if(r.type==='menu') return `<div class="rd menu"><h4>${esc(r.title)}</h4><ul>${r.items.map(x=>`<li><span>${esc(x[0])}</span><span class="lead-dots"></span><b>${esc(x[1])}</b></li>`).join('')}</ul>${r.note?`<p class="note">${esc(r.note)}</p>`:''}</div>`;
  if(r.type==='sms') return `<div class="rd sms"><p class="from">${esc(r.from)}</p><div class="bubble">${r.lines.map(esc).join('<br>')}</div></div>`;
  if(r.type==='sign') return `<div class="rd sign"><h4>${esc(r.title)}</h4>${r.items.map(x=>`<p>${esc(x)}</p>`).join('')}</div>`;
  if(r.type==='kv') return `<div class="rd kv"><h4>${esc(r.title)}</h4><dl>${r.items.map(x=>`<dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd>`).join('')}</dl></div>`;
  if(r.type==='weather') return `<div class="rd weather"><h4>${esc(r.title)}</h4>${r.items.map(x=>`<div class="wrow"><b>${esc(x[0])}</b><span class="emo" aria-hidden="true">${x[1]}</span><span class="tmp">${esc(x[2])}</span><span>${esc(x[3])}</span></div>`).join('')}</div>`;
  if(r.type==='announce') return `<div class="rd announce"><h4>${esc(r.title)}</h4>${r.lines.map(x=>`<p>${esc(x)}</p>`).join('')}</div>`;
  return `<div class="rd ${r.type==='card'?'card':'text'}"><h4>${esc(r.title)}</h4>${r.lines.map(x=>`<p>${esc(x)}</p>`).join('')}</div>`;
}
function secCulture(el,u){
  const c=(window.CULTURE||{})[u.id];
  if(!c){el.innerHTML='<p class="muted">이 단원의 문화 설명은 준비 중이에요.</p>';return;}
  el.innerHTML=`<article class="culture"><span class="emo" aria-hidden="true">${c.img}</span><h3>${esc(c.t)}</h3>${c.lines.map(l=>`<p>${esc(l)}</p>`).join('')}</article><div class="row"><span></span><button class="btn primary" data-read>다 읽었어요</button></div>`;
  el.querySelector('[data-read]').onclick=()=>mark(u.id,'culture');
}
function secRead(el,u){
  el.innerHTML=`<p class="muted">글을 읽고 질문에 답하세요.</p>${readHTML(u.read)}<div class="qs"></div>`;
  mcq(el.querySelector('.qs'),u.read.q,it=>esc(it.q),()=>mark(u.id,'read'),(n,ok)=>{if(!ok)addReview({t:'r',u:u.id,i:n});});
}
function secWrite(el,u){
  const W=u.write, hasMy=!!MW[u.id], total=W.order.length+W.dict.length+(hasMy?1:0), ok=new Set();
  const pool=[...new Set(UNITS.flatMap(x=>x.words.map(w=>w[0])).join('').replace(/[^\uAC00-\uD7A3]/g,'').split(''))];
  el.innerHTML=`<h3>문장 만들기</h3><p class="muted">낱말을 차례대로 눌러 문장을 만드세요. 필요 없는 낱말이 하나 있어요.</p><div class="ord"></div>
  <h3>듣고 쓰기</h3><p class="muted">단어를 듣고 글자를 차례대로 눌러 쓰세요.</p><div class="dic"></div>
  ${hasMy?`<h3>내 이야기 쓰기: ${esc(MW[u.id].t)}</h3><p class="muted">질문에 내 이야기로 답해요. 다 쓰면 나만의 글이 만들어져요.</p><div class="my"></div>`:''}`;
  const done=key=>{ok.add(key);if(ok.size===total)mark(u.id,'write');};
  function tiles(host,key,answer,choices,onPlay){
    let picked=[];
    host.insertAdjacentHTML('beforeend',`<div class="tq" data-k="${key}">${onPlay?'<button class="btn sm" data-p>듣기</button>':''}<div class="ans" aria-label="만든 답"></div><div class="tiles">${choices.map((c,i)=>`<button class="tile" data-i="${i}">${esc(c)}</button>`).join('')}</div><div class="row"><button class="btn sm" data-reset>지우기</button><button class="btn primary sm" data-check>확인</button></div><p class="q-fb"></p></div>`);
    const q=host.querySelector(`[data-k="${key}"]`), ans=q.querySelector('.ans'), fb=q.querySelector('.q-fb');
    const draw=()=>{ans.innerHTML=picked.length?picked.map((i,n)=>`<button class="tile in" data-n="${n}">${esc(choices[i])}</button>`).join(''):'<span class="ph">여기에 답이 만들어져요</span>';
      q.querySelectorAll('.tiles .tile').forEach(t=>t.disabled=picked.includes(+t.dataset.i)||q.classList.contains('solved'));
      ans.querySelectorAll('.tile').forEach(t=>t.onclick=()=>{if(q.classList.contains('solved'))return;picked.splice(+t.dataset.n,1);draw();});};
    q.querySelectorAll('.tiles .tile').forEach(t=>t.onclick=()=>{picked.push(+t.dataset.i);fb.textContent='';draw();});
    q.querySelector('[data-reset]').onclick=()=>{if(q.classList.contains('solved'))return;picked=[];fb.textContent='';draw();};
    q.querySelector('[data-check]').onclick=()=>{
      const sep=onPlay?'':' ', got=picked.map(i=>choices[i]).join(sep);
      if(got===answer){fb.textContent='정답이에요!';fb.className='q-fb good';q.classList.add('solved');draw();done(key);}
      else{fb.textContent=picked.length?'다시 해 보세요.':'낱말을 눌러 답을 만드세요.';fb.className='q-fb bad';if(picked.length)addReview({t:key[0],u:u.id,i:+key.slice(1)});}
    };
    if(onPlay)q.querySelector('[data-p]').onclick=onPlay;
    draw();
  }
  W.order.forEach((s,n)=>{
    const other=W.order.filter((_,k)=>k!==n).flat().filter(x=>!s.includes(x));
    const extra=other.length?other[Math.floor(Math.random()*other.length)]:'은';
    tiles(el.querySelector('.ord'),'o'+n,s.join(' '),shuffle([...s,extra]));
  });
  W.dict.forEach((w,n)=>{
    const syl=w.split(''), extra=shuffle(pool.filter(p=>!syl.includes(p))).slice(0,3);
    const wi=u.words.findIndex(x=>x[0]===w);
    tiles(el.querySelector('.dic'),'d'+n,w,shuffle([...syl,...extra]),()=>{Sound.stop();Sound.play(wi>=0?wid(u,wi):null,w,'M');});
  });
  if(hasMy)myWrite(el.querySelector('.my'),u,()=>done('m'));
}

// ---------- 내 이야기 쓰기: 직접 써서 나만의 글 만들기 ----------
const MW=window.MYWRITE||{}, KB=window.KB;
let KBAPP=true;try{KBAPP=localStorage.getItem('kfs-kb')!=='device';}catch(e){}
let MY={};try{MY=JSON.parse(localStorage.getItem('kfs-my')||'{}')||{};}catch(e){MY={};}
const saveMy=()=>{try{localStorage.setItem('kfs-my',JSON.stringify(MY));}catch(e){}};
const endDot=t=>{t=String(t||'').trim();return !t||/[.?!]$/.test(t)?t:t+'.';};
const myText=(m,ans)=>[m.head,...m.items.map((it,i)=>endDot(it.pre+(ans[i]||''))),m.tail].filter(Boolean).join(' ');
function myWrite(host,u,onDone){
  const m=MW[u.id], rec=MY[u.id]=MY[u.id]||{a:[],tries:0,errs:[]}, passed=new Set(), fields=[];
  host.innerHTML=`<div class="mw-model"><b>예시 글</b><p>${esc(myText(m,m.items.map(x=>x.ex)))}</p></div>
  <div class="kbmode" role="group" aria-label="자판 고르기"><span>자판</span><button data-m="app" aria-pressed="${KBAPP}">앱 한글 자판</button><button data-m="device" aria-pressed="${!KBAPP}">내 휴대폰 자판</button></div>
  ${m.items.map((it,i)=>`<div class="q mw" data-i="${i}"><p class="q-text"><span class="q-no">${i+1}</span>${esc(it.q)}</p>
    <div class="mw-line">${it.pre?`<span class="mw-pre">${esc(it.pre.trim())}</span>`:''}<div class="mw-f"></div></div>
    <div class="row"><button class="linkbtn" data-ex>예시 보기</button><button class="btn primary sm" data-check>확인</button></div><p class="q-fb" aria-live="polite"></p></div>`).join('')}
  <div class="mw-out" hidden></div>`;
  const out=host.querySelector('.mw-out');
  const finish=quiet=>{
    if(passed.size<m.items.length){out.hidden=true;return;}
    rec.a=fields.map(f=>f.value().trim());rec.d=Date.now();saveMy();
    const text=myText(m,rec.a);
    out.hidden=false;
    out.innerHTML=`<p class="eyebrow">내가 쓴 글</p><p class="mw-text">${esc(text)}</p><div class="row"><button class="btn" data-say>소리 듣기</button><button class="btn primary" data-big>크게 보기</button></div>`;
    out.querySelector('[data-say]').onclick=()=>{Sound.stop();Sound.play(null,text,'F');};
    out.querySelector('[data-big]').onclick=()=>bigText(text);
    if(!quiet)out.scrollIntoView({block:'nearest',behavior:'smooth'});
    onDone();
  };
  m.items.forEach((it,i)=>{
    const q=host.querySelector(`.mw[data-i="${i}"]`), fb=q.querySelector('.q-fb');
    const f=KB.Field(q.querySelector('.mw-f'),{value:rec.a[i]||'',useApp:KBAPP,onChange:()=>{if(passed.has(i)){passed.delete(i);q.classList.remove('solved');out.hidden=true;}fb.textContent='';}});
    fields.push(f);
    const test=()=>KB.check(it.pre+f.value(),it.r);
    q.querySelector('[data-ex]').onclick=()=>{fb.className='q-fb ex';fb.textContent='예시: '+it.pre+it.ex;};
    q.querySelector('[data-check]').onclick=()=>{
      KB.close();rec.tries++;
      const r=test();
      if(r.ok){passed.add(i);q.classList.add('solved');fb.className='q-fb good';
        fb.textContent='잘 썼어요!'+(f.value().trim()===it.ex?' 예시와 같아요. 내 이야기로 바꿔 써 보면 더 좋아요.':'');saveMy();finish();}
      else{fb.className='q-fb bad';fb.textContent=r.msg;rec.errs.push(r.rule||'etc');if(rec.errs.length>30)rec.errs.shift();saveMy();}
    };
    if(rec.a[i]&&test().ok){passed.add(i);q.classList.add('solved');}
  });
  host.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{
    KBAPP=b.dataset.m==='app';try{localStorage.setItem('kfs-kb',KBAPP?'app':'device');}catch(e){}
    host.querySelectorAll('[data-m]').forEach(x=>x.setAttribute('aria-pressed',(x.dataset.m==='app')===KBAPP));
    fields.forEach(f=>f.setMode(KBAPP));
  });
  finish(true);
}
function bigText(text){
  const ov=document.createElement('div');ov.className='overlay';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','내가 쓴 글');
  ov.innerHTML=`<div class="ov-in"><button class="ov-close" data-close>닫기 ✕</button><p class="ov-text long">${esc(text)}</p><div class="ov-btns one"><button class="btn primary" data-say>소리 듣기</button></div></div>`;
  document.body.appendChild(ov);
  const key=e=>{if(e.key==='Escape')close();};
  const close=()=>{Sound.stop();ov.remove();document.removeEventListener('keydown',key);};
  document.addEventListener('keydown',key);
  ov.querySelector('[data-close]').onclick=close;
  ov.querySelector('[data-say]').onclick=()=>{Sound.stop();Sound.play(null,text,'F');};
  ov.querySelector('[data-say]').focus();
}

// ---------- 복습 저장소: 간격 반복 (틀리면 처음부터, 맞히면 1일 → 3일 → 7일 뒤) ----------
const DAY=864e5, IV=[1,3,7];
let REV={};try{REV=JSON.parse(localStorage.getItem('kfs-review')||'{}')||{};}catch(e){REV={};}
const saveRev=()=>{try{localStorage.setItem('kfs-review',JSON.stringify(REV));}catch(e){}};
const rkey=r=>r.t+'|'+r.u+'|'+r.i;
function addReview(ref,days){const k=rkey(ref),due=Date.now()+(days||0)*DAY;if(REV[k]){REV[k].box=0;REV[k].due=Math.min(REV[k].due,due);}else REV[k]={ref,box:0,due};saveRev();}
function seedWords(u){let add=false;u.words.forEach((w,i)=>{const ref={t:'w',u:u.id,i},k=rkey(ref);if(!REV[k]){REV[k]={ref,box:0,due:Date.now()+DAY};add=true;}});if(add)saveRev();}
const dueKeys=()=>Object.keys(REV).filter(k=>REV[k].due<=Date.now());
function grade(k,ok){const v=REV[k];if(!v)return;if(ok){v.box++;if(v.box>IV.length)delete REV[k];else v.due=Date.now()+IV[v.box-1]*DAY;}else{v.box=0;v.due=Date.now()+DAY;}}
function nextDueText(){const ds=Object.values(REV).map(v=>v.due);if(!ds.length)return '';const d=Math.ceil((Math.min(...ds)-Date.now())/DAY);const w=d<=0?'지금':d===1?'내일':d+'일 뒤';const c=w.charCodeAt(w.length-1);return w+((c>=0xAC00&&c<=0xD7A3&&(c-0xAC00)%28)?'이에요':'예요');}

// ---------- 문제 만들기 (복습과 평가가 같이 씀) ----------
const POOL=[...new Set(UNITS.flatMap(x=>x.words.map(w=>w[0])).join('').replace(/[^가-힣]/g,'').split(''))];
const playDialog=async u=>{Sound.stop();const my=token;for(let i=0;i<u.dialog.length;i++){if(token!==my)return;await Sound.play(did(u,i),u.dialog[i][1],u.dialog[i][0]);await wait(300);}};
function qOf(ref){
  if(ref.t==='v'||ref.t==='vp'){
    const c=VOCAB.find(x=>x.id===ref.u);if(!c)return null;const w=c.words[ref.i];if(!w)return null;
    const others=c.words.filter((x,k)=>k!==ref.i&&x[1]!==w[1]).map(x=>x[0]);
    const o=shuffle([w[0],...shuffle(others).slice(0,3)]), label='단어장 '+c.name;
    if(ref.t==='v')return {kind:'mcq',skill:'듣기',label,prompt:'듣고 알맞은 단어를 고르세요.',o,a:o.indexOf(w[0]),play:()=>Sound.play(vid(c,ref.i),w[0],'F'),playLabel:'단어 듣기',autoplay:true};
    return {kind:'mcq',skill:'읽기',label,context:`<div class="qpic">${pic(w[1])}${w[2]?`<small>${esc(w[2])}</small>`:''}</div>`,prompt:'그림에 맞는 단어를 고르세요.',o,a:o.indexOf(w[0])};
  }
  const u=UNITS.find(x=>x.id===ref.u);if(!u)return null;
  const i=ref.i, label=(UNITS.indexOf(u)+1)+'과 '+u.title;
  if(ref.t==='g'){const items=[];u.grammar.forEach(g=>g.q.forEach(x=>items.push(x)));const x=items[i];if(!x)return null;
    return {kind:'mcq',skill:'문법',label,prompt:esc(x.s).replace('___','<span class="blank">　</span>'),o:x.o,a:x.a};}
  if(ref.t==='l'){const x=u.listen[i];if(!x)return null;return {kind:'mcq',skill:'듣기',label,prompt:esc(x.q),o:x.o,a:x.a,play:()=>playDialog(u),playLabel:'대화 듣기'};}
  if(ref.t==='r'){const x=u.read.q[i];if(!x)return null;return {kind:'mcq',skill:'읽기',label,context:readHTML(u.read),prompt:esc(x.q),o:x.o,a:x.a};}
  if(ref.t==='w'){const w=u.words[i];if(!w)return null;const o=shuffle([w[0],...shuffle(u.words.filter((_,k)=>k!==i)).slice(0,3).map(x=>x[0])]);
    return {kind:'mcq',skill:'듣기',label,prompt:'듣고 알맞은 단어를 고르세요.',o,a:o.indexOf(w[0]),play:()=>Sound.play(wid(u,i),w[0],'M'),playLabel:'단어 듣기',autoplay:true};}
  if(ref.t==='o'){const s=u.write.order[i];if(!s)return null;const other=u.write.order.filter((_,k)=>k!==i).flat().filter(x=>!s.includes(x));
    return {kind:'tiles',skill:'쓰기',label,prompt:'낱말을 차례대로 눌러 문장을 만드세요.',answer:s.join(' '),choices:shuffle([...s,other.length?other[Math.floor(Math.random()*other.length)]:'은']),sep:' '};}
  if(ref.t==='d'||ref.t==='dw'){const w=ref.t==='d'?u.write.dict[i]:(u.words[i]||[])[0];if(!w)return null;const wi=u.words.findIndex(x=>x[0]===w),syl=w.split('');
    return {kind:'tiles',skill:'쓰기',label,prompt:'단어를 듣고 글자를 차례대로 눌러 쓰세요.',answer:w,choices:shuffle([...syl,...shuffle(POOL.filter(p=>!syl.includes(p))).slice(0,3)]),sep:'',play:()=>Sound.play(wi>=0?wid(u,wi):null,w,'M'),playLabel:'단어 듣기',autoplay:true};}
  return null;
}

// ---------- 한 문제씩 푸는 진행기: 첫 답만 점수에 들어가요 ----------
function runner(el,qs,onFinish){
  let n=0;const res=[];
  const show=()=>{
    if(n>=qs.length){onFinish(res);return;}
    const q=qs[n];let answered=false;
    el.innerHTML=`<div class="run-top"><b class="run-n">${n+1} / ${qs.length}</b><span class="run-l">${esc(q.skill)} (${esc(q.label)})</span></div>
    <div class="run-bar" aria-hidden="true"><span style="width:${(n/qs.length*100).toFixed(0)}%"></span></div>
    <div class="q run">${q.context||''}${q.play?`<button class="btn" data-play>${q.playLabel}</button>`:''}<p class="q-text">${q.prompt}</p>
    ${q.kind==='mcq'?`<div class="opts col">${q.o.map((o,k)=>`<button class="opt" data-k="${k}">${esc(o)}</button>`).join('')}</div>`
      :`<div class="ans"></div><div class="tiles">${q.choices.map((c,i)=>`<button class="tile" data-i="${i}">${esc(c)}</button>`).join('')}</div><div class="row"><button class="btn sm" data-reset>지우기</button><button class="btn primary sm" data-check>확인</button></div>`}
    <p class="q-fb" aria-live="polite"></p></div>
    <div class="row"><span></span><button class="btn primary" data-next hidden>${n+1<qs.length?'다음 문제':'결과 보기'}</button></div>`;
    const fb=el.querySelector('.q-fb'), nextB=el.querySelector('[data-next]');
    const finish=(ok,ans)=>{answered=true;res.push({q,ok});fb.textContent=ok?'정답이에요!':'틀렸어요. 정답: '+ans;fb.className='q-fb '+(ok?'good':'bad');nextB.hidden=false;};
    if(q.play){el.querySelector('[data-play]').onclick=()=>{Sound.stop();q.play();};if(q.autoplay)setTimeout(()=>{Sound.stop();q.play();},300);}
    if(q.kind==='mcq'){
      el.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{if(answered)return;const k=+b.dataset.k;
        el.querySelectorAll('.opt').forEach(x=>x.disabled=true);el.querySelector(`.opt[data-k="${q.a}"]`).classList.add('right');if(k!==q.a)b.classList.add('wrong');finish(k===q.a,q.o[q.a]);});
    } else {
      let picked=[];const ans=el.querySelector('.ans');
      const draw=()=>{ans.innerHTML=picked.length?picked.map((i,m)=>`<button class="tile in" data-m="${m}">${esc(q.choices[i])}</button>`).join(''):'<span class="ph">여기에 답이 만들어져요</span>';
        el.querySelectorAll('.tiles .tile').forEach(t=>t.disabled=answered||picked.includes(+t.dataset.i));
        ans.querySelectorAll('.tile').forEach(t=>t.onclick=()=>{if(answered)return;picked.splice(+t.dataset.m,1);draw();});};
      el.querySelectorAll('.tiles .tile').forEach(t=>t.onclick=()=>{if(answered)return;picked.push(+t.dataset.i);fb.textContent='';draw();});
      el.querySelector('[data-reset]').onclick=()=>{if(answered)return;picked=[];draw();};
      el.querySelector('[data-check]').onclick=()=>{if(answered)return;
        if(!picked.length){fb.textContent='낱말을 눌러 답을 만드세요.';fb.className='q-fb bad';return;}
        const ok=picked.map(i=>q.choices[i]).join(q.sep)===q.answer;
        el.querySelector('[data-check]').disabled=true;el.querySelector('[data-reset]').disabled=true;ans.classList.add(ok?'good':'bad');finish(ok,q.answer);draw();};
      draw();
    }
    nextB.onclick=()=>{Sound.stop();n++;show();el.scrollIntoView({block:'start'});};
  };
  show();
}

// ---------- 복습 화면 ----------
function review(){
  Object.keys(REV).forEach(k=>{if(!qOf(REV[k].ref))delete REV[k];});saveRev();
  const keys=shuffle(dueKeys()).slice(0,15), total=Object.keys(REV).length;
  $('#app').innerHTML=`<header class="bar"><a href="#" class="back">← 처음으로</a></header>
  <section class="unit-head"><p class="eyebrow">오늘의 복습</p><h1>복습</h1><p class="goal">틀린 문제와 배운 단어를 알맞은 때에 다시 풀어요.</p></section>
  <section id="sec" class="sec"></section>`;
  const el=$('#sec');
  if(!keys.length){
    el.innerHTML=`<div class="empty-box"><p class="big-score">0</p><p>지금 복습할 문제가 없어요.</p><p class="muted">${total?`복습 목록에 ${total}개가 있어요. 다음 복습은 ${nextDueText()}.`:'단원을 공부하면서 틀린 문제와 배운 단어가 여기에 모여요.'}</p><a class="btn primary" href="#">처음으로</a></div>`;
    return;
  }
  el.innerHTML=`<article class="gcard"><h3>복습 ${keys.length}개</h3><p>한 문제씩 풀어요. 처음 고른 답만 점수에 들어가요.</p><ul class="ex"><li>맞히면 1일, 3일, 7일 뒤에 다시 나와요. 세 번 맞히면 다 외운 거예요.</li><li>틀리면 내일 다시 나와요.</li></ul></article><div class="row"><span></span><button class="btn primary" data-go>복습 시작</button></div>`;
  el.querySelector('[data-go]').onclick=()=>{
    const qs=keys.map(k=>{const q=qOf(REV[k].ref);q.key=k;return q;});
    runner(el,qs,res=>{
      res.forEach(r=>grade(r.q.key,r.ok));saveRev();
      const ok=res.filter(r=>r.ok).length, left=dueKeys().length;
      el.innerHTML=`<div class="empty-box"><p class="big-score">${ok} / ${res.length}</p><p>${ok===res.length?'모두 맞혔어요!':'틀린 문제는 내일 다시 나와요.'}</p>
      <p class="muted">복습 목록: ${Object.keys(REV).length}개${left?`, 지금 더 할 수 있는 복습 ${left}개`:''}</p>
      <div class="row">${left?'<button class="btn primary" data-more>계속 복습하기</button>':''}<a class="btn" href="#">처음으로</a></div></div>`;
      const more=el.querySelector('[data-more]');if(more)more.onclick=()=>review();
    });
  };
}

// ---------- 단원 평가 ----------
const STD={
  '듣기':'기초 어휘와 기본적인 구조의 문장을 듣고 이해할 수 있다.',
  '읽기':'짧은 생활문이나 간단한 안내 표지, 간판 등을 읽을 수 있다.',
  '쓰기':'자음과 모음의 결합을 통해 글자를 구성할 수 있고, 맞춤법에 맞는 문장을 쓸 수 있다.'
};
const PASS=5;
function buildTest(u){
  const id=u.id, rnd=n=>Math.floor(Math.random()*n);
  const gN=u.grammar.reduce((a,g)=>a+g.q.length,0);
  const dw=u.words.map((w,i)=>[w[0],i]).filter(([w])=>/^[가-힣]{2,4}$/.test(w)&&!u.write.dict.includes(w));
  const refs=[
    {t:'w',u:id,i:rnd(u.words.length)},
    {t:'l',u:id,i:rnd(u.listen.length)},
    {t:'r',u:id,i:rnd(u.read.q.length)},
    ...shuffle([...Array(gN).keys()]).slice(0,2).map(i=>({t:'g',u:id,i})),
    {t:'o',u:id,i:rnd(u.write.order.length)},
    dw.length?{t:'dw',u:id,i:dw[rnd(dw.length)][1]}:{t:'d',u:id,i:0}
  ];
  return refs.map(r=>{const q=qOf(r);q.ref=r;return q;}).filter(Boolean);
}
function secTest(el,u){
  const best=PROG[u.id]&&PROG[u.id].testBest;
  el.innerHTML=`<article class="gcard"><h3>단원 평가</h3><p>듣기, 읽기, 문법, 쓰기 문제를 섞어서 7문제를 풀어요. 한 문제에 한 번만 답할 수 있어요.</p>
  <ul class="ex"><li>${PASS}문제 이상 맞히면 통과예요.</li><li>틀린 문제는 복습 목록에 들어가요.</li><li>문제는 할 때마다 조금씩 바뀌어요.</li></ul>
  ${best!=null?`<p class="muted">지금까지 최고 점수: ${best} / 7</p>`:''}</article><div class="row"><span></span><button class="btn primary" data-go>평가 시작</button></div>`;
  el.querySelector('[data-go]').onclick=()=>{
    const qs=buildTest(u);
    runner(el,qs,res=>{
      const ok=res.filter(r=>r.ok).length, pass=ok>=PASS;
      res.filter(r=>!r.ok).forEach(r=>addReview(r.q.ref));
      PROG[u.id]=PROG[u.id]||{};PROG[u.id].testBest=Math.max(PROG[u.id].testBest||0,ok);
      PROG[u.id].tests=(PROG[u.id].tests||[]).concat([{d:Date.now(),s:ok,n:res.length,w:res.filter(r=>!r.ok).map(r=>r.q.skill)}]).slice(-10);try{localStorage.setItem('kfs-progress',JSON.stringify(PROG));}catch(e){}
      if(pass)mark(u.id,'test');
      const skills=['듣기','읽기','문법','쓰기'].map(s=>{const rs=res.filter(r=>r.q.skill===s);return {s,ok:rs.filter(r=>r.ok).length,n:rs.length};}).filter(x=>x.n);
      const wrong=res.filter(r=>!r.ok).length;
      el.innerHTML=`<div class="empty-box result ${pass?'pass':'fail'}"><p class="big-score">${ok} / ${res.length}</p><p class="verdict">${pass?'통과했어요!':'조금 더 연습해요.'}</p>
      <p class="muted">${pass?'다음 단원으로 가도 좋아요.':`${PASS}문제 이상 맞히면 통과예요. 틀린 문제를 복습하고 다시 해 보세요.`}</p></div>
      <h3>영역별 결과</h3><ul class="skills">${skills.map(x=>`<li class="${x.ok===x.n?'good':'bad'}"><div class="sk-top"><b>${x.s}</b><span>${x.ok} / ${x.n}</span></div>${STD[x.s]?`<p class="std">1급 성취기준: ${esc(STD[x.s])}</p>`:''}</li>`).join('')}</ul>
      <p class="muted src">성취기준 출처: 문화체육관광부 고시 「한국어 표준 교육과정」(2020)</p>
      ${wrong?`<p class="tip">틀린 문제 ${wrong}개를 복습 목록에 넣었어요.</p>`:''}
      <div class="row">${wrong?'<a class="btn" href="#review">복습하러 가기</a>':'<span></span>'}<button class="btn primary" data-again>다시 평가하기</button></div>`;
      el.querySelector('[data-again]').onclick=()=>secTest(el,u);
    });
  };
}

// ---------- 그림 표시: 이모지, 숫자, 색깔 ----------
const VOCAB=window.VOCAB||[], CARDS=window.CARDS||[];
const vid=(c,i)=>'v_'+c.id+'_'+pad(i+1);
function pic(img){
  if(/^#/.test(img))return `<span class="swatch" style="background:${img}" aria-hidden="true"></span>`;
  if(/^[0-9,]+$/.test(img))return `<span class="numpic" aria-hidden="true">${esc(img)}</span>`;
  return `<span class="emo" aria-hidden="true">${img}</span>`;
}

// ---------- 단어장 ----------
function words(){
  $('#app').innerHTML=`<section class="unit-head"><p class="eyebrow">단어장</p><h1>기초 단어</h1><p class="goal">주제를 골라 단어를 듣고, 그림을 보며 익혀요. 퀴즈에서 틀린 단어는 복습에 들어가요.</p></section>
  <div class="cgrid">${VOCAB.map(c=>`<a class="ccard" href="#words-${c.id}">${pic(c.img)}<b>${esc(c.name)}</b><small>단어 ${c.words.length}개</small></a>`).join('')}</div>`;
}
function wordCat(id){
  const c=VOCAB.find(x=>x.id===id);if(!c){words();return;}
  $('#app').innerHTML=`<header class="bar"><a href="#words" class="back">← 단어장</a></header>
  <section class="unit-head"><p class="eyebrow">단어장</p><h1>${esc(c.name)}</h1>${c.note?`<p class="goal">${esc(c.note)}</p>`:''}</section>
  <div class="row" id="vtools"><button class="btn" data-all>모두 듣기</button><button class="btn primary" data-quiz>단어 퀴즈</button></div>
  <div class="wgrid vgrid">${c.words.map((w,i)=>`<button class="wcard vcard" data-i="${i}">${pic(w[1])}<span class="vt"><b>${esc(w[0])}</b>${w[2]?`<small>${esc(w[2])}</small>`:''}</span></button>`).join('')}</div>
  <section id="sec" class="sec"></section>`;
  const one=async i=>{const b=document.querySelector(`.vcard[data-i="${i}"]`);b.classList.add('on');await Sound.play(vid(c,i),c.words[i][0],'F');b.classList.remove('on');b.classList.add('heard');};
  document.querySelectorAll('.vcard').forEach(b=>b.onclick=()=>{Sound.stop();one(+b.dataset.i);});
  document.querySelector('[data-all]').onclick=async()=>{Sound.stop();const my=token;for(let i=0;i<c.words.length;i++){if(token!==my)return;await one(i);await wait(300);}};
  document.querySelector('[data-quiz]').onclick=()=>{
    Sound.stop();
    const el=$('#sec');
    document.querySelector('.vgrid').hidden=true;$('#vtools').hidden=true;
    const idx=shuffle(c.words.map((_,i)=>i)).slice(0,Math.min(8,c.words.length));
    const qs=idx.map((i,k)=>{const ref={t:k%2?'v':'vp',u:c.id,i};const q=qOf(ref);q.ref=ref;return q;});
    runner(el,qs,res=>{
      const ok=res.filter(r=>r.ok).length;res.filter(r=>!r.ok).forEach(r=>addReview(r.q.ref));
      el.innerHTML=`<div class="empty-box"><p class="big-score">${ok} / ${res.length}</p><p>${ok===res.length?'모두 맞혔어요!':'틀린 단어는 복습 목록에 넣었어요.'}</p>
      <div class="row"><button class="btn" data-back>단어 다시 보기</button><button class="btn primary" data-again>다시 풀기</button></div></div>`;
      el.querySelector('[data-back]').onclick=()=>wordCat(id);
      el.querySelector('[data-again]').onclick=()=>{wordCat(id);document.querySelector('[data-quiz]').click();};
      renderNav(location.hash.slice(1));
    });
  };
}

// ---------- 보여주기 카드 ----------
function cards(){
  $('#app').innerHTML=`<section class="unit-head"><p class="eyebrow">보여주기 카드</p><h1>보여주기 카드</h1><p class="goal">하고 싶은 말을 눌러 화면을 크게 보여 주세요. 소리로 들려줄 수도 있어요.</p></section>
  ${CARDS.map(g=>`<section class="tab-sec"><h2 class="sc-h">${pic(g.img)}<span>${esc(g.name)}</span></h2>${g.note?`<p class="muted">${esc(g.note)}</p>`:''}
  <div class="sclist">${g.items.map((x,i)=>`<button class="scard" data-g="${g.id}" data-i="${i}"><span class="emo" aria-hidden="true">${x[1]}</span><span class="sct"><b>${esc(x[0])}</b><small lang="en">${esc(x[2])}</small></span></button>`).join('')}</div></section>`).join('')}`;
  document.querySelectorAll('.scard').forEach(b=>b.onclick=()=>showCard(b.dataset.g,+b.dataset.i));
}
function showCard(gid,i){
  const g=CARDS.find(x=>x.id===gid), x=g.items[i], id='c_'+g.id+'_'+pad(i+1), spk=g.id==='staff'?'M':'F';
  const ov=document.createElement('div');ov.className='overlay';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label',x[0]);
  ov.innerHTML=`<div class="ov-in"><button class="ov-close" data-close>닫기 ✕</button>
    <span class="ov-emo" aria-hidden="true">${x[1]}</span><p class="ov-text">${esc(x[0])}</p><p class="ov-en" lang="en">${esc(x[2])}</p>
    <div class="ov-btns"><button class="btn" data-prev${i?'':' disabled'}>이전</button><button class="btn primary" data-say>소리 듣기</button><button class="btn" data-next${i<g.items.length-1?'':' disabled'}>다음</button></div></div>`;
  document.body.appendChild(ov);
  const key=e=>{if(e.key==='Escape')close();};
  const close=()=>{Sound.stop();ov.remove();document.removeEventListener('keydown',key);};
  document.addEventListener('keydown',key);
  ov.querySelector('[data-close]').onclick=close;
  ov.querySelector('[data-say]').onclick=()=>{Sound.stop();Sound.play(id,x[0],spk);};
  ov.querySelector('[data-prev]').onclick=()=>{close();showCard(gid,i-1);};
  ov.querySelector('[data-next]').onclick=()=>{close();showCard(gid,i+1);};
  ov.querySelector('[data-say]').focus();
}

// ---------- 내 학습 기록: 선생님(시험 사용 연구)에게 보내기 ----------
const today=(t=Date.now())=>{const d=new Date(t);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());};
let DAYS=[];try{DAYS=JSON.parse(localStorage.getItem('kfs-days')||'[]')||[];}catch(e){DAYS=[];}
if(!DAYS.includes(today())){DAYS.push(today());try{localStorage.setItem('kfs-days',JSON.stringify(DAYS.slice(-200)));}catch(e){}}
function recordText(name){
  const L=[], total=UNITS.length*SECS.length, done=UNITS.reduce((a,u)=>a+doneCount(u.id),0);
  let SB={};try{SB=JSON.parse(localStorage.getItem('kfs-stroke-best')||'{}')||{};}catch(e){}
  L.push('[한국어 첫걸음 학습 기록]','학습자: '+(name||'(쓰지 않음)'),'보낸 날: '+today(),'공부한 날: '+DAYS.length+'일 (처음: '+(DAYS[0]||today())+')','학습자 유형: '+(P?P.name:'고르지 않음'),'전체 진도: '+done+' / '+total);
  const sb=Object.entries(SB);
  L.push('','[한글 쓰기 교정] '+(sb.length?sb.map(([k,v])=>k+' '+v+'점').join(', '):'기록 없음'));
  L.push('','[단원]');
  UNITS.forEach((u,i)=>{const p=PROG[u.id]||{};const sec=SECS.filter(s=>p[s[0]]).map(s=>s[1]);const ts=p.tests||[];
    if(!sec.length&&!ts.length)return;
    L.push(`${i+1}과 ${u.title}: ${sec.length}/${SECS.length} (${sec.join(', ')||'-'})`+(ts.length?`, 평가 ${ts.length}번, 최고 ${p.testBest}/7, 최근 ${ts[ts.length-1].s}/${ts[ts.length-1].n}`+(ts[ts.length-1].w.length?` (틀린 영역: ${ts[ts.length-1].w.join(', ')})`:''):''));});
  if(L[L.length-1]==='[단원]')L.push('아직 기록 없음');
  const rv=Object.values(REV), bySkill={};rv.forEach(v=>{const q=qOf(v.ref);if(q)bySkill[q.skill]=(bySkill[q.skill]||0)+1;});
  L.push('','[복습 목록] '+rv.length+'개'+(rv.length?' ('+Object.entries(bySkill).map(([k,v])=>k+' '+v).join(', ')+')':''));
  const mine=UNITS.filter(u=>MY[u.id]&&MY[u.id].d);
  L.push('','[내 이야기 쓰기]');
  if(!mine.length)L.push('아직 기록 없음');
  mine.forEach(u=>{const r=MY[u.id];L.push(`${UNITS.indexOf(u)+1}과: ${myText(MW[u.id],r.a)} (확인 ${r.tries}번)`);});
  const errs={};UNITS.forEach(u=>{(MY[u.id]&&MY[u.id].errs||[]).forEach(e=>{const k=KB.RULE_NAME[e]||'기타';errs[k]=(errs[k]||0)+1;});});
  const top=Object.entries(errs).sort((a,b)=>b[1]-a[1]).slice(0,5);
  if(top.length){L.push('','[내 이야기 쓰기에서 자주 틀린 것]');top.forEach(([k,v])=>L.push(`${k}: ${v}번`));}
  return L.join('\n');
}
function record(){
  let name='';try{name=localStorage.getItem('kfs-name')||'';}catch(e){}
  $('#app').innerHTML=`<header class="bar"><a href="#" class="back">← 처음으로</a></header>
  <section class="unit-head"><p class="eyebrow">내 학습 기록</p><h1>내 학습 기록</h1><p class="goal">공부한 기록을 선생님에게 보낼 수 있어요. 기록은 이 휴대폰에만 있어요.</p></section>
  <div class="q"><label class="q-text" for="rname">이름이나 번호 (선생님이 알려 준 번호)</label><input id="rname" class="kf-in" type="text" autocomplete="off" value="${esc(name)}"></div>
  <pre class="rec" id="rtext"></pre>
  <div class="row"><button class="btn" data-copy>복사하기</button><button class="btn primary" data-share>보내기</button></div>
  <p class="muted">‘보내기’를 누르면 메신저나 메일로 보낼 수 있어요. 안 되면 ‘복사하기’를 누르고 붙여 넣으세요.</p>`;
  const inp=$('#rname'), pre=$('#rtext');
  const upd=()=>{pre.textContent=recordText(inp.value.trim());try{localStorage.setItem('kfs-name',inp.value.trim());}catch(e){}};
  inp.oninput=upd;upd();
  const copy=()=>{const t=pre.textContent;if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(()=>toast('복사했어요.'),sel);else sel();};
  const sel=()=>{const r=document.createRange();r.selectNodeContents(pre);const s=getSelection();s.removeAllRanges();s.addRange(r);toast('글이 선택되었어요. 복사해서 붙여 넣으세요.');};
  document.querySelector('[data-copy]').onclick=copy;
  document.querySelector('[data-share]').onclick=()=>{const t=pre.textContent;if(navigator.share)navigator.share({title:'한국어 첫걸음 학습 기록',text:t}).catch(()=>{});else copy();};
}

// ---------- 녹음 대본 ----------
function script(){
  const groups=[];SCRIPT.forEach(r=>{let g=groups.find(x=>x.name===r.group);if(!g){g={name:r.group,rows:[]};groups.push(g);}g.rows.push(r);});
  const m=SCRIPT.filter(r=>r.spk==='M').length, f=SCRIPT.length-m;
  $('#app').innerHTML=`<header class="bar"><a href="#" class="back">← 처음으로</a><span class="crumb">제작용</span></header>
  <section class="unit-head"><p class="eyebrow">녹음 대본</p><h1>녹음 대본</h1><p class="goal">모두 ${SCRIPT.length}개 파일 (남자 ${m}개, 여자 ${f}개)</p></section>
  <article class="gcard guide"><h3>녹음 방법</h3><ul>
    <li>파일 하나에 한 줄만 녹음하고, 파일 이름은 <b>아이디</b>로 저장해요. 예: <code>u01_d01.mp3</code></li>
    <li>앞뒤에 0.5초 정도 조용한 부분을 남겨요.</li>
    <li>한글(h_로 시작) 파일은 글자 소리만 읽어요. "기역"이 아니라 "가"처럼 읽어요.</li>
    <li>단어는 또박또박, 대화는 자연스럽게 하되 보통보다 조금 천천히 읽어요.</li>
    <li>대화는 역할에 맞는 목소리로 읽어요. 남: ${esc([...new Set(UNITS.map(u=>u.speakers.M))].join(', '))} / 여: 마이</li>
    <li>조용한 방에서 휴대폰과 입 사이를 20~30cm 정도 두고 녹음해요.</li>
  </ul><button class="btn primary sm" data-copy>표 전체 복사 (엑셀에 붙여 넣기)</button></article>
  ${groups.map(g=>`<section class="sgroup"><h3>${esc(g.name)}</h3><div class="tablewrap"><table><thead><tr><th>아이디</th><th>목소리</th><th>읽을 문장</th><th>참고</th></tr></thead><tbody>${g.rows.map(r=>`<tr><td><code>${r.id}</code></td><td>${r.spk==='M'?'남':'여'}</td><td class="say">${esc(r.text)}</td><td class="muted">${esc(r.note)}</td></tr>`).join('')}</tbody></table></div></section>`).join('')}`;
  $('[data-copy]').onclick=()=>{
    const tsv=['아이디\t목소리\t읽을 문장\t참고\t묶음',...SCRIPT.map(r=>[r.id,r.spk==='M'?'남':'여',r.text,r.note,r.group].join('\t'))].join('\n');
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(tsv).then(()=>toast('복사했어요. 엑셀에 붙여 넣으세요.'),()=>toast('복사가 안 돼요. 표를 직접 선택해 복사해 주세요.'));}
    else toast('복사가 안 돼요. 표를 직접 선택해 복사해 주세요.');
  };
}

// ---------- 화면 전환 ----------
const ICON={
  home:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/></svg>',
  card:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M7.5 10h9M7.5 14h5.5"/></svg>',
  book:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2 2 0 0 1 6 4h13v14H6a2 2 0 0 0-2 2z"/><path d="M4 20V5.5M8 8h7"/></svg>',
  rev:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4.5v4.5h-4.5"/></svg>'
};
function renderNav(h){
  const cur=h==='cards'?'cards':h.startsWith('words')?'words':h==='review'?'review':'';
  const dn=dueKeys().length;
  $('#tabbar').innerHTML=[['','홈',ICON.home],['cards','보여주기 카드',ICON.card],['words','단어장',ICON.book],['review','복습',ICON.rev]]
    .map(([k,l,ic])=>`<a href="#${k}" class="${cur===k?'on':''}"${cur===k?' aria-current="page"':''}>${ic}<span>${l}</span>${k==='review'&&dn?`<i class="badge">${dn}</i>`:''}</a>`).join('');
}
function route(){
  Sound.stop();KB.close();if(board){board.destroy();board=null;}
  document.querySelectorAll('.overlay').forEach(o=>o.remove());
  if(ONLY){hangul();window.scrollTo(0,0);return;}
  const h=location.hash.slice(1);
  if(h==='hangul'){if(P&&!hTouched)hSec=P.hangulFirst;hangul();}
  else if(h==='script')script();
  else if(h==='record')record();
  else if(h==='review')review();
  else if(h==='cards')cards();
  else if(h==='words')words();
  else if(h.startsWith('words-'))wordCat(h.slice(6));
  else if(UNITS.some(u=>u.id===h))unit(h);
  else home();
  renderNav(h);
  window.scrollTo(0,0);
}
addEventListener('hashchange',route);
route();
})();
