/* ============================================================
   main.js — 请柬交互主逻辑（由原单文件抽出，媒体读取方式已改造）

   依赖顺序（见 index.html 底部）：
     photos.js → config.js → main.js
   ★ 音乐：读取 index.html 的 <audio id="bgm" src>；留空则用内置合成旋律。
   ★ 视频：读取 index.html 的 <video id="wVideo" src>；
           留空则播放由故事照片生成的「照片电影」轮播。
   ★ 视频加载策略：先 fetch 整段转 Blob 再播放（兼容 iOS / 微信内直连失败），
     fetch 失败时自动回退为直接设置 video.src。
   ============================================================ */

/* ============================================================
   2. 通用工具
   ============================================================ */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const store = {
  get(k,d){ try{ const v=localStorage.getItem('wf_'+k); return v===null?d:JSON.parse(v); }catch(e){ return d; } },
  set(k,v){ try{ localStorage.setItem('wf_'+k,JSON.stringify(v)); }catch(e){} }
};
let toastTimer;
function toast(msg){
  const t=$('#toast'); t.textContent=msg; t.classList.add('on');
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>t.classList.remove('on'),2200);
}
function esc(s){ return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
const fmt = n => String(n).padStart(2,'0');

/* ============================================================
   3. 动态背景：花瓣 / 金粉 / 星光
   ============================================================ */
(function particles(){
  const box=$('#particles'); if(!box) return;
  const frag=document.createDocumentFragment();
  /* ① 轻盈小花瓣：只做背景氛围，不带字（30 片，尺寸 9~18px，沿用原来的旋转飘落） */
  for(let i=0;i<30;i++){
    const el=document.createElement('span');
    el.className='petal'+(i%3===0?' alt':'');
    const size=(9+Math.random()*9)|0;
    el.style.left=(Math.random()*100)+'%';
    el.style.width=size+'px';
    el.style.height=size+'px';
    el.style.animationDuration=(9+Math.random()*11)+'s';
    el.style.animationDelay=(-Math.random()*20)+'s';
    el.style.setProperty('--drift',((Math.random()*160-80)|0)+'px');
    frag.appendChild(el);
  }
  /* ② 题字花瓣：稀疏 6 片，每片一个字，细楷小字，轻轻摆动不倒置
     ★ 改字：改 PETAL_TEXT（例如 "百年好合"）；改 WORD_PETAL_COUNT 控制题字花瓣密度（建议 4~8） */
  const PETAL_TEXT='卫府大喜';
  const WORD_PETAL_COUNT=6;
  const chars=Array.from(PETAL_TEXT);
  const bag=[];
  for(let i=0;i<WORD_PETAL_COUNT;i++) bag.push(chars[i%chars.length]);
  for(let i=bag.length-1;i>0;i--){ const j=(Math.random()*(i+1))|0; [bag[i],bag[j]]=[bag[j],bag[i]]; }
  for(let i=0;i<WORD_PETAL_COUNT;i++){
    const el=document.createElement('span');
    el.className='petal-say';
    const w=(20+Math.random()*4)|0, h=(27+Math.random()*6)|0;
    el.style.left=(6+Math.random()*88)+'%';
    el.style.width=w+'px';
    el.style.height=h+'px';
    el.style.fontSize=Math.round(w*0.62)+'px';
    el.textContent=bag[i];
    el.style.animationDuration=(16+Math.random()*8)+'s';
    el.style.animationDelay=(-Math.random()*24)+'s';
    el.style.setProperty('--drift',((Math.random()*120-60)|0)+'px');
    frag.appendChild(el);
  }
  /* ③ 金粉：22 个微光点 */
  for(let i=0;i<22;i++){
    const el=document.createElement('span');
    el.className='spark';
    el.style.left=(Math.random()*100)+'%';
    el.style.top=(Math.random()*100)+'%';
    el.style.animationDelay=(-Math.random()*4)+'s';
    el.style.animationDuration=(3+Math.random()*3)+'s';
    frag.appendChild(el);
  }
  box.appendChild(frag);
})();

/* ============================================================
   4. 文案填充
   ============================================================ */
$('#gateDate').textContent = CONFIG.dateText.replace(/（.*?）/,'');
$('#gateNames').textContent = '新郎：'+CONFIG.groom+' & 新娘：'+CONFIG.bride+' 敬邀';
$('#cGroom').innerHTML = '<em>新郎：</em>'+esc(CONFIG.groom);
$('#cBride').innerHTML = '<em>新娘：</em>'+esc(CONFIG.bride);
$('#cDate').textContent = CONFIG.dateText;
$('#cLunar').textContent = CONFIG.lunar;
$('#lDate').textContent = CONFIG.dateText;
$('#lVenue').textContent = CONFIG.venue;
$('#lSign').textContent = CONFIG.groom+' & '+CONFIG.bride+' 敬上';
$('#endSign').textContent = CONFIG.groom+' & '+CONFIG.bride+' · '+CONFIG.dateText.slice(0,11);
$('#venueName').textContent = CONFIG.venue;
$('#venueAddr').innerHTML = esc(CONFIG.address).replace(/·/g,'<br>');
$('#mapLabel').textContent = CONFIG.hall;
/* 联系方式（与 config.js 联动；页面不展示号码，仅弹框展示） */
const gp = CONFIG.groomPhone || '', bp = CONFIG.bridePhone || '';
$('#cContactGroom').textContent = CONFIG.groom;
$('#cContactBride').textContent = CONFIG.bride;
/* ============================================================
   5. 倒计时
   ============================================================ */
function tickCountdown(){
  const diff = new Date(CONFIG.date).getTime() - Date.now();
  const d = Math.max(0,Math.floor(diff/86400000));
  const h = Math.max(0,Math.floor(diff/3600000)%24);
  const m = Math.max(0,Math.floor(diff/60000)%60);
  const s = Math.max(0,Math.floor(diff/1000)%60);
  const items=[['天',d],['时',h],['分',m],['秒',s]];
  $('#countdown').innerHTML = items.map(([u,v])=>`<div class="cd-item"><b>${fmt(v)}</b><small>${u}</small></div>`).join('');
}
tickCountdown(); setInterval(tickCountdown,1000);

/* ---------- 良辰日历：2027年1月，农历/节气已核对；1月31日按黄历（丙午年辛丑月庚戌日，值神青龙，收日，钗钏金，冲龙煞北）展示 ---------- */
(function renderWeddingCalendar(){
  const year=2027, month=1, daysInMonth=31;
  const lunar={
    1:'元旦',2:'廿五',3:'廿六',4:'廿七',5:'小寒',6:'廿九',7:'三十',8:'腊月',
    9:'初二',10:'初三',11:'初四',12:'初五',13:'初六',14:'初七',15:'初八',16:'初九',
    17:'初十',18:'十一',19:'十二',20:'大寒',21:'十四',22:'十五',23:'十六',24:'十七',
    25:'十八',26:'十九',27:'二十',28:'廿一',29:'廿二',30:'廿三',31:'廿四'
  };
  const prevLunar={28:'二十',29:'廿一',30:'廿二',31:'廿三'};
  const terms=new Set([1,5,20]);
  const today=new Date(CONFIG.date);
  const offset=(new Date(year,month-1,1).getDay()+6)%7; // 周一为每周第一天
  const total=Math.ceil((offset+daysInMonth)/7)*7;
  let cells='';
  for(let k=0;k<total;k++){
    const d=k-offset+1;
    if(d<1){
      const pd=31+d;
      cells+=`<div class="cal-day outside" aria-hidden="true"><span class="cal-num">${pd}</span><span class="cal-lunar">${prevLunar[pd]||''}</span></div>`;
    }else{
      const isWedding=today.getFullYear()===year && today.getMonth()===month-1 && today.getDate()===d;
      const cls='cal-day'+(terms.has(d)?' term':'')+(isWedding?' wedding':'');
      cells+=`<div class="${cls}"${isWedding?' aria-current="date"':''} aria-label="${year}年${month}月${d}日 农历${lunar[d]}"><span class="cal-num">${d}</span><span class="cal-lunar">${lunar[d]}</span></div>`;
    }
  }
  $('#weddingCalendar').innerHTML=`
    <div class="cal-head">
      <div class="cal-month"><b>${year}年${month}月</b><span>腊月</span></div>
      <span class="cal-tag"><i></i>良辰已定</span>
    </div>
    <div class="cal-week" aria-hidden="true"><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span></div>
    <div class="cal-grid">${cells}</div>
    <div class="cal-foot"><span>腊月廿四 · 宜嫁娶</span><em>${year}.01.31 · SUNDAY</em></div>
    <div class="cal-lucky"><b>黄道吉日</b><i>值神 青龙</i><i>收日</i><i>钗钏金</i></div>
    <div class="cal-yj">
      <p><b>宜</b><span>嫁娶 纳采 订盟 祭祀 冠笄 裁衣 会亲友</span></p>
    </div>
    <div class="cal-meta"><span>丙午年 · 辛丑月 · 庚戌日</span><span>冲龙煞北</span></div>
    <div class="cal-shichen">吉时 · 寅 辰 巳 申 酉 亥</div>
    <div class="cal-note">是日送神，恰逢南方小年</div>`;
})();

/* ============================================================
   6. 故事时间轴 · 「纱影叠光」五章版式（最终版）
   ★★★ 替换照片方式 ★★★
     照片统一放在 assets/img/，按「主题-序号」命名；
     只需改 js/config.js 中 CONFIG.story[i].photos 的文件名与顺序即可，
     第 1 张为主图，其余按版面分组依次排布，无需改本文件。
     故事正文走 config.js 的 text / sub，横排显示在章节标题下。
   ============================================================ */
let localPhotos=[];
const localPhotoURLs=new Map();
function renderTimeline(){
  $('#timeline').innerHTML = CONFIG.story.map((it,i)=>{
    const local=localPhotos.filter(p=>p.chapter===i).map(p=>({src:localPhotoURLs.get(p.id),id:p.id}));
    const fixed=(it.photos||[]).filter(Boolean).map(p=>{
      const key=String(p);
      return {src:EMBEDDED_PHOTOS[key]||key,id:''};
    });
    const s=[...fixed,...local], n=s.length, title=it.title.replace(/\s+/g,'');
    const layout=['veil','white','pink','stay','red'][i]||'white';
    /* ★ 照片仅作静态展示：用 figure 而非 button，不带 data-lb，不响应点击放大 */
    const im=p=>`<img src="${esc(p.src)}" alt="${esc(CONFIG.groom)}与${esc(CONFIG.bride)} · ${esc(title)}" loading="lazy">`;
    const fig=(p,cls='',cap='')=>`<figure class="story-photo ${cls}">
      ${im(p)}
      ${cap?`<figcaption>${cap}</figcaption>`:''}
      ${p.id?`<span class="story-del" data-del="${esc(p.id)}" role="button" tabindex="0" aria-label="删除这张照片">×</span>`:''}
    </figure>`;
    const group=(arr,cls='')=>arr.map(p=>fig(p,cls)).join('');
    const extra=n>6?`<div class="a-extra">${group(s.slice(6))}</div>`:'';
    const head=`<div class="a-head">
      <div class="ch-k">${esc(it.date)}</div>
      <div class="ch-t">${esc(it.title)}</div>
      <p class="tl-text">${esc(it.text)}</p>
      <p class="tl-sub">${esc(it.sub)}</p>
    </div>`;
    let body='';
    if(layout==='veil'){
      /* 初见：轻纱四帧，2×2 错落铺满，删去单人指镜头照 */
      body=`${head}
        <div class="a-vnote">惊鸿一瞥 · 轻纱如雾</div>
        <div class="a-veil-grid">
          ${s[0]?fig(s[0],'a-v1','壹 · 初见'):''}
          ${s[1]?fig(s[1],'a-v2'):''}
          ${s[2]?fig(s[2],'a-v3'):''}
          ${s[3]?fig(s[3],'a-v4','贰 · 相望'):''}
        </div>${extra}`;
    }else if(layout==='white'){
      /* 相知：主图独立，右上横图下方叠放原左下小图（按箭头），末两图双联铺满 */
      body=`${head}<div class="a-seal" aria-hidden="true">知</div>
        ${s[0]?fig(s[0],'a-mount'):''}
        ${s.length>1?`<div class="a-duo-stack">
          <div class="a-duo-left">${group(s.slice(1,2))}</div>
          <div class="a-duo-right">${group(s.slice(2,4))}</div>
        </div>`:''}
        ${s.length>4?`<div class="a-pair-even">${group(s.slice(4,6))}</div>`:''}
        ${extra}`;
    }else if(layout==='pink'){
      const caps=['青梅戏语','携手同游','岁岁欢愉'];
      body=`${head}
        ${s.length?`<div class="a-cards">${s.slice(0,3).map((p,k)=>fig(p,'',caps[k]||'')).join('')}</div>`:''}
        ${s.length>3?`<div class="a-mini">${s.slice(3,6).map((p,k)=>fig(p,'',['花间','回眸','罗裙'][k]||'')).join('')}</div>`:''}
        ${extra}`;
    }else if(layout==='stay'){
      /* 相守：右上换花帽照，左下特写上移叠放其下（按箭头），古典题句补白 */
      body=`${head}
        <div class="a-scale">2021 &nbsp;·&nbsp; 四 时 &nbsp;·&nbsp; 2027</div>
        ${s[0]?fig(s[0],'a-stay-main'):''}
        <div class="a-stay-stack">
          <div class="a-stay-left">${s[1]?fig(s[1],'a-stay-v'):''}
            <div class="a-poem">结发为夫妻<br>恩爱两不疑</div></div>
          <div class="a-stay-right">${group(s.slice(2,4))}</div>
        </div>
        ${s.length>4?`<div class="a-stay-bottom">${s[4]?fig(s[4],'a-stay-v'):''}
          <div class="a-stay-tail">${s[5]?fig(s[5],'a-stay-h'):''}
            <div class="a-poem a-poem-r">朝暮与年岁<br>并往共至光深处</div></div></div>`:''}
        ${extra}`;
    }else{
      /* 成礼：主图与左下揭盖头照互换，右侧两横图上下叠放（按箭头）
         左栏下方标签：红底 + 墨黑毛笔字金描边，标题 tagTitle + 内容 tagText（字数多时自动缩字号） */
      const tn=it.tagTitle?Array.from(String(it.tagTitle)).length:0;
      body=`${head}<div class="a-bigxi" aria-hidden="true">囍</div>
        ${s[0]?fig(s[0],'a-red-frame'):''}
        <div class="a-red-bottom">
          <div class="a-red-left">${s[1]?fig(s[1],'a-red-v'):''}${(it.tagTitle||it.tagText)?`<div class="a-red-tag${tn>8?' t-xs':tn>4?' t-sm':''}">${it.tagTitle?`<div class="a-red-tag-t">${esc(it.tagTitle)}</div>`:''}${it.tagTitle&&it.tagText?'<div class="a-red-tag-line"></div>':''}${it.tagText?`<div class="a-red-tag-c">${esc(it.tagText)}</div>`:''}</div>`:''}</div>
          <div class="a-red-right">${group(s.slice(2,4))}</div>
        </div>
        ${s.length>4?`<div class="a-red-trio pair">${group(s.slice(4,6))}</div>`:''}
        ${extra}
        <div class="a-red-end">囍 成 · 百 年 好 合</div>`;
    }
    return `<article class="tl-item a-chap a-${layout}">${body}</article>`;
  }).join('');
}

/* ---------- 本机照片存储：IndexedDB，可保存任意数量，不上传服务器 ---------- */
const PhotoDB=(()=>{
  let pending;
  function open(){
    if(pending) return pending;
    pending=new Promise((resolve,reject)=>{
      if(!('indexedDB' in window)){ reject(new Error('IndexedDB unavailable')); return; }
      const req=indexedDB.open('weifu_wedding_h5',1);
      req.onupgradeneeded=()=>{ if(!req.result.objectStoreNames.contains('storyPhotos')) req.result.createObjectStore('storyPhotos',{keyPath:'id'}); };
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error);
    });
    return pending;
  }
  function tx(mode,action){
    return open().then(db=>new Promise((resolve,reject)=>{
      const t=db.transaction('storyPhotos',mode), req=action(t.objectStore('storyPhotos'));
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error);
    }));
  }
  return {
    all:()=>tx('readonly',s=>s.getAll()),
    add:p=>tx('readwrite',s=>s.put(p)),
    remove:id=>tx('readwrite',s=>s.delete(id)),
    clear:()=>tx('readwrite',s=>s.clear())
  };
})();

function addPhotos(files,chapter){
  Promise.all(files.map((file,idx)=>{
    const rec={id:Date.now().toString(36)+'-'+idx+'-'+Math.random().toString(36).slice(2,7),chapter,name:file.name,blob:file,createdAt:Date.now()+idx};
    return PhotoDB.add(rec).then(()=>rec).catch(()=>null);
  })).then(records=>{
    let added=0;
    records.forEach((rec,idx)=>{
      if(!rec) return;
      if(!localPhotoURLs.has(rec.id)) localPhotoURLs.set(rec.id,URL.createObjectURL(rec.blob));
      localPhotos.push(rec); added++;
    });
    if(added<files.length) toast('部分照片未能保存，可能超出浏览器存储空间');
    if(added) toast('已上传 '+added+' 张照片');
    renderTimeline();
  });
}
$('#timeline').addEventListener('click',e=>{
  const del=e.target.closest('.story-del');
  if(del){
    e.preventDefault(); e.stopPropagation();
    const id=del.dataset.del;
    PhotoDB.remove(id).catch(()=>{});
    if(localPhotoURLs.has(id)){ URL.revokeObjectURL(localPhotoURLs.get(id)); localPhotoURLs.delete(id); }
    localPhotos=localPhotos.filter(p=>p.id!==id); renderTimeline(); toast('照片已删除');
    return;
  }
  /* ★ 已移除点击照片打开详情：.story-photo 仅为静态展示 */
});
$('#timeline').addEventListener('keydown',e=>{
  const del=e.target.closest('.story-del');
  if(del && (e.key==='Enter'||e.key===' ')){ e.preventDefault(); del.click(); }
});
renderTimeline();
PhotoDB.all().then(rows=>{
  localPhotos=rows.sort((a,b)=>a.createdAt-b.createdAt);
  localPhotos.forEach(p=>{ if(p.blob && !localPhotoURLs.has(p.id)) localPhotoURLs.set(p.id,URL.createObjectURL(p.blob)); });
  renderTimeline();
}).catch(()=>{});

/* ============================================================
   7. 插画占位图生成器（可爱 / 中式西式通用）
   ============================================================ */
const ART = [
  {k:'veil',   g:'cn',   r:'3/4', cap:'中式 · 红妆', tag:'01'},
  {k:'dress',  g:'west', r:'2/3', cap:'白纱 · 初见', tag:'02'},
  {k:'ring',   g:'cn',   r:'1/1', cap:'指间 · 相许', tag:'03'},
  {k:'bouquet',g:'west', r:'3/4', cap:'捧花 · 花期', tag:'04'},
  {k:'happy',  g:'cn',   r:'2/3', cap:'双喜 · 良辰', tag:'05'},
  {k:'lantern',g:'cn',   r:'1/1', cap:'花灯 · 良夜', tag:'06'},
  {k:'dress2', g:'west', r:'3/4', cap:'白纱 · 相拥', tag:'07'},
  {k:'bird',   g:'west', r:'2/3', cap:'喜鹊 · 报喜', tag:'08'}
];
const BG = {
  cn:['#F7E2CE','#E9B79E','#D8756A'],
  west:['#FBF4EE','#EAD9D2','#C9A8A0']
};
function artSVG(a,idx){
  const c=BG[a.g], w=300, h=Math.round(300*({ '3/4':1.33,'2/3':1.5,'1/1':1 }[a.r]||1.33));
  const photo = CONFIG.photos[idx];
  if(photo) return `<img src="${esc(photo)}" alt="${esc(a.cap)}" style="width:100%;display:block" loading="lazy">`;
  let body='';
  switch(a.k){
    case 'veil': body=`
      <ellipse cx="150" cy="${h*.36}" rx="46" ry="52" fill="#FFF3E4" opacity=".95"/>
      <path d="M104 ${h*.36} Q150 ${h*.05} 196 ${h*.36} L206 ${h*.92} Q150 ${h*1.02} 94 ${h*.92}Z" fill="#B4282E"/>
      <path d="M104 ${h*.34} Q150 ${h*.08} 196 ${h*.34}" stroke="#E8CE8C" stroke-width="5" fill="none"/>
      <circle cx="150" cy="${h*.2}" r="10" fill="#E8CE8C"/>
      <path d="M120 ${h*.62} Q150 ${h*.72} 180 ${h*.62}" stroke="#E8CE8C" stroke-width="2" fill="none"/>`; break;
    case 'dress': case 'dress2': body=`
      <ellipse cx="150" cy="${h*.3}" rx="30" ry="34" fill="#F6DFCF"/>
      <path d="M120 ${h*.36} Q150 ${h*.46} 180 ${h*.36}" stroke="#FFF" stroke-width="10" fill="none" opacity=".8"/>
      <path d="M132 ${h*.45} Q150 ${h*.4} 168 ${h*.45} L200 ${h*1.0} Q150 ${h*1.08} 100 ${h*1.0}Z" fill="#FFFCF7"/>
      <path d="M132 ${h*.45} Q110 ${h*.2} 96 ${h*.5} Q120 ${h*.56} 132 ${h*.5}" fill="#FFF" opacity=".65"/>
      <path d="M168 ${h*.45} Q190 ${h*.2} 204 ${h*.5} Q180 ${h*.56} 168 ${h*.5}" fill="#FFF" opacity=".65"/>
      <circle cx="150" cy="${h*.2}" r="12" fill="#E8CE8C" opacity=".85"/>`; break;
    case 'ring': body=`
      <circle cx="150" cy="${h*.52}" r="56" fill="none" stroke="#E8CE8C" stroke-width="13"/>
      <circle cx="150" cy="${h*.52}" r="56" fill="none" stroke="#FFF6E8" stroke-width="3" opacity=".7"/>
      <path d="M150 ${h*.2} l13 20 -13 18 -13 -18Z" fill="#FFF6E8" stroke="#C9A24A" stroke-width="2"/>
      <path d="M150 ${h*.2} l13 20h-26Z" fill="#E9F0F2" opacity=".9"/>`; break;
    case 'bouquet': body=`
      <path d="M138 ${h*.58} L150 ${h*1.0} L162 ${h*.58}Z" fill="#C9A24A" opacity=".8"/>
      <g fill="#FFF6E8" opacity=".95">
        <circle cx="120" cy="${h*.42}" r="20"/><circle cx="180" cy="${h*.42}" r="20"/>
        <circle cx="150" cy="${h*.34}" r="22"/><circle cx="132" cy="${h*.54}" r="18"/><circle cx="168" cy="${h*.54}" r="18"/>
      </g>
      <g fill="#E8A79A"><circle cx="120" cy="${h*.42}" r="6"/><circle cx="180" cy="${h*.42}" r="6"/>
        <circle cx="150" cy="${h*.34}" r="7"/><circle cx="132" cy="${h*.54}" r="5"/><circle cx="168" cy="${h*.54}" r="5"/></g>
      <path d="M150 ${h*.58} Q120 ${h*.72} 108 ${h*.86}" stroke="#8FA37C" stroke-width="4" fill="none"/>
      <path d="M150 ${h*.58} Q180 ${h*.72} 192 ${h*.86}" stroke="#8FA37C" stroke-width="4" fill="none"/>`; break;
    case 'happy': body=`
      <rect x="88" y="${h*.28}" width="124" height="124" rx="10" fill="#B4282E" opacity=".92"/>
      <text x="150" y="${h*.28+86}" text-anchor="middle" font-size="76" fill="#F7E2CE" font-family="serif">囍</text>
      <path d="M70 ${h*.5} q10 -14 20 0M230 ${h*.5} q10 -14 20 0" stroke="#C9A24A" stroke-width="3" fill="none"/>`; break;
    case 'lantern': body=`
      <path d="M150 ${h*.08} v${h*.14}" stroke="#C9A24A" stroke-width="3"/>
      <ellipse cx="150" cy="${h*.44}" rx="52" ry="58" fill="#C8322B"/>
      <ellipse cx="150" cy="${h*.44}" rx="20" ry="58" fill="none" stroke="#E8CE8C" stroke-width="2" opacity=".6"/>
      <rect x="122" y="${h*.2}" width="56" height="10" rx="3" fill="#E8CE8C"/>
      <rect x="122" y="${h*.66}" width="56" height="10" rx="3" fill="#E8CE8C"/>
      <path d="M138 ${h*.72} v${h*.12}M150 ${h*.72} v${h*.16}M162 ${h*.72} v${h*.12}" stroke="#E8CE8C" stroke-width="3"/>
      <text x="150" y="${h*.44+10}" text-anchor="middle" font-size="30" fill="#F7E2CE" font-family="serif">喜</text>`; break;
    case 'bird': body=`
      <path d="M60 ${h*.6} q40 -50 90 -10 20 -30 50 -10 30 20 50 0 -20 40 -60 44 -40 4 -60 -24 -40 20 -70 0Z" fill="#FFF6E8" opacity=".9"/>
      <circle cx="205" cy="${h*.48}" r="4" fill="#8E625E"/>
      <path d="M248 ${h*.48} l22 6 -22 6" fill="#C9A24A"/>
      <path d="M0 ${h*.84} q60 -22 120 0 t180 0" stroke="#FFF6E8" stroke-width="3" fill="none" opacity=".6"/>`; break;
  }
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="g${idx}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#g${idx})"/>
    <circle cx="40" cy="46" r="58" fill="#FFF6E8" opacity=".22"/>
    <circle cx="${w-30}" cy="${h-40}" r="70" fill="${c[2]}" opacity=".18"/>
    ${body}
    <rect x="5" y="5" width="${w-10}" height="${h-10}" rx="6" fill="none" stroke="#FFF6E8" stroke-width="1.5" opacity=".55"/>
  </svg>`;
}

/* ============================================================
   8. 故事照片灯箱 —— 已整体移除
   ★ 所有照片不允许点开看详情：无灯箱 DOM、无 openLB、无点击/触摸/键盘入口
   ============================================================ */

/* ============================================================
   9. 微电影 / 照片电影
   ============================================================ */
(function film(){
  const video=$('#wVideo'), fallback=$('#filmFallback'), cover=$('#playCover'), loading=$('#filmLoading'), note=$('#filmNote');
  // iOS / 微信 / QQ 浏览器：允许行内播放、禁止自动全屏（非标准前缀属性，用 JS 补上，避免 HTML 校验告警）
  video.setAttribute('webkit-playsinline','');
  video.setAttribute('x5-playsinline','');
  // ★ 可替换素材：微电影路径直接读取 index.html 中 <video id="wVideo" src="..."> 的 src
  const videoSrc=(video.getAttribute('src')||'').trim();
  const isLocalFile = location.protocol === 'file:';
  const poster=EMBEDDED_PHOTOS['p022-3']||(CONFIG.story[4]&&CONFIG.story[4].photos[0])||'';
  if(poster){
    cover.style.backgroundImage=`linear-gradient(180deg,rgba(40,26,22,.14),rgba(40,26,22,.6)),url("${poster}")`;
  }
  const slides = ART.slice(0,5);
  fallback.innerHTML = slides.map((a,i)=>
    `<div class="film-slide${i===0?' on':''}" style="background-image:url('data:image/svg+xml;utf8,${encodeURIComponent(artSVG(a,90+i))}')"></div>`).join('');
  let cur=0, timer=null, videoStarted=false, warmed=false, blobTried=false, failed=false;
  function fmtDur(sec){
    const m=Math.floor(sec/60), s=Math.round(sec%60);
    return m+':'+String(s).padStart(2,'0');
  }
  function setLoading(txt){ const t=loading.querySelector('span'); if(t) t.textContent=txt; }
  function startSlides(){
    fallback.style.display='block';
    if(timer) return;
    timer=setInterval(()=>{
      const s=$$('.film-slide'); if(!s.length) return;
      s[cur].classList.remove('on'); cur=(cur+1)%s.length; s[cur].classList.add('on');
    },4200);
  }
  function useFallback(msg){
    loading.classList.remove('on');
    video.style.display='none';
    startSlides();
    note.textContent='照片电影轮播中 · 轻点可返回重看';
    if(msg) toast(msg);
  }
  function fail(msg){
    if(failed) return; failed=true; blobTried=true;
    useFallback(msg);
  }
  function showPlayHint(){
    loading.classList.remove('on');
    note.textContent='请点击播放键观看微电影 · 支持全屏';
  }
  /* 兜底：个别 iOS / 微信环境原生流式播放失败时，整段取回为本地 Blob 再播放（带进度 %） */
  function loadBlob(){
    if(blobTried || isLocalFile || !window.fetch){ fail('视频未能加载，已切换照片电影'); return; }
    blobTried=true;
    loading.classList.add('on'); setLoading('影 片 加 载 中');
    fetch(videoSrc,{credentials:'same-origin'})
      .then(res=>{
        if(!res.ok) throw new Error('HTTP '+res.status);
        const total=+res.headers.get('Content-Length')||0;
        if(!res.body||!res.body.getReader) return res.blob();
        const reader=res.body.getReader(), chunks=[]; let got=0;
        return (function pump(){
          return reader.read().then(({done,value})=>{
            if(done) return new Blob(chunks,{type:'video/mp4'});
            chunks.push(value); got+=value.length;
            if(total) setLoading('影 片 加 载 中 '+Math.min(99,Math.round(got/total*100))+'%');
            return pump();
          });
        })();
      })
      .then(blob=>{
        if(failed) return;
        setLoading('影 片 加 载 中');
        video.src=URL.createObjectURL(blob); video.load();
        const p=video.play();
        if(p&&p.catch) p.catch(showPlayHint);
      })
      .catch(()=> fail('视频未能加载，已切换照片电影'));
  }
  /* 启封后后台预加载：进入请柬的同时开始拉视频，滚到微电影点播放时基本就绪
     （video 保持 preload="none"，所以没点「开启」之前不会下载） */
  function warmFilm(){
    if(warmed || videoStarted || failed || !videoSrc) return;
    warmed=true;
    try{ video.preload='auto'; video.load(); }catch(e){}
  }
  /* 播放：优先原生流式播放（faststart 后边下边播）；失败再走 loadBlob 兜底 */
  function startVideo(){
    fallback.style.display='none';
    video.style.display='block';
    if(poster) video.poster=poster;
    loading.classList.add('on');
    setLoading('影 片 加 载 中');
    videoStarted=true;
    if(video.error){ loadBlob(); return; }
    if(!warmed){
      warmed=true;
      video.preload='auto';
      if(!video.getAttribute('src')) video.src=videoSrc;
    }
    const p=video.play();
    if(p&&p.catch) p.catch(showPlayHint);
  }
  video.addEventListener('loadedmetadata',()=>{
    if(isFinite(video.duration)) note.textContent=`微电影时长 ${fmtDur(video.duration)} · 支持全屏观看`;
  });
  video.addEventListener('playing',()=>loading.classList.remove('on'),{once:true});
  video.addEventListener('error',()=>{
    if(!videoStarted || failed) return;   /* 预热阶段失败先不打断，点播放时再兜底 */
    if(!blobTried) loadBlob(); else fail('视频未能加载，已切换照片电影');
  });
  function playFilm(){
    cover.classList.add('hide');
    if(videoSrc) startVideo();
    else { note.textContent='照片电影轮播中'; startSlides(); }
  }
  cover.addEventListener('click',playFilm);
  cover.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); playFilm(); } });
  const openBtnEl=$('#openBtn');
  if(openBtnEl) openBtnEl.addEventListener('click',warmFilm);
})();

/* ============================================================
   10. 一键导航 / 复制地址
   ============================================================ */
$('#navBtn').addEventListener('click',()=>{
  let url;
  if(CONFIG.lng!=="" && CONFIG.lat!==""){
    const name=encodeURIComponent(CONFIG.venue);
    url=`https://uri.amap.com/navigation?to=${CONFIG.lng},${CONFIG.lat},${name}&mode=car&policy=1&src=weifu-wedding&coordinate=gaode&callnative=1`;
  }else{
    const keyword=encodeURIComponent(CONFIG.address);
    url=`https://uri.amap.com/search?keyword=${keyword}&city=运城&view=map&src=weifu-wedding&coordinate=gaode&callnative=0`;
  }
  window.open(url,'_blank');
  toast('正在打开地图查询地点');
});
$('#copyBtn').addEventListener('click',async()=>{
  try{ await navigator.clipboard.writeText(CONFIG.address); toast('地址已复制'); }
  catch(e){
    const ta=document.createElement('textarea'); ta.value=CONFIG.address; document.body.appendChild(ta);
    ta.select(); document.execCommand('copy'); ta.remove(); toast('地址已复制');
  }
});
/* 电话弹框：点「拨打」才显示号码，页面本身不出现具体手机号 */
const callModal=$('#callModal');
let currentCallNum='';
function closeCall(){ callModal.classList.remove('on'); callModal.setAttribute('aria-hidden','true'); }
$$('.cc-call').forEach(b=>b.addEventListener('click',()=>{
  const isGroom=b.dataset.call==='groom';
  const who=isGroom?'新郎':'新娘';
  const num=isGroom?gp:bp;
  if(!num){ toast('电话尚未设置'); return; }
  currentCallNum=num;
  $('#callModalTitle').textContent=who+'电话：';
  const numEl=$('#callModalNum');
  numEl.textContent=num;
  /* 若配置的是文字提示（如「联系新郎，新娘没时间🌹」）而非号码，则不显示拨打/复制按钮 */
  const isPhone=/^[\d+\-\s()]{5,}$/.test(num);
  numEl.classList.toggle('is-text',!isPhone);
  $('.call-actions').style.display=isPhone?'':'none';
  if(isPhone) $('#callModalDial').href='tel:'+num;
  callModal.classList.add('on'); callModal.setAttribute('aria-hidden','false');
}));
$$('#callModal [data-close]').forEach(el=>el.addEventListener('click',closeCall));
addEventListener('keydown',e=>{ if(e.key==='Escape' && callModal.classList.contains('on')) closeCall(); });
$('#callModalCopy').addEventListener('click',async()=>{
  if(!currentCallNum) return;
  try{ await navigator.clipboard.writeText(currentCallNum); }
  catch(e){
    const ta=document.createElement('textarea'); ta.value=currentCallNum; document.body.appendChild(ta);
    ta.select(); document.execCommand('copy'); ta.remove();
  }
  toast('号码已复制');
});

/* ============================================================
   11. 回执 & 祝福墙
   ============================================================ */
function renderRSVP(){
  const r=store.get('rsvp',null);
  $$('.rsvp-btns button').forEach(b=>b.classList.toggle('picked',b.dataset.r===r));
  $('#rsvpThanks').textContent = r==='yes' ? '已记下您的赴约，静候台驾 ✦' : '';
}
$$('.rsvp-btns button').forEach(b=>b.addEventListener('click',()=>{
  store.set('rsvp',b.dataset.r); renderRSVP();
  if(b.dataset.r==='yes') burst(18);
}));
renderRSVP();

/* ---------- 祝福墙：云端数据库（WorkBuddy 云服务 · 表 wishes） ----------
   · 云服务配置在 js/config.js 的 CONFIG.cloud（publicConfig）
   · SDK 按需动态加载：不阻塞页面主体；加载失败/断网时回退显示默认祝福并给出提示
   · 表 wishes：id / name / text / created_at；公开只读 + 任何访客可提交（无需登录） */
const DEFAULT_WISH=[
  {n:'家人',t:'愿你们岁岁常欢愉，年年皆胜意。',d:'已送达'},
  {n:'同事',t:'新婚大囍，百年好合！',d:'已送达'}
];
const WISH_LIMIT=12;
const CLOUD_SDK_URL='https://cdn.jsdelivr.net/npm/@tencent-ai/workbuddy-cloud-sdk@dev/lib/index.global.js';
let cloudPromise=null;
function getCloud(){
  if(cloudPromise) return cloudPromise;
  cloudPromise=new Promise((resolve,reject)=>{
    const cfg=CONFIG.cloud||{};
    const init=()=>{
      try{
        if(!window.WorkBuddyCloud || !WorkBuddyCloud.createWorkBuddyCloud) return reject(new Error('cloud sdk unavailable'));
        resolve(WorkBuddyCloud.createWorkBuddyCloud({
          endpoint: cfg.endpoint,
          oauthRelayBaseUrl: cfg.oauthRelayBaseUrl,
          publishableKey: cfg.publishableKey
        }));
      }catch(e){ reject(e); }
    };
    if(!cfg.endpoint || !cfg.publishableKey) return reject(new Error('cloud config missing'));
    if(window.WorkBuddyCloud) return init();
    const sc=document.createElement('script');
    sc.src=CLOUD_SDK_URL; sc.async=true; sc.onload=init;
    sc.onerror=()=>reject(new Error('cloud sdk load failed'));
    document.head.appendChild(sc);
  });
  cloudPromise.catch(()=>{ cloudPromise=null; });   /* 失败后允许下次操作重试 */
  return cloudPromise;
}
function wishDate(iso){
  const d=new Date(iso); if(isNaN(d)) return '';
  const now=new Date();
  const same = d.getFullYear()===now.getFullYear() && d.getMonth()===now.getMonth() && d.getDate()===now.getDate();
  return same ? '今天' : fmt(d.getMonth()+1)+'-'+fmt(d.getDate());
}
function wishItemHTML(n,t,d){
  return `<div class="wish"><time>${esc(d)}</time><b>${esc(n)}</b><p>${esc(t)}</p></div>`;
}
function renderWishDefaults(){
  const box=$('#wishList'); if(!box) return;
  box.innerHTML=DEFAULT_WISH.map(w=>wishItemHTML(w.n,w.t,w.d)).join('');
}
function renderWishList(list){
  const box=$('#wishList'); if(!box) return;
  if(!list || !list.length){ renderWishDefaults(); return; }
  box.innerHTML=list.slice(0,WISH_LIMIT).map(w=>wishItemHTML(w.name,w.text,wishDate(w.created_at))).join('');
}
function wishErrorMsg(e,fallback){
  const code=e && (e.code || (e.error && e.error.code));
  if(code==='23514') return '称呼或祝福内容太长了，请缩短一点';
  if(code==='42501') return '祝福墙暂时受限，请稍后再试';
  return fallback;
}
async function loadWishes(silent){
  const box=$('#wishList'); if(!box) return;
  if(!box.children.length) box.textContent='祝福加载中…';
  try{
    const cloud=await getCloud();
    const { data, error }=await cloud.database
      .from('wishes')
      .select('id,name,text,created_at')
      .order('created_at', { ascending: false })
      .limit(WISH_LIMIT);
    if(error) throw error;
    renderWishList(data||[]);
    store.set('wishes_cache', data||[]);   /* 仅作断网时的展示缓存，不是数据源 */
  }catch(e){
    const cached=store.get('wishes_cache',null);
    if(Array.isArray(cached) && cached.length) renderWishList(cached);
    else renderWishDefaults();
    if(!silent) toast(wishErrorMsg(e,'祝福墙暂时连不上，先显示默认祝福'));
  }
}
loadWishes();

$('#wishSend').addEventListener('click',async ()=>{
  const btn=$('#wishSend');
  if(btn.disabled) return;
  const n=($('#wishName').value.trim()||'一位亲友').slice(0,10);
  const t=$('#wishText').value.trim();
  if(!t){ toast('写下一句祝福吧'); return; }
  const label=btn.textContent;
  btn.disabled=true; btn.textContent='送 出 中…';
  try{
    const cloud=await getCloud();
    const { error }=await cloud.database
      .from('wishes')
      .insert({ name:n, text:t })
      .select();
    if(error) throw error;
    $('#wishText').value=''; $('#wishName').value='';
    burst(6); toast('祝福已送到 ♥');
    await loadWishes(true);    /* 重新拉取云端列表：所有访客看到同一份祝福 */
  }catch(e){
    toast(wishErrorMsg(e,'祝福发送失败，请检查网络后再试'));
  }finally{
    btn.disabled=false; btn.textContent=label;
  }
});
function burst(n){
  for(let i=0;i<n;i++){
    const h=document.createElement('span'); h.className='heart'; h.textContent=i%3?'♥':'✦';
    h.style.left=(20+Math.random()*60)+'%'; h.style.top=(innerHeight*.55+Math.random()*120)+'px';
    h.style.animationDelay=(Math.random()*.5)+'s';
    document.body.appendChild(h); setTimeout(()=>h.remove(),2400);
  }
}

/* ============================================================
   12. 背景音乐：优先外部文件，否则内置五声音阶合成循环
   ============================================================ */
const Music = (()=>{
  // ★ 可替换素材：背景音乐直接读取 index.html 中 <audio id="bgm" src="..."> 的 src
  //   src 留空时自动使用内置五声音阶合成旋律（无需任何音乐文件）
  const audio=$('#bgm');
  const hasSrc=!!(audio && (audio.getAttribute('src')||'').trim());
  // ★ 背景音乐倍速：读取 config.js 的 bgmRate（1=原速，1.5=快 50%）
  //   preservesPitch = true：变速不变调（声音不会变尖），手机/电脑主流浏览器均支持
  const rate=Math.min(2,Math.max(0.5,Number(CONFIG.bgmRate)||1));
  function applyRate(){
    if(!audio) return;
    audio.preservesPitch=true; audio.webkitPreservesPitch=true; audio.mozPreservesPitch=true;
    audio.playbackRate=rate;
  }
  applyRate();
  let ctx=null, timer=null, on=false, synthOn=false;
  // 宫 商 角 徵 羽（C D E G A），柔和正弦 + 泛音，模拟古筝/风铃
  const scale=[523.25,587.33,659.25,783.99,880.00,783.99,659.25,587.33,
               523.25,659.25,783.99,880.00,783.99,659.25,587.33,523.25];
  let step=0;
  function note(){
    if(!synthOn||!ctx) return;
    const t=ctx.currentTime, f=scale[step%scale.length];
    [[f,.075,'sine'],[f/2,.032,'sine'],[f*2,.012,'sine']].forEach(([freq,vol,type])=>{
      const o=ctx.createOscillator(), g=ctx.createGain();
      o.type=type; o.frequency.value=freq;
      g.gain.setValueAtTime(0,t);
      g.gain.linearRampToValueAtTime(vol,t+.03);
      g.gain.exponentialRampToValueAtTime(.0001,t+2.1);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t+2.2);
    });
    step++; timer=setTimeout(note,680);
  }
  function startSynth(){
    try{
      ctx = ctx || new (window.AudioContext||window.webkitAudioContext)();
      if(ctx.state==='suspended') ctx.resume();
      synthOn=true; note();
    }catch(e){ /* 不支持则静音 */ }
  }
  return {
    play(){
      on=true;
      if(hasSrc){ applyRate(); audio.play().catch(()=>startSynth()); }
      else startSynth();
      $('#musicBtn').classList.add('spin');
    },
    pause(){
      on=false; if(audio) audio.pause(); synthOn=false; clearTimeout(timer);
      $('#musicBtn').classList.remove('spin');
    },
    toggle(){ on?this.pause():this.play(); },
    get state(){ return on; }
  };
})();
$('#musicBtn').addEventListener('click',()=>{
  Music.toggle(); toast(Music.state?'音乐已开启':'音乐已暂停');
});

/* ============================================================
   13. 主题切换（中式红 / 西式白）
   ============================================================ */
(function theme(){
  const t=store.get('theme','cn'); document.body.dataset.theme=t;
  $('#themeBtn').addEventListener('click',()=>{
    const next=document.body.dataset.theme==='cn'?'west':'cn';
    document.body.dataset.theme=next; store.set('theme',next);
    toast(next==='cn'?'已切换 · 中式赤绳':'已切换 · 西式白纱');
  });
})();

/* ============================================================
   14. 启封 / 滚动 / 导航
   ============================================================ */
/* ---------- 自动缓慢下滑 + 手动随时接管 ---------- */
const AutoScroll=(()=>{
  const btn=$('#scrollBtn');
  const reduce=window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SPEED=60; // 像素/秒，舒缓阅读速度
  let enabled=!reduce, holding=false, releaseTimer=null, started=false, acc=0, last=performance.now();
  function sync(){
    btn.classList.toggle('on',enabled);
    btn.classList.toggle('holding',enabled&&holding);
    btn.setAttribute('aria-pressed',String(enabled));
    btn.title=!enabled?'自动下滑已暂停，点击开启':holding?'手动操作中，稍后自动恢复':'自动下滑中，点击可暂停';
  }
  function hold(ms){
    holding=true; clearTimeout(releaseTimer);
    if(ms>0) releaseTimer=setTimeout(()=>{ holding=false; last=performance.now(); sync(); },ms);
    sync();
  }
  function isBusy(){
    const ae=document.activeElement;
    if(ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return true;
    return false;
  }
  function frame(now){
    const dt=Math.min(now-last,50); last=now;
    if(enabled && !holding && started && !document.hidden && !isBusy()){
      const max=document.documentElement.scrollHeight-innerHeight;
      if(scrollY<max-.5){
        acc+=SPEED*dt/1000;
        const px=Math.floor(acc);
        if(px>0){ window.scrollBy(0,px); acc-=px; }
      }else acc=0;
    }
    requestAnimationFrame(frame);
  }
  function start(){ started=true; last=performance.now(); sync(); }
  function pauseFor(ms){ if(enabled) hold(ms); }
  btn.addEventListener('click',()=>{
    enabled=!enabled; holding=false; clearTimeout(releaseTimer); acc=0; last=performance.now(); sync();
    toast(enabled?'已开启自动下滑 · 可随时手动滑动':'已暂停自动下滑 · 可手动滑动');
  });
  addEventListener('wheel',()=>pauseFor(4200),{passive:true});
  addEventListener('touchstart',()=>{ if(enabled){ holding=true; clearTimeout(releaseTimer); sync(); } },{passive:true});
  addEventListener('touchend',()=>pauseFor(3600),{passive:true});
  addEventListener('touchcancel',()=>pauseFor(3600),{passive:true});
  addEventListener('pointerdown',e=>{ if(e.pointerType==='mouse' && e.button===0) pauseFor(0); },{passive:true});
  addEventListener('pointerup',e=>{ if(e.pointerType==='mouse') pauseFor(3000); },{passive:true});
  addEventListener('pointercancel',e=>{ if(e.pointerType==='mouse') pauseFor(3000); },{passive:true});
  addEventListener('keydown',e=>{
    if(/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||'')) return;
    if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key)) pauseFor(4200);
  });
  document.addEventListener('visibilitychange',()=>{ last=performance.now(); });
  sync(); requestAnimationFrame(frame);
  return { start, pauseFor };
})();

$('#openBtn').addEventListener('click',()=>{
  $('#gate').classList.add('opened');
  $('#app').classList.add('ready');
  $('#topbar').classList.add('show');
  $('#dots').classList.add('show');
  Music.play();
  setTimeout(()=>{ observeReveal(); },400);
  AutoScroll.start();
});

const sections=$$('section[data-nav]');
$('#dots').innerHTML=sections.map((s,i)=>`<i data-i="${i}" title="${s.dataset.nav}"></i>`).join('');
$$('#dots i').forEach(d=>d.addEventListener('click',()=>{
  sections[+d.dataset.i].scrollIntoView({behavior:'smooth',block:'start'});
}));

function observeReveal(){
  if(!('IntersectionObserver' in window)){ $$('.reveal').forEach(el=>el.classList.add('in')); return; }
  const io=new IntersectionObserver(es=>{
    es.forEach(e=>{ if(e.isIntersecting) e.target.classList.add('in'); });
  },{threshold:.12});
  $$('.reveal').forEach(el=>io.observe(el));
  const navIo=new IntersectionObserver(es=>{
    es.forEach(e=>{
      if(e.isIntersecting){
        const i=sections.indexOf(e.target);
        $$('#dots i').forEach((d,k)=>d.classList.toggle('on',k===i));
      }
    });
  },{threshold:.45});
  sections.forEach(s=>navIo.observe(s));
}
addEventListener('scroll',()=>{
  const max=document.documentElement.scrollHeight-innerHeight;
  $('#progress').style.width=(max>0?scrollY/max*100:0)+'%';
},{passive:true});

/* ★ 键盘灯箱切换已移除（不允许点开照片详情） */
