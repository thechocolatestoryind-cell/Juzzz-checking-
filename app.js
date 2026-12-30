(()=>{
const KEY='pharmaLead.v1';
const STATUS={new:['New','#8a96ad'],noanswer:['No answer','#b7791f'],followup:['Follow-up','#2b6cb0'],yes:['Said yes','#08a88a'],confirmed:['Confirmed','#047857'],rejected:['Rejected','#d64545']};
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(t.h);t.h=setTimeout(()=>t.classList.remove('show'),2600)};

let db={updates:{},custom:[]};
try{db=Object.assign(db,JSON.parse(localStorage.getItem(KEY))||{})}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){toast('Could not save. Storage is blocked or full.')}};
const stores=()=>[...SEED_STORES,...db.custom].map(s=>{const u=db.updates[s.id]||{};return{links:[],note:'',...s,...u,status:STATUS[u.status]?u.status:'new',website:u.website||'unchecked',rating:+u.rating||0,calls:u.calls||[]}});
const patch=(id,data)=>{db.updates[id]={...db.updates[id],...data};save();render()};

const digits=p=>String(p).replace(/[^\d+]/g,'');
const mapsUrl=s=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(s.name+', '+(s.address||s.city))+(s.placeId?'&query_place_id='+encodeURIComponent(s.placeId):'');
const searchUrl=s=>'https://www.google.com/search?q='+encodeURIComponent(`${s.name} ${s.city} website`);
// WhatsApp only for Indian mobile numbers
const waUrl=s=>{const n=digits(s.phone).replace(/^\+?91(?=\d{10}$)/,'');return /^[6-9]\d{9}$/.test(n)?`https://wa.me/91${n}?text=`+encodeURIComponent(`Namaste, I make websites for medical stores in UP (creavyn.in). May I share details about the FSDA website requirement for ${s.name}?`):''};
const webText={unchecked:'Website: not found in research, please verify',none:'Checked: no website',has:'Has a website'};

const area=s=>String(s.address||'').split(',').map(x=>x.replace(/\b\d{6}\b/,'').trim()).filter(Boolean).slice(-2).join(', ')||s.city;
function card(s){
  const [label,color]=STATUS[s.status],wa=waUrl(s);
  const extra=[s.followUp?'Follow-up '+esc(s.followUp):'',s.rating?'★'.repeat(Math.min(5,s.rating)):''].filter(Boolean).join(' &nbsp; ');
  return `<article class="card" style="--c:${color}" data-id="${esc(s.id)}">
  <div class="head"><i class="avatar">${esc(String(s.name).charAt(0))}</i><div class="who"><h3>${esc(s.name)}</h3><p>${esc(area(s))}</p></div><span class="badge">${label}</span></div>
  ${extra?`<p class="extra">${extra}</p>`:''}
  <div class="actions">
    <a class="btn" href="${esc(mapsUrl(s))}" target="_blank" rel="noopener">View on Google</a>
    <a class="btn call" href="tel:${esc(digits(s.phone))}" data-act="call">📞 Call now</a>
    <button class="btn primary" data-act="edit">Update result</button>
  </div>
  <div class="more"><a href="${esc(searchUrl(s))}" target="_blank" rel="noopener">Google search</a>${wa?`<a href="${esc(wa)}" target="_blank" rel="noopener">WhatsApp</a>`:''}</div></article>`;
}

function render(){
  const all=stores(),count=k=>all.filter(s=>s.status===k).length;
  const city=$('#cityFilter').value,pool=all.filter(s=>!city||s.city===city);
  const due=pool.find(s=>s.status==='followup'&&s.followUp&&s.followUp<=today());
  const next=due||pool.find(s=>s.status==='new')||pool.find(s=>s.status==='noanswer');
  $('#hero').innerHTML=next?`<div class="hero" data-id="${esc(next.id)}"><p>${due?'Follow-up is due':'Call this one next'}</p><h2>${esc(next.name)}</h2><p>${esc(area(next))}</p><div class="row"><a class="btn ring" href="tel:${esc(digits(next.phone))}" data-act="call">📞 Call now</a><button class="btn" data-act="edit">Add result</button></div></div>`:'<div class="hero"><h2>All caught up 🎉</h2><p>No calls waiting here.</p></div>';
  const done=pool.reduce((n,s)=>n+s.calls.filter(c=>new Date(c).toLocaleDateString('en-CA')===today()).length,0),goal=10;
  $('#goal').style.setProperty('--p',Math.min(1,done/goal));
  $('#goalText').textContent=done>=goal?'Target complete. Great work! 🏆':`${done} of ${goal} calls made. ${goal-done} to go.`;
  $('#blister').innerHTML=pool.map(s=>`<button data-id="${esc(s.id)}" class="${s.status==='new'?'':'popped'}" style="--c:${STATUS[s.status][1]}" title="${esc(s.name)}" aria-label="${esc(s.name)}, ${STATUS[s.status][0]}"></button>`).join('');
  $('#stripText').textContent=`${pool.filter(s=>s.status!=='new').length} of ${pool.length} stores called. Tap a tablet to open it.`;
  const picked=$('#statusFilter').value;
  $('#pills').innerHTML=[['','All'],...Object.entries(STATUS).map(([k,v])=>[k,v[0]])].map(([k,l])=>`<button data-f="${k}" aria-pressed="${picked===k}">${l} <b>${k?count(k):all.length}</b></button>`).join('');
  const contacted=all.length-count('new'),won=count('yes')+count('confirmed');
  const kpi=(n,l)=>`<div class="kpi"><b>${n}</b><small>${l}</small></div>`;
  $('#summary').innerHTML=kpi(all.length,'Stores')+kpi(contacted,'Contacted')+kpi(won,'Yes')+kpi(count('rejected'),'Rejected');

  const cities=[...new Set(all.map(s=>s.city))].sort();
  const sel=$('#cityFilter'),cur=sel.value;
  sel.innerHTML='<option value="">All cities</option>'+cities.map(c=>`<option>${esc(c)}</option>`).join('');sel.value=cities.includes(cur)?cur:'';
  const q=$('#search').value.trim().toLowerCase(),st=$('#statusFilter').value;
  const shown=all.filter(s=>(!sel.value||s.city===sel.value)&&(!st||s.status===st)&&(!q||`${s.name} ${s.address} ${s.city} ${s.phone}`.toLowerCase().includes(q)));
  $('#list').innerHTML=shown.map((s,i)=>card(s).replace('style="',`style="--i:${Math.min(i,8)};`)).join('')||'<p class="hint">No store matches these filters.</p>';

  const calls=all.reduce((n,s)=>n+s.calls.length,0);
  $('#kpis').innerHTML=kpi(calls,'Call taps')+kpi(contacted?Math.round(won*100/contacted)+'%':'0%','Yes rate')+kpi(count('followup'),'Follow-ups')+kpi('₹'+all.filter(s=>s.status==='confirmed').reduce((n,s)=>n+(+s.price||0),0).toLocaleString('en-IN'),'Confirmed value');

  let off=25,arcs='<circle cx="21" cy="21" r="15.915" fill="none" stroke="#eef2f7" stroke-width="6"/>';
  for(const k in STATUS){const p=all.length?count(k)*100/all.length:0;if(p){arcs+=`<circle cx="21" cy="21" r="15.915" fill="none" stroke="${STATUS[k][1]}" stroke-width="6" stroke-dasharray="${p} ${100-p}" stroke-dashoffset="${off}"/>`;off-=p}}
  $('#donut').innerHTML=arcs+`<text x="21" y="23.5" text-anchor="middle" font-size="7" font-weight="700" fill="#012863">${all.length}</text>`;
  $('#legend').innerHTML=Object.entries(STATUS).map(([k,[l,c]])=>`<li><i style="background:${c}"></i><span>${l}</span><b>${count(k)}</b></li>`).join('');

  const max=Math.max(1,...cities.map(c=>all.filter(s=>s.city===c).length));
  $('#cityBars').innerHTML=cities.map(c=>{const g=all.filter(s=>s.city===c),y=g.filter(s=>['yes','confirmed'].includes(s.status)).length,r=g.filter(s=>s.status==='rejected').length;
    const seg=(n,col)=>`<i style="width:${n*100/max}%;background:${col}"></i>`;
    return `<div class="bar"><span>${esc(c)}</span><div class="track">${seg(y,'#08a88a')}${seg(r,'#d64545')}${seg(g.length-y-r,'#c3ccdb')}</div><b>${g.length}</b></div>`}).join('');

  $('#yesList').innerHTML=all.filter(s=>['yes','confirmed'].includes(s.status)).map(s=>`<div class="yes"><b>${esc(s.name)}</b> · ${STATUS[s.status][0]}<br>${esc(s.person||'')} <a href="tel:${esc(digits(s.phone))}">${esc(s.phone)}</a>${s.price?' · ₹'+esc(s.price):''}<br>${esc(s.address)}<br><span class="hint">${esc(s.notes||'')}</span></div>`).join('')||'<p class="hint">No "yes" yet. Update a store after calling it.</p>';
}

// ---- result sheet ----
let editing=null,draft={};
function paint(){
  $('#statusChips').innerHTML=Object.entries(STATUS).map(([k,[l,c]])=>`<button type="button" data-s="${k}" style="--c:${c}" aria-pressed="${draft.status===k}">${l}</button>`).join('');
  $('#stars').innerHTML=[1,2,3,4,5].map(n=>`<button type="button" data-r="${n}" class="${n<=draft.rating?'on':''}" aria-label="${n} star">★</button>`).join('');
}
function openSheet(id){
  const s=stores().find(x=>x.id===id);if(!s||$('#sheet').open)return;
  editing=id;draft={status:s.status,rating:s.rating};
  const f=$('#leadForm');f.reset();
  for(const n of ['website','person','price','followUp','notes'])f.elements[n].value=s[n]||(n==='website'?'unchecked':'');
  $('#sheetTitle').textContent=s.name;
  $('#history').textContent=s.calls.length?'Call button tapped: '+s.calls.slice(-3).map(t=>new Date(t).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})).join(' | '):'';
  paint();
  $('#sheet').returnValue='';$('#sheet').showModal();
}
$('#statusChips').onclick=e=>{const b=e.target.closest('[data-s]');if(b){draft.status=b.dataset.s;paint()}};
$('#stars').onclick=e=>{const b=e.target.closest('[data-r]');if(b){draft.rating=draft.rating==b.dataset.r?0:+b.dataset.r;paint()}};
$('#sheet').addEventListener('close',()=>{
  if($('#sheet').returnValue!=='save')return;
  const data=Object.fromEntries(new FormData($('#leadForm')));
  const was=stores().find(x=>x.id===editing)?.status;
  patch(editing,{...data,...draft});
  const win=['yes','confirmed'].includes(draft.status)&&was!==draft.status;
  if(win)party();toast(win?'Saved. You got a yes! 🎉':'Saved');
});

// ask for the result when the user comes back from the dialer
let pending=null;
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&pending){const id=pending;pending=null;openSheet(id)}});

$('#hero').onclick=$('#list').onclick=e=>{
  const el=e.target.closest('[data-act]');if(!el)return;
  const id=el.closest('[data-id]').dataset.id;
  if(el.dataset.act==='edit')return openSheet(id);
  pending=id;const s=stores().find(x=>x.id===id);
  setTimeout(()=>patch(id,{calls:[...s.calls,Date.now()]}),300);
};

$('#blister').onclick=e=>{const b=e.target.closest('[data-id]');if(b)openSheet(b.dataset.id)};
$('#pills').onclick=e=>{const b=e.target.closest('[data-f]');if(b){$('#statusFilter').value=b.dataset.f;render();animate($('#list'))}};
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
function animate(el){el.classList.remove('enter');void el.offsetWidth;el.classList.add('enter');clearTimeout(el.t);el.t=setTimeout(()=>el.classList.remove('enter'),1200)}
function party(){
  if(calm)return;navigator.vibrate?.([40,60,40]);
  for(let i=0;i<50;i++){const p=document.createElement('i');p.className='confetti';p.style.setProperty('--c',['#08a88a','#ff7a59','#ffc43d','#4d7cfe'][i%4]);document.body.append(p);
    const x=(Math.random()-.5)*innerWidth,y=-Math.random()*innerHeight*.7;
    p.animate([{transform:'translate(0,0)'},{transform:`translate(${x*.7}px,${y}px) rotate(${Math.random()*360}deg)`,offset:.45},{transform:`translate(${x}px,120px) rotate(${Math.random()*900}deg)`,opacity:0}],{duration:1400+Math.random()*700,easing:'ease-out'}).onfinish=()=>p.remove()}
}
function countUp(root){
  if(calm)return;root.querySelectorAll('.kpi b').forEach(b=>{const end=+b.textContent;if(!end)return;const t0=performance.now();
    const step=t=>{const k=Math.min(1,(t-t0)/700);b.textContent=Math.round(end*k);if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step)})
}

// ---- add store ----
$('#addBtn').onclick=()=>{$('#addForm').reset();$('#addSheet').returnValue='';$('#addSheet').showModal()};
$('#addSheet').addEventListener('close',()=>{
  if($('#addSheet').returnValue!=='save')return;
  db.custom.push({id:'c'+Date.now(),...Object.fromEntries(new FormData($('#addForm')))});save();render();toast('Store added');
});

// ---- export ----
function download(name,text,type){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
const today=()=>new Date().toLocaleDateString('en-CA');
function csv(rows){
  const head=['Store','City','Address','Phone','Status','Website','Rating','Contact person','Quoted price','Follow-up','Notes','Google link'];
  // stop spreadsheet apps from reading typed text as a formula
  const cell=(v,i)=>{let t=String(v??'');if(i!==3&&/^[=+\-@\t\r]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"'};
  return '\ufeff'+[head,...rows.map(s=>[s.name,s.city,s.address,s.phone,STATUS[s.status][0],webText[s.website],s.rating||'',s.person,s.price,s.followUp,s.notes,mapsUrl(s)])].map(r=>r.map(cell).join(',')).join('\r\n');
}
document.querySelectorAll('[data-export]').forEach(b=>b.onclick=()=>{
  const yes=b.dataset.export==='yes',rows=stores().filter(s=>!yes||['yes','confirmed'].includes(s.status));
  if(!rows.length)return toast('No "yes" leads to export yet');
  download(`pharma-leads-${yes?'yes-':''}${today()}.csv`,csv(rows),'text/csv;charset=utf-8');
});
$('#printBtn').onclick=()=>{
  $('#printArea').innerHTML=`<h2>Pharma Lead report, ${today()}</h2><table><tr><th>Store</th><th>City</th><th>Address</th><th>Phone</th><th>Status</th><th>Notes</th></tr>${stores().map(s=>`<tr><td>${esc(s.name)}</td><td>${esc(s.city)}</td><td>${esc(s.address)}</td><td>${esc(s.phone)}</td><td>${STATUS[s.status][0]}</td><td>${esc(s.notes||'')}</td></tr>`).join('')}</table>`;
  window.print();
};
$('#backupBtn').onclick=()=>download(`pharma-lead-backup-${today()}.json`,JSON.stringify(db),'application/json');
$('#restore').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  try{
    const d=JSON.parse(await file.text());
    const ok=d&&typeof d.updates==='object'&&d.updates&&Array.isArray(d.custom)&&d.custom.every(s=>s&&typeof s.id==='string'&&typeof s.name==='string');
    if(!ok)throw 0;
    if(!confirm('Replace the data on this phone with the backup?'))return;
    db={updates:d.updates,custom:d.custom.map(({links,...s})=>s)};
    for(const u of Object.values(db.updates)){if(!u)continue;delete u.links;if(!Array.isArray(u.calls))u.calls=[]}
    save();render();toast('Backup restored');
  }catch(err){toast('This is not a valid backup file')}
};

// ---- navigation, filters, install ----
document.querySelector('.tabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('active',x===b));
  document.querySelectorAll('.view').forEach(v=>v.hidden=v.id!=='view-'+b.dataset.view);scrollTo(0,0);
  $('#blob').style.translate=['leads','dashboard','export'].indexOf(b.dataset.view)*100+'%';
  const v=$('#view-'+b.dataset.view);animate(v);countUp(v)};
$('#statusFilter').innerHTML='<option value="">All statuses</option>'+Object.entries(STATUS).map(([k,[l]])=>`<option value="${k}">${l}</option>`).join('');
for(const id of ['#search','#cityFilter','#statusFilter'])$(id).addEventListener('input',render);
let promptEvt=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvt=e;$('#installBtn').hidden=false});
$('#installBtn').onclick=async()=>{if(!promptEvt)return;promptEvt.prompt();await promptEvt.userChoice;promptEvt=null;$('#installBtn').hidden=true};
addEventListener('appinstalled',()=>$('#installBtn').hidden=true);
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
navigator.storage?.persist?.();
render();animate($('#list'));countUp($('#view-leads'));
setTimeout(()=>$('#splash').remove(),calm?0:1500);
})();
