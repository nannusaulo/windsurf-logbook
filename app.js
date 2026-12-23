"use strict";
const main=document.querySelector("#main");
let storageMode="local",cloudBusy=false,displayName="",cloudProfileName="";
let state, tab="diary", currentYear=String(new Date().getFullYear()), editing=null, draft=null, toastTimer;
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const name=(kind,id)=>state[kind].find(x=>x.id===id)?.name||"—";
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")};
const mins=t=>{if(!/^\d{2}:\d{2}$/.test(t||""))return null;const [h,m]=t.split(":").map(Number);return h*60+m};
const duration=s=>{const a=mins(s.start),b=mins(s.end);return a!==null&&b!==null&&b>a?b-a:0};
const total=o=>o.sessions.reduce((n,s)=>n+duration(s),0);
const formatTime=n=>n%60?Math.floor(n/60)+" h "+n%60+" min":n/60+" h";
const fmtDate=d=>new Date(d+"T12:00:00").toLocaleDateString("it-IT",{day:"numeric",month:"short",year:"numeric"});
const sorted=()=>[...state.outings].sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
const numbered=()=>{const counters={},result={};for(const o of sorted()){const y=o.date.slice(0,4);if(o.quality>0){counters[y]=(counters[y]||0)+1;result[o.id]=counters[y]}}return result};
const yearOutings=()=>sorted().filter(o=>o.date.startsWith(currentYear+"-"));
function metrics(list){const valid=list.filter(o=>o.quality>0);return {valid:valid.length,sessions:valid.reduce((n,o)=>n+o.sessions.length,0),empty:list.length-valid.length,minutes:valid.reduce((n,o)=>n+total(o),0),avg:valid.length?valid.reduce((n,o)=>n+o.quality,0)/valid.length:null}}
const metric=(label,value)=>`<div class="metric"><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`;
const option=(v,label,selected)=>`<option value="${esc(v)}" ${v===selected?"selected":""}>${esc(label)}</option>`;
const ADD_CATALOG="__add_catalog__";
const catalogLabels={spots:"spot",boards:"tavola",sails:"vela"};
const options=(kind,selected)=>option("","Seleziona…",selected)+state[kind].map(x=>option(x.id,x.name,selected)).join("")+option(ADD_CATALOG,"＋ Aggiungi "+(kind==="spots"?"uno ":"una ")+catalogLabels[kind]+"…",selected);
const heading=(title,desc,action="")=>`<div class="heading"><div><h1>${title}</h1>${desc?`<p>${desc}</p>`:""}</div>${action}</div>`;
const years=()=>[...new Set([String(new Date().getFullYear()),...state.outings.map(o=>o.date.slice(0,4))])].sort().reverse();
const yearSelect=()=>`<select id="year" aria-label="Anno">${years().map(y=>option(y,y,currentYear)).join("")}</select>`;
function tell(message){const t=document.querySelector("#toast");t.textContent=message;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,3200)}
async function persist(next){
 if(cloudBusy)return false;
 cloudBusy=true;
 try{await (storageMode==="cloud"?CloudDB.save(next):LogbookDB.save(next));state=next;return true}
 catch(e){console.error(e);tell(String(e.message).includes("LOGBOOK_CONFLICT")?"Archivio modificato da un altro dispositivo. Copia eventuali note non salvate e ricarica prima di riprovare.":String(e.message).includes("media_outing_fk")?"L’uscita contiene allegati: eliminali prima.":"Salvataggio non riuscito. I dati precedenti sono conservati.");return false}
 finally{cloudBusy=false}
}
function render(){document.querySelectorAll("[data-tab]").forEach(b=>{b.classList.toggle("selected",b.dataset.tab===tab);if(b.dataset.tab===tab)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});if(tab==="diary")diary();if(tab==="new")form();if(tab==="stats")stats();if(tab==="settings")settings()}
function navigate(next){if(next==="new"){newDraft();}else{tab=next;editing=null;draft=null;}render();window.scrollTo(0,0)}
const iconPaths={
  edit:'<path d="m16 3 5 5M4 20l5-1 12-12a2.1 2.1 0 0 0 0-3l-1-1a2.1 2.1 0 0 0-3 0L5 15z"/>',
  trash:'<path d="M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7"/>',
  media:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/><path d="m3 17 5-5 4 4 3-3 6 6"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
};
const svgIcon=(key)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[key]}</svg>`;
let mediaCountRun=0;
function applyMediaCount(button,count){
 const badge=button.querySelector(".media-count");
 const known=Number.isInteger(count),hasMedia=known&&count>0;
 button.classList.toggle("has-media",hasMedia);
 badge.hidden=!hasMedia;
 badge.textContent=hasMedia?String(count):"";
 const description=hasMedia?"Foto e video: "+count+(count===1?" allegato":" allegati"):known?"Aggiungi foto e video":"Foto e video";
 button.title=description;
 button.setAttribute("aria-label",description);
}
async function refreshMediaCounts(){
 const run=++mediaCountRun;
 if(storageMode!=="cloud"||tab!=="diary"||!CloudDB.user?.id)return;
 const user=CloudDB.user.id;
 const buttons=[...main.querySelectorAll(".media-button")];
 if(!buttons.length)return;
 try{
  const result=await MediaDB.counts(buttons.map(b=>b.dataset.id));
  if(run!==mediaCountRun||storageMode!=="cloud"||CloudDB.user?.id!==user||tab!=="diary")return;
  buttons.forEach(b=>{if(b.isConnected)applyMediaCount(b,result[b.dataset.id]||0)});
 }catch(error){console.warn("Conteggi allegati non disponibili",error)}
}
document.addEventListener("logbook-media-changed",refreshMediaCounts);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")refreshMediaCounts()});
function diary(){
  const list=yearOutings(),m=metrics(list),nums=numbered();
  main.innerHTML=heading("Diario","",'<button class="primary" data-action="new">＋ Uscita</button>')+
  `<div class="stats-grid diary-metrics">${metric("Uscite",m.valid)}${metric("Sessioni",m.sessions)}${metric("Tempo in acqua",formatTime(m.minutes))}${metric("Viaggi a vuoto",m.empty)}</div>
  <div class="filter diary-filters">${yearSelect()}<select id="filter-type" aria-label="Tipo"><option value="">Tutti i tipi</option><option>Wave</option><option>Flatwater</option></select><select id="filter-spot" aria-label="Filtra spot">${option("","Tutti gli spot","")}${state.spots.map(x=>option(x.id,x.name,"")).join("")}</select><span class="count" id="count"></span></div><div class="outings" id="list"></div>`;
  const show=()=>{
    const type=document.querySelector("#filter-type").value,spot=document.querySelector("#filter-spot").value;
    const filtered=[...list].reverse().filter(o=>(!type||o.type===type)&&(!spot||o.spotId===spot));
    document.querySelector("#count").textContent=filtered.length+" registrazioni";
    document.querySelector("#list").innerHTML=filtered.length?filtered.map(o=>`<article class="outing">
      <div class="outing-head">
        <div class="outing-title">
          <div class="meta"><span class="number">${o.quality?"#"+nums[o.id]+"/"+o.date.slice(2,4):"—"}</span><span>${fmtDate(o.date)}</span><span>· ${esc(o.type)}</span></div>
          <h2>${esc(name("spots",o.spotId))}</h2>
        </div>
        <div class="outing-rating">${o.quality?`<div class="rating" aria-label="Qualità ${o.quality} su 5">${"★".repeat(o.quality)}<span class="empty">${"★".repeat(5-o.quality)}</span></div>`:'<div class="zero">Viaggio a vuoto</div>'}</div>
      </div>
      ${o.sessions.length?`<div class="session-list">${o.sessions.map(s=>`<div class="session-summary">${svgIcon("clock")}<span class="session-time">${s.start&&s.end?esc(s.start)+"–"+esc(s.end):"Orario non indicato"}</span><span class="session-gear">${esc(name("boards",s.boardId))} · ${esc(name("sails",s.sailId))}</span></div>`).join("")}</div>`:""}
      ${(o.revisedNote?.trim()||o.note)?`<div class="note-wrap"><p class="note note-preview" id="note-${esc(o.id)}">${esc(o.revisedNote?.trim()||o.note)}</p><button type="button" class="text-button note-more" data-action="toggle-diary-note" aria-controls="note-${esc(o.id)}" aria-expanded="false" hidden>Altro</button></div>`:""}
      <div class="actions">
        <span class="crowd-label">${o.crowd?"Affollamento: "+esc(o.crowd):""}</span>
        ${storageMode==="cloud"?`<button class="icon-button media-button" title="Foto e video" aria-label="Foto e video" data-action="media" data-id="${esc(o.id)}">${svgIcon("media")}<span class="media-count" hidden></span></button>`:""}
        <button class="icon-button" title="Modifica" aria-label="Modifica uscita" data-action="edit" data-id="${esc(o.id)}">${svgIcon("edit")}</button>
        <button class="icon-button danger" title="Elimina" aria-label="Elimina uscita" data-action="delete" data-id="${esc(o.id)}">${svgIcon("trash")}</button>
      </div>
    </article>`).join(""):'<div class="panel empty-state">Nessuna registrazione per questi filtri.</div>';
    updateNoteButtons();
    refreshMediaCounts();
  };
  show();
  document.querySelector("#filter-type").onchange=show;
  document.querySelector("#filter-spot").onchange=show;
}
function newDraft(){const last=sorted().filter(o=>o.quality>0).at(-1);const s=last?.sessions.at(-1);editing=null;draft={id:uid(),date:today(),spotId:last?.spotId||"",type:last?.type||"Wave",quality:null,crowd:"",note:"",sessions:[{id:uid(),start:"",end:"",boardId:s?.boardId||"",sailId:s?.sailId||""}]};tab="new"}
const field=(label,content,full=false)=>`<div class="field ${full?"full":""}"><label>${label}</label>${content}</div>`;
const choice=(key,values,selected)=>`<div class="choices" role="group" aria-label="${key}">${values.map(v=>`<label><input type="radio" name="${key}" value="${esc(v)}" ${String(v)===String(selected)?"checked":""}><span>${esc(v)}</span></label>`).join("")}</div>`;
function form(){main.innerHTML=`<div class="form-wrap">${heading(editing?"Modifica uscita":"Nuova uscita","")}<form id="outing-form" novalidate><section class="panel"><div class="form-grid">${field("Data",`<input type="date" name="date" aria-label="Data" value="${esc(draft.date)}">`)}${field("Spot",`<select name="spotId" data-catalog-select="spots" aria-label="Spot">${options("spots",draft.spotId)}</select>`)}${field("Tipo",choice("type",["Wave","Flatwater"],draft.type),true)}${field("Qualità",choice("quality",[0,1,2,3,4,5],draft.quality),true)}</div><p class="helper">0 = viaggio a vuoto, escluso dal progressivo.</p><div id="crowd-wrap" ${draft.quality===0?"hidden":""} style="margin-top:12px">${field("Affollamento",choice("crowd",["Basso","Medio","Alto"],draft.crowd))}</div></section>
<section class="panel" id="session-panel" ${draft.quality===0?"hidden":""}><div class="section-title"><h2>Sessioni</h2><strong id="duration"></strong></div><div id="sessions"></div><button type="button" class="secondary" data-action="add-session">＋ Aggiungi sessione</button><p class="helper">Gli orari sono facoltativi, nell'ora locale dello spot.</p></section>${NoteUI.markup(draft,storageMode)}<p id="form-error" class="error" role="alert"></p><div class="form-actions"><button type="button" class="secondary" data-action="cancel">Annulla</button><button class="primary" type="submit">Salva registrazione</button></div>${storageMode==="cloud"?'<button class="secondary media-save" type="submit" data-add-media="true">Salva e aggiungi foto/video</button>':""}</form></div>`;
renderSessions();NoteUI.mount(document.querySelector("#outing-form"),draft,storageMode);document.querySelector("#outing-form").addEventListener("input",syncDraft);document.querySelector("#outing-form").addEventListener("submit",saveOuting)}
function renderSessions(){document.querySelector("#sessions").innerHTML=draft.sessions.map((s,i)=>`<div class="session" data-session="${i}"><div class="session-head"><strong>Sessione ${i+1}</strong>${draft.sessions.length>1?`<button type="button" class="small danger" data-action="remove-session" data-index="${i}">Rimuovi</button>`:""}</div><div class="form-grid">${field("Dalle",`<input type="time" data-key="start" aria-label="Dalle sessione ${i+1}" value="${esc(s.start)}">`)}${field("Alle",`<input type="time" data-key="end" aria-label="Alle sessione ${i+1}" value="${esc(s.end)}">`)}${field("Tavola",`<select data-key="boardId" data-catalog-select="boards" aria-label="Tavola sessione ${i+1}">${options("boards",s.boardId)}</select>`)}${field("Vela",`<select data-key="sailId" data-catalog-select="sails" aria-label="Vela sessione ${i+1}">${options("sails",s.sailId)}</select>`)}</div></div>`).join("");document.querySelector("#duration").textContent=formatTime(total(draft))}
function syncDraft(e){const target=e.target;if(target.matches?.("select[data-catalog-select]")&&e.type!=="change")return;if(target.dataset.key){const i=Number(target.closest("[data-session]").dataset.session);draft.sessions[i][target.dataset.key]=target.value;document.querySelector("#duration").textContent=formatTime(total(draft))}else if(target.name){draft[target.name]=target.name==="quality"?Number(target.value):target.value;if(target.name==="quality"){document.querySelector("#session-panel").hidden=draft.quality===0;document.querySelector("#crowd-wrap").hidden=draft.quality===0}}}
async function saveOuting(e){e.preventDefault();const addMedia=e.submitter?.dataset.addMedia==="true";const error=document.querySelector("#form-error");const fail=m=>{error.textContent=m};if(!draft.date||!draft.spotId||draft.quality===null)return fail("Seleziona data, spot e qualità.");if(state.outings.some(o=>o.id!==draft.id&&o.date===draft.date&&o.spotId===draft.spotId))return fail("Esiste già una registrazione per questo giorno e spot. Modifica quella esistente.");const o=structuredClone(draft);o.revisedNote=o.revisedNote?.trim()||null;if(o.quality===0){o.sessions=[];o.crowd=""}else{for(const s of o.sessions){if(!s.boardId||!s.sailId)return fail("Seleziona tavola e vela in ogni sessione.");if(Boolean(s.start)!==Boolean(s.end)||s.start&&duration(s)===0)return fail("Indica entrambi gli orari, con fine successiva all'inizio.");}const times=o.sessions.filter(s=>s.start).sort((a,b)=>a.start.localeCompare(b.start));if(times.some((s,i)=>i>0&&s.start<times[i-1].end))return fail("Gli orari delle sessioni non possono sovrapporsi.");}
const next=structuredClone(state);next.outings=next.outings.filter(x=>x.id!==o.id);next.outings.push(o);if(await persist(next)){currentYear=o.date.slice(0,4);navigate("diary");tell("Registrazione salvata");if(addMedia&&storageMode==="cloud")await openOutingMedia(o.id)}}
function stats(){const list=yearOutings(),m=metrics(list),months=Array.from({length:12},(_,i)=>({label:new Date(2026,i,1).toLocaleDateString("it-IT",{month:"short"}),value:list.filter(o=>o.quality>0&&Number(o.date.slice(5,7))===i+1).length}));const quality=Array.from({length:6},(_,i)=>({label:i===0?"0 · a vuoto":String(i),value:list.filter(o=>o.quality===i).length}));const gear=kind=>state[kind].map(x=>({label:x.name,value:list.reduce((n,o)=>n+o.sessions.filter(s=>s[kind==="boards"?"boardId":"sailId"]===x.id).reduce((a,s)=>a+duration(s),0),0)}));const bars=(title,arr,format=v=>String(v))=>`<section class="panel"><h2>${title}</h2>${arr.map(x=>`<div class="bar-row"><span>${esc(x.label)}</span><div class="track"><div class="bar" style="width:${100*x.value/Math.max(1,...arr.map(z=>z.value))}%"></div></div><strong>${esc(format(x.value))}</strong></div>`).join("")}</section>`;main.innerHTML=heading("Statistiche","Riepilogo annuale")+ `<div class="filter">${yearSelect()}</div><div class="stats-grid">${metric("Uscite",m.valid)}${metric("Qualità media",m.avg===null?"—":m.avg.toFixed(1).replace(".",","))}${metric("Ore in acqua",formatTime(m.minutes))}${metric("Viaggi a vuoto",m.empty)}</div><div class="chart-grid">${bars("Uscite per mese",months)}${bars("Qualità",quality)}${bars("Utilizzo tavole",gear("boards"),formatTime)}${bars("Utilizzo vele",gear("sails"),formatTime)}</div>`}
function settings(){const catalog=(kind,title)=>`<section class="panel catalog"><h2>${title}</h2><form data-catalog="${kind}"><input name="name" aria-label="Nome ${title}" placeholder="Aggiungi…" required><button class="primary">＋</button></form>${state[kind].map(x=>`<div class="catalog-item"><div class="catalog-name"><span>${esc(x.name)}</span>${kind==="spots"?`<small class="spot-weather-state">${esc(SpotWeather.summary(x))}</small>`:""}</div><div class="catalog-actions">${kind==="spots"?`<button class="small spot-map-button" type="button" data-action="spot-weather" data-id="${esc(x.id)}" aria-label="Configura mappa meteo di ${esc(x.name)}">Mappa</button>`:""}<button class="small danger" data-action="remove-catalog" data-kind="${kind}" data-id="${esc(x.id)}">Elimina</button></div></div>`).join("")}</section>`;main.innerHTML=heading("Impostazioni","")+`<section class="panel profile-panel"><h2>Profilo</h2><form id="profile-form"><div class="field"><label for="profile-name">Nome da visualizzare</label><input id="profile-name" type="text" maxlength="40" autocomplete="given-name" placeholder="Es. Marco" value="${esc(displayName)}"></div><button class="primary" type="submit">Salva</button></form><p class="helper">${storageMode==="cloud"?"Il nome è associato al tuo account Supabase.":"Il nome è salvato in questo browser."}</p></section><div class="settings-grid">${catalog("spots","Spot")}${catalog("boards","Tavole")}${catalog("sails","Vele")}<section class="panel"><h2>${storageMode==="cloud"?"Archivio cloud":"Archivio locale"}</h2><p class="helper">${storageMode==="cloud"?"Connesso come "+esc(CloudDB.user?.email||"utente"):"I dati sono conservati nel browser. Esporta una copia prima di cancellare i dati del sito."}</p><p>${storageMode==="cloud"?'<button class="secondary" data-action="cloud-refresh">Aggiorna dal cloud</button> <button class="secondary" data-action="cloud-logout">Disconnetti</button>':'<button class="primary" data-action="cloud-connect">Connetti a Supabase</button>'}</p><p><button class="secondary" data-action="export">Esporta JSON</button></p>${storageMode==="cloud"?'<p class="helper">L’esportazione JSON non contiene i file multimediali.</p>':""}</section></div>`;document.querySelector("#profile-form").onsubmit=saveProfileName;document.querySelectorAll("[data-catalog]").forEach(f=>f.onsubmit=async e=>{e.preventDefault();const kind=f.dataset.catalog,n=f.elements.name.value.trim();if(!n)return;if(state[kind].some(x=>x.name.toLowerCase()===n.toLowerCase()))return tell("Nome già presente");const next=structuredClone(state),item={id:uid(),name:n,...(kind==="spots"?{timezone:null,weatherConfig:null}:{})};next[kind].push(item);if(await persist(next)){settings();tell("Elemento aggiunto");if(kind==="spots")openWeatherSettings(item.id)}})}
function openWeatherSettings(id){
  const spot=state?.spots.find(x=>x.id===id);
  if(!spot||cloudBusy)return;
  SpotWeather.open(spot,async(spotId,values)=>{
    const next=structuredClone(state),target=next.spots.find(x=>x.id===spotId);
    if(!target)return false;
    target.timezone=values.timezone;
    target.weatherConfig=values.weatherConfig;
    if(await persist(next)){settings();tell("Punti meteo salvati");return true}
    return false;
  });
}
// Il selettore conserva la scelta precedente finché il nuovo elemento non è salvato.
const catalogDialog=document.querySelector("#catalog-dialog");
const catalogForm=document.querySelector("#catalog-form");
const catalogInput=document.querySelector("#catalog-name");
const catalogError=document.querySelector("#catalog-error");
let catalogTarget=null,catalogBusy=false;
function catalogValue(select){
  return select.dataset.key
    ? draft.sessions[Number(select.closest("[data-session]").dataset.session)][select.dataset.key]
    : draft[select.name];
}
function openCatalog(select){
  select.value=catalogValue(select);
  catalogTarget=select;
  const kind=select.dataset.catalogSelect;
  document.querySelector("#catalog-title").textContent="Aggiungi "+(kind==="spots"?"uno ":"una ")+catalogLabels[kind];
  catalogInput.value="";
  catalogError.textContent="";
  catalogDialog.showModal();
  catalogInput.focus();
}
async function submitCatalog(e){
  e.preventDefault();
  if(catalogBusy||!catalogTarget)return;
  const value=catalogInput.value.trim();
  if(!value){catalogError.textContent="Inserisci un nome.";catalogInput.focus();return;}
  const select=catalogTarget,kind=select.dataset.catalogSelect;
  let item=state[kind].find(x=>x.name.trim().toLocaleLowerCase("it")===value.toLocaleLowerCase("it"));
  const existing=Boolean(item);
  if(!item){
    item={id:uid(),name:value,...(kind==="spots"?{timezone:null,weatherConfig:null}:{})};
    const next=structuredClone(state);next[kind].push(item);
    catalogBusy=true;
    catalogForm.querySelectorAll("button").forEach(b=>b.disabled=true);
    const ok=await persist(next);
    catalogBusy=false;
    catalogForm.querySelectorAll("button").forEach(b=>b.disabled=false);
    if(!ok){catalogError.textContent="Salvataggio non riuscito. Riprova.";return;}
  }
  // Aggiorna tutti i menu dello stesso tipo, conservando ciascuna scelta.
  document.querySelectorAll('select[data-catalog-select="'+kind+'"]').forEach(el=>{
    el.innerHTML=options(kind,el===select?item.id:catalogValue(el));
  });
  select.value=item.id;
  syncDraft({target:select,type:"change"});
  catalogDialog.close();
  tell(existing?"Elemento già presente, selezionato":"Elemento aggiunto");
}
catalogForm.addEventListener("submit",submitCatalog);
document.querySelector("#catalog-cancel").addEventListener("click",()=>{if(!catalogBusy)catalogDialog.close()});
catalogDialog.addEventListener("cancel",e=>{if(catalogBusy)e.preventDefault()});
catalogDialog.addEventListener("close",()=>{catalogTarget?.focus();catalogTarget=null});
document.addEventListener("change",e=>{
  if(e.target.id==="year"){currentYear=e.target.value;render();return;}
  if(e.target.matches?.("select[data-catalog-select]")){
    if(e.target.value===ADD_CATALOG)openCatalog(e.target);
    else syncDraft(e);
  }
});
// Nel diario il pulsante compare solo se il testo occupa più di tre righe.
function updateNoteButtons(){
  document.querySelectorAll(".note-wrap").forEach(w=>{
    const note=w.querySelector(".note"),button=w.querySelector(".note-more");
    if(button.getAttribute("aria-expanded")==="true"){button.hidden=false;return;}
    button.hidden=note.scrollHeight<=note.clientHeight+1;
  });
}
window.addEventListener("resize",updateNoteButtons);
function toggleDiaryNote(button){
  const note=button.closest(".note-wrap").querySelector(".note");
  const expanded=button.getAttribute("aria-expanded")==="true";
  note.classList.toggle("note-preview",expanded);
  button.setAttribute("aria-expanded",String(!expanded));
  button.textContent=expanded?"Altro":"Meno";
  if(expanded)updateNoteButtons();
}
async function openOutingMedia(id){
 const o=state?.outings.find(x=>x.id===id);
 if(!o||storageMode!=="cloud")return;
 await MediaUI.open(id,name("spots",o.spotId)+" · "+fmtDate(o.date));
}
async function deleteOuting(id){
 if(storageMode==="cloud"){
  cloudBusy=true;
  try{
   const media=await MediaDB.list(id);
   if(media.length){tell("Elimina prima gli allegati dell’uscita.");cloudBusy=false;await openOutingMedia(id);return}
  }catch(error){console.error(error);tell("Impossibile verificare gli allegati. Riprova.");return}
  finally{cloudBusy=false}
 }
 if(!confirm("Eliminare questa registrazione?"))return;
 const next=structuredClone(state);next.outings=next.outings.filter(o=>o.id!==id);
 if(await persist(next)){render();tell("Registrazione eliminata")}
}
function toggleFormNote(button){
  const note=document.querySelector("#hot-note");
  const expanded=button.getAttribute("aria-expanded")==="true";
  note.rows=expanded?3:9;
  button.setAttribute("aria-expanded",String(!expanded));
  button.textContent=expanded?"Altro":"Meno";
}
document.addEventListener("click",async e=>{const b=e.target.closest("button");if(!b||!state||cloudBusy)return;if(b.dataset.tab){navigate(b.dataset.tab);return}const a=b.dataset.action;if(!a)return;if(a==="spot-weather"){openWeatherSettings(b.dataset.id);return}if(a==="media"){await openOutingMedia(b.dataset.id);return}if(a==="cloud-connect"){await openCloud();return}if(a==="cloud-logout"){await leaveCloud();return}if(a==="cloud-refresh"){await openCloud();return}if(a==="toggle-diary-note"){toggleDiaryNote(b);return}if(a==="toggle-form-note"){toggleFormNote(b);return}if(a==="new"){navigate("new")}if(a==="cancel"){navigate("diary")}if(a==="edit"){editing=b.dataset.id;draft=structuredClone(state.outings.find(o=>o.id===editing));if(!draft.sessions.length)draft.sessions=[{id:uid(),start:"",end:"",boardId:"",sailId:""}];tab="new";render();window.scrollTo(0,0)}if(a==="add-session"){const last=draft.sessions.at(-1);draft.sessions.push({id:uid(),start:"",end:"",boardId:last?.boardId||"",sailId:last?.sailId||""});renderSessions()}if(a==="remove-session"){draft.sessions.splice(Number(b.dataset.index),1);renderSessions()}if(a==="delete"){await deleteOuting(b.dataset.id);return}if(a==="remove-catalog"){const {kind,id}=b.dataset;const used=state.outings.some(o=>kind==="spots"?o.spotId===id:o.sessions.some(s=>s[kind==="boards"?"boardId":"sailId"]===id));if(used)return tell("Elemento utilizzato nello storico: non eliminabile.");if(confirm("Eliminare questo elemento?")){const next=structuredClone(state);next[kind]=next[kind].filter(x=>x.id!==id);if(await persist(next)){settings();tell("Elemento eliminato")}}}if(a==="export"){const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download="windsurf-logbook-"+today()+".json";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}});
function setDisplayName(value){
 displayName=String(value||"").trim().slice(0,40);
 const prefix=document.querySelector("#owner-name");
 prefix.hidden=!displayName;
 prefix.textContent=displayName?displayName+"’s ":"";
 document.title=(displayName?displayName+"’s ":"")+"Windsurf Logbook";
}
function localProfileName(){try{return localStorage.getItem("logbook-display-name")||""}catch{return ""}}
async function saveProfileName(e){
 e.preventDefault();if(cloudBusy)return;
 const input=document.querySelector("#profile-name"),button=e.target.querySelector("button");
 const value=input.value.trim().slice(0,40);
 cloudBusy=true;button.disabled=true;
 try{
  if(storageMode==="cloud"){await CloudDB.saveProfile(value);cloudProfileName=value}
  else localStorage.setItem("logbook-display-name",value);
  setDisplayName(value);input.value=value;tell("Nome del profilo salvato");
 }catch(err){console.error(err);tell("Impossibile salvare il nome. Riprova.")}
 finally{cloudBusy=false;button.disabled=false}
}
// Il passaggio cloud è esplicito: mai copiare in automatico l'archivio locale.
function rememberMode(mode){try{localStorage.setItem("logbook-mode",mode)}catch{}}
function modePreference(){try{return localStorage.getItem("logbook-mode")}catch{return null}}
function showApp(mode,next){
 storageMode=mode;state=next;rememberMode(mode);
 setDisplayName(mode==="cloud"?cloudProfileName:localProfileName());
 document.querySelector(".navigation").hidden=false;
 document.querySelector("#storage-status").textContent=mode==="cloud"?"● Cloud":"● Locale";
 editing=null;draft=null;tab="diary";currentYear=String(new Date().getFullYear());render();
}
function isPublished(){return location.protocol==="https:"&&!["localhost","127.0.0.1","[::1]"].includes(location.hostname)}
async function localData(){
 let data=await LogbookDB.load();
 if(!data){
  if(isPublished())data=blankState();
  else {const r=await fetch("data/sample-data.json");if(!r.ok)throw Error("Dati di esempio non disponibili");data=await r.json()}
  await LogbookDB.save(data)
 }
 return data;
}
async function openLocal(){
 try{showApp("local",await localData())}
 catch(e){main.innerHTML='<div class="panel"><h1>Impossibile aprire il diario locale</h1><p>Verifica il server locale e i file.</p></div>'}
}
function cloudScreen(html){
 state=null;editing=null;draft=null;
 setDisplayName("");
 document.querySelector(".navigation").hidden=true;
 document.querySelector("#storage-status").textContent="● Cloud";
 main.innerHTML='<section class="panel auth-panel">'+html+'</section>';
}
function cloudError(e){
 console.error(e);
 cloudScreen('<h1>Connessione non riuscita</h1><p class="error">'+esc(e.message||"Errore di rete")+'</p><p>Verifica la connessione, la configurazione e la migrazione SQL v0.4.</p><div class="auth-actions"><button class="primary" id="cloud-retry">Riprova</button><button class="secondary" id="cloud-local">Archivio locale</button></div>');
 document.querySelector("#cloud-retry").onclick=openCloud;
 document.querySelector("#cloud-local").onclick=leaveCloud;
}
function loginScreen(){
 cloudScreen('<h1>Accedi al diario</h1><p class="helper">Usa un account creato in Supabase Authentication.</p><form id="cloud-login" class="auth-form"><label for="cloud-email">Email</label><input id="cloud-email" type="email" autocomplete="username" required><label for="cloud-password">Password</label><input id="cloud-password" type="password" autocomplete="current-password" required><p class="error" id="cloud-error" role="alert"></p><button class="primary" type="submit">Accedi</button></form><button class="text-button" id="cloud-local">Torna all’archivio locale</button>');
 document.querySelector("#cloud-local").onclick=leaveCloud;
 document.querySelector("#cloud-login").onsubmit=async e=>{
  e.preventDefault();if(cloudBusy)return;cloudBusy=true;const button=e.target.querySelector("button"),error=document.querySelector("#cloud-error"),back=document.querySelector("#cloud-local");button.disabled=true;back.disabled=true;error.textContent="";
  try{await CloudDB.login(document.querySelector("#cloud-email").value.trim(),document.querySelector("#cloud-password").value);await loadCloudArchive()}
  catch(err){error.textContent=err.message||"Accesso non riuscito.";if(!document.contains(error))cloudError(err)}
  finally{button.disabled=false;back.disabled=false;cloudBusy=false}
 };
}
function blankState(){return {schemaVersion:1,spots:[],boards:[],sails:[],outings:[]}}
async function loadCloudArchive(){
 const remote=await CloudDB.load();
 cloudProfileName="";
 try{cloudProfileName=await CloudDB.loadProfile()}catch(e){console.error("Profilo non disponibile",e);tell("Impossibile caricare il nome del profilo.")}
 if(remote.initialized){showApp("cloud",remote.state);return}
 cloudScreen('<h1>Il tuo nuovo diario</h1><p>Questo account non ha ancora dati. Come vuoi iniziare?</p><div class="auth-actions"><button class="primary" id="cloud-empty">Inizia con archivio vuoto</button><button class="secondary" id="cloud-import">Copia i dati locali</button><button class="text-button" id="cloud-local">Torna in locale</button></div><p class="helper">La copia include tutti gli elenchi e le uscite locali, anche eventuali dati di prova. Il diario locale non viene cancellato.</p><p class="error" id="init-error" role="alert"></p>');
 const init=async(importLocal)=>{
  if(cloudBusy)return;cloudBusy=true;main.querySelectorAll("button").forEach(b=>b.disabled=true);
  try{
   const next=importLocal?await localData():blankState();
   if(importLocal&&!confirm("Copiare "+next.outings.length+" registrazioni locali nel tuo nuovo account?"))return;
   await CloudDB.save(next);showApp("cloud",next);
  }catch(e){document.querySelector("#init-error").textContent=String(e.message).includes("LOGBOOK_CONFLICT")?"Un altro dispositivo ha inizializzato il diario. Ricarica la pagina.":e.message}
  finally{cloudBusy=false;main.querySelectorAll("button").forEach(b=>b.disabled=false)}
 };
 document.querySelector("#cloud-empty").onclick=()=>init(false);
 document.querySelector("#cloud-import").onclick=()=>init(true);
 document.querySelector("#cloud-local").onclick=leaveCloud;
}
async function openCloud(){
 if(cloudBusy)return;
 storageMode="cloud";rememberMode("cloud");cloudBusy=true;
 cloudScreen('<h1>Connessione a Supabase…</h1><p>Caricamento del diario cloud.</p>');
 try{const user=await CloudDB.session();if(user)await loadCloudArchive();else loginScreen()}
 catch(e){cloudError(e)}finally{cloudBusy=false}
}
async function leaveCloud(){
 if(cloudBusy)return;
 try{if(CloudDB.user)await CloudDB.logout()}catch(e){cloudError(e);return}
 cloudProfileName="";storageMode="local";rememberMode("local");await openLocal();
}
const preferredMode=modePreference();
if(preferredMode==="cloud"||(!preferredMode&&isPublished()))openCloud();else openLocal();
