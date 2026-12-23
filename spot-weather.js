/* Configurazione meteo-marina per spot, nessun download di dati meteo in v0.8.1. */
"use strict";
const SpotWeather=(()=>{
  // Identificatori interni stabili: la v0.8.2 li assocerà esplicitamente agli endpoint API.
  const models={
    wind:[["ecmwf_ifs_9km","ECMWF IFS · 9 km"],["era5","ERA5 · 25 km"]],
    waves:[["ecmwf_wam_9km","ECMWF WAM · 9 km"],["ecmwf_wam_025","ECMWF WAM · 25 km"],["mfwam_8km","Météo-France MFWAM · 8 km"],["dwd_ewam_5km","DWD EWAM · 5 km (Europa)"],["era5_ocean","ERA5-Ocean · 50 km"]]
  };
  const labels={wind:"Vento",waves:"Onde"};
  const colors={wind:"#087b72",waves:"#205abd"};
  const keys=["wind","waves"];
  function pair(latRaw,lonRaw){
    const latText=String(latRaw??"").trim(),lonText=String(lonRaw??"").trim();
    if(!latText&&!lonText)return null;
    const decimal=/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/;
    if(!decimal.test(latText)||!decimal.test(lonText))throw Error("Inserisci latitudine e longitudine in gradi decimali.");
    const lat=Number(latText.replace(",",".")),lon=Number(lonText.replace(",","."));
    if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)
      throw Error("Latitudine tra −90 e 90; longitudine tra −180 e 180.");
    return {lat:Number(lat.toFixed(6)),lon:Number(lon.toFixed(6))};
  }
  function validZone(value){
    const zone=String(value??"").trim();
    if(!zone||zone.length>100||!/^[A-Za-z0-9_+/-]+$/.test(zone))return false;
    try{new Intl.DateTimeFormat("it-IT",{timeZone:zone}).format();return true}catch{return false}
  }
  function config(values){
    const timezone=String(values.timezone??"").trim();
    const weatherConfig={version:1,provider:"open-meteo"};
    for(const k of keys){
      const p=pair(values[k].lat,values[k].lon);
      // A punto assente corrisponde fonte disattivata, non uno zero fittizio.
      if(p){
        if(!models[k].some(m=>m[0]===values[k].model))throw Error("Scegli un modello valido per "+labels[k].toLowerCase()+".");
        weatherConfig[k]={...p,model:values[k].model};
      }else weatherConfig[k]=null;
    }
    const hasPoint=keys.some(k=>weatherConfig[k]);
    if((hasPoint||timezone)&&!validZone(timezone))throw Error("Indica il fuso orario IANA dello spot (es. Europe/Rome).");
    return {timezone:timezone||null,weatherConfig:hasPoint?weatherConfig:null};
  }
  function summary(spot){
    const c=spot.weatherConfig;
    const w=Number.isFinite(c?.wind?.lat)&&Number.isFinite(c?.wind?.lon);
    const a=Number.isFinite(c?.waves?.lat)&&Number.isFinite(c?.waves?.lon);
    if(w&&a)return "Vento e onde";
    if(w)return "Solo vento";
    if(a)return "Solo onde";
    return "Da configurare";
  }
  let leafletPromise=null;
  function loadLeaflet(){
    if(leafletPromise)return leafletPromise;
    leafletPromise=new Promise((resolve,reject)=>{
      const css=document.createElement("link"),script=document.createElement("script");
      css.rel="stylesheet";css.href="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css";
      script.src="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js";
      css.crossOrigin="anonymous";script.crossOrigin="anonymous";
      css.integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=";
      script.integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=";
      let cssReady=false,jsReady=false,done=false;
      const fail=()=>{if(done)return;done=true;clearTimeout(timer);css.remove();script.remove();reject(Error("Cartografia non disponibile."))};
      const ready=()=>{if(!done&&cssReady&&jsReady&&window.L){done=true;clearTimeout(timer);resolve(window.L)}};
      const timer=setTimeout(fail,15000);
      css.onload=()=>{cssReady=true;ready()};script.onload=()=>{jsReady=true;ready()};
      css.onerror=script.onerror=fail;
      document.head.append(css,script);
    }).catch(e=>{leafletPromise=null;throw e});
    return leafletPromise;
  }
  const dialog=document.querySelector("#spot-weather-dialog"), form=document.querySelector("#spot-weather-form");
  const el=id=>document.getElementById(id);
  let map=null,markers={},active="wind",opening=0,busy=false,onSave=null,spotId=null;
  let searchRun=0,searchController=null,searchResults=[],locationCenter=null,mapInteraction=0;
  // Solo ricerche volontarie o apertura di uno spot senza punti, mai a ogni carattere.
  const geocodeCache=new Map();
  function normalizePlaces(data){
    if(!Array.isArray(data?.results))return [];
    return data.results.flatMap(r=>{
      if(!r||!Number.isFinite(r.latitude)||!Number.isFinite(r.longitude)||Math.abs(r.latitude)>90||Math.abs(r.longitude)>180||typeof r.name!=="string")return [];
      const label=[r.name,r.admin2,r.admin1,r.country].filter((v,i,a)=>typeof v==="string"&&v.trim()&&a.indexOf(v)===i).join(" · ");
      return [{lat:r.latitude,lon:r.longitude,label}];
    }).slice(0,8);
  }
  async function geocode(query,signal){
    const key=query.toLocaleLowerCase("it").replace(/\s+/g," ").trim();
    if(geocodeCache.has(key))return geocodeCache.get(key);
    const url=new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.search=new URLSearchParams({name:query,count:"8",language:"it",format:"json"}).toString();
    const response=await fetch(url,{signal,credentials:"omit"});
    if(!response.ok)throw Error("Ricerca geografica non disponibile.");
    const data=await response.json();
    if(data.error)throw Error("Ricerca geografica non disponibile.");
    const matches=normalizePlaces(data);
    if(geocodeCache.size>=40)geocodeCache.delete(geocodeCache.keys().next().value);
    geocodeCache.set(key,matches);
    return matches;
  }
  function showPlace(p,move=true){
    if(!p)return;
    locationCenter=p;
    el("spot-place-status").textContent="Località: "+p.label;
    if(map&&move)map.setView([p.lat,p.lon],10);
  }
  async function searchPlace(run,automatic=false){
    if(run!==opening||!dialog.open||!map||busy)return;
    const input=el("spot-place-query"),status=el("spot-place-status"),select=el("spot-place-results");
    const query=input.value.trim();
    if(query.length<2){status.textContent="Inserisci il nome della località.";return}
    const request=++searchRun,interaction=mapInteraction;
    if(searchController)searchController.abort();
    const controller=new AbortController();searchController=controller;
    const timer=setTimeout(()=>controller.abort(),9000);
    searchResults=[];select.hidden=true;select.replaceChildren();
    status.textContent="Ricerca località…";
    try{
      const matches=await geocode(query,controller.signal);
      if(run!==opening||request!==searchRun||!dialog.open||busy)return;
      if(input.value.trim()!==query){status.textContent="Premi Cerca per la nuova località.";return}
      if(!matches.length){status.textContent="Località non trovata. Prova il comune più vicino.";return}
      searchResults=matches;
      select.replaceChildren(...matches.map((p,i)=>new Option(p.label,String(i))));
      select.hidden=matches.length<2;
      select.value="0";
      const move=!automatic||(mapInteraction===interaction&&!keys.some(getPoint));
      showPlace(matches[0],move);
      if(!move){status.textContent="Trovata: "+matches[0].label+". Usa Centra sulla località se necessario."}
    }catch(e){
      if(run===opening&&request===searchRun&&dialog.open)status.textContent="Ricerca non disponibile. Puoi navigare sulla mappa o inserire le coordinate.";
    }finally{
      clearTimeout(timer);
      if(searchController===controller)searchController=null;
    }
  }
  function read(k){return {lat:el(k+"-lat").value,lon:el(k+"-lon").value,model:el(k+"-model").value}}
  function getPoint(k){try{return pair(read(k).lat,read(k).lon)}catch{return null}}
  function writePoint(k,p){el(k+"-lat").value=p?p.lat.toFixed(6):"";el(k+"-lon").value=p?p.lon.toFixed(6):"";}
  function selectPoint(k){
    active=k;
    keys.forEach(x=>{const b=el("select-"+x+"-point");b.setAttribute("aria-pressed",String(x===k));b.classList.toggle("selected",x===k)});
    el("spot-map-hint").textContent="Tocca la mappa per impostare il punto "+labels[k].toLowerCase()+".";
  }
  function updateMarkers(){
    if(!map)return;
    for(const k of keys){
      const p=getPoint(k);
      if(markers[k]){markers[k].remove();delete markers[k]}
      if(p){
        markers[k]=window.L.circleMarker([p.lat,p.lon],{radius:k==="wind"?8:13,color:colors[k],fillColor:colors[k],fillOpacity:k==="wind"?.9:.15,weight:3,interactive:false}).addTo(map);
      }
    }
  }
  function center(){
    if(!map)return;
    const points=keys.map(getPoint).filter(Boolean);
    if(points.length===2&&Math.abs(points[0].lon-points[1].lon)<180&&(points[0].lat!==points[1].lat||points[0].lon!==points[1].lon)){
      map.fitBounds(points.map(p=>[p.lat,p.lon]),{padding:[35,35],maxZoom:12});
    }else if(points.length)map.setView([points[0].lat,points[0].lon],11);
    else if(locationCenter)map.setView([locationCenter.lat,locationCenter.lon],10);
    else map.setView([42.4,12.3],5);
  }
  function closeMap(){
    if(map){map.remove();map=null}
    markers={};
  }
  async function setupMap(run){
    el("spot-map").hidden=false;
    el("spot-map-message").textContent="Caricamento mappa…";
    el("spot-map-message").hidden=false;
    try{
      const L=await loadLeaflet();
      if(run!==opening||!dialog.open)return;
      map=L.map(el("spot-map"),{worldCopyJump:true,scrollWheelZoom:true,maxZoom:18});
      const tiles=L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{
        maxZoom:18, attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>'
      }).addTo(map);
      tiles.on("tileerror",()=>{if(run===opening){el("spot-map-message").textContent="Alcune tessere non disponibili. Puoi usare le coordinate manuali.";el("spot-map-message").hidden=false}});
      tiles.on("load",()=>{if(run===opening&&el("spot-map-message").textContent==="Caricamento mappa…")el("spot-map-message").hidden=true});
      map.on("click",event=>{
        if(busy)return;
        ++mapInteraction;
        const p=event.latlng.wrap();
        writePoint(active,{lat:p.lat,lon:p.lng});
        updateMarkers();
      });
      // Ordine: l'anello blu resta visibile anche se i punti coincidono.
      center();updateMarkers();
      map.invalidateSize();
      el("spot-map-message").hidden=true;
      map.on("dragstart",()=>++mapInteraction);
      map.on("zoomstart",()=>++mapInteraction);
      if(!keys.some(getPoint))searchPlace(run,true);
    }catch(e){
      if(run!==opening||!dialog.open)return;
      closeMap();el("spot-map").hidden=true;
      el("spot-map-message").textContent="Mappa non disponibile. Inserisci le coordinate manualmente.";
      el("spot-map-message").hidden=false;
    }
  }
  function open(spot,save){
    if(dialog.open||busy)return;
    spotId=spot.id;onSave=save;
    el("spot-weather-name").textContent=spot.name;
    el("spot-place-query").value=spot.name;
    el("spot-place-status").textContent="";
    el("spot-place-results").hidden=true;
    el("spot-place-results").replaceChildren();
    locationCenter=null;searchResults=[];mapInteraction=0;
    el("spot-timezone").value=spot.timezone||"";
    for(const k of keys){
      const p=spot.weatherConfig?.[k];
      writePoint(k,p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)?p:null);
      const select=el(k+"-model");
      select.replaceChildren(...models[k].map(([value,label])=>new Option(label,value)));
      select.value=models[k].some(m=>m[0]===p?.model)?p.model:models[k][0][0];
    }
    el("spot-weather-error").textContent="";
    selectPoint("wind");closeMap();
    dialog.showModal();
    const run=++opening;
    setupMap(run);
  }
  for(const k of keys){
    el("select-"+k+"-point").onclick=()=>selectPoint(k);
    el("clear-"+k+"-point").onclick=()=>{writePoint(k,null);updateMarkers()};
    for(const axis of ["lat","lon"])el(k+"-"+axis).addEventListener("input",updateMarkers);
  }
  el("copy-wind-point").onclick=()=>{
    try{const p=pair(read("wind").lat,read("wind").lon);if(!p)throw Error("Imposta prima il punto vento.");writePoint("waves",p);updateMarkers();el("spot-weather-error").textContent=""}
    catch(e){el("spot-weather-error").textContent=e.message}
  };
  el("center-spot-map").onclick=()=>{++mapInteraction;updateMarkers();center()};
  el("spot-place-search").onclick=()=>searchPlace(opening);
  el("spot-place-query").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();searchPlace(opening)}});
  el("spot-place-results").addEventListener("change",()=>showPlace(searchResults[Number(el("spot-place-results").value)]));
  el("center-spot-locality").onclick=()=>{if(locationCenter)showPlace(locationCenter);else searchPlace(opening)};
  el("spot-weather-cancel").onclick=()=>{if(!busy)dialog.close()};
  dialog.addEventListener("cancel",e=>{if(busy)e.preventDefault()});
  dialog.addEventListener("close",()=>{++opening;++searchRun;if(searchController)searchController.abort();searchController=null;closeMap();onSave=null;spotId=null});
  form.addEventListener("submit",async e=>{
    e.preventDefault();if(busy||!onSave)return;
    const error=el("spot-weather-error");error.textContent="";
    let values;
    try{values=config({timezone:el("spot-timezone").value,wind:read("wind"),waves:read("waves")})}
    catch(e){error.textContent=e.message;return}
    busy=true;
    const controls=[...form.querySelectorAll("button,input,select")];
    controls.forEach(x=>x.disabled=true);
    try{
      if(await onSave(spotId,values))dialog.close();
      else error.textContent="Salvataggio non riuscito. Riprova.";
    }catch(e){error.textContent="Salvataggio non riuscito. Riprova."}
    finally{busy=false;controls.forEach(x=>x.disabled=false)}
  });
  return {open,summary,config,pair,validZone};
})();
