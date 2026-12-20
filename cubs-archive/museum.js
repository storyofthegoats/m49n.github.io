'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const byId = list => new Map(list.map(x=>[x.id,x]));
const read = async path => {
  if(window.previewData) return window.previewData[path];
  const res=await fetch(path);
  if(!res.ok) throw Error(path);
  return res.json();
};
const views={gallery:'Year Gallery',players:'Players',products:'Products',collection:'My Collection'};
const headings={gallery:'Autographs',players:'Player archive',products:'Product archive',collection:'My collection',curator:'Curator dashboard'};
const labels={'physical-verified':'Verified','checklist-listed':'Checklist only',disputed:'Disputed',canceled:'Canceled',pending:'Pending',reviewed:'Reviewed',excluded:'Excluded',unresolved:'Unresolved'};
const verified=x=>x.status==='physical-verified';
const badge=status=>`<span class="badge ${status}">${labels[status]}</span>`;
const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const names=q=>q.signers.map(s=>people.get(s.playerId).name);
const cubs=q=>q.signers.filter(s=>s.cubs).map(s=>s.playerId);
const unique=a=>[...new Set(a)];
const opt=(value,name)=>`<option value="${esc(value)}">${esc(name)}</option>`;
const productName=p=>p.name+(p.edition?' · '+p.edition:'');
const mark='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h14v18l-7-4-7 4z"/></svg>';
const key='m49n.cubs.v1.selection';
let people,products,sources,images,issues,variants,annual,grouped,allProducts,mode,player,product,chip,page,filters,storage=true,notice;
// Preview selections are intentionally separate from full Session E backups.
let holdings=[];
try {
  const stored=JSON.parse(localStorage.getItem(key)||'[]');
  if(Array.isArray(stored)) holdings=stored;
} catch {storage=false}
const owned=q=>holdings.some(h=>h.issueId===q.id&&h.status==='owned');
const wanted=q=>holdings.some(h=>h.issueId===q.id&&h.status==='wanted');
const treatment=h=>variants.get(h.variationId);
const qualifies=q=>verified(q)&&holdings.some(h=>h.issueId===q.id&&h.status==='owned'&&(!h.variationId||verified(treatment(h)||{})));
const variantList=q=>grouped.get(q.id)||[];
const defaultVariant=q=>variantList(q).find(verified);
// NOW groups lettered treatments under a single issue. Display the selected code.
const displayCode=(q,v)=>v?.name.match(/^((?:\d+|BR)-[A-G]) /)?.[1]||q.cardNumber||'Unnumbered';
const metric=(n,t)=>`<div class="metric"><b>${n}</b>${t}</div>`;
function notify(s){
  $('#toast').textContent=s;
  clearTimeout(notice);
  notice=setTimeout(()=>$('#toast').textContent='',2800);
}
function save(q,status,variationId=null){
  const matches=h=>h.issueId===q.id&&h.status===status;
  const removing=holdings.some(h=>matches(h)&&h.variationId===variationId);
  holdings=holdings.filter(h=>!matches(h));
  if(!removing) holdings.push({issueId:q.id,status,variationId});
  try{localStorage.setItem(key,JSON.stringify(holdings));storage=true}catch{storage=false}
  notify(storage?(removing?'Removed from collection':status==='owned'?'Marked owned':'Added to wants'):'Storage unavailable · changes last until reload');
  render();
}
async function init(){
  const [catalog,pl,pr,src,im]=await Promise.all(['catalog','players','products','sources','images'].map(k=>read('data/'+k+'.json')));
  people=byId(pl.records);products=byId(pr.records);sources=byId(src.records);images=im.records;
  const years=catalog.years.filter(y=>y.path);
  $('#year').innerHTML=years.map(y=>opt(y.year,y.year)).join('');
  $('#year').onchange=()=>loadYear().catch(fail);
  async function loadYear(){
    const y=years.find(x=>String(x.year)===$('#year').value);
    const file=await read(y.path);
    if(String(y.year)!==$('#year').value)return;
    annual=file;
    issues=annual.issues;variants=byId(annual.variations);grouped=new Map();
    for(const v of annual.variations){
      if(!grouped.has(v.issueId))grouped.set(v.issueId,[]);
      grouped.get(v.issueId).push(v);
    }
    allProducts=pr.records.filter(x=>x.year===annual.year);
    route();
  }
  $('nav').innerHTML=Object.entries(views).map(([id,name])=>`<a href="#${id}">${name}</a>`).join('');
  await loadYear();
  $('#staticGallery').remove();
  $('#content').hidden=false;
  window.addEventListener('hashchange',route);
}
function fail(){
  if($('#staticGallery')){$('#hero').hidden=true;return}
   $('#title').textContent='Catalog unavailable';$('#output').innerHTML='<p>Check your connection and reload to open the archive.</p>' }
function route(){
  const [view,id]=location.hash.slice(1).split('/');
  mode=Object.hasOwn(headings,view)?view:'gallery';
  player=mode==='players'&&people.has(id)?id:null;
  product=mode==='products'&&products.has(id)?id:null;
  $('dialog').close();
  $('#hero').hidden=mode!=='gallery'||annual.year!==2016;
  $('nav').querySelectorAll('a').forEach(a=>{
    if(a.hash==='#'+mode)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  });
  $('#title').textContent=player?people.get(player).name:product?productName(products.get(product)):headings[mode];
  $('#curator').textContent=mode==='curator'?'Gallery':'Curator';
  $('#query').placeholder=directory()?(mode==='players'?'Find a player':'Find a product'):'Search player, set or number';
  reset();window.scrollTo(0,0);
}
function directory(){return mode==='players'&&!player||mode==='products'&&!product||mode==='curator'}
function reset(){
  page=1;chip='all';filters={};$('#query').value='';
  $('#filters').hidden=true;$('#filterToggle').setAttribute('aria-expanded','false');
  const options=(field,title,choices)=>`<label>${title}<select data-filter="${field}">${opt('','All')+choices.map(([v,t])=>opt(v,t)).join('')}</select></label>`;
  const values=field=>unique(issues.map(q=>q[field])).sort().map(x=>[x,x]);
  const releases=allProducts.filter(p=>p.scope==='included').map(p=>[p.id,productName(p)]).sort((a,b)=>a[1].localeCompare(b[1]));
  const subsets=unique(issues.filter(q=>(!product||q.productId===product)&&(!player||cubs(q).includes(player))).map(q=>q.subset)).sort();
  $('#filters').innerHTML=(!product?options('productId','Product',releases):'')+
    options('subset','Subset',subsets.map(s=>[s,s]))+
    options('autograph','Signature',values('autograph'))+
    options('photography','Photography',['action','portrait','mixed','other','unknown'].map(x=>[x,x]))+
    options('signer','Cubs signer',unique(issues.flatMap(cubs)).map(id=>[id,people.get(id).name]).sort((a,b)=>a[1].localeCompare(b[1])))+
    '<button class="outline" data-reset>Clear filters</button>';
  render();
}
function context(){
  const confirmed=issues.filter(verified),mine=issues.filter(qualifies);
  if(mode==='collection')return `<div class="metrics">${metric(mine.length+' / '+confirmed.length,'Verified issues owned')}${metric(unique(mine.flatMap(cubs)).length+' / '+unique(confirmed.flatMap(cubs)).length,'Cubs signers collected')}${metric(issues.filter(wanted).length,'Wanted')}</div>
  <p class="note">${storage?'Saved only in this browser.':'Storage unavailable. Selections last until reload.'} One owned copy and one want per issue. Only verified issues with a matching verified variation or an unspecified treatment count toward completion. This pilot has no backup or sync.</p>`;
  if(mode==='curator')return `<h2>${annual.year} · ${esc(annual.status.replace('-',' '))}</h2><div class="metrics">${metric(allProducts.filter(p=>p.review==='reviewed').length+' / '+allProducts.length,'Products reviewed')}${metric(confirmed.length,'Verified issues')}${metric(unique(confirmed.flatMap(cubs)).length,'Verified signers')}${metric(issues.filter(q=>q.status==='checklist-listed').length,'Awaiting specimens')}${metric(issues.filter(q=>q.status==='disputed').length,'Disputed issues')}${metric(annual.variations.length,'Variations')}${metric(images.filter(x=>x.rightsStatus==='approved'&&issues.some(q=>q.id===x.issueId)).length,'Cleared images')}</div>
  <p class="note">Product coverage is provisional. Specimen links are reference only. A verified variation does not establish other versions.</p>
  <div class="tools"><button class="outline" data-set="disputed">Review disputes</button><button class="outline" data-set="checklist-listed">Find missing specimens</button></div><h2>Product review</h2>`;
  if(player||product){
    const p=products.get(product);
    return `<a class="link" href="#${mode}">← All ${mode}</a>${p?`<p class="note">${esc(p.notes)}</p>${references(p.sourceIds)}`:''}`;
  }
  if(directory())return `<p class="note">${mode==='players'?'Cubs signers across verified and proposed issues. Select a player to browse cards.':'Select a release to explore its autograph subsets and variations.'}</p>`;
  return '';
}
function render(){
  $('#context').innerHTML=context();
  const dir=directory();
  $('#filterToggle').hidden=dir;
  const choices=mode==='curator'?['all','reviewed','pending','unresolved','excluded']:dir?[]:mode==='collection'?['all','owned','wanted']:['all','physical-verified','checklist-listed','disputed'];
  $('#chips').hidden=!choices.length;
  $('#chips').innerHTML=choices.map(x=>`<button data-chip="${x}" class="${chip===x?'active':''}" aria-pressed="${chip===x}">${labels[x]||({all:'All',owned:'Owned',wanted:'Wanted'})[x]}</button>`).join('');
  results();
}
function results(){
  const words=fold($('#query').value.trim()).split(/\s+/);
  const match=s=>words.every(w=>fold(s).includes(w));
  const dir=directory(),curator=mode==='curator';
  const active=Object.values(filters).filter(Boolean).length;
  $('#filterToggle').lastChild.textContent='Filters'+(active?' ('+active+')':'');
  let rows;
  if(dir){
    const players=mode==='players';
    const entries=players?unique(issues.flatMap(cubs)).map(id=>people.get(id)):allProducts.filter(p=>curator||p.scope==='included');
    rows=entries.filter(x=>(chip==='all'||chip===x.review)&&match(players?[x.name,...x.aliases].join(' '):productName(x))).map(x=>{
      const list=issues.filter(q=>players?cubs(q).includes(x.id):q.productId===x.id);
      return {x,list,name:players?x.name:productName(x),count:list.filter(verified).length};
    }).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
  }else{
    rows=issues.filter(q=>(!player||cubs(q).includes(player))&&(!product||product===q.productId)
      &&(mode!=='collection'||owned(q)||wanted(q))
      &&(chip==='all'||(chip==='owned'?owned(q):chip==='wanted'?wanted(q):q.status===chip))
      &&Object.entries(filters).every(([k,v])=>!v||(k==='signer'?cubs(q).includes(v):q[k]===v))
      &&match([q.id,q.cardNumber,q.subset,productName(products.get(q.productId)),...q.signers.flatMap(s=>[people.get(s.playerId).name,...people.get(s.playerId).aliases]),...variantList(q).map(v=>v.name)].join(' ')));
    const priority=q=>q.id==='i-000481'?0:verified(q)?1:q.status==='disputed'?3:2;
    rows.sort((a,b)=>priority(a)-priority(b)||names(a)[0].localeCompare(names(b)[0])||a.cardNumber?.localeCompare(b.cardNumber,undefined,{numeric:true}));
  }
  const total=rows.length,size=dir?24:20,last=Math.max(1,Math.ceil(total/size));
  page=Math.min(last,page);
  const part=rows.slice((page-1)*size,page*size);
  const summary=`<div class="summary between"><span role="status">${total} ${dir?mode==='players'?'players':'products':total===1?'issue':'issues'}${dir?'':' · '+rows.filter(verified).length+' verified'}</span>${active||chip!=='all'||$('#query').value?'<button data-reset>Reset</button>':!dir?'<span>Verified first</span>':''}</div>`;
  const list=dir?`<div class="grid">${part.map(({x,list,count,name})=>`<button class="tile" data-to="${mode==='players'?'players':'products'}/${x.id}"><span class="between"><span class="num">${esc(x.id)}</span>${curator?badge(x.review):'→'}</span><strong>${esc(name)}</strong><span class="muted">${list.length} issues · ${count} verified${mode==='players'?'':' · '+unique(list.map(q=>q.subset)).length+' subsets'}</span>${curator?`<span class="sub">${esc(x.notes)}</span>`:''}</button>`).join('')}</div>`:
    `<div class="columns"><span>Signer</span><span>Product &amp; subset</span><span>Card no.</span><span>Evidence</span></div>${part.map(record).join('')}`;
  const pager=last>1?`<div class="pager"><button data-page="-1" ${page===1?'disabled':''}>← Previous</button>${page} / ${last}<button data-page="1" ${page===last?'disabled':''}>Next →</button></div>`:'';
  const emptyCollection=mode==='collection'&&!issues.some(q=>owned(q)||wanted(q));
  $('#output').innerHTML=summary+(total?list+pager:`<div class="empty"><p>${emptyCollection?'Bookmark a card to start your want list, or open a record to mark it owned.':active&&filters.photography?'No matching photography. Most records still await image review.':'No matching records.'}</p>${emptyCollection||product&&!issues.some(q=>q.productId===product)?'<button class="outline" data-to="gallery">Browse gallery</button>':'<button class="outline" data-reset>Reset search</button>'}</div>`);
}
function record(q){
  const peopleNames=names(q),v=defaultVariant(q);
  const initials=peopleNames[0].split(' ').slice(0,2).map(x=>x[0]).join('');
  const title=peopleNames.length>2?peopleNames[0]+' + '+(peopleNames.length-1):peopleNames.join(' & ');
  const selection=holdings.filter(h=>h.issueId===q.id).map(h=>(h.status==='owned'?'Owned':'Wanted')+(treatment(h)?' · '+treatment(h).name:'')).join(' / ');
  return `<div class="row"><button class="record" data-issue="${q.id}"><span class="player"><span class="initials" aria-hidden="true">${esc(initials)}</span><span class="name">${esc(title)}${selection?`<span class="sub">${esc(selection)}</span>`:''}</span></span><span class="product">${esc(products.get(q.productId).name)}<span class="sub">${esc(q.subset)}</span></span><span class="code">${esc(displayCode(q,v))}</span><span>${badge(q.status)}</span></button>
    ${q.physicalSourceIds.length?`<a class="direct" href="${esc(sources.get(q.physicalSourceIds[0]).url)}" target="_blank" rel="noopener noreferrer" aria-label="View specimen for ${esc(title)} ${esc(displayCode(q,v))}">Specimen →</a>`:''}
    <button class="save"  data-save="${q.id}" aria-pressed="${wanted(q)}" aria-label="Want ${esc(title)} ${esc(q.cardNumber)}" title="Toggle want list">${mark}</button></div>`;
}
function references(ids){
  return `<details><summary>Research sources (${ids.length})</summary>${ids.map(id=>{
    const s=sources.get(id);
    return `<p>${s.kind==='physical-specimen'?'<b>Specimen · </b>':''}<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)} →</a><span class="sub">${esc(s.locator)} · ${s.accessedOn}</span></p>`;
  }).join('')}</details>`;
}
const exhibits={
  'i-000481':'Game 7, bottom of the tenth. Kris Bryant fielded the grounder and threw to Anthony Rizzo for the last out of an 8–7 win. Their signatures share a card in the Topps NOW series. The documented copy is 663-C, numbered to 49.',
  'i-000003':'One rookie autograph, two very different print runs. The purple refractor is numbered to 250. The SuperFractor is the only copy of its kind. Both have independent specimen records.',
  'i-000125':'This Kris Bryant autograph relic came from the Walmart Holiday release. Three copies were listed for this numbered issue. The documented sale appears in the source register below.'
};
function show(q,featured=false){
  const vs=variantList(q),p=products.get(q.productId),modal=$('dialog');
  const selection=holdings.find(h=>h.issueId===q.id);
  $('#detail').innerHTML=`<div class="eyebrow">${annual.year} &nbsp; / &nbsp; ${q.id}</div>
    <h2 id="detailTitle">${esc(names(q).join(' & '))}</h2>
    <a href="#products/${p.id}">${esc(productName(p))}</a> · ${esc(q.subset)}
    ${exhibits[q.id]?`<p class="essay">${esc(exhibits[q.id])}</p>`:''}
    <p class="note">${q.signers.map(s=>s.cubs?`<a href="#players/${s.playerId}">${esc(people.get(s.playerId).name)}</a>`:esc(people.get(s.playerId).name+' ('+s.team+')')).join(' · ')}</p>
    <p>${badge(q.status)} &nbsp; Issue ${esc(q.cardNumber||'Unnumbered')}</p>
    <p class="note">${esc(q.notes)}</p>
    <label>Variation<select id="variation">${opt('','Issue only · variation unspecified')+vs.map(v=>opt(v.id,v.name+' — '+labels[v.status])).join('')}</select></label>
    <div id="treatment"></div>
    <p class="note">${esc(q.certification)} · Signature ${esc(q.autograph)} · Photography ${esc(q.photography)} · Redemption ${esc(q.redemption)}</p>
    <div id="actions"></div><div id="evidence"></div>`;
  const select=$('#variation');
  select.value=selection&&!featured?selection.variationId||'':defaultVariant(q)?.id||'';
  function update(){
    const v=variants.get(select.value),code=displayCode(q,v);
    const photos=images.filter(x=>x.issueId===q.id&&x.variationId===(v?.id||null)&&x.rightsStatus==='approved');
    const searchNames=names(q).length>1?names(q).slice(0,2).map(n=>n.split(' ').pop()):names(q);
    const parallel=v?.name.replace(code,'').replace(/Numbered issue|Parallel|One of one/,'').trim();
    const query=[annual.year,p.name,...searchNames,code,'auto',parallel].filter(Boolean).join(' ');
    $('#treatment').innerHTML=`<p class="note">${v?badge(v.status)+' &nbsp; '+esc(v.notes):'Issue-level evidence only. Other versions may exist.'}</p>
      ${photos.length?photos.map(x=>`<figure><a href="${esc(x.detailPath||x.thumbnailPath)}"><img src="${esc(x.thumbnailPath)}" width="${x.width}" height="${x.height}" loading="lazy" alt="${esc(names(q).join(', ')+' '+code+' '+x.view)}"></a><figcaption>${esc(x.credit)}</figcaption></figure>`).join(''):'<span class="muted">No cleared photo for this selection.</span>'}
      <p class="note"><a href="https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(query)}" target="_blank" rel="noopener noreferrer">Search eBay for ${esc(code)} →</a></p>`;
    const refs=v?v.sourceIds:q.sourceIds;
    const proofs=refs.filter(id=>sources.get(id).kind==='physical-specimen');
    $('#evidence').innerHTML=proofs.map((id,i)=>{
      const s=sources.get(id);
      return `<p class="note"><a href="${esc(s.url)}" rel="noopener noreferrer" target="_blank">Specimen ${i+1} · ${esc(s.locator.split(' • ')[0])} →</a></p>`;
    }).join('')+references(refs);
    const buttons=['owned','wanted'].map(status=>{
      const h=holdings.find(x=>x.issueId===q.id&&x.status===status);
      const set=h&&h.variationId===(v?.id||null);
      const title=status==='owned'?'owned':'wanted';
      return `<button class="action ${set?'primary':''}" aria-pressed="${!!set}" data-hold="${status}">${set?'✓ '+title+' · remove':h?'Change '+title+' version':'Mark '+title}</button>`;
    });
    $('#actions').innerHTML=`<div class="split">${buttons.join('')}</div><p class="note" role="status">${storage?'Browser only.':'Temporary only. Storage unavailable.'} ${esc(holdings.filter(h=>h.issueId===q.id).map(h=>h.status+' · '+(treatment(h)?.name||'issue only')).join(' / '))}</p>`;
  }
  select.onchange=update;
  $('#actions').onclick=e=>{
    const status=e.target.dataset.hold;
    if(!status)return;
    save(q,status,select.value||null);update();$('#actions [data-hold="'+status+'"]').focus();
  };
  update();modal.showModal();modal.scrollTop=0;
}
$('#close').onclick=()=>$('dialog').close();
$('dialog').onclick=e=>{
  if(e.target.closest('a[href^="#"]'))$('dialog').close();
  if(e.target===$('dialog')){
    const b=e.target.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.target.close();
  }
};
$('#query').oninput=()=>{page=1;results()};
$('#filterToggle').onclick=()=>{
  $('#filters').hidden=!$('#filters').hidden;
  $('#filterToggle').setAttribute('aria-expanded',String(!$('#filters').hidden));
};
$('#filters').onchange=e=>{filters[e.target.dataset.filter]=e.target.value;page=1;results()};
$('#curator').onclick=()=>location.hash=mode==='curator'?'gallery':'curator';
$('#feature').onclick=()=>show(issues.find(q=>q.id==='i-000481'),true);
$('#content').onclick=e=>{
  const b=e.target.closest('button');
  if(!b)return;
  const d=b.dataset;
  if(d.to)location.hash=d.to;
  if(d.set){history.pushState(null,'','#gallery');route();chip=d.set;render();$('#title').scrollIntoView()}
  if(d.reset!==undefined)reset();
  if(d.chip){chip=d.chip;page=1;render();$('#chips .active').focus({preventScroll:true})}
  if(d.page){page+=Number(d.page);results();$('#bar').scrollIntoView();$('#output button')?.focus({preventScroll:true})}
  if(d.issue)show(issues.find(x=>x.id===d.issue));
  if(d.save){
    const q=issues.find(x=>x.id===d.save);
    save(q,'wanted',wanted(q)?holdings.find(h=>h.issueId===q.id&&h.status==='wanted').variationId:defaultVariant(q)?.id||null);
    $('#output [data-save="'+d.save+'"]')?.focus({preventScroll:true});
  }
};
init().catch(fail);
