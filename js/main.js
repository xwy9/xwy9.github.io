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
  const box=$('#particles'); let html='';
  for(let i=0;i<22;i++){
    const left=Math.random()*100, dur=9+Math.random()*11, delay=-Math.random()*20;
    const drift=(Math.random()*160-80)|0, size=(9+Math.random()*9)|0;
    html+=`<span class="petal${i%3===0?' alt':''}" style="left:${left}%;width:${size}px;height:${size}px;
      animation-duration:${dur}s;animation-delay:${delay}s;--drift:${drift}px"></span>`;
  }
  for(let i=0;i<16;i++){
    html+=`<span class="spark" style="left:${Math.random()*100}%;top:${Math.random()*100}%;
      animation-delay:${-Math.random()*4}s;animation-duration:${3+Math.random()*3}s"></span>`;
  }
  box.innerHTML=html;
})();

/* ============================================================
   4. 文案填充
   ============================================================ */
$('#gateDate').textContent = CONFIG.dateText.replace(/（.*?）/,'');
$('#gateNames').textContent = CONFIG.groom+' & '+CONFIG.bride+' 敬邀';
$('#cGroom').textContent = CONFIG.groom;
$('#cBride').textContent = CONFIG.bride;
$('#cDate').textContent = CONFIG.dateText;
$('#cLunar').textContent = CONFIG.lunar;
$('#lDate').textContent = CONFIG.dateText;
$('#lVenue').textContent = CONFIG.venue;
$('#lSign').textContent = CONFIG.groom+' & '+CONFIG.bride+' 敬上';
$('#endSign').textContent = CONFIG.groom+' & '+CONFIG.bride+' · '+CONFIG.dateText.slice(0,11);
$('#venueName').textContent = CONFIG.venue;
$('#venueAddr').innerHTML = esc(CONFIG.address).replace(/·/g,'<br>');
$('#mapLabel').textContent = CONFIG.hall;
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
      <p class="ji"><b>忌</b><span>开市 安床 安葬 修坟</span></p>
    </div>
    <div class="cal-meta"><span>丙午年 · 辛丑月 · 庚戌日</span><span>冲龙煞北</span></div>
    <div class="cal-shichen">吉时 · 寅 辰 巳 申 酉 亥</div>
    <div class="cal-note">是日送神，恰逢南方小年</div>`;
})();

/* ============================================================
   6. 故事时间轴
   ============================================================ */
const storyArt = [
  'linear-gradient(120deg,#F6D9C6,#E8A79A)',
  'linear-gradient(120deg,#EFE0BE,#C9A24A)',
  'linear-gradient(120deg,#F3C9C0,#A8232A)',
  'linear-gradient(120deg,#FBEBCB,#D8B45C)'
];
let localPhotos=[], lbPhotos=[];
const localPhotoURLs=new Map();
function renderTimeline(){
  lbPhotos=[];
  $('#timeline').innerHTML = CONFIG.story.map((it,i)=>{
    const local=localPhotos.filter(p=>p.chapter===i).map(p=>({src:localPhotoURLs.get(p.id),id:p.id}));
    const fixed=(it.photos||[]).filter(Boolean).map(p=>{
      const key=String(p);
      return {src:EMBEDDED_PHOTOS[key]||key,id:''};
    });
    const shots=[...fixed,...local];
    const n=shots.length, title=it.title.replace(/\s+/g,'');
    const btn=(p,k,extra='')=>{
      const lb=lbPhotos.push({src:p.src,cap:title+' · 第 '+(k+1)+' 张'})-1;
      return `<button type="button" class="story-photo ${extra}" data-lb="${lb}" aria-label="查看${esc(title)}第${k+1}张照片">
        <img src="${esc(p.src)}" alt="${esc(CONFIG.groom)}与${esc(CONFIG.bride)} · ${esc(title)}" loading="lazy">
        ${extra.includes('story-hero')?`<span class="photo-count">${String(k+1).padStart(2,'0')} / ${String(n).padStart(2,'0')}</span>`:''}
        ${p.id?`<span class="story-del" data-del="${esc(p.id)}" role="button" tabindex="0" aria-label="删除这张照片">×</span>`:''}
      </button>`;
    };
    let media='', mode=it.layout||'';
    if(mode==='quad' && n!==4) mode='';
    if(mode==='duo-triptych' && n!==5) mode='';
    if(mode==='hero-columns' && n!==8) mode='';
    if(mode==='hero-quad' && n!==5) mode='';
    if(mode==='hero-triptych' && (n<4 || (n-1)%3!==0)) mode='';
    if(!mode) mode=n===1?'single':n===2?'pair':n===3?'trio':n>3?'masonry':'none';
    if(mode==='duo-triptych'){
      media=`<div class="story-duo">${shots.slice(0,2).map((p,k)=>btn(p,k)).join('')}</div>
        <div class="story-triptych">${shots.slice(2).map((p,k)=>btn(p,k+2)).join('')}</div>`;
    }else if(mode==='hero-quad'){
      media=btn(shots[0],0,'story-hero')+`<div class="story-gallery" data-mode="${n-1===4?'quad':(n-1===2?'pair':'trio')}">${shots.slice(1).map((p,k)=>btn(p,k+1)).join('')}</div>`;
    }else if(mode==='hero-columns'){
      media=btn(shots[0],0,'story-hero')+`<div class="story-columns">
        <div class="masonry-col col-narrow">${shots.slice(1,5).map((p,k)=>btn(p,k+1)).join('')}</div>
        <div class="masonry-col col-wide">${shots.slice(5).map((p,k)=>btn(p,k+5)).join('')}</div>
      </div>`;
    }else if(mode==='hero-triptych'){
      media=btn(shots[0],0,'story-hero')+`<div class="story-triptych">${shots.slice(1).map((p,k)=>btn(p,k+1)).join('')}</div>`;
    }else if(mode==='masonry'){
      media=`<div class="story-masonry">${shots.map((p,k)=>btn(p,k)).join('')}</div>`;
    }else if(mode!=='none'){
      media=`<div class="story-gallery" data-mode="${mode}">${shots.map((p,k)=>btn(p,k)).join('')}</div>`;
    }else{
      media=`<div class="tl-art" style="background:${storyArt[i%4]};position:relative;overflow:hidden">
        <svg width="100%" height="100%" viewBox="0 0 300 76" preserveAspectRatio="xMidYMid slice" fill="none" opacity=".5">
          <circle cx="42" cy="60" r="34" fill="#FFF6E8" opacity=".35"/>
          <circle cx="250" cy="20" r="24" fill="#FFF6E8" opacity=".28"/>
          <path d="M0 62 Q60 42 120 60 T300 52" stroke="#FFF6E8" stroke-width="1.5" opacity=".7"/>
          <path d="M150 56c-8-12-2-24 8-30 2 12 8 20 8 30" stroke="#FFF6E8" stroke-width="1.4"/>
        </svg>
      </div>`;
    }
    return `<article class="tl-item" style="--hero-focus:${esc(it.focus||'50%')}">
      <div class="tl-head"><span class="tl-date">${esc(it.date)}</span><span class="tl-no">${String(i+1).padStart(2,'0')}</span></div>
      <h3 class="tl-title">${esc(it.title)}</h3>
      <p class="tl-text">${esc(it.text)}</p>
      ${it.sub?`<p class="tl-sub">${esc(it.sub)}</p>`:''}
      ${media}
    </article>`;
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
  const ph=e.target.closest('.story-photo');
  if(ph) openLB(+ph.dataset.lb);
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
   8. 故事照片灯箱
   ============================================================ */
let lbIndex=0;
function openLB(n){
  if(!lbPhotos.length) return;
  lbIndex=(n+lbPhotos.length)%lbPhotos.length;
  const item=lbPhotos[lbIndex], img=$('#lbImg');
  img.style.animation='none'; void img.offsetWidth; img.style.animation='';
  img.src=item.src; img.alt=item.cap;
  img.style.cssText='max-width:100%;width:auto;max-height:66vh;border-radius:12px;object-fit:contain;box-shadow:0 20px 60px rgba(0,0,0,.5);animation:zoomIn .45s cubic-bezier(.2,.8,.3,1)';
  $('#lbCap').textContent=item.cap;
  $('#lbCnt').textContent=(lbIndex+1)+' / '+lbPhotos.length;
  $('#lightbox').classList.add('on');
}
$('#lbPrev').onclick=()=>openLB(lbIndex-1);
$('#lbNext').onclick=()=>openLB(lbIndex+1);
$('#lbClose').onclick=()=>$('#lightbox').classList.remove('on');
$('#lightbox').addEventListener('click',e=>{ if(e.target.id==='lightbox') $('#lightbox').classList.remove('on'); });
let touchX=0;
$('#lightbox').addEventListener('touchstart',e=>touchX=e.touches[0].clientX,{passive:true});
$('#lightbox').addEventListener('touchend',e=>{
  const d=e.changedTouches[0].clientX-touchX;
  if(Math.abs(d)>40) openLB(lbIndex+(d<0?1:-1));
});

/* ============================================================
   9. 微电影 / 照片电影
   ============================================================ */
(function film(){
  const video=$('#wVideo'), fallback=$('#filmFallback'), cover=$('#playCover'), loading=$('#filmLoading'), note=$('#filmNote');
  // ★ 可替换素材：微电影路径直接读取 index.html 中 <video id="wVideo" src="..."> 的 src
  const videoSrc=(video.getAttribute('src')||'').trim();
  const poster=EMBEDDED_PHOTOS['p022-3']||'';
  if(poster){
    cover.style.backgroundImage=`linear-gradient(180deg,rgba(40,26,22,.14),rgba(40,26,22,.6)),url("${poster}")`;
  }
  const slides = ART.slice(0,5);
  fallback.innerHTML = slides.map((a,i)=>
    `<div class="film-slide${i===0?' on':''}" style="background-image:url('data:image/svg+xml;utf8,${encodeURIComponent(artSVG(a,90+i))}')"></div>`).join('');
  let cur=0, timer=null, videoStarted=false;
  function fmtDur(sec){
    const m=Math.floor(sec/60), s=Math.round(sec%60);
    return m+':'+String(s).padStart(2,'0');
  }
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
  function startVideo(){
    fallback.style.display='none';
    video.style.display='block';
    if(poster) video.poster=poster;
    loading.classList.add('on');
    const loadTxt=loading.querySelector('span');
    if(loadTxt) loadTxt.textContent='影 片 加 载 中';
    let failed=false;
    const fail=()=>{ if(failed) return; failed=true; useFallback('视频未能加载，已切换照片电影'); };
    video.addEventListener('loadedmetadata',()=>{
      if(isFinite(video.duration)) note.textContent=`微电影时长 ${fmtDur(video.duration)} · 支持全屏观看`;
    },{once:true});
    video.addEventListener('playing',()=>loading.classList.remove('on'),{once:true});
    video.addEventListener('error',fail,{once:true});
    const begin=src=>{
      video.src=src; video.load();
      const p=video.play();
      if(p&&p.catch) p.catch(()=>{
        loading.classList.remove('on');
        note.textContent='请点击播放键观看微电影 · 支持全屏';
        /* 浏览器拦截自动播放时保留原生控件，宾客再点一次播放键即可 */
      });
    };
    if(!videoStarted){
      videoStarted=true;
      /* ★ 修复：本地以 file:// 双击打开时，fetch 本地文件会被浏览器拦截，
         失败后再对同一 video 设 src+load 会卡在 NETWORK_LOADING 无法播放。
         因此本地环境直接设置 src；线上环境仍走 fetch→Blob（兼容 iOS/微信直连失败）。 */
      const isLocalFile = location.protocol === 'file:';
      if(!isLocalFile && window.fetch){
        /* 线上托管不支持 Range 分段，iOS / 微信内直连常会失败：先整段取回为本地 Blob 再播放，进度可见 */
        fetch(videoSrc,{credentials:'same-origin'})
          .then(res=>{
            if(!res.ok) throw new Error('HTTP '+res.status);
            if(!res.body||!res.body.getReader) return res.blob();
            const total=+res.headers.get('Content-Length')||0;
            const reader=res.body.getReader(), chunks=[]; let got=0;
            return (function pump(){
              return reader.read().then(({done,value})=>{
                if(done) return new Blob(chunks,{type:'video/mp4'});
                chunks.push(value); got+=value.length;
                if(loadTxt&&total) loadTxt.textContent='影 片 加 载 中 '+Math.min(99,Math.round(got/total*100))+'%';
                return pump();
              });
            })();
          })
          .then(blob=>{
            if(failed) return;
            if(loadTxt) loadTxt.textContent='影 片 加 载 中';
            begin(URL.createObjectURL(blob));
          })
          .catch(()=>{
            if(failed) return;
            begin(videoSrc);
          });
      }else{
        begin(videoSrc);
      }
    }else{
      const p=video.play();
      if(p&&p.catch) p.catch(()=>{ loading.classList.remove('on'); note.textContent='请点击播放键观看微动漫 · 支持全屏'; });
    }
  }
  function playFilm(){
    cover.classList.add('hide');
    if(videoSrc) startVideo();
    else { note.textContent='照片电影轮播中'; startSlides(); }
  }
  cover.addEventListener('click',playFilm);
  cover.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); playFilm(); } });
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

const DEFAULT_WISH=[
  {n:'家人',t:'愿你们岁岁常欢愉，年年皆胜意。',d:'已送达'},
  {n:'同事',t:'新婚大囍，百年好合！',d:'已送达'}
];
function renderWish(){
  const list=store.get('wishes',DEFAULT_WISH);
  $('#wishList').innerHTML=list.slice(0,12).map(w=>
    `<div class="wish"><time>${esc(w.d)}</time><b>${esc(w.n)}</b><p>${esc(w.t)}</p></div>`).join('');
}
renderWish();
$('#wishSend').addEventListener('click',()=>{
  const n=$('#wishName').value.trim()||'一位亲友', t=$('#wishText').value.trim();
  if(!t){ toast('写下一句祝福吧'); return; }
  const list=store.get('wishes',DEFAULT_WISH);
  list.unshift({n,t,d:'刚刚'});
  store.set('wishes',list.slice(0,30));
  $('#wishText').value=''; $('#wishName').value='';
  renderWish(); burst(6); toast('祝福已送到 ♥');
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
      if(hasSrc){ audio.play().catch(()=>startSynth()); }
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
  const SPEED=22; // 像素/秒，舒缓阅读速度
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
    if($('#lightbox').classList.contains('on')) return true;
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

// 键盘：左右切换灯箱，Esc 关闭
addEventListener('keydown',e=>{
  if(!$('#lightbox').classList.contains('on')) return;
  if(e.key==='ArrowLeft') openLB(lbIndex-1);
  if(e.key==='ArrowRight') openLB(lbIndex+1);
  if(e.key==='Escape') $('#lightbox').classList.remove('on');
});
