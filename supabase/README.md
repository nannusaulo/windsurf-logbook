# Preparazione Supabase — v0.3

Questo schema è ancora da applicare e testare su un nuovo progetto. Il frontend v0.3 usa sempre IndexedDB.

## Prossimo passaggio
1. Creare un nuovo progetto (nome ad esempio windsurf-logbook, regione UE).
2. In SQL Editor, aprire una nuova query, incollare schema.sql ed eseguire una sola volta.
3. In Authentication, configurare email/password e creare due utenti di prova. Per un diario privato, disabilitare le registrazioni pubbliche quando non servono.
4. Recuperare Project URL e chiave **publishable** (sb_publishable_...). Mai utilizzare chiavi secret/service_role nel browser o GitHub.
5. Collegare l'app in una versione successiva e verificare accesso, isolamento fra utenti, salvataggi da due dispositivi, aggiornamenti concorrenti e migrazione esplicita da IndexedDB. Nessuna importazione automatica dei dati demo.

## Note
- Tutte le tabelle sono private per utente con RLS. Le foreign key composte impediscono riferimenti a uno spot/tavola/vela di altri utenti.
- Gli ID locali testuali possono essere mantenuti, anche se non sono UUID.
- Per un viaggio a vuoto non possono esistere sessioni: il vincolo sulle sessioni impone qualità 1–5. Prima di trasformare un'uscita in viaggio a vuoto, cancellare le sue sessioni nella stessa transazione. Sessioni multiple non sovrapposte e almeno una sessione per uscita effettiva restano controlli da implementare nel livello di scrittura transazionale prima del collegamento.
- Dati orari in ora locale dello spot; timezone IANA e configurazione meteo JSONB.
- Foto/video, recupero meteo e AI verranno gestiti in migrazioni successive. Non caricare dati reali prima dei test RLS con due utenti.
- Schema SQL preparato ma non ancora eseguito su PostgreSQL/Supabase.

Documentazione ufficiale:
https://supabase.com/docs/guides/database/postgres/row-level-security
https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys

## Versione 0.4 — collegamento
- Sul progetto dove è già stato eseguito schema.sql, eseguire **solo** cloud-v04.sql in una nuova query del SQL Editor. Non rilanciare schema.sql. Lo script è una migrazione transazionale.
- Authentication → Users → Add user → Create user (email/password; conferma email per l'utente di prova). Non usare la password del database. Creare due account distinti per il test; disabilitare signup pubblico nelle impostazioni Auth se si desidera solo accesso su invito.
- Sostituire i file e usare lo stesso localhost; Impostazioni → Connetti a Supabase.
- Al primo accesso scegliere archivio vuoto oppure copia esplicita dell'archivio locale; quest'ultimo non viene modificato. La copia comprende i dati eventualmente inventati.
- Provare a registrare un'uscita nell'account A; disconnettersi, accedere con B e verificare che non compaia. Verificare anche la lettura/scrittura con account A da un altro browser. Non mettere dati reali prima di questi controlli.
- La v0.4 usa l'SDK JavaScript Supabase da CDN (serve Internet). Le credenziali pubbliche sono in cloud-config.js. Non inserire chiavi segrete.
- Salvataggio cloud online, non sincronizzazione offline; aggiorna dal cloud per recuperare modifiche altrui. Il numero di revisione blocca scritture simultanee tramite l'app. Non modificare le tabelle direttamente dal Dashboard mentre si usa l'app; il controllo revisioni non intercetta queste scritture. Poiché questa versione salva una fotografia completa dell'archivio, va riprogettata prima di aggiungere media con riferimenti esterni o un grande volume di dati.
- Migrazione e frontend non sono stati verificati contro il progetto online; testare prima di pubblicare su GitHub Pages.

## Versione 0.7 — revisione AI
- Seguire AI.md nella radice. Eseguire esclusivamente ai-v07.sql, quindi configurare il secret e la funzione revise-note. I campi note e revised_note sono già disponibili.

## Versione 0.7.1 — Groq
- Stessa migrazione ai-v07.sql e stessa funzione revise-note, da creare o aggiornare con il nuovo index.ts. Il secret è GROQ_API_KEY (non OPENAI_API_KEY). Vedi AI.md.
