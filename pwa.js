"use strict";
(() => {
  const status = document.getElementById("network-status");
  function networkStatus(){
    status.hidden = navigator.onLine;
    status.textContent = navigator.onLine ? "" : "Connessione assente — l’archivio cloud richiede Internet.";
  }
  window.addEventListener("online",networkStatus);
  window.addEventListener("offline",networkStatus);
  networkStatus();
  // La cache è attiva soltanto nella versione pubblicata in HTTPS,
  // così lo sviluppo con python http.server non resta bloccato su file vecchi.
  const localHost = ["localhost","127.0.0.1","[::1]"].includes(location.hostname);
  if (!("serviceWorker" in navigator) || location.protocol !== "https:" || localHost) return;
  let refreshRequested = false, reloadStarted = false;
  const updateBanner = document.getElementById("update-banner");
  const updateButton = document.getElementById("update-app");
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (refreshRequested && !reloadStarted) {
      reloadStarted = true;
      location.reload();
    }
  });
  async function register(){
    try{
      const registration = await navigator.serviceWorker.register("./sw.js",{scope:"./",updateViaCache:"none"});
      function showUpdate(){
        if(!registration.waiting || !navigator.serviceWorker.controller) return;
        updateBanner.hidden = false;
        updateButton.onclick = () => {
          if(!confirm("Aggiornare l’app? Eventuali modifiche non salvate andranno perse.")) return;
          const worker = registration.waiting;
          if(!worker)return;
          refreshRequested = true;
          updateButton.disabled = true;
          worker.postMessage({type:"ACTIVATE_UPDATE"});
        };
      }
      showUpdate();
      registration.addEventListener("updatefound",()=>{
        const worker=registration.installing;
        worker?.addEventListener("statechange",()=>{if(worker.state==="installed")showUpdate()});
      });
      // Controlla se è disponibile una nuova versione quando si torna nell'app.
      document.addEventListener("visibilitychange",()=>{
        if(document.visibilityState==="visible")registration.update().catch(()=>{});
      });
    }catch(error){console.warn("Service worker non disponibile",error)}
  }
  if(document.readyState==="complete")register();
  else window.addEventListener("load",register,{once:true});
})();
