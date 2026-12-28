(async function(){
  const {schools, meta} = await ISA.load();
  const id = (window.__DETAIL_ID__||new URLSearchParams(location.search).get('id')||(location.pathname.match(/\/school\/([^\/]+)\.html$/)||[])[1]);
  const s = schools.find(x=>x.id===id);
  const root = document.getElementById('school');
  const E = ISA.esc, NP = '<span class="np">Not published</span>';
  if(!s){ root.innerHTML = `<section><div class="container"><div class="empty">School not found. <a href="${(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')}index.html#directory">Back to the directory</a></div></div></section>`; return; }
  document.title = `${s.name} – ${s.emirate} | Fees, curriculum & rating | InternationalSchools.ae`;
  const md = document.querySelector('meta[name=description]');
  if(md) md.setAttribute('content', `${s.name}, ${[s.area,s.emirate].filter(Boolean).join(', ')}: ${s.curricula.join(', ')||'curriculum'}${s.rating&&s.rating.value?', rated '+s.rating.value+' by '+s.rating.authority.split(' ')[0]:''}${s.fees?', annual fees from regulator data':''}.`);
  const pageUrl='https://internationalschools.ae'+(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')+'school/'+encodeURIComponent(s.id)+'.html';
  const addr={"@type":"PostalAddress","addressRegion":s.emirate,"addressCountry":"AE"};
  if(s.area) addr.addressLocality=s.area;
  const ld={"@context":"https://schema.org","@type":"School","name":s.name,"url":pageUrl,"address":addr};
  if(s.website) ld.sameAs=s.website; if(s.phone) ld.telephone=s.phone; if(s.email) ld.email=s.email;
  if(s.lat&&s.lng) ld.geo={"@type":"GeoCoordinates","latitude":s.lat,"longitude":s.lng};
  const crumbs={"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[
    {"@type":"ListItem","position":1,"name":"Home","item":"https://internationalschools.ae/"},
    {"@type":"ListItem","position":2,"name":s.emirate,"item":"https://internationalschools.ae/index.html?emirate="+encodeURIComponent(s.emirate)+"#directory"},
    {"@type":"ListItem","position":3,"name":s.name,"item":pageUrl}
  ]};
  function addLd(obj){ if(document.querySelector('script[data-static-ld]')) return; const sc=document.createElement('script'); sc.type='application/ld+json'; sc.textContent=JSON.stringify(obj); document.head.appendChild(sc); }
  addLd(ld); addLd(crumbs);

  const f = s.fees, ft = ISA.feeText(s);
  let feeHtml = `<div class="big-fee">${ft.v}</div><div class="note">${f?E(f.basis)+' · '+E(f.year):''}</div>`;
  if(f && Object.keys(f.by_grade||{}).length){
    feeHtml += `<table class="t" style="margin-top:16px"><thead><tr><th>Grade / Year</th><th style="text-align:right">Annual tuition (AED)</th></tr></thead><tbody>${Object.entries(f.by_grade).map(([g,v])=>`<tr><td>${E(g)}</td><td class="n">${Math.round(v).toLocaleString('en-US')}</td></tr>`).join('')}</tbody></table>`;
  }
  if(!f) feeHtml = `<p class="np">This school's fees are not published in the regulator data we use. Ask the school for its approved fee schedule.</p>`;
  feeHtml += `<p class="note">Tuition only. Registration, transport, books, uniforms and trips are extra.</p>`;

  const hist = s.rating && s.rating.history && Object.keys(s.rating.history).length ? `<table class="t" style="margin-top:14px"><thead><tr><th>Year</th><th>Rating</th></tr></thead><tbody>${Object.entries(s.rating.history).reverse().map(([y,v])=>`<tr><td>${E(y)}</td><td>${E(v)}</td></tr>`).join('')}</tbody></table>`:'';
  const ratingHtml = s.rating && s.rating.value ? `<div style="display:flex;align-items:center;gap:12px">${ISA.ratingBadge(s)}<span class="note" style="margin:0">${E(s.rating.authority)}${s.rating.year?' · '+E(s.rating.year):''}</span></div>${s.rating.note&&s.rating.note!==s.rating.value?`<p class="note">${E(s.rating.note)}</p>`:''}${hist}`
     : `<p class="np">${s.rating&&s.rating.note?E(s.rating.note):'No published inspection rating in the regulator data.'}</p>`;
  const fact = (k,v) => `<div><dt>${k}</dt><dd>${v||NP}</dd></div>`;
  const parts = (s.partnerships||[]).length ? `<ul style="margin:0;padding-left:18px">${s.partnerships.map(p=>`<li>${E(p.name)}</li>`).join('')}</ul><p class="note">Group affiliations are taken from the school's official name or the regulator's operator field. University partnerships and sister-school agreements are not published in regulator data.</p>` : `<p class="np">No group affiliation or partnership published.</p>`;
  const map = (s.lat && s.lng) ? `<iframe class="map" loading="lazy" title="Map" src="https://www.openstreetmap.org/export/embed.html?bbox=${s.lng-0.012}%2C${s.lat-0.008}%2C${s.lng+0.012}%2C${s.lat+0.008}&layer=mapnik&marker=${s.lat}%2C${s.lng}"></iframe><p class="note"><a href="https://www.openstreetmap.org/?mlat=${s.lat}&mlon=${s.lng}#map=16/${s.lat}/${s.lng}" target="_blank" rel="noopener">Open larger map</a></p>` : '';
  const contact = [s.website?`<a href="${E(s.website)}" target="_blank" rel="noopener nofollow">Official website ↗ ${E(s.website.replace(/^https?:\/\//,'').replace(/\/$/,''))}</a>`:'<span class="np">No verified website</span>', s.phone?`<a href="tel:${E(s.phone.replace(/[^\d+]/g,''))}">☎ ${E(s.phone)}</a>`:'', s.email?`<a href="mailto:${E(s.email)}">✉ ${E(s.email)}</a>`:''].join('') || '<p class="np">No contact details published.</p>';

  root.innerHTML = `
  <div class="d-hero"><div class="container">
    <div class="crumbs"><a href="${(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')}index.html">Home</a> / <a href="${(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')}index.html?emirate=${encodeURIComponent(s.emirate)}#directory">${E(s.emirate)}</a> / ${E(s.name)}</div>
    <div class="eyebrow">${E(s.regulator)} licensed · ${E(s.emirate)}</div>
    <h1>${E(s.name)}</h1>${s.name_ar?`<div class="ar" lang="ar">${E(s.name_ar)}</div>`:''}
    <div class="meta">${s.area?`<span class="pill">📍 ${E(s.area)}</span>`:''}${s.curricula.map(c=>`<span class="pill">${E(c)}</span>`).join('')}${s.rating&&s.rating.value?`<span class="pill">★ ${E(s.rating.value)}</span>`:''}</div>
  </div></div>
  <div class="container"><div class="d-body">
    <div>
      <div class="panel"><h2>Key facts</h2><dl class="facts" style="margin:0">
        ${fact('Curriculum', E(s.curriculum_raw || s.curricula.join(', ')))}
        ${fact('Grades', E(s.grades))}
        ${fact('Gender', E(s.gender))}
        ${fact('Students', s.students?s.students.toLocaleString('en-US'):'')}
        ${fact('Established', E(s.established))}
        ${fact('Language of instruction', E(s.language_instruction||''))}
        ${fact('Languages taught', (s.languages||[]).length?`<div class="lang-list">${s.languages.map(l=>`<span class="tag">${E(l)}</span>`).join('')}</div>`:'')}
      </dl>${(s.languages_sources||[]).length?`<p class="note">Languages as listed on the school's own website: ${s.languages_sources.map((x,i)=>`<a href="${E(x.url)}" target="_blank" rel="noopener nofollow">source${s.languages_sources.length>1?' '+(i+1):''}</a>`).join(', ')}. Offers vary by grade; check with the school.</p>`:''}<p class="note">Arabic is a compulsory subject for all students in UAE private schools, and Islamic Education for Muslim students.${(s.languages||[]).length?'':" This school's website does not list its other languages in a way we could verify; check with the school."}</p></div>
      <div class="panel"><h2>Annual tuition fees</h2>${feeHtml}</div>
      <div class="panel"><h2>Inspection rating</h2>${ratingHtml}</div>
      <div class="panel"><h2>Group &amp; partnerships</h2>${parts}</div>
      <div class="panel"><h2>Sources</h2><p class="note" style="margin-top:0">Links checked 2026-12-28.</p><ul class="src" style="padding-left:18px;margin:0">${s.sources.map(x=>`<li><a href="${E(x.url)}" target="_blank" rel="noopener">${E(x.label)}</a></li>`).join('')}</ul>
        ${s.secondary_source?'<p class="note">This emirate has no public regulator directory. The entry comes from an independent guide and is indicative only.</p>':''}
        <p class="note">Data can change. Always confirm fees, places and ratings with the school and the regulator.</p></div>
    </div>
    <aside>
      <div class="panel"><h2>Contact</h2><div class="contact">${contact}</div></div>
      ${map?`<div class="panel"><h2>Location</h2>${map}</div>`:''}
      <div class="panel"><h2>Compare</h2><p class="note" style="margin-top:0">Add this school to a side-by-side comparison of up to four schools.</p><button class="btn btn-dark" id="add-cmp" style="width:100%">Add to compare</button><a class="btn btn-line" id="go-cmp" style="width:100%;margin-top:10px" href="${(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')}compare.html">Open comparison</a></div>
    </aside>
  </div></div>`;
  const btn = document.getElementById('add-cmp');
  const upd = ()=>{ const l=ISA.compareList(); btn.textContent = l.includes(s.id)?'✓ In comparison':'Add to compare'; document.getElementById('go-cmp').href=(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')+'compare.html?ids='+l.map(encodeURIComponent).join(','); };
  btn.addEventListener('click', ()=>{ let l=ISA.compareList(); if(l.includes(s.id)) l=l.filter(x=>x!==s.id); else { if(l.length>=4){alert('You can compare up to 4 schools.');return;} l.push(s.id);} ISA.setCompare(l); upd(); });
  upd();
})();
