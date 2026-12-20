(async function(){
  const {schools} = await ISA.load();
  const P = new URLSearchParams(location.search);
  const ids = (P.get('ids') ? P.get('ids').split(',') : ISA.compareList()).filter(Boolean).slice(0,4);
  const list = ids.map(id=>schools.find(s=>s.id===id)).filter(Boolean);
  const E = ISA.esc, NP='<span class="np">Not published</span>';
  const root = document.getElementById('cmp');
  if(!list.length){ root.innerHTML = '<div class="empty">No schools selected yet. Tick “Compare” on up to four schools in the <a href="index.html#directory">directory</a>.</div>'; return; }
  const row = (label, fn) => `<tr><th>${label}</th>${list.map(s=>`<td>${fn(s)||NP}</td>`).join('')}</tr>`;
  root.innerHTML = `<div class="cmp-wrap"><table class="cmp-table"><tbody>
    <tr><th>School</th>${list.map(s=>`<td><h3><a href="${(/^ar\b/i.test(document.documentElement.lang||'')?'/ar/':'/')}school/${encodeURIComponent(s.id)}.html">${E(s.name)}</a></h3><span class="note">${E([s.area,s.emirate].filter(Boolean).join(', '))}</span><br><button class="chip" data-rm="${s.id}" style="margin-top:8px">Remove</button></td>`).join('')}</tr>
    ${row('Curriculum', s=>E(s.curriculum_raw||s.curricula.join(', ')))}
    ${row('Rating', s=>s.rating&&s.rating.value?ISA.ratingBadge(s)+`<div class="note">${E(s.rating.authority)}${s.rating.year?' · '+E(s.rating.year):''}</div>`:'')}
    ${row('Annual tuition', s=>s.fees?`<b>${ISA.feeText(s).v}</b><div class="note">${E(s.fees.year)}</div>`:'')}
    ${row('Languages taught', s=>(s.languages||[]).map(E).join('<br>'))}
    ${row('Language of instruction', s=>E(s.language_instruction||''))}
    ${row('Grades', s=>E(s.grades))}
    ${row('Gender', s=>E(s.gender))}
    ${row('Students', s=>s.students?s.students.toLocaleString('en-US'):'')}
    ${row('Group / partnerships', s=>(s.partnerships||[]).map(p=>E(p.name)).join('<br>'))}
    ${row('Website', s=>s.website?`<a href="${E(s.website)}" target="_blank" rel="noopener nofollow">${E(s.website.replace(/^https?:\/\//,'').replace(/\/$/,''))}</a>`:'')}
    ${row('Regulator', s=>E(s.regulator))}
  </tbody></table></div>`;
  root.addEventListener('click', e=>{ const id=e.target.dataset&&e.target.dataset.rm; if(!id) return; const l=ids.filter(x=>x!==id); ISA.setCompare(l); location.search='?ids='+l.join(','); });
})();
