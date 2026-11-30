// 한글 자판(두벌식) · 글자 조합 · 내 글 문법 확인
(function(){
'use strict';
const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'.split('');
const JUNG='ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'.split('');
const JONG=['','ㄱ','ㄲ','ㄳ','ㄴ','ㄵ','ㄶ','ㄷ','ㄹ','ㄺ','ㄻ','ㄼ','ㄽ','ㄾ','ㄿ','ㅀ','ㅁ','ㅂ','ㅄ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
const VV={'ㅗㅏ':'ㅘ','ㅗㅐ':'ㅙ','ㅗㅣ':'ㅚ','ㅜㅓ':'ㅝ','ㅜㅔ':'ㅞ','ㅜㅣ':'ㅟ','ㅡㅣ':'ㅢ'};
const CC={'ㄱㅅ':'ㄳ','ㄴㅈ':'ㄵ','ㄴㅎ':'ㄶ','ㄹㄱ':'ㄺ','ㄹㅁ':'ㄻ','ㄹㅂ':'ㄼ','ㄹㅅ':'ㄽ','ㄹㅌ':'ㄾ','ㄹㅍ':'ㄿ','ㄹㅎ':'ㅀ','ㅂㅅ':'ㅄ'};
const split2=m=>{const o={};for(const k in m)o[m[k]]=[k[0],k[1]];return o;};
const VVs=split2(VV), CCs=split2(CC);
const isC=j=>CHO.includes(j)||JONG.includes(j)&&j!=='', isV=j=>JUNG.includes(j);

// 자모 입력 순서 → 글자
function compose(keys){
  let out='', L=null, V=null, T=null;
  const flush=()=>{if(L&&V)out+=String.fromCharCode(0xAC00+(CHO.indexOf(L)*21+JUNG.indexOf(V))*28+JONG.indexOf(T||''));else if(L)out+=L;else if(V)out+=V;L=V=T=null;};
  for(const k of keys){
    if(isV(k)){
      if(T){ // 받침이 다음 글자의 첫소리로 넘어가요. 겹받침이면 뒤 자음만 넘어가요.
        if(CCs[T]){const [a,b]=CCs[T];T=a;flush();L=b;V=k;}
        else{const mv=T;T=null;flush();L=mv;V=k;}}
      else if(L&&!V)V=k;
      else if(V&&VV[V+k])V=VV[V+k];
      else{flush();V=k;}
    } else if(isC(k)){
      if(L&&V&&!T&&JONG.includes(k))T=k;
      else if(T&&CC[T+k])T=CC[T+k];
      else{flush();L=k;}
    } else {flush();out+=k;}
  }
  flush();return out;
}
// 글자 → 자모 입력 순서 (휴대폰 자판으로 쓴 글을 앱 자판으로 이어 쓸 때)
function decompose(text){
  const keys=[];
  for(const ch of text){const c=ch.charCodeAt(0);
    if(c>=0xAC00&&c<=0xD7A3){const s=c-0xAC00,l=Math.floor(s/588),v=Math.floor(s%588/28),t=s%28;
      keys.push(CHO[l]);const vj=JUNG[v];if(VVs[vj])keys.push(...VVs[vj]);else keys.push(vj);
      if(t){const tj=JONG[t];if(CCs[tj])keys.push(...CCs[tj]);else keys.push(tj);}}
    else if(VVs[ch])keys.push(...VVs[ch]);
    else keys.push(ch);}
  return keys;
}

// ---------- 받침 ----------
const jong=ch=>{const c=(ch||'').charCodeAt(0);return c>=0xAC00&&c<=0xD7A3?(c-0xAC00)%28:-1;};
const hasB=ch=>jong(ch)>0;
const clean=s=>String(s||'').replace(/\s+/g,' ').trim();
const core=s=>clean(s).replace(/[.?!~,]+$/,'').trim();

// 조사 짝: [받침 있을 때, 받침 없을 때]
const PAIRS={eul:['을','를','목적어'],eun:['은','는','주제'],iga:['이','가','주어'],ro:['으로','로','방향']};
function pairCheck(text,kind){
  const [withB,noB,name]=PAIRS[kind];
  const ws=core(text).split(' ');
  for(const w of ws){
    for(const [form,needB] of [[withB,true],[noB,false]]){
      if(!w.endsWith(form)||w.length<=form.length)continue;
      const noun=w.slice(0,-form.length), last=noun.slice(-1), j=jong(last);
      if(j<0)return {ok:true};
      if(kind==='ro'){ // ㄹ 받침 뒤에는 '로'
        const want=j===0||j===8?'로':'으로';
        if(form===want)return {ok:true};
        if(form==='로'&&j>0&&j!==8)return {ok:false,msg:`‘${noun}’에는 받침이 있어요. ‘${noun}으로’로 써요.`};
        if(form==='으로'&&(j===0||j===8))return {ok:false,msg:`‘${noun}’ 뒤에는 ‘로’를 써요. ‘${noun}로’로 써요.`};
        continue;
      }
      if(needB===(j>0))return {ok:true};
      if(kind==='iga'&&form==='이')continue; // ‘오이’처럼 원래 ‘이’로 끝나는 말일 수 있어요
      return {ok:false,msg:j>0?`‘${noun}’에는 받침이 있어요. ‘${noun}${withB}’로 써요.`:`‘${noun}’에는 받침이 없어요. ‘${noun}${noB}’로 써요.`};
    }
  }
  return {ok:false,msg:`${name}에 알맞은 ‘${withB}/${noB}’를 넣어 써 보세요.`};
}
function copCheck(text){
  const s=core(text);
  if(/(아니에요|입니다)$/.test(s))return {ok:true};
  if(s.endsWith('이에요')){const n=s.slice(0,-3),l=n.slice(-1);if(jong(l)===0)return {ok:false,msg:`‘${s.split(' ').pop()}’를 다시 보세요. 받침이 없는 말 뒤에는 ‘예요’를 써요. (예: 마이예요, 의사예요)`};return {ok:true};}
  if(s.endsWith('예요')){const n=s.slice(0,-2),l=n.slice(-1);if(jong(l)>0)return {ok:false,msg:`‘${l}’에는 받침이 있어요. 받침이 있으면 ‘이에요’를 써요. (예: 학생이에요)`};return {ok:true};}
  if(s.endsWith('에요'))return {ok:false,msg:'받침이 있으면 ‘이에요’, 없으면 ‘예요’를 써요.'};
  return {ok:false,msg:'‘-이에요’ 또는 ‘-예요’로 끝내 보세요.'};
}
const RULES={
  cop:copCheck,
  eul:t=>pairCheck(t,'eul'), eun:t=>pairCheck(t,'eun'), iga:t=>pairCheck(t,'iga'), ro:t=>pairCheck(t,'ro'),
  yo:t=>/요$/.test(core(t))?{ok:true}:{ok:false,msg:'‘-요’로 끝나는 말로 써 보세요. (예: 가요, 먹어요)'},
  past:t=>{const s=core(t);if(/어요$/.test(s)&&jong(s.slice(-3,-2))===20)return {ok:true};return {ok:false,msg:'지난 일이에요. ‘-았어요/-었어요/-했어요’로 써 보세요. (예: 왔어요, 먹었어요)'};},
  kka:t=>{const s=core(t);if(/까요$/.test(s)&&jong(s.slice(-3,-2))===8)return {ok:true};return {ok:false,msg:'같이 하자고 물어봐요. ‘-(으)ㄹ까요?’로 써 보세요. (예: 볼까요?)'};},
  seyo:t=>/세요$/.test(core(t))?{ok:true}:{ok:false,msg:'‘-(으)세요’로 끝내 보세요. (예: 가세요)'},
  juseyo:t=>/주세요$/.test(core(t))?{ok:true}:{ok:false,msg:'‘주세요’로 끝내 보세요. (예: 물 주세요)'},
  want:t=>/고 ?싶어요$/.test(core(t))?{ok:true}:{ok:false,msg:'‘-고 싶어요’로 써 보세요. (예: 먹고 싶어요)'},
  eseo:t=>/\S에서( |$)/.test(core(t))?{ok:true}:{ok:false,msg:'장소 뒤에 ‘에서’를 넣어 써 보세요. (예: 카페에서)'},
  e:t=>/\S에( |$)/.test(core(t))?{ok:true}:{ok:false,msg:'장소나 때 뒤에 ‘에’를 넣어 써 보세요. (예: 학교에)'},
  do:t=>/\S도( |$)/.test(core(t))?{ok:true}:{ok:false,msg:'‘도’를 넣어 써 보세요. (예: 빵도)'}
};
// 규칙 하나: 'cop' · 'ends:얼마예요' · 'has:층|호'
function check(text,rules){
  const s=clean(text);
  if(!s)return {ok:false,rule:'empty',msg:'먼저 써 보세요.'};
  if(/[A-Za-z]/.test(s))return {ok:false,rule:'hangul',msg:'한글로 써 보세요. 이름도 한글로 써요.'};
  if(/[ㄱ-ㅣ]/.test(s))return {ok:false,rule:'jamo',msg:'글자가 다 만들어지지 않았어요. 자음과 모음을 확인해 보세요.'};
  if(!/[가-힣]/.test(s))return {ok:false,rule:'hangul',msg:'한글로 써 보세요.'};
  for(const r of rules){
    let res;
    if(r.startsWith('ends:')){const e=r.slice(5);res=core(s).endsWith(core(e))?{ok:true}:{ok:false,msg:`‘${e}’로 끝내 보세요.`};}
    else if(r.startsWith('has:')){const alts=r.slice(4).split('|');res=alts.some(a=>s.includes(a))?{ok:true}:{ok:false,msg:`‘${alts.join('’, ‘')}’${alts.length>1?' 중 하나':''}를 넣어 써 보세요.`};}
    else res=RULES[r]?RULES[r](s):{ok:true};
    if(!res.ok){res.rule=r.split(':')[0];return res;}
  }
  return {ok:true};
}

// ---------- 화면 자판 ----------
const ROWS=[['ㅂ','ㅈ','ㄷ','ㄱ','ㅅ','ㅛ','ㅕ','ㅑ','ㅐ','ㅔ'],['ㅁ','ㄴ','ㅇ','ㄹ','ㅎ','ㅗ','ㅓ','ㅏ','ㅣ'],['⇧','ㅋ','ㅌ','ㅊ','ㅍ','ㅠ','ㅜ','ㅡ','⌫']];
const SHIFT={'ㅂ':'ㅃ','ㅈ':'ㅉ','ㄷ':'ㄸ','ㄱ':'ㄲ','ㅅ':'ㅆ','ㅐ':'ㅒ','ㅔ':'ㅖ'};
const QWERTY={q:'ㅂ',w:'ㅈ',e:'ㄷ',r:'ㄱ',t:'ㅅ',y:'ㅛ',u:'ㅕ',i:'ㅑ',o:'ㅐ',p:'ㅔ',a:'ㅁ',s:'ㄴ',d:'ㅇ',f:'ㄹ',g:'ㅎ',h:'ㅗ',j:'ㅓ',k:'ㅏ',l:'ㅣ',z:'ㅋ',x:'ㅌ',c:'ㅊ',v:'ㅍ',b:'ㅠ',n:'ㅜ',m:'ㅡ',Q:'ㅃ',W:'ㅉ',E:'ㄸ',R:'ㄲ',T:'ㅆ',O:'ㅒ',P:'ㅖ'};
let kbEl=null, field=null, shift=false;
function render(){
  if(!kbEl)return;
  kbEl.innerHTML=`<div class="kb-top"><span>한글 자판</span><button type="button" data-k="close">완료</button></div>`+
    ROWS.map((r,ri)=>`<div class="kb-row r${ri}">${r.map(k=>{const v=shift&&SHIFT[k]?SHIFT[k]:k;
      return `<button type="button" class="kb-k${k==='⇧'?' fn'+(shift?' on':''):k==='⌫'?' fn':''}" data-k="${v}" aria-label="${k==='⇧'?'쌍자음':k==='⌫'?'지우기':v}">${v}</button>`;}).join('')}</div>`).join('')+
    `<div class="kb-row r3"><button type="button" class="kb-k fn" data-k="?">?</button><button type="button" class="kb-k sp" data-k=" " aria-label="띄어쓰기">띄어쓰기</button><button type="button" class="kb-k fn" data-k=".">.</button></div>`;
}
function press(k){
  if(!field)return;
  if(k==='close'){close();return;}
  if(k==='⇧'){shift=!shift;render();return;}
  if(k==='⌫'){field.keys.pop();}
  else{field.keys.push(k);if(shift){shift=false;render();}}
  field.sync();
}
function ensure(){
  if(kbEl)return;
  kbEl=document.createElement('div');kbEl.className='kb';kbEl.hidden=true;kbEl.setAttribute('role','group');kbEl.setAttribute('aria-label','한글 자판');
  document.body.appendChild(kbEl);render();
  kbEl.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-k]');if(!b)return;e.preventDefault();press(b.dataset.k);});
  kbEl.addEventListener('click',e=>{if(e.detail===0){const b=e.target.closest('[data-k]');if(b)press(b.dataset.k);}}); // 키보드 접근
  document.addEventListener('keydown',e=>{
    if(!field||kbEl.hidden||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key==='Backspace'){e.preventDefault();press('⌫');}
    else if(e.key==='Escape'||e.key==='Enter'){e.preventDefault();close();}
    else if(QWERTY[e.key]){e.preventDefault();field.keys.push(QWERTY[e.key]);field.sync();}
    else if(e.key===' '||e.key==='.'||e.key==='?'||e.key===','||/^[0-9]$/.test(e.key)){e.preventDefault();field.keys.push(e.key);field.sync();}
  });
}
function open(f){ensure();if(field&&field!==f)field.blur();field=f;kbEl.hidden=false;document.body.classList.add('kb-open');f.focus();}
function close(){if(field)field.blur();field=null;if(kbEl)kbEl.hidden=true;document.body.classList.remove('kb-open');}

// 쓰기 칸: 앱 자판 모드면 화면 자판, 아니면 휴대폰 자판(input)
function Field(host,{value='',useApp=true,onChange}={}){
  const f={keys:decompose(value),useApp};
  host.innerHTML=`<div class="kf" tabindex="0" role="textbox" aria-label="쓰기 칸"></div><input class="kf-in" type="text" lang="ko" autocomplete="off" autocapitalize="off" spellcheck="false" hidden>`;
  const box=host.querySelector('.kf'), inp=host.querySelector('.kf-in');
  f.value=()=>useApp?compose(f.keys):inp.value;
  f.sync=()=>{const v=compose(f.keys);box.innerHTML=v?esc(v)+'<i class="caret"></i>':'<span class="ph">여기를 눌러 쓰세요</span><i class="caret"></i>';if(onChange)onChange(v);};
  f.focus=()=>{box.classList.add('on');requestAnimationFrame(()=>{ // 자판에 가리지 않게 쓰기 칸을 자판 바로 위로
    const q=box.closest('.q')||box, r=q.getBoundingClientRect(), top=kbEl&&!kbEl.hidden?kbEl.getBoundingClientRect().top:innerHeight;
    if(r.bottom>top-12||r.top<70)window.scrollBy(0,r.bottom-(top-12));});};
  f.blur=()=>box.classList.remove('on');
  f.setMode=app=>{const v=f.value();useApp=app;f.useApp=app;box.hidden=!app;inp.hidden=app;if(app){f.keys=decompose(v);f.sync();}else{inp.value=v;if(field===f)close();}};
  f.set=v=>{f.keys=decompose(v);inp.value=v;f.sync();};
  f.lock=on=>{box.classList.toggle('locked',on);inp.readOnly=on;if(on&&field===f)close();};
  box.addEventListener('click',()=>{if(!box.classList.contains('locked'))open(f);});
  box.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&field!==f){e.preventDefault();open(f);}});
  inp.addEventListener('input',()=>{if(onChange)onChange(inp.value);});
  f.sync();f.setMode(useApp);
  return f;
}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const RULE_NAME={cop:'-이에요/-예요',eul:'을/를',eun:'은/는',iga:'이/가',ro:'(으)로',e:'에',eseo:'에서',do:'도',yo:'-요로 끝내기',past:'지난 일 (-았/었어요)',kka:'-(으)ㄹ까요?',seyo:'-(으)세요',juseyo:'주세요',want:'-고 싶어요',ends:'문장 끝말',has:'꼭 넣을 말',hangul:'한글로 쓰기',jamo:'글자 완성',empty:'빈칸'};
window.KB={compose,decompose,check,Field,close,jong,RULE_NAME};
})();
