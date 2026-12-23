"use strict";
const CloudDB=(()=>{
  let client, loading, revision=0, user;
  async function connect(){
    if(client)return client;
    if(!loading)loading=new Promise((resolve,reject)=>{
      if(window.supabase){resolve();return}
      const script=document.createElement("script");
      script.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
      script.onload=resolve;script.onerror=()=>{script.remove();reject(new Error("Libreria Supabase non raggiungibile."))};
      document.head.appendChild(script);
    }).catch(e=>{loading=null;throw e});
    await loading;
    if(!window.supabase?.createClient)throw Error("Client Supabase non disponibile.");
    if(!client)client=window.supabase.createClient(LOGBOOK_CLOUD.url,LOGBOOK_CLOUD.publishableKey);
    return client;
  }
  async function session(){
    const c=await connect(),{data,error}=await c.auth.getSession();
    if(error)throw error;
    if(!data.session){user=null;return null}
    const result=await c.auth.getUser();
    if(result.error)throw result.error;
    user=result.data.user;return user;
  }
  async function login(email,password){
    const c=await connect(),{data,error}=await c.auth.signInWithPassword({email,password});
    if(error)throw error;
    user=data.user;return user;
  }
  async function logout(){
    const c=await connect(),{error}=await c.auth.signOut({scope:"local"});
    if(error)throw error;
    revision=0;user=null;
  }
  async function load(){
    const c=await connect(),{data,error}=await c.rpc("logbook_load");
    if(error)throw error;
    if(!data||!data.state||!Number.isSafeInteger(Number(data.revision)))throw Error("Risposta del database non valida.");
    revision=Number(data.revision);return data;
  }
  async function save(next){
    const c=await connect(),{data,error}=await c.rpc("logbook_save",{p_state:next,p_expected_revision:revision});
    if(error)throw error;
    revision=Number(data);
  }
  async function loadProfile(){
    if(!user?.id)throw Error("Accesso richiesto.");
    const c=await connect(),{data,error}=await c.from("profiles").select("display_name").eq("user_id",user.id).maybeSingle();
    if(error)throw error;
    return data?.display_name || "";
  }
  async function saveProfile(displayName){
    if(!user?.id)throw Error("Accesso richiesto.");
    const c=await connect(),{error}=await c.from("profiles").upsert({user_id:user.id,display_name:displayName||null},{onConflict:"user_id"});
    if(error)throw error;
  }
  async function reviseNote(note){
    if(!user?.id)throw Error("Accesso richiesto.");
    const c=await connect();
    const {data,error}=await c.functions.invoke("revise-note",{body:{note}});
    if(error){
      let message="Revisione AI non disponibile. Verifica la funzione Supabase e riprova.";
      try{const response=error.context;const body=await response?.json();if(typeof body?.error==="string")message=body.error}catch{}
      throw Error(message);
    }
    if(typeof data?.revised!=="string"||!data.revised.trim()||data.revised.length>6000)throw Error("Risposta AI non valida. Originale invariato.");
    return data.revised.trim();
  }
  return {connect,session,login,logout,load,save,loadProfile,saveProfile,reviseNote,get user(){return user}};
})();
