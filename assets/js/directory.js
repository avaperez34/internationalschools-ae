(async function(){
  const {schools, meta} = await ISA.load();
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const EMIRATES = ['Dubai','Abu Dhabi','Sharjah','Ras Al Khaimah','Ajman','Umm Al Quwain','Fujairah'];
  const state = {q:'', emirates:new Set(), curricula:new Set(), langs:new Set(), rating:'', budget:'', feesOnly:false, intlOnly:true, sort:'relevance', shown:24};
  // read URL params
  const P = new URLSearchParams(location.search);
  if(P.get('q')) state.q = P.get('q');
  if(P.get('emirate')) P.get('emirate').split(',').forEach(e=>state.emirates.add(e));
  if(P.get('curriculum')) P.get('curriculum').split(',').forEach(c=>state.curricula.add(c));
  if(P.get('lang')) P.get('lang').split(',').forEach(l=>state.langs.add(l));
  if(P.get('rating')) state.rating = P.get('rating');
  if(P.get('budget')) state.budget = P.get('budget');
  if(P.get('all')==='1') state.intlOnly = false;

  // stats
  const intl = schools.filter(s=>s.international);
  $('#stat-schools').textContent = intl.length.toLocaleString('en-US');
  $('#stat-curr').textContent = new Set(intl.flatMap(s=>s.curricula)).size;
  $('#stat-fees').textContent = intl.filter(s=>s.fees).length.toLocaleString('en-US');

  // emirate cards
  const ec = $('#emirate-cards');
  ec.innerHTML = EMIRATES.map(e=>`<button class="emirate-card" data-e="${e}"><b>${intl.filter(s=>s.emirate===e).length}</b><span>${e}</span></button>`).join('');
  ec.addEventListener('click', ev=>{ const b=ev.target.closest('.emirate-card'); if(!b) return; const e=b.dataset.e;
    state.emirates.has(e)?state.emirates.delete(e):state.emirates.add(e); state.shown=24; sync(); document.getElementById('directory').scrollIntoView(); });

  // curricula counts
  const cc = {}; intl.forEach(s=>s.curricula.forEach(c=>cc[c]=(cc[c]||0)+1));
  const currs = Object.entries(cc).sort((a,b)=>b[1]-a[1]);
  $('#curr-chips').innerHTML = currs.slice(0,12).map(([c,n])=>`<button class="chip" data-c="${c}">${c}<small>${n}</small></button>`).join('');
  $('#curr-chips').addEventListener('click', ev=>{ const b=ev.target.closest('.chip'); if(!b) return; const c=b.dataset.c;
    state.curricula.has(c)?state.curricula.delete(c):state.curricula.add(c); state.shown=24; sync(); document.getElementById('directory').scrollIntoView(); });

  // filter panel
  $('#f-emirate').innerHTML = EMIRATES.map(e=>`<label><input type="checkbox" value="${e}"> ${e}<small>${schools.filter(s=>s.emirate===e).length}</small></label>`).join('');
  const allCc={}; schools.forEach(s=>s.curricula.forEach(c=>allCc[c]=(allCc[c]||0)+1));
  $('#f-curr').innerHTML = Object.entries(allCc).sort((a,b)=>b[1]-a[1]).map(([c,n])=>`<label><input type="checkbox" value="${c}"> ${c}<small>${n}</small></label>`).join('');
  const lc={}; schools.forEach(s=>(s.languages||[]).forEach(l=>lc[l]=(lc[l]||0)+1));
  const langs=Object.entries(lc).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  if(langs.length){ $('#f-lang').innerHTML = langs.map(([l,n])=>`<label><input type="checkbox" value="${ISA.esc(l)}"> ${ISA.esc(l)}<small>${n}</small></label>`).join(''); }
  else { $('#f-lang-group').style.display='none'; }
  $('#f-lang').addEventListener('change', e=>{ e.target.checked?state.langs.add(e.target.value):state.langs.delete(e.target.value); state.shown=24; sync(); });
  $('#f-emirate').addEventListener('change', e=>{ e.target.checked?state.emirates.add(e.target.value):state.emirates.delete(e.target.value); state.shown=24; sync(); });
  $('#f-curr').addEventListener('change', e=>{ e.target.checked?state.curricula.add(e.target.value):state.curricula.delete(e.target.value); state.shown=24; sync(); });
  $('#f-rating').addEventListener('change', e=>{ state.rating=e.target.value; state.shown=24; sync(); });
  $('#f-budget').addEventListener('change', e=>{ state.budget=e.target.value; state.shown=24; sync(); });
  $('#f-fees').addEventListener('change', e=>{ state.feesOnly=e.target.checked; state.shown=24; sync(); });
  $('#f-intl').addEventListener('change', e=>{ state.intlOnly=e.target.checked; state.shown=24; sync(); });
  $('#sort').addEventListener('change', e=>{ state.sort=e.target.value; sync(); });
  const qInputs = ['#q','#f-q'].map(s=>$(s));
  qInputs.forEach(inp=>inp.addEventListener('input', e=>{ state.q=e.target.value; qInputs.forEach(o=>{ if(o!==e.target) o.value=state.q; }); state.shown=24; sync(); }));
  $('#hero-search').addEventListener('submit', e=>{ e.preventDefault(); const em=$('#hero-emirate').value; state.emirates.clear(); if(em) state.emirates.add(em); state.shown=24; sync(); document.getElementById('directory').scrollIntoView(); });
  $('#reset').addEventListener('click', ()=>{ Object.assign(state,{q:'',rating:'',budget:'',feesOnly:false,intlOnly:true,shown:24}); state.emirates.clear(); state.curricula.clear(); state.langs.clear(); sync(); });
  $('#more').addEventListener('click', ()=>{ state.shown+=24; render(); });
  $$('.filters-toggle').forEach(b=>b.addEventListener('click', ()=>$('.filters').classList.toggle('open')));
  $('#close-filters').addEventListener('click', ()=>$('.filters').classList.remove('open'));

  function norm(s){ return (s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''); }
  function filtered(){
    const q = norm(state.q).trim(); const terms=q.split(/\s+/).filter(Boolean);
    const minR = state.rating ? ISA.RATING_ORDER[state.rating] : null;
    const bud = state.budget ? +state.budget : null;
    let list = schools.filter(s=>{
      if(state.intlOnly && !s.international) return false;
      if(state.emirates.size && !state.emirates.has(s.emirate)) return false;
      if(state.curricula.size && !s.curricula.some(c=>state.curricula.has(c))) return false;
      if(state.langs.size && ![...state.langs].every(l=>(s.languages||[]).includes(l))) return false;
      if(minR!==null){ const r=s.rating&&s.rating.value; if(!r || ISA.RATING_ORDER[r]<minR) return false; }
      if(state.feesOnly && !s.fees) return false;
      if(bud!==null){ const lo=ISA.feeLow(s); if(lo===null || lo>bud) return false; }
      if(terms.length){ const hay=norm([s.name,s.name_ar,s.area,s.emirate,s.curriculum_raw,s.curricula.join(' '),(s.languages||[]).join(' '),(s.partnerships||[]).map(p=>p.name).join(' ')].join(' ')); if(!terms.every(t=>hay.includes(t))) return false; }
      return true;
    });
    const by = {
      'name': (a,b)=>a.name.localeCompare(b.name),
      'fee-asc': (a,b)=>(ISA.feeLow(a)??1e9)-(ISA.feeLow(b)??1e9),
      'fee-desc': (a,b)=>(ISA.feeHigh(b)??-1)-(ISA.feeHigh(a)??-1),
      'rating': (a,b)=>((ISA.RATING_ORDER[b.rating&&b.rating.value]??-1)-(ISA.RATING_ORDER[a.rating&&a.rating.value]??-1))||a.name.localeCompare(b.name),
      'relevance': (a,b)=>((ISA.RATING_ORDER[b.rating&&b.rating.value]??-1)-(ISA.RATING_ORDER[a.rating&&a.rating.value]??-1)) || ((b.fees?1:0)-(a.fees?1:0)) || a.name.localeCompare(b.name)
    };
    return list.sort(by[state.sort]||by.relevance);
  }
  function card(s){
    const f = ISA.feeText(s); const cmp = ISA.compareList().includes(s.id);
    const loc = [s.area, s.emirate].filter(Boolean).join(', ');
    return `<article class="card">
      <div class="top"><div class="mono" aria-hidden="true">${ISA.esc(ISA.initials(s.name))}</div>
        <div style="flex:1;min-width:0"><h3><a href="${(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')}school/${encodeURIComponent(s.id)}.html">${ISA.esc(s.name)}</a></h3><div class="loc">${ISA.esc(loc)}</div></div></div>
      ${s.website?`<div class="entity-link"><a href="${ISA.esc(s.website)}" target="_blank" rel="noopener">Official website ↗</a></div>`:'<div class="entity-link"><span class="np">No verified website</span></div>'}
      <div class="tags">${s.curricula.map(c=>`<span class="tag cur">${ISA.esc(c)}</span>`).join('') || (s.curriculum_raw?`<span class="tag cur">${ISA.esc(s.curriculum_raw)}</span>`:'<span class="tag">Curriculum not published</span>')}${s.grades?`<span class="tag">${ISA.esc(s.grades.length>22?s.grades.slice(0,22)+'…':s.grades)}</span>`:''}</div>
      ${(s.languages||[]).length?`<div class="langs" title="Languages taught, from the school's website"><span>Languages</span> ${ISA.esc(s.languages.join(' · '))}</div>`:''}
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">${ISA.ratingBadge(s)}<label class="cmp"><input type="checkbox" data-id="${s.id}" ${cmp?'checked':''}> Compare</label></div>
      <div class="fee"><div><div class="v">${f.v}</div><div class="y">${ISA.esc(f.y||'')}</div></div><a class="btn btn-line" style="padding:8px 14px;font-size:13px" href="${(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')}school/${encodeURIComponent(s.id)}.html">Details</a></div>
    </article>`;
  }
  function render(){
    const list = filtered();
    $('#count').innerHTML = `<b>${list.length.toLocaleString('en-US')}</b> ${list.length===1?'school':'schools'} found`;
    $('#results').innerHTML = list.length ? list.slice(0,state.shown).map(card).join('') : `<div class="empty">No school matches these filters. Try removing one.</div>`;
    $('#more').style.display = list.length>state.shown ? '' : 'none';
    const tags=[...state.emirates, ...state.curricula, ...[...state.langs].map(l=>'Teaches '+l)]; if(state.rating) tags.push(state.rating+' or better'); if(state.budget) tags.push('Entry fee ≤ AED '+(+state.budget).toLocaleString('en-US')); if(state.q) tags.push('“'+state.q+'”'); if(!state.intlOnly) tags.push('Including UAE MoE curriculum');
    $('#active').innerHTML = tags.map(t=>`<span>${ISA.esc(t)}</span>`).join('');
    updateCompareBar();
  }
  function sync(){
    $$('#f-emirate input').forEach(i=>i.checked=state.emirates.has(i.value));
    $$('#f-curr input').forEach(i=>i.checked=state.curricula.has(i.value));
    $$('#f-lang input').forEach(i=>i.checked=state.langs.has(i.value));
    $$('.emirate-card').forEach(b=>b.classList.toggle('on',state.emirates.has(b.dataset.e)));
    $$('#curr-chips .chip').forEach(b=>b.classList.toggle('on',state.curricula.has(b.dataset.c)));
    $('#f-rating').value=state.rating; $('#f-budget').value=state.budget; $('#f-fees').checked=state.feesOnly; $('#f-intl').checked=state.intlOnly; $('#sort').value=state.sort;
    qInputs.forEach(i=>{ if(i.value!==state.q) i.value=state.q; });
    const p=new URLSearchParams(); if(state.q) p.set('q',state.q); if(state.emirates.size) p.set('emirate',[...state.emirates].join(',')); if(state.curricula.size) p.set('curriculum',[...state.curricula].join(',')); if(state.langs.size) p.set('lang',[...state.langs].join(',')); if(state.rating) p.set('rating',state.rating); if(state.budget) p.set('budget',state.budget); if(!state.intlOnly) p.set('all','1');
    history.replaceState(null,'',location.pathname+(p.toString()?'?'+p:'')+location.hash);
    render();
  }
  $('#results').addEventListener('change', e=>{ if(!e.target.matches('.cmp input')) return; let l=ISA.compareList(); const id=e.target.dataset.id;
    if(e.target.checked){ if(l.length>=4){ e.target.checked=false; alert('You can compare up to 4 schools.'); return;} l.push(id);} else l=l.filter(x=>x!==id);
    ISA.setCompare(l); updateCompareBar(); });
  function updateCompareBar(){ const l=ISA.compareList(); const bar=$('.compare-bar'); bar.classList.toggle('show', l.length>0); $('#cmp-n').textContent=l.length; $('#cmp-go').href='compare.html?ids='+l.map(encodeURIComponent).join(','); }
  $('#cmp-clear').addEventListener('click', ()=>{ ISA.setCompare([]); $$('.cmp input').forEach(i=>i.checked=false); updateCompareBar(); });
  sync();
})();
