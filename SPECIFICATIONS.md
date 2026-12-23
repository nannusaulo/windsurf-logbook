# Specifiche funzionali
- Uscita per data e spot; stessa giornata in due spot = due registrazioni.
- Qualità 1–5, 0 viaggio a vuoto (senza sessioni, fuori dal progressivo).
- Tipo Wave o Flatwater; affollamento Basso/Medio/Alto facoltativo; commento facoltativo.
- Sessioni multiple, ciascuna con tavola, vela e orari locali facoltativi; nessuna sovrapposizione.
- Progressivo dinamico per anno, esclusi i viaggi a vuoto; a parità di data, ordinamento per ID nella v0.1.
- Elenchi personalizzabili, protezione delle voci in uso.
- In seguito: Supabase Auth + RLS, Storage privato per media, AI per revisione commenti (testo originale conservato), meteo per spot con configurazione JSONB e fonti distinte vento/onde, time zone IANA e serie orarie.
- Frontend GitHub Pages; PWA e sincronizzazione da sviluppare. Importazione facoltativa da Notion.

- Commento compatto a 3 righe, espandibile nel diario e in inserimento; aggiunta agli elenchi dai menu di selezione senza abbandonare la bozza.

- Media v0.6: allegati per uscita in cloud, galleria privata e apertura su richiesta, foto JPEG ridimensionate a max 1600 px, video MP4/MOV/WebM max 20 MiB; nessuna ricompressione video o backup dei file nella v0.6.

- Commenti v0.7: dettatura nativa da tastiera; revisione AI facoltativa, solo testo via funzione autenticata; proposta modificabile, originale e versione accettata salvati separatamente.

- Meteo v0.8.1: punti WGS84 distinti vento/onde, modello per fonte, fuso IANA dello spot; configurazione facoltativa persistita in JSONB. Nessuna estrazione meteo fino alla v0.8.2.
