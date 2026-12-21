# Windsurf Logbook — v0.3

Prototipo locale, HTML/CSS/JavaScript senza dipendenze.

1. Copiare il contenuto dell'archivio nella radice del repository.
2. Dal terminale nella radice: `python3 -m http.server 8000`
3. Aprire http://localhost:8000 (se già aperto, ricaricare).

I dati inventati vengono caricati in IndexedDB solo al primo avvio. Il diario permette inserimento, modifica e cancellazione, sessioni multiple, elenchi personalizzati, statistiche e backup JSON (ripristino non ancora implementato). Non contiene dati reali.
Il database è specifico per browser e origine: usare sempre lo stesso indirizzo e la stessa porta.
Niente autenticazione, Supabase, foto/video, AI, meteo o PWA per ora.

Aggiornamento dalla v0.1: mantenere lo stesso indirizzo localhost e la stessa porta. Il database IndexedDB e i dati esistenti non vengono cancellati. I nuovi elementi aggiunti dai menu sono salvati negli elenchi anche prima del salvataggio dell’uscita.

Versione 0.3: grafica marina, filtro per spot e preparazione Supabase. L’app resta locale. Vedi supabase/README.md per il prossimo passo.
