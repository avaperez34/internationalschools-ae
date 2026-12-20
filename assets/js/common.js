/* InternationalSchools.ae shared helpers */
const ISA = (() => {
  let cache = null;
  const RATING_ORDER = {'Outstanding':5,'Very Good':4,'Good':3,'Acceptable':2,'Weak':1,'Very Weak':0};
  async function load(){
    if(cache) return cache;
    const r = await fetch('/data/schools.json', {cache:'no-cache'});
    cache = await r.json();
    return cache;
  }
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const aed = n => (n || n===0) ? 'AED ' + Math.round(n).toLocaleString('en-US') : '';
  function feeLow(s){ const f=s.fees; if(!f) return null; return f.min ?? f.avg ?? f.max ?? null; }
  function feeHigh(s){ const f=s.fees; if(!f) return null; return f.max ?? f.avg ?? f.min ?? null; }
  function feeText(s){
    const f=s.fees; if(!f) return {v:'<span class="np">Fees not published</span>', y:''};
    if(f.min && f.max && f.min!==f.max) return {v:`${aed(f.min)} <small>to</small> ${Math.round(f.max).toLocaleString('en-US')}`, y:f.year};
    if(f.avg) return {v:`${aed(f.avg)} <small>average</small>`, y:f.year};
    const one=f.min||f.max; return {v:`${f.max?'':'From '}${aed(one)}`, y:f.year};
  }
  function ratingBadge(s){
    const v = s.rating && s.rating.value;
    if(!v) return `<span class="badge r-none" title="No published inspection rating">Not rated</span>`;
    return `<span class="badge r-${v.replace(/\s/g,'')}" title="${esc(s.rating.authority)}${s.rating.year?' · '+esc(s.rating.year):''}">${esc(v)}</span>`;
  }
  function initials(name){
    const w = name.replace(/\(.*?\)/g,'').split(/\s+/).filter(x=>/^[A-Za-z]/.test(x) && !/^(the|of|and|for|school|private|pvt|llc|l\.l\.c|international|int)$/i.test(x));
    return ((w[0]||name)[0] + ((w[1]||'')[0]||'')).toUpperCase();
  }
  function compareList(){ try{return JSON.parse(localStorage.getItem('isa-compare')||'[]')}catch(e){return []} }
  function setCompare(l){ localStorage.setItem('isa-compare', JSON.stringify(l.slice(0,4))); }
  function menu(){
    const b=document.querySelector('.menu-btn'), n=document.querySelector('.nav');
    if(b&&n) b.addEventListener('click',()=>n.classList.toggle('open'));
  }
  document.addEventListener('DOMContentLoaded', menu);
  return {load, esc, aed, feeLow, feeHigh, feeText, ratingBadge, initials, RATING_ORDER, compareList, setCompare};
})();

/* Infinitle assistant (loads the in-browser chat widget) */
(function(){var s=document.createElement('script');s.src='assets/js/infinitle.js';s.defer=true;document.head.appendChild(s);})();
/* inf-legal-nav */
(function(){
  function mount(){
    if (document.querySelector('.inf-legal')) return;
    var net = document.querySelector('nav.inf-net');
    if (!net) return;
    var ar = /^ar\b/i.test(document.documentElement.lang || '');
    var nav = document.createElement('nav');
    nav.className = 'inf-legal';
    nav.setAttribute('aria-label', ar ? 'قانوني' : 'Legal');
    nav.innerHTML = ar
      ? '<a href="privacy.html">الخصوصية</a><span aria-hidden="true"> · </span><a href="contact.html">اتصل بنا</a>'
      : '<a href="privacy.html">Privacy</a><span aria-hidden="true"> · </span><a href="contact.html">Contact</a>';
    net.insertAdjacentElement('afterend', nav);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
