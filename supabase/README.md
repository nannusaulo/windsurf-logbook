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
