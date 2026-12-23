# Windsurf Logbook — v0.8.1.1

Prototipo locale, HTML/CSS/JavaScript senza dipendenze.

1. Copiare il contenuto dell'archivio nella radice del repository.
2. Dal terminale nella radice: `python3 -m http.server 8000`
3. Aprire http://localhost:8000 (se già aperto, ricaricare).

I dati inventati vengono caricati in IndexedDB solo al primo avvio. Il diario permette inserimento, modifica e cancellazione, sessioni multiple, elenchi personalizzati, statistiche e backup JSON (ripristino non ancora implementato). Non contiene dati reali.
Il database è specifico per browser e origine: usare sempre lo stesso indirizzo e la stessa porta.
La modalità locale non usa autenticazione. Il cloud è opzionale dalla v0.4; L’AI è facoltativa dalla v0.7; meteo e sincronizzazione offline del cloud non sono ancora implementati.

Aggiornamento dalla v0.1: mantenere lo stesso indirizzo localhost e la stessa porta. Il database IndexedDB e i dati esistenti non vengono cancellati. I nuovi elementi aggiunti dai menu sono salvati negli elenchi anche prima del salvataggio dell’uscita.

Versione 0.3: grafica marina, filtro per spot e preparazione Supabase. La v0.3 restava locale. Vedi supabase/README.md per il prossimo passo.

Versione 0.4: eseguire prima supabase/cloud-v04.sql nel progetto già creato, poi creare utenti di prova e aprire Impostazioni → Connetti a Supabase. Vedi supabase/README.md.

Versione 0.4.1: Impostazioni → Profilo → Nome da visualizzare. Il nome appare prima di Windsurf Logbook. Per la v0.4 già funzionante non eseguire nuovamente alcuno script SQL.

Versione 0.5: vedi PUBBLICAZIONE.md per GitHub Pages e installazione PWA. Non eseguire query SQL aggiuntive.

Versione 0.6: eseguire supabase/media-v06.sql prima di pubblicare. Foto e video solo in cloud; leggere MEDIA.md.

Versione 0.6.1: contatori media nelle schede, nessuna migrazione SQL.

Versione 0.7: dettatura di sistema e revisione AI opzionale. Per attivare la funzione cloud seguire **AI.md** (SQL, secret ed Edge Function).

Versione 0.7.1: GroqCloud (GPT-OSS 20B) sostituisce OpenAI API. Seguire AI.md per il secret GROQ_API_KEY e la funzione aggiornata; se già applicato, non serve rilanciare ai-v07.sql.

Versione 0.8.1: configurazione spot su mappa, punti vento e onde indipendenti, modelli e fuso IANA. Vedi METEO.md. Nessuna nuova migrazione SQL.

Versione 0.8.1.1: centratura automatica della mappa per nome spot e ricerca geografica manuale tramite Open-Meteo GeoNames.
