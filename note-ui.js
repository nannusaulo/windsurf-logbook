"use strict";
const NoteUI=(()=>{
  const microphone='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-4 0h8"/></svg>';
  const sparkle='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 14.5 9.5 21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3ZM20 2v4m-2-2h4"/></svg>';
  function markup(draft,mode){
    return `<section class="panel note-panel">
      <div class="field"><label for="hot-note">Sensazioni a caldo</label>
        <textarea id="hot-note" name="note" rows="3" placeholder="Scrivi o detta le tue sensazioni…">${esc(draft.note)}</textarea>
        <div class="note-tools">
          <button type="button" class="text-button note-dictate" id="note-dictate">${microphone} Detta</button>
          <button type="button" class="text-button" data-action="toggle-form-note" aria-controls="hot-note" aria-expanded="false">Altro</button>
          ${mode==="cloud"?`<button type="button" class="small note-ai-button" id="note-revise">${sparkle} Rivedi con AI</button>`:""}
        </div>
        <p class="helper" id="note-dictate-help" hidden>Usa il microfono della tastiera del dispositivo. Su iPhone, se non compare, attiva Impostazioni → Generali → Tastiera → Abilita dettatura.</p>
        <p class="helper" id="note-status" role="status" hidden></p>
      </div>
      <div class="note-revision" id="note-accepted" ${draft.revisedNote?.trim()?"":"hidden"}>
        <label for="note-revised">Versione rivista (mostrata nel diario)</label>
        <textarea id="note-revised" name="revisedNote" rows="3">${esc(draft.revisedNote)}</textarea>
        <button type="button" class="text-button" id="note-original">Usa solo originale</button>
      </div>
      <div class="note-revision note-proposal" id="note-proposal" hidden>
        <label for="note-preview-ai">Proposta AI · modificabile</label>
        <textarea id="note-preview-ai" rows="5"></textarea>
        <div class="note-proposal-actions"><button type="button" class="small" id="note-discard">Scarta</button><button type="button" class="primary" id="note-accept">Usa versione rivista</button></div>
      </div>
      <p class="helper">${mode==="cloud"?"La revisione invia solo il commento testuale a Groq, su richiesta. L’originale resta nel diario.":"Revisione AI disponibile con l’archivio cloud."}</p>
      <p class="helper">${mode==="cloud"?"Puoi aggiungere foto e video dopo aver salvato l’uscita.":"Foto e video sono disponibili in modalità cloud."}</p>
    </section>`;
  }
  function mount(form,draft,mode){
    const find=id=>form.querySelector("#"+id);
    const original=find("hot-note"), revise=find("note-revise"), status=find("note-status");
    const proposal=find("note-proposal"), preview=find("note-preview-ai");
    const accepted=find("note-accepted"), revised=find("note-revised");
    let busy=false, source=null;
    const message=(s,error=false)=>{status.hidden=!s;status.textContent=s;status.classList.toggle("error",error)};
    const clearProposal=()=>{proposal.hidden=true;preview.value="";source=null};
    const update=()=>{if(revise)revise.disabled=busy||!original.value.trim()||original.value.trim().length>3000};
    original.addEventListener("input",()=>{
      if(!proposal.hidden)clearProposal();
      if(busy)message("Commento modificato: la proposta in corso non sarà utilizzata.");
      else if(draft.revisedNote?.trim())message("Originale modificato. Rivedi di nuovo oppure usa solo l’originale.");
      else message(original.value.trim().length>3000?"Revisione AI disponibile fino a 3000 caratteri.":"");
      update();
    });
    find("note-dictate").onclick=()=>{
      find("note-dictate-help").hidden=false;
      original.focus();
    };
    find("note-discard").onclick=()=>{clearProposal();message("Proposta scartata. Originale invariato.")};
    find("note-original").onclick=()=>{
      draft.revisedNote=null;revised.value="";accepted.hidden=true;
      message("Nel diario verrà mostrato il commento originale.");
    };
    find("note-accept").onclick=()=>{
      if(!source||source!==original.value){clearProposal();message("Il commento originale è cambiato. Genera una nuova proposta.");return}
      const value=preview.value.trim();
      if(!value||value.length>6000){message("La proposta deve contenere da 1 a 6000 caratteri.",true);return}
      draft.revisedNote=value;revised.value=value;accepted.hidden=false;
      clearProposal();message("Versione rivista selezionata. Salva la registrazione per conservarla.");
    };
    if(mode==="cloud"&&revise)revise.onclick=async()=>{
      if(busy||!original.value.trim())return;
      const snapshot=original.value, userId=CloudDB.user?.id;
      if(!userId){message("Accedi al diario cloud.",true);return}
      if(snapshot.trim().length>3000){message("Riduci il commento a massimo 3000 caratteri.",true);return}
      busy=true;clearProposal();update();message("Revisione in corso…");
      try{
        const result=await CloudDB.reviseNote(snapshot);
        if(!form.isConnected||CloudDB.user?.id!==userId)return;
        if(original.value!==snapshot){message("Il commento è cambiato: genera una nuova proposta.");return}
        preview.value=result;source=snapshot;proposal.hidden=false;message("Controlla la proposta prima di usarla.");
      }catch(error){
        if(form.isConnected&&CloudDB.user?.id===userId)message(error.message||"Revisione non disponibile. L’originale è invariato.",true);
      }finally{busy=false;update()}
    };
    update();
  }
  return {markup,mount};
})();
