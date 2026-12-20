# Windsurf Logbook — v0.1

Prototipo locale, HTML/CSS/JavaScript senza dipendenze.

1. Copiare il contenuto dell'archivio nella radice del repository.
2. Dal terminale nella radice: `python3 -m http.server 8000`
3. Aprire http://localhost:8000 (se già aperto, ricaricare).

I dati inventati vengono caricati in IndexedDB solo al primo avvio. Il diario permette inserimento, modifica e cancellazione, sessioni multiple, elenchi personalizzati, statistiche e backup JSON (ripristino non ancora implementato). Non contiene dati reali.
Il database è specifico per browser e origine: usare sempre lo stesso indirizzo e la stessa porta.
Niente autenticazione, Supabase, foto/video, AI, meteo o PWA per ora.
