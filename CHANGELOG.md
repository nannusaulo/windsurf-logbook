# Changelog
## 0.8.1.1 — 2026-12-23
- Ricerca del nome dello spot all’apertura della mappa senza punti già configurati.
- Inquadratura a zoom moderato, scelta fra omonimi e ricerca manuale del comune vicino.
- Nessuna assegnazione automatica delle coordinate meteo (o del fuso).
## 0.8.1 — 2026-12-23
- Mappa Leaflet/OpenStreetMap per configurare punti vento e onde per ogni spot.
- Coordinate WGS84 anche manuali, fuso IANA, modelli selezionabili (default ECMWF 9 km).
- Persistenza in timezone e weather_config già previsti nello schema; nessuna migrazione o richiesta meteo.
- Cache PWA v0.8.1.
## 0.7.1 — 2026-12-23
- Revisione commenti via GroqCloud (GPT-OSS 20B), compatibile con piano gratuito.
- Chiave GROQ_API_KEY solo lato server, messaggi specifici per quota o chiave non valida.
- Nessuna nuova migrazione oltre ai-v07.sql; aggiornamento cache PWA.
## 0.7 — 2026-12-22
- Dettatura con la tastiera di sistema e revisione AI opzionale via Supabase Edge Function.
- Proposta modificabile e conferma esplicita, originale sempre separato, diario mostra la revisione accettata.
- Segreti lato server, controllo autenticazione, quota giornaliera e cache PWA v0.7.
- Migrazione ai-v07.sql solo per il contatore AI; nessuna modifica alle uscite o ai media.
## 0.6.1 — 2026-12-22
- Icona media turchese con numero di allegati, grigia se nessuno. Contatori aggiornati dopo caricamento ed eliminazione.
- Nessuna modifica a SQL, archiviazione o limiti video.
## 0.6 — 2026-12-22
- Galleria privata per uscita, caricamento foto e video da cellulare.
- Foto JPEG fino a 1600 px, video fino a 20 MiB senza ricompressione.
- Tabella media, bucket privato, policy RLS e vincolo differibile per proteggere gli allegati.
- Cache PWA aggiornata; include solo il frontend.
## 0.5 — 2026-12-21
- Manifest, icone, service worker e installazione PWA.
- Percorsi relativi compatibili con GitHub Pages; cloud predefinito sul sito pubblicato.
- Cache limitata ai file statici, notifica aggiornamenti e assenza di connessione.
- Nessuna migrazione SQL.
## 0.4.1 — 2026-12-21
- Nome personalizzabile del profilo in testa al diario e nel titolo della pagina.
- Salvataggio in profiles.display_name su Supabase o nel browser per la modalità locale. Nessuna migrazione SQL.
## 0.4 — 2026-12-21
- Accesso email/password e archivio cloud opzionale, separato da IndexedDB.
- Inizializzazione vuota o copia esplicita, salvataggi atomici con controllo revisioni.
- Migrazione cloud-v04.sql; test online da eseguire.
## 0.3 — 2026-12-21
- Palette marina blu, turchese e acqua; metriche e schede più compatte.
- Commento a tutta larghezza, icone di navigazione e azioni accessibili.
- Filtro per spot nel diario.
- Schema relazionale Supabase iniziale, non ancora collegato al frontend.
## 0.2 — 2026-12-20
- Commenti a tre righe con Altro/Meno nel diario e nella maschera di inserimento.
- Aggiunta diretta di spot, tavole e vele dai menu a tendina, con selezione automatica e salvataggio negli elenchi.
- Nessuna modifica allo schema IndexedDB.
## 0.1 — 2026-12-20
- Diario responsive, inserimento/modifica/eliminazione, IndexedDB.
- Quattro registrazioni simulate (cinque sessioni, un viaggio a vuoto).
- Elenchi modificabili, statistiche, esportazione JSON.
- Nessun collegamento esterno.
