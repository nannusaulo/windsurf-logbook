# Foto e video — v0.6

## Aggiornamento (prima del push)
1. Supabase → SQL Editor → New query. Copiare ed eseguire **solo** supabase/media-v06.sql.
2. Table Editor: verificare media e RLS. Storage: verificare windsurf-media, bucket privato, limite 20 MiB e tipi MIME ammessi.
3. Copiare i file nella radice del progetto, commit "v0.6 - Foto e video privati", Push origin.
4. Attendere GitHub Pages; riaprire l'app su iPhone e usare Aggiorna app quando compare. Non resettare il database.
5. Testare con dati di prova prima di usare foto personali.

## Utilizzo
- Nella nuova uscita, "Salva e aggiungi foto/video"; oppure icona della foto sulla scheda di un'uscita già salvata.
- Selezionare fino a 10 file per volta e premere Carica file.
- Foto: conversione JPEG, lato lungo massimo 1600 px, qualità 0,82. L'originale non viene caricato; i metadati EXIF non vengono conservati nella conversione. Le immagini HEIC dipendono dalla decodifica del browser; se non leggibili convertirle prima in JPEG.
- Video: MP4, MOV, WebM; massimo 20 MiB (20 × 1024 × 1024 byte). Non vengono ricompressi. MOV e codec HEVC potrebbero non riprodursi su alcuni browser: usare Apri file o MP4/H.264. La modalità upload standard può risultare fragile su connessioni lente con file sopra 6 MB; riprovare con un file più piccolo/connessione stabile. Nessun upload in background o offline.
- Apri mostra l'anteprima tramite URL firmato valido 10 minuti; non condividere il link se desideri mantenerlo privato. Elimina rimuove il file e i relativi metadati. Per eliminare un'uscita con media, eliminare prima gli allegati.
- L'archivio locale non include i media. L'esportazione JSON non è un backup di foto/video. Non usare dati personali fino a collaudo completato.

## Collaudo
1. Account A: salva un'uscita, allega una foto e un breve video, aprili e ricarica l'app.
2. Modifica la stessa uscita (es. commento) e verifica che entrambi gli allegati rimangano. Salva una seconda uscita e verifica ancora.
3. Account B: verifica che non veda gli allegati dell'account A; prova con un allegato di B. Controllare anche le policy su storage.objects e media.
4. Torna in A, tenta di eliminare l'uscita allegata: deve essere bloccato; elimina gli allegati e poi l'uscita.
5. Supabase: Table Editor → media; Storage → windsurf-media. Non modificare direttamente le righe o gli oggetti per evitare riferimenti orfani.
6. La relazione differibile è progettata per il salvataggio atomico v0.4; deve essere verificata su PostgreSQL/Supabase effettivo.
7. Se un caricamento si interrompe con esito incerto, riaprire la galleria e controllare il file; eliminare un riferimento incompleto prima di riprovare. In caso di eliminazione amministrativa di un account, pulire prima i suoi file tramite Storage API.
8. Il progetto non è stato accessibile per test online da questo ambiente. Sono verificati sintassi JS, flusso SDK simulato, limiti e ordine operazioni.

Documentazione Supabase:
https://supabase.com/docs/guides/storage/buckets/fundamentals
https://supabase.com/docs/guides/storage/security/access-control
https://supabase.com/docs/guides/storage/uploads/standard-uploads
