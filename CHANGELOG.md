# Changelog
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
