# Commento a caldo — v0.7.1

## Uso
1. Apri Nuova uscita oppure Modifica. Scrivi in Sensazioni a caldo o tocca **Detta**.
2. Su iPhone usa il microfono della tastiera (se manca: Impostazioni → Generali → Tastiera → Abilita dettatura). La webapp non registra né carica un file audio.
3. In modalità cloud, **Rivedi con AI** invia soltanto il testo del commento a Groq tramite Supabase.
4. Controlla e, se necessario, modifica la proposta. **Usa versione rivista** la seleziona per il diario. **Scarta** lascia invariato il testo.
5. Salva la registrazione. Il campo `outings.note` mantiene l'originale e `outings.revised_note` contiene la versione rivista (già previsti nello schema v0.3 e nelle RPC v0.4). Entrambi sono inclusi nell'esportazione JSON. In modifica, **Usa solo originale** rimuove la revisione al successivo salvataggio.

La revisione è facoltativa, anche per note preesistenti. Se il servizio non è disponibile o non vuoi inviare il testo, puoi sempre salvare senza AI. Il pulsante Detta apre il campo e la guida; il microfono è quello della tastiera, non del sito.

## Attivazione (una sola volta)

1. Accedi a https://console.groq.com/keys, premi Create API Key, assegna il nome Windsurf Logbook e copia la chiave. Mantieni il piano Free; non attivare il piano a pagamento.
2. In Supabase, SQL Editor → New query, copia il contenuto di **supabase/ai-v07.sql** e premi Run (saltare se già eseguito nella v0.7). Crea il solo contatore AI con RLS, senza cambiare uscite, media, account o policy già presenti.
3. In Supabase → Edge Functions → Secrets (oppure Project Settings → Edge Functions, secondo l'interfaccia) aggiungi un secret con nome `GROQ_API_KEY` e valore della chiave creata al punto 1. Salva. Non inserire mai il valore in un file, in GitHub o in chat.
4. Edge Functions → Deploy a new function → Via Editor. Chiama la funzione esattamente **revise-note**. Nel file index.ts dell'editor sostituisci tutto con il contenuto di **supabase/functions/revise-note/index.ts** contenuto nell'archivio. Premi Deploy function. Se revise-note esiste già, aprila, sostituisci tutto il codice e premi Deploy updates. Mantieni attiva la verifica JWT nel gateway; il codice controlla inoltre il JWT tramite Supabase Auth prima di accedere alla quota o a Groq.
5. Copia i file dello ZIP nella radice di windsurf-logbook, sovrascrivendo quelli omonimi; non cancellare la cartella .git. Usa lo stesso localhost per i dati locali. Connettiti al cloud e prova una revisione.
6. GitHub Desktop → commit del tipo `v0.7.1 - Revisione AI gratuita con Groq` → Push origin. Su iPhone aggiorna la PWA tramite il normale pulsante Aggiorna app quando compare.

Il modello è `openai/gpt-oss-20b`, ospitato da Groq. Non occorre alcuna chiave OpenAI. Nessuna chiave segreta nel frontend. Se la chiave manca, la revisione dà un errore leggibile, ma il diario resta utilizzabile.

## Controlli
- 3000 caratteri massimo per l'input AI (non per il commento originale); risposta limitata e timeout di 25 s.
- 15 tentativi al giorno per account, massimo 100 per progetto, reset giornaliero UTC. Anche un tentativo fallito dopo la prenotazione conta. La tabella logbook_ai_usage conserva solo data, identificatore utente e contatore, non il testo.
- L'endpoint richiede accesso Supabase autenticato; per un progetto privato disabilitare signup pubblico.
- L'AI non riceve gli altri campi, lo storico, le foto, i video, l'email o l'ID del profilo.
- Groq dichiara di non conservare normalmente i contenuti delle richieste di inferenza, salvo eccezioni tecniche, di sicurezza o alcune funzionalità. Vedi https://console.groq.com/docs/your-data.
- La dettatura è gestita dal sistema operativo, e dipende dal dispositivo e dalle impostazioni. Nessun audio viene trasmesso dalla webapp.
- Mantieni il piano Free di Groq: le quote del fornitore possono cambiare e valgono per tutta l'organizzazione. Verifica i limiti in https://console.groq.com/settings/limits. Se esauriti, salva l'originale e riprova dopo il ripristino della quota. Non serve attivare la fatturazione.

## Test su dati inventati
- Scrivi o detta «oggi a Vada vento un po' bucato con la 4.2 però nel finale qualche bella surfata».
- Genera la proposta: controlla che non introduca dati nuovi e che non modifichi i numeri.
- Scarta, poi rigenera, modifica e accetta. Salva e riapri: entrambi i testi devono esserci, nel diario compare quello rivisto.
- Prova Usa solo originale e salva; il diario torna all'originale.
- Verifica che le registrazioni e gli allegati preesistenti siano invariati.
- In locale e con rete/AI non disponibile deve essere possibile salvare comunque.
- Con due account diversi verifica che ciascuno legga solo i propri commenti. Senza sessione una chiamata alla funzione non deve poter usare Groq.

Riferimenti: https://supabase.com/docs/guides/functions/quickstart-dashboard · https://supabase.com/docs/guides/functions/secrets · https://console.groq.com/docs/model/openai/gpt-oss-20b
