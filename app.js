'use strict';
const $=s=>document.querySelector(s), SEED=window.VESPERIA;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const GROUPS={bat:'Bats',arthropod:'Arthropods',soft:'Worms and molluscs',plant:'Plants',other:'Fungi and microbes'};
const STATUS={canon:'Accepted',draft:'Provisional',idea:'Hypothetical'};
const RANKS=['Species','Subspecies','Ecotype','Genus','Guild','Lineage','Founder group','Clade'];
const TEXT=[['about','Description'],['adaptations','Adaptations'],['behaviour','Behaviour'],['life','Life history'],['notes','Remarks']];
const FACTS=[['diet','Diet'],['habitat','Habitat'],['region','Region'],['size','Size']];
const G=d=>`<svg viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">${d}</svg>`;
const ICON={
 bat:'<svg viewBox="-104 -94 208 208" fill="currentColor" aria-hidden="true"><path d="M0 -14L6 -14C18 -14 32 -27 44 -46C70 -46 94 -20 101 20C90 12 76 18 69 40C58 28 44 32 36 52C26 40 10 42 0 62ZM0 -14L-6 -14C-18 -14 -32 -27 -44 -46C-70 -46 -94 -20 -101 20C-90 12 -76 18 -69 40C-58 28 -44 32 -36 52C-26 40 -10 42 0 62Z" opacity=".62"/><path d="M7 -7L25 2L44 -46M44 -46C62 -26 70 6 69 40M44 -46C47 -14 45 22 36 52M-7 -7L-25 2L-44 -46M-44 -46C-62 -26 -70 6 -69 40M-44 -46C-47 -14 -45 22 -36 52" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M0 -33C2 -33 3.300 -32.300 4 -31.300C4.600 -35 6 -38 8.200 -39.500C9.400 -36 9.200 -31.500 7.600 -27.500C7.600 -23 6.500 -20 6 -17.500C11 -13 12.500 -4 11 7C9.500 20 6 32 0 42C-6 32 -9.500 20 -11 7C-12.500 -4 -11 -13 -6 -17.500C-6.500 -20 -7.600 -23 -7.600 -27.500C-9.200 -31.500 -9.400 -36 -8.200 -39.500C-6 -38 -4.600 -35 -4 -31.300C-3.300 -32.300 -2 -33 0 -33Z"/></svg>',
 arthropod:G('<circle cx="24" cy="9" r="4"/><rect x="21.500" y="13" width="5" height="29" rx="2.500"/><path d="M21 17C13 10 5 10 3 13s6 8 18 7zM27 17c8-7 16-7 18-4s-6 8-18 7zM21 22C12 21 5 25 6 28s8 2 15-3zM27 22c9-1 16 3 15 6s-8 2-15-3z" opacity=".75"/>'),
 soft:G('<path d="M24 7C12 7 5 17 5 28c0 6 3 11 8 13h22c5-2 8-7 8-13C43 17 36 7 24 7z" opacity=".35"/><path d="M24 40V9M24 40L12 14M24 40L36 14M24 40L6 25M24 40L42 25" stroke="currentColor" stroke-width="2.500" fill="none" stroke-linecap="round"/>'),
 plant:G('<path d="M23 44V22h2v22z"/><path d="M24 26C9 26 6 15 6 7c12 0 18 7 18 19z"/><path d="M24 34c0-11 6-17 18-17 0 9-5 17-18 17z" opacity=".65"/>'),
 other:G('<path d="M6 25C6 14 14 7 24 7s18 7 18 18c0 2-36 2-36 0z"/><path d="M20 28h8l2 14H18z" opacity=".6"/>')};

/* ---------- storage: edits live on this device, over the shared list ---------- */
let db=null, edits={}, all={}, kids={}, prefs={focus:'all',zoom:1,closed:{}}, END=5, time=null, storeOK=true;
const idb=()=>new Promise((ok,no)=>{const r=indexedDB.open('vesperia',1);r.onupgradeneeded=()=>r.result.createObjectStore('edits',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=(mode,fn)=>new Promise((ok,no)=>{const t=db.transaction('edits',mode),q=fn(t.objectStore('edits'));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error)});
async function put(recs){ if(db) await tx('readwrite',s=>{recs.forEach(r=>s.put(r))}); recs.forEach(r=>edits[r.id]=r); build(); }
function build(){
 all={}; SEED.entries.forEach(e=>all[e.id]=e);
 Object.values(edits).forEach(e=>{ if(e.deleted) delete all[e.id]; else all[e.id]=e; });
 let ln=Math.max(0,...Object.values(edits).map(e=>e.no||0)); Object.values(edits).filter(e=>!SEEDNO[e.id]&&!e.no&&!e.deleted).sort((x,y)=>x.edited-y.edited).forEach(e=>e.no=++ln);
 kids={}; let max=SEED.timelineEnd;
 for(const e of Object.values(all)){
  if(e.id!=='life'&&!all[e.parent]) e._p='life'; else e._p=e.parent;
  if(e._p) (kids[e._p]??=[]).push(e);
  max=Math.max(max,e.from||0,e.to||0);
 }
 for(const k of Object.values(kids)) k.sort((a,b)=>(b.group==='bat')-(a.group==='bat')); // bats lead the tree
 if(max!==END||time==null){ END=max; time=END; }
}
const col=e=>`--c:var(--${GROUPS[e.group]?e.group:'other'})`;
const known=e=>typeof e.from==='number';
const yr=t=>t===0?'Seeding':t<1?Math.round(t*1e6).toLocaleString('en-AU')+' yr':(+t.toFixed(3))+' Myr';
const when=e=>known(e)?(e.from===0?'Seeding':(e.approx?'about ':'')+yr(e.from)):'Not dated yet';
const isClade=e=>e.rank==='Clade';
const line=e=>{const a=[];let p=all[e._p],n=0;while(p&&n++<99){a.unshift(p);p=all[p._p]}return a};
const under=(id,acc=new Set())=>{for(const k of kids[id]||[]) if(!acc.has(k.id)){acc.add(k.id);under(k.id,acc)}return acc};
// Printed convention: genus and species names are italic, higher groups are not.
const GENERA=['Musa','Salix','Populus'];
const sci=e=>{if(!e.sci)return'';const it=['Species','Subspecies','Ecotype','Genus'].includes(e.rank)||GENERA.includes(e.sci);return it?`<i class="sci">${esc(e.sci)}</i>`:`<span class="sci">${esc(e.sci)}</span>`};
const SEEDNO=Object.fromEntries(SEED.entries.map((e,i)=>[e.id,'VES-'+String(i+1).padStart(4,'0')]));
const recNo=e=>SEEDNO[e.id]||'VES-L'+String(e.no||0).padStart(3,'0');
const img=(e,c)=>e.image?`<img class="${c}" src="${esc(e.image)}" alt="${esc(e.name)}">`:`<div class="${c==='hero'?'plate':c}" style="${col(e)}">${ICON[e.group]||ICON.other}</div>`;
const link=e=>`<a href="#/s/${encodeURIComponent(e.id)}"><span>${esc(e.name)}</span><span class="dim">${esc(e.rank)}</span></a>`;
let tt;const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2600)};
const setHead=(t,l='',r='')=>$('#head').innerHTML=l+`<h1>${esc(t)}</h1>`+r;
const PLUS='<button data-go="#/new" aria-label="Add a taxon">Add</button>', BACK='<button data-back aria-label="Back">‹ Back</button>';

/* ---------- tree ---------- */
let treeScroll=[0,0];
const FOCUS=[['all','All life'],['myotis-lucifugus','Bats'],['arthropods','Arthropods'],['plants','Plants']];
function treePage(){
 setHead('Phylogeny of Vesperia','',PLUS);
 $('#main').innerHTML=`<div class="chips">${FOCUS.filter(f=>f[0]==='all'||all[f[0]]).map(f=>`<button data-focus="${f[0]}" class="${prefs.focus===f[0]?'on':''}">${f[1]}</button>`).join('')}<button data-zoom>Zoom ${prefs.zoom}×</button></div>
 <div id="scroller"><div id="tree"></div></div>
 <div id="scrub"><div><strong id="tnow"></strong><span id="tcount" class="dim"></span></div><input id="tr" type="range" min="0" max="${END}" step="${END/500}" value="${time}" aria-label="Time since seeding"></div>`;
 drawTree(); const s=$('#scroller'); s.scrollTo(...treeScroll); s.onscroll=()=>treeScroll=[s.scrollLeft,s.scrollTop];
 $('#tr').oninput=ev=>{time=+ev.target.value;shade()};
}
let X;
function drawTree(){
 const root=prefs.focus==='all'||!all[prefs.focus]?'life':prefs.focus, rows=[]; let depthMax=0;
 (function walk(e,d,start){
  const clade=isClade(e), closed=!!prefs.closed[e.id];
  let st=clade?null:known(e)?e.from:start+(END-start)*.22;
  const row={e,d,st,i:rows.length,closed}; rows.push(row); if(clade) depthMax=Math.max(depthMax,d+1); row.kids=[];
  if(closed) return row;
  const ch=(kids[e.id]||[]).slice();
  const est=k=>isClade(k)?-1:known(k)?k.from:(st||0)+(END-(st||0))*.22;
  if(!clade) ch.sort((a,b)=>est(b)-est(a)); // latest split nearest the parent, so branches never cross
  for(const k of ch) row.kids.push(walk(k,d+1,st||0));
  return row;
 })(all[root],0,0);
 const H=44,TOP=30,IND=13,view=$('#scroller').clientWidth,W=Math.round(view*prefs.zoom),L=14+depthMax*IND,R=W-14;
 X=t=>L+(R-L)*t/END;
 const h=TOP+rows.length*H, y=i=>TOP+i*H+36; let s='',n='';
 const step=[.1,.25,.5,1,2,5,10,25,50,100].find(v=>(R-L)*v/END>=34)||END;
 let ax=`<span class="start" style="left:${L-4}px">0</span>`;
 for(let t=step;t<=END+1e-9;t+=step){  ax+=`<span class="${END-t<1e-6?'end':''}" style="left:${X(t)+(END-t<1e-6?8:0)}px">${+t.toFixed(2)}</span>`; }
 for(let t=step;t<END-1e-9;t+=step*2) s+=`<rect x="${X(t)}" y="${TOP}" width="${X(Math.min(t+step,END))-X(t)}" height="${h-TOP}" fill="var(--tint)"/>`;
 for(let t=step;t<=END+1e-9;t+=step) s+=`<line x1="${X(t)}" x2="${X(t)}" y1="${TOP}" y2="${h}" stroke="var(--line)" stroke-width="1" opacity=".6"/>`;
 s+=`<line x1="${L}" x2="${L}" y1="${TOP}" y2="${h}" stroke="var(--rule)" stroke-width="1"/>`;
 for(const r of rows){
  const e=r.e,c=`var(--${GROUPS[e.group]?e.group:'other'})`,Y=y(r.i);
  if(isClade(e)){
   const x=8+r.d*IND, cy=TOP+r.i*H+20;
   if(r.kids.length){const last=r.kids.at(-1);const ly=k=>isClade(k.e)?TOP+k.i*H+20:y(k.i);
    s+=`<path d="M${x} ${cy+8}V${ly(last)}" stroke="var(--dim)" fill="none" stroke-width="1.5"/>`;
    for(const k of r.kids) s+=`<path d="M${x} ${ly(k)}H${isClade(k.e)?8+k.d*IND-1:L}" stroke="${isClade(k.e)?'var(--dim)':`var(--${k.e.group})`}" fill="none" stroke-width="1.5"/>`;}
   const has=(kids[e.id]||[]).length;
   n+=`<button class="node clade" data-fold="${esc(e.id)}" aria-expanded="${!r.closed}" style="left:${x-5}px;right:12px"><b>${has?(r.closed?'▸ ':'▾ '):''}${esc(e.name)}${r.closed?` (${[...under(e.id)].filter(i=>!isClade(all[i])).length})`:''}</b></button>`;
   continue;
  }
  const x0=X(Math.min(r.st,END)),x1=X(e.to!=null?e.to:END),dash=known(e)?'':'stroke-dasharray="5 4"',thin=e.status==='idea';
  s+=`<g data-id="${esc(e.id)}"><path d="M${x0} ${Y}H${x1}" stroke="${c}" stroke-width="${thin?1.25:2.25}" ${dash} fill="none"/>`;
  if(e.to!=null) s+=`<path d="M${x1} ${Y-6}v12" stroke="${c}" stroke-width="3"/>`;
  s+=`<circle cx="${x0}" cy="${Y}" r="3.5" fill="${thin||!known(e)?'var(--bg)':c}" stroke="${c}" stroke-width="1.75"/></g>`;
  for(const k of r.kids){ if(isClade(k.e)) continue; const kx=X(Math.min(k.st,END)); s+=`<g data-id="${esc(k.e.id)}"><path d="M${kx} ${Y}V${y(k.i)-4}" stroke="var(--${k.e.group||'other'})" stroke-width="1.5" ${known(k.e)?'':'stroke-dasharray="4 4"'} fill="none"/></g>`; }
  const right=R-x0<175, lab=`<b>${esc(e.name)}</b>`;
  const nm=right?'':sci(e);n+=`<a class="node${right?' r':''}" data-id="${esc(e.id)}" href="#/s/${encodeURIComponent(e.id)}" style="top:0;color:inherit;text-decoration:none;${right?`right:${W-R}px;left:${Math.max(L,R-230)}px`:`left:${x0+4}px;right:12px`}">${lab}${nm?' '+nm:''}</a>`;
 }
 let i=0; n=n.replace(/style="/g,()=>`style="transform:translateY(${TOP+H*i++}px);top:0;`);
 $('#tree').style.cssText=`width:${W}px`;
 $('#tree').innerHTML=`<div style="position:relative;height:${h}px"><svg width="${W}" height="${h}">${s}<line id="now" y1="${TOP}" y2="${h}" stroke="var(--glow)" stroke-width="1.5"/></svg><div id="axis" aria-label="Millions of years after seeding">${ax}</div>${n}</div>
 <p class="key">Time-calibrated phylogeny, in millions of years (Myr) after seeding. Relationships left of the zero line are Earth ancestry and are not to scale. Dashed branches are undated; thin branches are hypothetical; a terminal bar marks extinction. Tap a clade name to collapse it.</p>`;
 shade();
}
function shade(){
 const l=$('#now'); if(!l) return; l.setAttribute('x1',X(time)); l.setAttribute('x2',X(time));
 let alive=0,und=0; const f=prefs.focus!=='all'&&all[prefs.focus]?under(prefs.focus).add(prefs.focus):null; for(const e of Object.values(all)){ if(f&&!f.has(e.id)) continue; if(isClade(e)) continue; if(!known(e)) und++; else if(e.from<=time&&(e.to==null||e.to>time)) alive++; }
 document.querySelectorAll('#tree [data-id]').forEach(n=>{const e=all[n.dataset.id],off=known(e)?(e.from>time+1e-9||(e.to!=null&&e.to<=time)):time<1e-9; n.classList.toggle('off',off); if(n.tagName==='g') n.style.opacity=off?.22:1});
 $('#tnow').textContent=time<END/1000?'At seeding':yr(time)+' after seeding';
 $('#tcount').textContent=`${alive} extant${und?`, ${und} undated`:''}`;
}

/* ---------- catalogue ---------- */
let q='',gf='all',listTop=0,sort='name',dir=1;
const SORT={name:(x,y)=>x.name.localeCompare(y.name),from:(x,y)=>(known(x)?x.from:1e9)-(known(y)?y.from:1e9),status:(x,y)=>Object.keys(STATUS).indexOf(x.status)-Object.keys(STATUS).indexOf(y.status)};
function listPage(){
 setHead('Taxa','',PLUS);
 $('#main').innerHTML=`<div class="chips"><button data-gf="all" class="${gf==='all'?'on':''}">All</button>${Object.entries(GROUPS).map(([k,v])=>`<button data-gf="${k}" class="${gf===k?'on':''}">${v}</button>`).join('')}</div><div class="page" id="lp"><div class="wrap" style="padding-top:14px"><input class="search" id="q" type="search" placeholder="Search name, record, diet, habitat" value="${esc(q)}" aria-label="Search"><div id="items"></div></div></div>`;
 $('#q').oninput=e=>{q=e.target.value;items()}; items(); const p=$('#lp');p.scrollTop=listTop;p.onscroll=()=>listTop=p.scrollTop;
}
function items(){
 const s=q.trim().toLowerCase();
 const r=Object.values(all).filter(e=>!isClade(e)&&(gf==='all'||e.group===gf)&&(!s||[recNo(e),e.name,e.sci,e.rank,e.diet,e.habitat,e.region,e.about,STATUS[e.status]].join(' ').toLowerCase().includes(s))).sort((x,y)=>dir*SORT[sort](x,y)||SORT.name(x,y));
 const th=(k,l,c)=>`<th class="${c}" aria-sort="${sort===k?(dir>0?'ascending':'descending'):'none'}"><button data-sort="${k}">${l}${sort===k?(dir>0?' ↑':' ↓'):''}</button></th>`;
 $('#items').innerHTML=`<p class="count dim small">${r.length} ${r.length===1?'record':'records'}</p>`+(r.length?`<table><thead><tr>${th('name','Taxon','')}${th('from','First, Myr','c2')}${th('status','Status','c3')}</tr></thead><tbody>${r.map(e=>`<tr data-row="${esc(e.id)}"><td><a href="#/s/${encodeURIComponent(e.id)}">${esc(e.name)}${sci(e)}</a></td><td>${known(e)?(e.approx?'c. ':'')+(+e.from.toFixed(3)):'<span class="dim">Undated</span>'}</td><td>${STATUS[e.status]||STATUS.draft}</td></tr>`).join('')}</tbody></table>`:'<p>No records match. Try another term, or add a new taxon.</p>');
}

/* ---------- species page ---------- */
function speciesPage(id){
 const e=all[id]; if(!e){ setHead('Not found',BACK); $('#main').innerHTML='<div class="page"><div class="wrap"><p>This entry isn’t in the catalogue. It may have been deleted.</p><a class="btn" href="#/list">Open the catalogue</a></div></div>'; return; }
 setHead(recNo(e),BACK,`<button data-go="#/edit/${encodeURIComponent(id)}">Edit</button>`);
 const eats=(e.eats||[]).map(i=>all[i]).filter(Boolean), eaten=Object.values(all).filter(o=>(o.eats||[]).includes(id)), ch=kids[id]||[], anc=line(e);
 const sib=(kids[e._p]||[]).filter(o=>o.id!==id&&!isClade(o));
 const a=known(e)?e.from:0,b=e.to??END,st=[.1,.5,1,2,5,10,25,50,100].find(v=>END/v<=6)||END,ticks=[];for(let t=0;t<=END+1e-9;t+=st)ticks.push(t);
 const P=t=>(t/END*100)+'%';
 const bar=isClade(e)||!known(e)?'':`<figure class="span" style="margin-top:20px"><svg role="img" aria-label="Known from ${esc(yr(a))} to ${esc(yr(b))}"><line x1="0" x2="100%" y1="18" y2="18" stroke="var(--rule)"/>${ticks.map(t=>`<line x1="${P(t)}" x2="${P(t)}" y1="18" y2="24" stroke="var(--rule)"/><text x="${P(t)}" y="40" font-size="14" fill="var(--dim)" text-anchor="${t===0?'start':END-t<1e-6?'end':'middle'}">${+t.toFixed(2)}</text>`).join('')}<rect x="${P(a)}" width="${(b-a)/END*100}%" y="6" height="9" fill="var(--c)"/></svg><figcaption>Temporal range, Myr after seeding.</figcaption></figure>`;
 const facts=[...(isClade(e)?[]:[['First appears',esc(when(e))],['Last appears',e.to!=null?esc(yr(e.to)):'Extant']]),...FACTS.filter(f=>e[f[0]]).map(f=>[f[1],esc(e[f[0]])]),...(e.extra||[]).map(x=>[esc(x[0]),esc(x[1])]),...(e.edited?[['Last edited',new Date(e.edited).toLocaleDateString('en-AU',{day:'numeric',month:'long',year:'numeric'})]]:[])];
 const sec=(t,l)=>l.length?`<section><h3>${t}</h3><div class="links">${l.map(link).join('')}</div></section>`:'';
 $('#main').innerHTML=`<div class="page"><article class="wrap" style="${col(e)}"><div class="rec"><span>${esc(e.rank)}${e.status?', '+STATUS[e.status].toLowerCase():''}</span><span>${recNo(e)}</span></div>
 <div class="title"><h2>${esc(e.name)}</h2>${sci(e)}</div>
 <figure>${img(e,'hero')}<figcaption>${e.image?`${esc(e.name)}.`:`${isClade(e)?'':'Not yet illustrated. '}Silhouette represents ${esc((GROUPS[e.group]||GROUPS.other).toLowerCase())}.`}</figcaption></figure>
 ${facts.length?`<dl>${facts.map(f=>`<div><dt>${f[0]}</dt><dd>${f[1]}</dd></div>`).join('')}</dl>`:''}${bar}
 ${TEXT.filter(t=>e[t[0]]).map(t=>`<section><h3>${t[1]}</h3><p>${esc(e[t[0]])}</p></section>`).join('')}
 ${anc.length?`<section><h3>Classification</h3><div class="class">${anc.map((x,i)=>`<a href="#/s/${encodeURIComponent(x.id)}" style="padding-left:${i*12}px">${esc(x.name)} ${sci(x)}</a>`).join('')}<span style="padding-left:${anc.length*12}px">${esc(e.name)}</span></div></section>`:''}
 ${sec('Prey and food sources',eats)}${sec('Consumers',eaten)}${sec('Descendant lineages',ch)}${isClade(e)?'':sec('Related lineages',sib)}
 <section class="row"><button class="btn main" data-go="#/new/${encodeURIComponent(id)}">Add a descendant</button></section></article></div>`;
}

/* ---------- editor ---------- */
let pic=null;
function editPage(id,parent){
 const isNew=!id, p=all[parent]||null, e=isNew?{rank:'Species',status:'draft',parent:p?p.id:'myotis-lucifugus',group:p?p.group:'bat',from:null}:all[id];
 if(!e){speciesPage(id);return} pic=e.image||null;
 setHead(isNew?'New taxon':'Edit '+e.name,'<button data-back>Cancel</button>','<button id="save">Save</button>');
 const bad=isNew?new Set():under(id), names=Object.values(all).filter(o=>o.id!==id).sort((a,b)=>a.name.localeCompare(b.name));
 const inp=(k,l,hint='',at='')=>`<label class="f">${l} <small>${hint}</small><input name="${k}" value="${esc(e[k]??'')}" ${at}></label>`;
 const sel=(k,l,o)=>`<label class="f">${l}<select name="${k}">${o.map(([v,t])=>`<option value="${esc(v)}" ${v===e[k]?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
 $('#main').innerHTML=`<div class="page"><form class="wrap" id="form" novalidate>
 <div id="pic"></div>${inp('name','Common name')}${inp('sci','Scientific name','optional')}
 <div class="two">${sel('rank','Rank',RANKS.map(r=>[r,r]))}${sel('status','Status',Object.entries(STATUS))}</div>
 ${id==='life'?'':sel('parent','Evolved from',names.filter(o=>!bad.has(o.id)).map(o=>[o.id,o.name]))}${sel('group','Colour group',Object.entries(GROUPS))}
 <div class="two">${inp('from','First appears','Myr','inputmode="decimal" placeholder="Not dated"')}${inp('to','Last appears','Myr','inputmode="decimal" placeholder="Still living"')}</div>
 <p class="dim small" style="margin:6px 0 0">In millions of years after seeding: 0.1 is 100,000 years.</p><label class="check"><input type="checkbox" name="approx" ${e.approx?'checked':''}>The date is approximate</label>
 ${FACTS.map(f=>inp(f[0],f[1])).join('')}
 ${TEXT.map(t=>`<label class="f">${t[1]}<textarea name="${t[0]}">${esc(e[t[0]]||'')}</textarea></label>`).join('')}
 <label class="f">More facts <small>one per line, as Label: value</small><textarea name="extra" placeholder="Wingspan: 40 cm">${esc((e.extra||[]).map(x=>x.join(': ')).join('\n'))}</textarea></label>
 <label class="f">Eats<select id="eat"><option value="">Add something it eats</option>${names.filter(o=>!isClade(o)).map(o=>`<option value="${esc(o.id)}">${esc(o.name)}</option>`).join('')}</select></label><div class="eats" id="eats" style="margin-top:10px"></div>
 <p class="err" id="err" role="alert"></p><div class="row"><button class="btn main" type="submit">Save</button>${isNew||id==='life'||id==='myotis-lucifugus'?'':'<button class="btn bad" type="button" id="del">Delete</button>'}</div></form></div>`;
 let eats=[...(e.eats||[])];
 const dEats=()=>$('#eats').innerHTML=eats.filter(i=>all[i]).map(i=>`<button type="button" class="btn" data-x="${esc(i)}" aria-label="Remove ${esc(all[i].name)}">${esc(all[i].name)} ✕</button>`).join('');
 const dPic=()=>{$('#pic').innerHTML=(pic?`<img class="hero" src="${esc(pic)}" alt="">`:'')+`<div class="row" style="margin-top:10px"><label class="btn">${pic?'Change picture':'Add a picture'}<input id="file" type="file" accept="image/*" hidden></label>${pic?'<button type="button" class="btn" id="nopic">Remove</button>':''}</div>`;
  $('#file').onchange=async v=>{try{pic=await shrink(v.target.files[0]);dPic()}catch{toast('That picture couldn’t be read. Try a JPEG or PNG.')}}; if($('#nopic')) $('#nopic').onclick=()=>{pic=null;dPic()}};
 dEats();dPic();
 $('#eat').onchange=v=>{if(v.target.value&&!eats.includes(v.target.value)) eats.push(v.target.value);v.target.value='';dEats()};
 $('#eats').onclick=v=>{const b=v.target.closest('[data-x]');if(b){eats=eats.filter(i=>i!==b.dataset.x);dEats()}};
 const f=$('#form'); f.onsubmit=async v=>{v.preventDefault();
  const o={...e},fd=new FormData(f),fail=m=>{$('#err').textContent=m;$('#err').scrollIntoView({block:'center'})}; delete o._p;
  for(const[k,val]of fd) if(typeof val==='string') o[k]=val.trim();
  const num=s=>s===''||s==null?null:Number(String(s).replace(',','.'));
  o.from=num(o.from);o.to=num(o.to);o.approx=!!f.approx.checked;o.eats=eats;o.image=pic||undefined;
  o.extra=(o.extra||'').split('\n').map(l=>{const i=l.indexOf(':');return i>0?[l.slice(0,i).trim(),l.slice(i+1).trim()]:l.trim()?['Note',l.trim()]:null}).filter(Boolean);
  if(!o.name) return fail('Give it a common name first. A placeholder is fine.');
  for(const k of['from','to']) if(o[k]!=null&&!(o[k]>=0&&isFinite(o[k]))) return fail('Dates need to be numbers in millions of years, such as 0.25.');
  if(o.from!=null&&o.to!=null&&o.to<=o.from) return fail('It goes extinct before it appears. Check the two dates.');
  const pa=all[o.parent];
  if(o.rank!=='Clade'&&pa&&!isClade(pa)&&o.from!=null){ if(known(pa)&&o.from<pa.from) return fail(`${pa.name} only appears at ${yr(pa.from)}. This can’t be older than its parent.`); if(pa.to!=null&&o.from>pa.to) return fail(`${pa.name} is extinct by ${yr(pa.to)}, before this appears.`); }
  if(o.rank==='Clade'&&pa&&!isClade(pa)) return fail('Clades are for Earth ancestry only. Use Genus or Lineage for groups that evolved on Vesperia.');
  if(!isNew&&o.from!=null&&(kids[id]||[]).some(k=>known(k)&&k.from<o.from)) return fail('One of its descendants is already dated earlier than this. Change that one first.');
  if(!isNew&&o.to!=null&&(kids[id]||[]).some(k=>known(k)&&k.from>o.to)) return fail('One of its descendants appears after this extinction date. Change that one first.');
  if(isNew){let b=(o.sci||o.name).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'entry',i=b,n=2;while(all[i]||edits[i]||SEED.entries.some(s=>s.id===i)) i=b+'-'+n++;o.id=i}
  o.edited=Date.now();
  try{await put([o]);toast(storeOK?'Saved on this device':'Saved until you close this page');location.replace('#/s/'+encodeURIComponent(o.id))}catch{fail('This couldn’t be saved. Your device may be out of storage.')}};
 $('#save').onclick=()=>f.requestSubmit();
 if($('#del')) $('#del').onclick=async()=>{const ch=kids[id]||[]; if(!confirm(`Delete ${e.name}?${ch.length?` Its ${ch.length} descendant${ch.length>1?'s':''} will move to ${all[e._p].name}.`:''}`)) return;
  try{await put([{id,deleted:true,edited:Date.now()},...ch.map(k=>{const c={...k,parent:e._p,edited:Date.now()};delete c._p;return c})]);toast('Deleted');location.replace('#/list')}catch{$('#err').textContent='This couldn’t be deleted. Try again.'}};
}
const shrink=file=>new Promise((ok,no)=>{const u=URL.createObjectURL(file),i=new Image();i.onload=()=>{const k=Math.min(1,1200/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',.82))};i.onerror=no;i.src=u});

/* ---------- backup ---------- */
function backupPage(){
 const n=Object.keys(edits).length; setHead('Backup');
 $('#main').innerHTML=`<div class="page"><div class="wrap"><p style="margin-top:0">${storeOK?`Your additions and edits are stored on this device only. You have <strong>${n}</strong> so far.`:'<strong>This preview can’t store anything.</strong> Edits disappear when you close it, so save a backup file first.'}</p><p class="dim">Save a backup now and then, especially before clearing your browser. You can also send the file to Claude to have your entries built into the shared catalogue.</p>
 <div class="row"><button class="btn main" id="exp" ${n?'':'disabled style="opacity:.5"'}>Save a backup file</button><label class="btn">Restore from a file<input type="file" id="imp" accept=".json,application/json" hidden></label></div><p class="err" id="err" role="alert"></p></div></div>`;
 $('#exp').onclick=async()=>{const clean=Object.values(edits).map(({_p,...r})=>r),name=`Vesperia-backup-${new Date().toLocaleDateString('en-CA')}.json`,file=new File([JSON.stringify({vesperia:1,edits:clean},null,1)],name,{type:'application/json'});
  if(navigator.canShare?.({files:[file]})&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({files:[file]});return}catch(x){if(x.name==='AbortError')return}}
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
 $('#imp').onchange=async v=>{const fail=()=>$('#err').textContent='That isn’t a Vesperia backup file. Choose one saved from this page.';let d;try{d=JSON.parse(await v.target.files[0].text())}catch{return fail()}
  if(d.vesperia!==1||!Array.isArray(d.edits)||d.edits.some(r=>!r||typeof r.id!=='string'||(!r.deleted&&typeof r.name!=='string'))) return fail();
  const newer=d.edits.filter(r=>!edits[r.id]||(r.edited||0)>=(edits[r.id].edited||0));
  try{await put(newer);backupPage();toast(`Restored ${newer.length} entries`)}catch{$('#err').textContent='The backup couldn’t be saved. Your device may be out of storage.'}};
}

/* ---------- routing ---------- */
let hops=0;
function route(){
 const h=(location.hash||'#/tree').slice(2).split('/').map(s=>{try{return decodeURIComponent(s)}catch{return s}});
 const tab=h[0]==='tree'||!h[0]?0:h[0]==='backup'?2:1; document.querySelectorAll('#nav a').forEach((a,i)=>a.classList.toggle('on',i===tab));
 ({list:listPage,backup:backupPage,s:()=>speciesPage(h[1]),edit:()=>editPage(h[1]),new:()=>editPage(null,h[1])}[h[0]]||treePage)();
}
addEventListener('hashchange',()=>{hops++;route()});
document.addEventListener('click',v=>{const t=v.target.closest('[data-go],[data-back],[data-focus],[data-zoom],[data-gf],[data-fold],[data-sort],[data-row]');if(!t)return;const d=t.dataset;
 if('go'in d) location.hash=d.go; else if('back'in d) hops?history.back():location.hash='#/tree';
 else if('focus'in d){prefs.focus=d.focus;treeScroll=[0,0];savePrefs();treePage()} else if('zoom'in d){prefs.zoom={1:2,2:4,4:1}[prefs.zoom]||1;savePrefs();treePage()}
 else if('sort'in d){dir=sort===d.sort?-dir:1;sort=d.sort;items()} else if('row'in d){if(!v.target.closest('a'))location.hash='#/s/'+encodeURIComponent(d.row)}
 else if('gf'in d){gf=d.gf;listTop=0;listPage()} else if('fold'in d){prefs.closed[d.fold]=!prefs.closed[d.fold];savePrefs();const s=$('#scroller'),p=[s.scrollLeft,s.scrollTop];drawTree();s.scrollTo(...p)}});
const savePrefs=()=>{try{localStorage.vesperia=JSON.stringify(prefs)}catch{}};
let vw=innerWidth;addEventListener('resize',()=>{if(innerWidth!==vw){vw=innerWidth;if($('#scroller'))drawTree()}});
(async()=>{
 try{prefs={...prefs,...JSON.parse(localStorage.vesperia||'{}')}}catch{}
 try{db=await idb();(await tx('readonly',s=>s.getAll())).forEach(r=>edits[r.id]=r);navigator.storage?.persist?.()}catch{db=null;storeOK=false}
 build();route();
 if('serviceWorker'in navigator&&location.protocol==='https:'&&!window.STANDALONE) navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
