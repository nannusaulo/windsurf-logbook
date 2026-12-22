# Dati v0.1
IndexedDB, database windsurf-logbook, object store state, chiave logbook. JSON con schemaVersion, spots, boards, sails e outings. Ogni outing ha array sessions.
- spots: id, name, timezone, weatherConfig (null in questa versione)
- boards/sails: id, name
- outings: id, date ISO locale, spotId, type, quality, crowd, note, sessions
- sessions: id, start/end HH:MM (vuoti se ignoti), boardId, sailId
Progressivo e durata derivati in app; non salvati.
Futura migrazione relazionale: profili, spot, tavole, vele, uscite, sessioni, media, weather_data; user_id e RLS, vincoli relazionali, meteo JSONB.

## v0.3: schema Supabase iniziale
Vedi supabase/schema.sql e supabase/README.md. Tabelle relazionali con chiavi composte (user_id,id), policy RLS per ogni operazione, vista annual_outings. Non ancora connesse all'app locale.

## v0.4
RPC logbook_load e logbook_save con security invoker, RLS e revisione ottimistica. La scrittura sostituisce solo l’archivio del connesso in una transazione; in caso di errore rollback. Non modificare direttamente le tabelle durante l’uso, perché la revisione copre i client app.

## v0.6
Tabella media (metadati) e bucket privato windsurf-media (file). FK media_outing_fk NO ACTION DEFERRABLE INITIALLY DEFERRED: la ricostruzione delle uscite da logbook_save non elimina gli allegati, mentre l’eliminazione definitiva di un’uscita allegata viene bloccata. Non cancellare oggetti direttamente con SQL: usare la Storage API.
