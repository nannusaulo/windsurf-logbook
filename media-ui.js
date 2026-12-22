"use strict";
const MediaUI=(()=>{
 const dialog=document.querySelector("#media-dialog");
 const list=document.querySelector("#media-list");
 const preview=document.querySelector("#media-preview");
 const status=document.querySelector("#media-status");
 const input=document.querySelector("#media-files");
 const close=document.querySelector("#media-close");
 const upload=document.querySelector("#media-upload");
 let outingId=null,busy=false,epoch=0;
 function setBusy(value){
  busy=value;input.disabled=value;close.disabled=value;upload.disabled=value;
  list.querySelectorAll("button").forEach(b=>b.disabled=value);
 }
 function message(text,error=false){status.textContent=text;status.classList.toggle("error",error)}
 function clearPreview(){preview.replaceChildren();preview.hidden=true}
 async function refresh(){
  const myEpoch=epoch,id=outingId;list.replaceChildren();
  const rows=await MediaDB.list(id);
  if(myEpoch!==epoch)return;
  document.dispatchEvent(new CustomEvent("logbook-media-changed"));
  if(!rows.length){const p=document.createElement("p");p.className="helper";p.textContent="Nessun allegato.";list.append(p);return}
  for(const row of rows){
   const item=document.createElement("div");item.className="media-row";
   const info=document.createElement("div");info.className="media-info";
   const label=document.createElement("strong");label.textContent=row.kind==="photo"?"Foto":"Video";
   const caption=document.createElement("small");caption.textContent=row.original_name+" · "+MediaDB.formatBytes(row.size_bytes);
   info.append(label,caption);
   const actions=document.createElement("div");actions.className="media-actions";
   const view=document.createElement("button");view.type="button";view.className="small";view.textContent="Apri";view.onclick=()=>show(row);
   const del=document.createElement("button");del.type="button";del.className="small danger";del.textContent="Elimina";del.onclick=()=>remove(row);
   actions.append(view,del);item.append(info,actions);list.append(item);
  }
  setBusy(busy);
 }
 async function show(row){
  if(busy)return;setBusy(true);clearPreview();message("Apertura allegato…");
  try{
   const url=await MediaDB.signedUrl(row);
   const element=document.createElement(row.kind==="photo"?"img":"video");
   element.src=url;
   if(row.kind==="photo"){element.alt=row.original_name;element.referrerPolicy="no-referrer"}
   else{element.controls=true;element.playsInline=true;element.preload="metadata"}
   element.onerror=()=>message("Anteprima non disponibile in questo browser. Prova Apri file o riapri la galleria.",true);
   const link=document.createElement("a");link.href=url;link.target="_blank";link.rel="noopener noreferrer";link.textContent="Apri file";link.className="media-link";
   preview.append(element,link);preview.hidden=false;message("");preview.scrollIntoView({block:"nearest"});
  }catch(error){message(error.message||"Impossibile aprire il file.",true)}
  finally{setBusy(false)}
 }
 async function remove(row){
  if(busy||!confirm("Eliminare definitivamente questo allegato?"))return;
  setBusy(true);message("Eliminazione…");clearPreview();
  try{await MediaDB.remove(row);await refresh();message("Allegato eliminato.")}
  catch(error){message(error.message||"Eliminazione non riuscita. Riprova.",true)}
  finally{setBusy(false)}
 }
 async function open(id,subtitle){
  if(busy)return;
  outingId=id;++epoch;document.querySelector("#media-subtitle").textContent=subtitle;
  input.value="";list.replaceChildren();clearPreview();dialog.showModal();setBusy(true);message("Caricamento…");
  try{await refresh();message("")}
  catch(error){message("Galleria non disponibile. Verifica la migrazione SQL v0.6 e la connessione. "+(error.message||""),true)}
  finally{setBusy(false)}
 }
 upload.onclick=async()=>{
  if(busy)return;const files=[...input.files];
  if(!files.length){message("Seleziona almeno un file.",true);return}
  if(files.length>10){message("Seleziona al massimo 10 file per volta.",true);return}
  setBusy(true);clearPreview();const errors=[];let completed=0;
  try{
   for(let i=0;i<files.length;i++){
    message("Caricamento "+(i+1)+" di "+files.length+"…");
    try{await MediaDB.upload(outingId,files[i]);completed++}
    catch(error){errors.push(files[i].name+": "+(error.message||"Errore di caricamento"))}
   }
   input.value="";await refresh();
   message(completed+" file caricati."+ (errors.length?" "+errors.join(" · "):""),errors.length>0);
  }catch(error){message("Caricamento terminato; riapri la galleria per verificare i file. "+(error.message||""),true)}
  finally{setBusy(false)}
 };
 close.onclick=()=>{if(!busy)dialog.close()};
 dialog.addEventListener("cancel",e=>{if(busy)e.preventDefault()});
 dialog.addEventListener("close",()=>{++epoch;outingId=null;clearPreview();list.replaceChildren();input.value="";message("")});
 return {open};
})();
