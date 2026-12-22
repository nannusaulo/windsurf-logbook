"use strict";
const MediaDB=(()=>{
 const bucket="windsurf-media";
 const maxBytes=20*1024*1024;
 const extensions={"image/jpeg":".jpg","video/mp4":".mp4","video/quicktime":".mov","video/webm":".webm"};
 const photoExtensions=/\.(jpe?g|png|heic|heif|webp|gif)$/i;
 const videoExtensions={mp4:"video/mp4",mov:"video/quicktime",webm:"video/webm"};
 async function ctx(){
  if(!CloudDB.user?.id)throw Error("Accedi all’archivio cloud.");
  const c=await CloudDB.connect();return {c,user:CloudDB.user.id,storage:c.storage.from(bucket)};
 }
 function formatBytes(n){return n>=1024*1024?(n/(1024*1024)).toFixed(1).replace(".",",")+" MB":Math.max(1,Math.round(n/1024))+" KB"}
 function fileKind(file){
  if(file.type?.startsWith("image/")||photoExtensions.test(file.name))return "photo";
  if(file.type?.startsWith("video/")||videoExtensions[file.name.split(".").pop().toLowerCase()])return "video";
  throw Error("Formato non supportato: scegli una foto o un video.");
 }
 async function compressPhoto(file){
  const url=URL.createObjectURL(file);
  try{
   const img=new Image();
   await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error("Foto non leggibile. Prova a esportarla in JPEG."));img.src=url});
   if(!img.naturalWidth||!img.naturalHeight)throw Error("Foto non valida.");
   const scale=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));
   const canvas=document.createElement("canvas");
   canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
   canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
   const context=canvas.getContext("2d");
   if(!context)throw Error("Compressione non disponibile.");
   context.fillStyle="#fff";context.fillRect(0,0,canvas.width,canvas.height);
   context.drawImage(img,0,0,canvas.width,canvas.height);
   const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("Compressione non riuscita.")),"image/jpeg",.82));
   return blob;
  }finally{URL.revokeObjectURL(url)}
 }
 async function prepare(file){
  const kind=fileKind(file);
  if(!file.size)throw Error("Il file è vuoto.");
  if(kind==="photo"){
   // Limite al file sorgente per non sovraccaricare la memoria del telefono.
   if(file.size>35*1024*1024)throw Error("Foto troppo grande: riducila prima del caricamento.");
   const blob=await compressPhoto(file);
   if(blob.size>maxBytes)throw Error("Foto troppo grande dopo la compressione.");
   return {blob,kind,mime:"image/jpeg"};
  }
  const mime=extensions[file.type]&&file.type.startsWith("video/")?file.type:videoExtensions[file.name.split(".").pop().toLowerCase()];
  if(!mime)throw Error("Video non supportato: usa MP4, MOV o WebM.");
  if(file.size>maxBytes)throw Error("Video sopra 20 MB: accorcialo o comprimilo prima.");
  return {blob:file,kind,mime};
 }
 async function list(outingId){
  const {c,user}=await ctx();
  const {data,error}=await c.from("media").select("id,outing_id,kind,mime_type,size_bytes,original_name,object_path,created_at").eq("user_id",user).eq("outing_id",outingId).order("created_at");
  if(error)throw error;
  return data||[];
 }
 // Una query leggera per i contatori: nessun accesso ai file o URL firmati.
 async function counts(outingIds){
  const ids=[...new Set(outingIds.filter(Boolean))],result=Object.fromEntries(ids.map(id=>[id,0]));
  if(!ids.length)return result;
  const {c,user}=await ctx(),pageSize=500;
  for(let i=0;i<ids.length;i+=100){
   const batch=ids.slice(i,i+100);
   for(let offset=0;;offset+=pageSize){
    const {data,error}=await c.from("media").select("outing_id").eq("user_id",user).in("outing_id",batch).order("id").range(offset,offset+pageSize-1);
    if(error)throw error;
    const rows=data||[];
    for(const row of rows){if(Object.prototype.hasOwnProperty.call(result,row.outing_id))result[row.outing_id]++}
    if(rows.length<pageSize)break;
   }
  }
  return result;
 }
 async function upload(outingId,file){
  const prep=await prepare(file);
  const {c,user,storage}=await ctx();
  const id=globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
  const path=user+"/"+outingId+"/"+id+extensions[prep.mime];
  const row={user_id:user,id,outing_id:outingId,kind:prep.kind,mime_type:prep.mime,size_bytes:prep.blob.size,original_name:(file.name||"Allegato").slice(0,200),object_path:path};
  const {error}=await c.from("media").insert(row);
  if(error)throw error;
  // Metadato prima del file: la policy Storage richiede che esista.
  try{
   const response=await storage.upload(path,prep.blob,{contentType:prep.mime,upsert:false,cacheControl:"60"});
   if(response.error)throw response.error;
  }catch(err){
   // Se l'upload ha avuto esito incerto, non perdere il riferimento:
   // pulisci prima il file tramite API, poi la riga, solo se la pulizia riesce.
   try{
    const cleanup=await storage.remove([path]);if(cleanup.error)throw cleanup.error;
    const del=await c.from("media").delete().eq("user_id",user).eq("id",id);if(del.error)throw del.error;
   }catch(cleanupError){
    console.warn("Pulizia upload non completata",cleanupError);
    throw Error("Caricamento non confermato. Controlla l’allegato nella galleria e, se necessario, eliminalo.");
   }
   throw err;
  }
  return row;
 }
 async function signedUrl(row){
  const {storage}=await ctx();
  const {data,error}=await storage.createSignedUrl(row.object_path,600);
  if(error)throw error;
  return data.signedUrl;
 }
 async function remove(row){
  const {c,user,storage}=await ctx();
  const result=await storage.remove([row.object_path]);
  if(result.error)throw result.error;
  const {error}=await c.from("media").delete().eq("user_id",user).eq("id",row.id);
  if(error)throw error;
 }
 return {list,counts,upload,signedUrl,remove,formatBytes,fileKind,prepare,maxBytes};
})();
