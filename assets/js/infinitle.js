/* Infinitle assistant v1 - runs entirely in the browser on this site's own JSON data.
   No external requests, no API keys, no cookies, no tracking. */
(function(){
'use strict';
if(window.__infinitle) return; window.__infinitle = true;
var esc = function(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); };
var STOP = new RegExp('^(?:'+('a an the and or of to in on at near with for from by me my our we i you your it its is are was were be do does did can could would should will '+
 'show find list give get tell want wanna need looking look search any some all which what where who how many much more most less than also please there here have has had '+
 'that this these those one ones kids kid child children son daughter family best top good great nice cheap cheapest affordable budget under below over above '+
 'around about between max maximum min minimum least up upto per year yearly month annual aed usd sar qar bhd omr kwd dollar dollars dirham dirhams '+
 'million thousand rated rating ratings fee fees tuition price prices priced cost costs curriculum curricula language languages teach teaches teaching taught '+
 'school schools project projects development developments community communities property properties real estate new gulf gcc middle east area areas city cities '+
 'country countries type types status handover delivery delivered lowest highest sorted option options recommend suggestions suggest something anything everything stuff things thing').split(' ').join('|')+')$');

/* ---- shared parsing helpers ---- */
var MULT = {k:1e3,thousand:1e3,m:1e6,mn:1e6,million:1e6,b:1e9,billion:1e9};
var CURW = {aed:'AED',dh:'AED',dhs:'AED',dirham:'AED',dirhams:'AED',usd:'USD','us$':'USD','$':'USD',dollar:'USD',dollars:'USD',sar:'SAR',riyal:'SAR',riyals:'SAR',qar:'QAR',bhd:'BHD',bd:'BHD',omr:'OMR',kwd:'KWD'};
/* finds money amounts, e.g. "under AED 60,000", "$1.5m", "below 40k", "between 20k and 40k". Returns {min,max,cur,rest} */
function parseMoney(q){
  var re=/(?:(aed|usd|sar|qar|bhd|omr|kwd|us\$|\$|dhs?)\s*)?(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(k|m|mn|million|thousand|billion|b)?\b\s*(aed|usd|dollars?|dirhams?|sar|riyals?|qar|bhd|bd|omr|kwd|dhs?)?/g;
  var m, found=[], rest=q;
  while((m=re.exec(q))){
    var raw=m[2].replace(/,/g,''), val=parseFloat(raw), suf=m[3]&&m[3].toLowerCase(), cur=(m[1]||m[4]||'').toLowerCase();
    if(suf) val*=MULT[suf];
    var isYear = !suf && !cur && /^20[0-4]\d$/.test(raw);
    if(isYear || (!suf && !cur && val<1000) ) continue;
    var before=q.slice(Math.max(0,m.index-24),m.index);
    var dir = /(under|below|less than|up to|upto|max(?:imum)?|at most|within|cheaper than|no more than|<)\s*(?:aed|usd|us\$|\$|sar|qar|\s)*$/.test(before) ? 'max'
            : /(over|above|more than|at least|min(?:imum)?|from|starting|>)\s*(?:aed|usd|us\$|\$|sar|qar|\s)*$/.test(before) ? 'min' : '';
    found.push({val:val,cur:CURW[cur]||'',dir:dir,text:m[0],idx:m.index});
  }
  if(!found.length) return {rest:q};
  var out={cur:'',rest:q};
  found.forEach(function(f){ if(f.cur && !out.cur) out.cur=f.cur; });
  if(found.length>=2 && /between|from .* to|\bto\b|-/.test(q)){
    var a=found[0].val,b=found[1].val; out.min=Math.min(a,b); out.max=Math.max(a,b);
  } else {
    var f=found[0]; if(f.dir==='min') out.min=f.val; else out.max=f.val;
  }
  found.slice(0,2).forEach(function(f){ out.rest=out.rest.replace(f.text,' '); });
  out.rest=out.rest.replace(/\b(under|below|less than|up to|upto|max(?:imum)?|at most|within|cheaper than|no more than|over|above|more than|at least|min(?:imum)?|starting|between)\b/g,' ');
  return out;
}
function take(q, re){ var m=q.match(re); return m ? {hit:m, rest:q.replace(re,' ')} : null; }
function tokens(rest){ return rest.split(/[^a-z0-9\u0600-\u06ff'\-]+/).filter(function(t){ return t && t.length>1 && !STOP.test(t) && !/^(in|and|of|or)$/.test(t); }); }
function stem(t){ return t.replace(/'s$/,'').replace(/ies$/,'y').replace(/s$/,''); }
function wordRe(w){ var b=stem(w).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); return new RegExp('(?:^|[^a-z0-9])'+b+'(?:s|es|ies|y)?(?![a-z0-9])'); }
function fmtN(n){ return Math.round(n).toLocaleString('en-US'); }

/* ---- UI ---- */
var CSS = [
'.inf-btn{position:fixed;right:18px;bottom:18px;z-index:70;display:flex;align-items:center;gap:8px;height:54px;padding:0 18px 0 8px;border:0;border-radius:999px;background:#fff;color:#1C1633;font:600 14px/1 var(--sans,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif);cursor:pointer;box-shadow:0 6px 24px rgba(28,22,51,.28),0 0 0 2px rgba(255,255,255,.9);transition:transform .15s,bottom .25s}',
'.inf-btn:hover{transform:translateY(-2px)}.inf-btn:focus-visible,.inf-panel button:focus-visible,.inf-panel input:focus-visible,.inf-panel a:focus-visible{outline:3px solid #E5447F;outline-offset:2px}',
'.inf-btn img{width:46px;height:auto;display:block}',
'.inf-spin{display:inline-grid;place-items:center;perspective:180px;flex:none;line-height:0}',
'.inf-spin img{transform-origin:50% 50%;animation:inf-face-spin 5.5s ease-in-out infinite;backface-visibility:visible;will-change:transform}',
'@keyframes inf-face-spin{0%,72%{transform:rotateY(0deg)}94%{transform:rotateY(360deg)}100%{transform:rotateY(360deg)}}',
'@keyframes inf-face-spin-once{from{transform:rotateY(0deg)}to{transform:rotateY(360deg)}}',
'.inf-btn:hover .inf-spin img,.inf-logo:hover .inf-spin img,.network:hover .inf-spin img,.inf-spin:hover img{animation:inf-face-spin-once 1.2s ease-in-out}',
'.inf-panel{position:fixed;right:18px;bottom:84px;z-index:71;width:392px;max-width:calc(100vw - 20px);height:min(600px,calc(100vh - 110px));display:none;flex-direction:column;background:var(--ivory,#faf8f3);color:var(--ink,#0E1726);border:1px solid rgba(28,22,51,.14);border-radius:18px;box-shadow:0 24px 60px rgba(14,23,38,.35);overflow:hidden;font:400 14px/1.45 var(--sans,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif)}',
'.inf-panel.open{display:flex}',
'.inf-head{display:flex;align-items:center;gap:10px;padding:10px 12px;background:var(--ink,#0E1726);color:#fff}',
'.inf-head .inf-logo{flex:none;width:52px;height:38px;border-radius:12px;background:#fff;display:grid;place-items:center}.inf-head .inf-logo img{width:42px;display:block}',
'.inf-head b{display:block;font-size:15px;line-height:1.2}.inf-head small{display:block;font-size:11.5px;opacity:.75;line-height:1.25}',
'.inf-head .inf-x{margin-left:auto;background:none;border:0;color:#fff;font-size:26px;line-height:1;cursor:pointer;padding:4px 8px;border-radius:8px}.inf-head .inf-x:hover{background:rgba(255,255,255,.14)}',
'.inf-log{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:10px;-webkit-overflow-scrolling:touch}',
'.inf-m{max-width:92%;padding:9px 12px;border-radius:14px;word-wrap:break-word;overflow-wrap:anywhere}',
'.inf-m.bot{align-self:flex-start;background:#fff;border:1px solid var(--line,#e7e2d8);border-top-left-radius:4px}',
'.inf-m.me{align-self:flex-end;background:var(--ink,#0E1726);color:#fff;border-top-right-radius:4px}',
'.inf-m p{margin:0 0 6px}.inf-m p:last-child{margin-bottom:0}',
'.inf-int{display:flex;flex-wrap:wrap;gap:4px;margin:2px 0 8px}.inf-int span{font-size:11.5px;background:#f1ece0;border:1px solid var(--line,#e7e2d8);border-radius:999px;padding:1px 8px;color:#4a4a55}',
'.inf-res{display:block;margin:6px 0 0;padding:8px 10px;border:1px solid var(--line,#e7e2d8);border-radius:10px;background:var(--ivory,#faf8f3);text-decoration:none;color:inherit}',
'.inf-res:hover{border-color:var(--gold,#b08d4c);box-shadow:0 2px 8px rgba(14,23,38,.08)}.inf-res b{display:block;font-size:14px;color:var(--ink,#0E1726)}.inf-res span{display:block;font-size:12.5px;color:#5a6270;margin-top:1px}',
'.inf-all{display:inline-block;margin-top:8px;font-weight:600;color:var(--ink,#0E1726);text-decoration:underline;text-underline-offset:2px}',
'.inf-note{font-size:12.5px;color:#5a6270}',
'.inf-ex{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.inf-ex button{font:inherit;font-size:12.5px;text-align:left;background:#fff;color:var(--ink,#0E1726);border:1px solid var(--gold,#b08d4c);border-radius:999px;padding:5px 11px;cursor:pointer}.inf-ex button:hover{background:var(--ink,#0E1726);color:#fff}',
'.inf-form{display:flex;gap:8px;padding:10px 12px;border-top:1px solid var(--line,#e7e2d8);background:#fff}',
'.inf-form input{flex:1;min-width:0;font:inherit;font-size:16px;border:1px solid var(--line,#d9d3c4);border-radius:999px;padding:9px 14px;color:var(--ink,#0E1726);background:#fff}',
'.inf-form button{flex:none;font:inherit;font-weight:700;border:0;border-radius:999px;padding:0 16px;background:linear-gradient(135deg,#6A3DF0,#E5447F 60%,#FF8A3D);color:#fff;cursor:pointer}',
'.inf-foot{padding:5px 12px 8px;text-align:center;font-size:11.5px;color:#7a808c;background:#fff}',
'@media (max-width:640px){.inf-btn{right:12px;bottom:12px;width:56px;height:56px;padding:0;justify-content:center}.inf-btn img{width:42px}.inf-btn .inf-lbl{display:none}',
'.inf-panel{left:8px;right:8px;width:auto;max-width:none;bottom:8px;height:min(78vh,calc(100vh - 24px));height:min(78dvh,calc(100dvh - 24px))}.inf-btn.inf-hide{display:none}}',
'@media (prefers-reduced-motion:reduce){.inf-btn{transition:none}.inf-spin img,.inf-btn:hover .inf-spin img,.inf-logo:hover .inf-spin img,.network:hover .inf-spin img,.inf-spin:hover img{animation:none!important}}'
].join('\n');

function boot(SITE){
  var st=document.createElement('style'); st.textContent=CSS; document.head.appendChild(st);
  var btn=document.createElement('button'); btn.type='button'; btn.className='inf-btn'; btn.setAttribute('aria-label','Ask Infinitle, the assistant'); btn.setAttribute('aria-expanded','false'); btn.setAttribute('aria-controls','inf-panel');
  btn.innerHTML='<span class="inf-spin"><img src="assets/img/infinitle-logo.svg" alt="" width="46" height="32"></span><span class="inf-lbl">Ask Infinitle</span>';
  var pan=document.createElement('div'); pan.className='inf-panel'; pan.id='inf-panel'; pan.setAttribute('role','dialog'); pan.setAttribute('aria-label','Infinitle assistant');
  pan.innerHTML='<div class="inf-head"><div class="inf-logo"><span class="inf-spin"><img src="assets/img/infinitle-logo.svg" alt="" width="42" height="29"></span></div><div><b>Infinitle</b><small>'+esc(SITE.tagline)+'</small></div><button type="button" class="inf-x" aria-label="Close assistant">&times;</button></div>'+
   '<div class="inf-log" role="log" aria-live="polite"></div>'+
   '<form class="inf-form" autocomplete="off"><input type="text" name="q" placeholder="'+esc(SITE.placeholder)+'" aria-label="Ask Infinitle a question" maxlength="200"><button type="submit">Ask</button></form>'+
   '<div class="inf-foot">Powered by Infinitle</div>';
  document.body.appendChild(pan); document.body.appendChild(btn);
  document.querySelectorAll('.network img, .site-footer img[src*="infinitle-logo"]').forEach(function(img){
    if(img.closest('.inf-spin')) return;
    var w=document.createElement('span'); w.className='inf-spin';
    img.parentNode.insertBefore(w,img); w.appendChild(img);
  });
  var log=pan.querySelector('.inf-log'), form=pan.querySelector('form'), inp=form.q, data=null, loading=null, started=false;
  function add(cls,html){ var d=document.createElement('div'); d.className='inf-m '+cls; d.innerHTML=html; log.appendChild(d); log.scrollTop=log.scrollHeight; return d; }
  function load(){ if(data) return Promise.resolve(data); if(!loading) loading=fetch(SITE.dataUrl).then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); }).then(function(j){ data=SITE.prepare(j); return data; }); return loading; }
  function start(){
    if(started) return; started=true;
    var ex=SITE.examples.map(function(e){ return '<button type="button">'+esc(e)+'</button>'; }).join('');
    add('bot','<p>'+esc(SITE.intro)+'</p><p class="inf-note">Try one of these:</p><div class="inf-ex">'+ex+'</div>');
    load().catch(function(){});
  }
  function open(){ pan.classList.add('open'); btn.setAttribute('aria-expanded','true'); btn.classList.add('inf-hide'); start(); setTimeout(function(){ inp.focus({preventScroll:true}); },30); }
  function close(){ pan.classList.remove('open'); btn.setAttribute('aria-expanded','false'); btn.classList.remove('inf-hide'); btn.focus({preventScroll:true}); }
  btn.addEventListener('click',open);
  pan.querySelector('.inf-x').addEventListener('click',close);
  document.addEventListener('keydown',function(e){ if(e.key==='Escape' && pan.classList.contains('open')) close(); });
  log.addEventListener('click',function(e){ var b=e.target.closest('.inf-ex button'); if(b) ask(b.textContent); });
  form.addEventListener('submit',function(e){ e.preventDefault(); var q=inp.value.trim(); if(q){ inp.value=''; ask(q); } });
  function ask(q){
    add('me',esc(q));
    var wait=add('bot','<span class="inf-note">Searching the directory…</span>');
    load().then(function(d){
      var r; try{ r=SITE.answer(q,d); }catch(err){ r={html:'<p>Sorry, something went wrong while searching. Please try the filters on the directory page.</p>'}; if(window.console) console.warn('Infinitle',err); }
      wait.innerHTML=r.html; log.scrollTop=log.scrollHeight;
    }).catch(function(){ wait.innerHTML='<p>I could not load the directory data just now. Please try again in a moment.</p>'; });
  }
  /* lift the button above this site's fixed compare bar on small screens */
  var bar=document.querySelector('.compare-bar,.tray');
  if(bar && window.MutationObserver){ var sync=function(){ var up=bar.classList.contains('show') && window.matchMedia('(max-width:640px)').matches; btn.style.bottom= up ? (bar.offsetHeight+28)+'px' : ''; }; new MutationObserver(sync).observe(bar,{attributes:true,attributeFilter:['class']}); window.addEventListener('resize',sync); sync(); }
}
window.__infinitleBoot = boot;
/* ---- InternationalSchools.ae adapter ---- */
(function(){
var RO={'Outstanding':5,'Very Good':4,'Good':3,'Acceptable':2,'Weak':1};
var EM=[['Dubai',/\bdubai\b/],['Abu Dhabi',/\babu\s?dhabi\b/],['Sharjah',/\bsharjah\b/],['Ras Al Khaimah',/\bras al khaimah\b|\brak\b/],['Ajman',/\bajman\b/],['Umm Al Quwain',/\bumm al quwain\b|\buaq\b/],['Fujairah',/\bfujairah\b/]];
var CUR=[['British',/\bbritish\b|\buk\b|\bigcse\b|\bgcse\b|\ba[- ]levels?\b/],['American',/\bamerican\b|\busa\b|\bu\.s\.?\b/],['IB',/\bib\b|international baccalaureate/],['Indian',/\bindian\b|\bcbse\b|\bicse\b/],['SABIS',/\bsabis\b/],['Pakistani',/\bpakistani\b/],['Philippine',/\bphilippine\b|\bfilipino curriculum\b/],['Australian',/\baustralian\b/],['Canadian',/\bcanadian\b/],['Iranian',/\biranian\b/],['Japanese',/\bjapanese\b/],['Bangladeshi',/\bbangladeshi\b/],['Russian',/\brussian\b/],['Italian',/\bitalian\b/],['German',/\bgerman\b/],['French',/\bfrench\b/],['Spanish',/\bspanish\b/],['BTEC',/\bbtec\b/],['UAE MoE',/\bmoe\b|\bministry\b/]];
var LANG=[['English',/\benglish\b/],['Arabic',/\barabic\b/],['French',/\bfrench\b/],['Hindi',/\bhindi\b/],['Spanish',/\bspanish\b/],['Malayalam',/\bmalayalam\b/],['German',/\bgerman\b/],['Urdu',/\burdu\b/],['Mandarin Chinese',/\bmandarin\b|\bchinese\b/],['Tamil',/\btamil\b/],['Filipino',/\bfilipino\b|\btagalog\b/],['Russian',/\brussian\b/],['Bengali',/\bbengali\b|\bbangla\b/],['Telugu',/\btelugu\b/],['Sanskrit',/\bsanskrit\b/]];
var LANGONLY={English:1,Arabic:1,Hindi:1,Malayalam:1,Urdu:1,'Mandarin Chinese':1,Tamil:1,Filipino:1,Bengali:1,Telugu:1,Sanskrit:1};
var BUDGETS=[15000,25000,40000,60000,80000,100000];
function feeLow(s){ var f=s.fees; return f? (f.min!=null?f.min:(f.avg!=null?f.avg:f.max)) : null; }
function feeHigh(s){ var f=s.fees; return f? (f.max!=null?f.max:(f.avg!=null?f.avg:f.min)) : null; }
function feeText(s){ var f=s.fees; if(!f||feeLow(s)==null) return 'Fees not published';
  var y=(f.year&&/^\d{4}(-\d{2,4})?$/.test(f.year))?' ('+f.year+')':''; if(f.min&&f.max&&f.min!==f.max) return 'AED '+fmtN(f.min)+' to '+fmtN(f.max)+' a year'+y; if(f.avg) return 'AED '+fmtN(f.avg)+' a year (average)'+y; return 'AED '+fmtN(f.min||f.max)+' a year'+y; }
function ratingOf(s){ return s.rating&&s.rating.value ? s.rating.value : ''; }

function answer(raw,D){
  var q=' '+raw.toLowerCase().replace(/[“”"]/g,' ').replace(/\s+/g,' ')+' ';
  var chips=[], f={em:[],cur:[],lang:[],minRating:'',sort:'',max:null,min:null,intl:true}, rest=q, t;
  if(/^\s*(hi|hello|hey|salam|marhaba|thanks|thank you)\W*\s*$/.test(q)) return {html:'<p>Hello! Ask me about international schools in the UAE, for example by emirate, curriculum, language, rating or yearly fee.</p>'+exHtml()};
  // money first (so numbers are not read as anything else)
  var mny=parseMoney(rest); rest=mny.rest; f.max=mny.max==null?null:mny.max; f.min=mny.min==null?null:mny.min;
  if(mny.cur && mny.cur!=='AED'){ return {html:'<p>Fees on this site are in UAE dirhams (AED). Could you give your budget in AED, for example &ldquo;under AED 40,000&rdquo;?</p>'}; }
  if(f.max!=null) chips.push('Entry fee up to AED '+fmtN(f.max)); if(f.min!=null) chips.push('Fee from AED '+fmtN(f.min));
  EM.forEach(function(e){ if(e[1].test(rest)){ f.em.push(e[0]); rest=rest.replace(e[1],' '); } });
  var alAin=false; if(/\bal ain\b/.test(rest)){ alAin=true; rest=rest.replace(/\bal ain\b/,' '); if(f.em.indexOf('Abu Dhabi')<0) f.em.push('Abu Dhabi'); }
  if(f.em.length) chips.push(f.em.join(' / ')+(alAin?' (Al Ain area)':'')); else if(alAin) chips.push('Al Ain');
  var langCue=/\b(teach|teaches|teaching|taught|speak|speaks|speaking|language|languages|bilingual|learn|learning|lessons|classes|tongue)\b/.test(rest);
  // language / curriculum
  LANG.forEach(function(L){ if(L[1].test(rest)){ var onlyLang=LANGONLY[L[0]]; var isCurAlso=CUR.some(function(c){return c[0]===L[0];});
      if(onlyLang || langCue || !isCurAlso){ f.lang.push(L[0]); rest=rest.replace(L[1],' '); } } });
  CUR.forEach(function(C){ if(C[1].test(rest)){ f.cur.push(C[0]); rest=rest.replace(C[1],' '); } });
  if(f.cur.length) chips.push(f.cur.join(' or ')+' curriculum'); if(f.lang.length) chips.push('Teaches '+f.lang.join(' and '));
  if(f.cur.indexOf('UAE MoE')>=0 || /\b(all schools|private schools|local schools)\b/.test(rest)) f.intl=false;
  // rating
  if(t=take(rest,/\boutstanding\b/)){ f.minRating='Outstanding'; rest=t.rest; }
  else if(t=take(rest,/\bvery good\b/)){ f.minRating='Very Good'; rest=t.rest; }
  else if(t=take(rest,/\bgood\b/)){ f.minRating='Good'; rest=t.rest; }
  else if(t=take(rest,/\bacceptable\b/)){ f.minRating='Acceptable'; rest=t.rest; }
  if(f.minRating) chips.push(f.minRating+(f.minRating==='Outstanding'?'':' or better')+' inspection rating');
  if(/\b(cheapest|cheap|affordable|inexpensive|low[- ]cost|budget|lowest fees?|lowest price)\b/.test(rest)){ f.sort='feeAsc'; chips.push('Lowest fees first'); }
  else if(/\b(most expensive|expensive|premium|highest fees?|priciest)\b/.test(rest)){ f.sort='feeDesc'; chips.push('Highest fees first'); }
  else if(/\b(best|top|highest rated|top[- ]rated|best[- ]rated)\b/.test(rest)){ f.sort='rating'; chips.push('Best rated first'); }
  var toks=tokens(rest).filter(function(w){ return !/^(international|private|emirate|emirates|uae|dubai's)$/.test(w); });
  var structured = f.em.length||f.cur.length||f.lang.length||f.minRating||f.max!=null||f.min!=null||f.sort||alAin;
  if(!structured && !toks.length) return {html:'<p>I can search this directory by emirate, curriculum, language taught, inspection rating and yearly fee. For example: &ldquo;IB schools in Dubai under AED 50,000&rdquo;.</p>'+exHtml()};
  var pool=D.schools.filter(function(s){ return f.intl? s.international!==false : true; });
  var unknownLang=0;
  pool=pool.filter(function(s){
    if(f.em.length && f.em.indexOf(s.emirate)<0) return false;
    if(alAin && !/al ain/i.test(s.area||'')) return false;
    if(f.cur.length && !f.cur.some(function(c){ return (s.curricula||[]).indexOf(c)>=0; })) return false;
    if(f.lang.length){ var L=s.languages||[]; if(!f.lang.every(function(l){ return L.indexOf(l)>=0; })) return false; }
    if(f.minRating){ if((RO[ratingOf(s)]||0) < RO[f.minRating]) return false; }
    return true;
  });
  // fees
  var noFee=0;
  if(f.max!=null||f.min!=null||f.sort==='feeAsc'||f.sort==='feeDesc'){
    pool=pool.filter(function(s){ var lo=feeLow(s); if(lo==null){ noFee++; return false; } if(f.max!=null && lo>f.max) return false; if(f.min!=null && feeHigh(s)<f.min) return false; return true; });
  }
  // leftover words: names, areas, groups. Words that match nothing are dropped and reported.
  var used=[], ignored=[], scoreMap={};
  function hay(s){ return (s._h||(s._h=(s.name+' '+(s.area||'')+' '+s.emirate+' '+(s.partnerships||[]).map(function(p){return p.name}).join(' ')).toLowerCase())); }
  toks.forEach(function(w){ var re=wordRe(w); var next=pool.filter(function(s){ return re.test(hay(s)); });
    if(next.length){ pool=next; used.push(w); } else ignored.push(w); });
  if(toks.length && !used.length && !structured){ return {html:'<p>I couldn&rsquo;t find a school matching &ldquo;'+esc(raw)+'&rdquo; in our directory. Try an emirate, a curriculum or a school name, or use the filters on the directory page.</p><a class="inf-all" href="index.html#directory">Open the directory filters &rarr;</a>'}; }
  if(used.length) chips.push('Name or area: '+used.join(', '));
  if(!pool.length){
    var msg='<p>I couldn&rsquo;t find any school in our directory that matches all of that'+(noFee?' &mdash; '+noFee+' otherwise matching school'+(noFee>1?'s':'')+' don&rsquo;t publish fees':'')+'. Try fewer conditions, or use the filters on the directory page.</p>';
    if(ignored.length) msg+='<p class="inf-note">I didn&rsquo;t recognise: '+esc(ignored.join(', '))+'.</p>';
    return {html:intHtml(chips)+msg+'<a class="inf-all" href="index.html#directory">Open the directory filters &rarr;</a>'};
  }
  var by=f.sort;
  pool=pool.slice().sort(function(a,b){
    if(by==='feeAsc') return feeLow(a)-feeLow(b)||(RO[ratingOf(b)]||0)-(RO[ratingOf(a)]||0);
    if(by==='feeDesc') return feeHigh(b)-feeHigh(a);
    return (RO[ratingOf(b)]||0)-(RO[ratingOf(a)]||0) || (a.name<b.name?-1:1);
  });
  var top=pool.slice(0,5), n=pool.length;
  var html=intHtml(chips)+'<p>I found <b>'+n+'</b> school'+(n>1?'s':'')+' in the directory'+(n>5?'. Here are the top 5:':':')+'</p>';
  top.forEach(function(s){
    var ar=(s.area||'').replace(/\s·\s/g,', '); var loc=(ar.toLowerCase().indexOf(s.emirate.toLowerCase())>=0)?ar:[ar,s.emirate].filter(Boolean).join(', '); var bits=[loc, (s.curricula||[]).join(', '), ratingOf(s)||'Not rated', feeText(s)];
    if(f.lang.length) bits.splice(2,0,'Languages: '+(s.languages||[]).join(', '));
    html+='<a class="inf-res" href="'+(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')+'school/'+encodeURIComponent(s.id)+'.html"><b>'+esc(s.name)+'</b><span>'+esc(bits.filter(Boolean).join(' · '))+'</span></a>';
  });
  var link=alAin?'':seeAll(f,used);
  if(link) html+='<a class="inf-all" href="'+esc(link)+'">See all '+n+' in the directory &rarr;</a>';
  var notes=[];
  if(noFee) notes.push(noFee+' more school'+(noFee>1?'s':'')+' match the other conditions but don&rsquo;t publish fees.');
  if(f.lang.length) notes.push('Languages are only listed for the '+D.meta.languages.schools_with_data+' schools whose own website states them, so other schools may teach '+esc(f.lang.join(' / '))+' too.');
  if(ignored.length) notes.push('I didn&rsquo;t use: '+esc(ignored.join(', '))+'.');
  if(notes.length) html+='<p class="inf-note" style="margin-top:8px">'+notes.join(' ')+'</p>';
  return {html:html};
}
function seeAll(f,used){
  var p=new URLSearchParams(); if(f.em.length) p.set('emirate',f.em.join(',')); if(f.cur.length) p.set('curriculum',f.cur.join(',')); if(f.lang.length) p.set('lang',f.lang.join(','));
  if(f.minRating) p.set('rating',f.minRating); if(f.max!=null){ var b=BUDGETS.filter(function(x){return x>=f.max;})[0]; if(b===f.max) p.set('budget',String(b)); else return ''; }
  if(f.min!=null) return ''; if(used.length) p.set('q',used.join(' ')); if(!f.intl) p.set('all','1');
  var s=p.toString(); return s?('index.html?'+s+'#directory'):'';
}
function intHtml(c){ return c.length? '<div class="inf-int">'+c.map(function(x){return '<span>'+esc(x)+'</span>';}).join('')+'</div>' : ''; }
function exHtml(){ return '<div class="inf-ex">'+SITE.examples.map(function(e){return '<button type="button">'+esc(e)+'</button>';}).join('')+'</div>'; }
var SITE={
  tagline:'Middle East answer engine · schools',
  placeholder:'Ask about UAE schools…',
  intro:'Hi, I\u2019m Infinitle, the Middle East\u2019s answer engine and part of the Infinitle network. Ask me about international schools in the UAE and I\u2019ll find matches from our verified directory.',
  examples:['Outstanding British schools in Dubai','Schools teaching French under AED 60,000','IB schools in Abu Dhabi','Cheapest American schools in Sharjah'],
  dataUrl:'data/schools.json', prepare:function(j){ return j; }, answer:answer
};
function go(){ window.__infinitleBoot(SITE); }
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',go); else go();
})();

})();
