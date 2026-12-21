# Pubblicazione su GitHub Pages — v0.5

## Prima pubblicazione
1. Copiare tutti i file dello ZIP nella radice di windsurf-logbook (incluso .nojekyll, visibile con Cmd+Shift+. nel Finder). Non sostituire la cartella nascosta .git.
2. Verificare che non ci siano esportazioni personali JSON, foto, password, file .env o chiavi secret/service_role nella cartella o nella cronologia Git. cloud-config.js contiene solo URL e publishable key, destinati al frontend; sample-data.json contiene dati inventati.
3. In GitHub Desktop: commit "v0.5 - Pubblicazione e PWA".
4. Publish repository. Per GitHub Free, togliere la spunta Keep this code private; il repository sarà pubblico.
5. Repository → View on GitHub, poi Settings → Pages.
6. Build and deployment → Source: Deploy from a branch. Branch: main (o il branch effettivo), folder: / (root). Save. Attendere la pubblicazione e copiare il link mostrato da Pages. Verificare HTTPS.
7. Aprire il link. I browser su localhost conservano le proprie preferenze; il sito pubblicato apre il login cloud su una nuova installazione.
8. Accedere con un account esistente Supabase, verificare lo storico, quindi registrare e modificare una sessione di prova. Verificare lo stesso dato dal Mac. Non è necessario eseguire SQL.

## iPhone
Aprire il link HTTPS in Safari. Condividi → Aggiungi alla schermata Home → Apri come app web (se presente) → Aggiungi. Aprire l'icona e accedere se necessario.
L'app installata può avere credenziali/sessioni separate rispetto a Safari. I dati cloud sono comuni, non l'archivio IndexedDB.
La v0.5 memorizza in cache soltanto i file statici. Il cloud richiede Internet. Non c'è ancora coda di salvataggio o sincronizzazione offline; la modalità locale è indipendente.
La cache del sito non è registrata su localhost, per non interferire con lo sviluppo.

## Aggiornamenti successivi
Incrementare VERSION in sw.js ad ogni nuova release che modifica i file in cache e aggiornare manifest se necessario. Commit e Push origin. Riaprire l'app e usare "Aggiorna app" quando compare; salvare prima eventuali bozze. In caso di problemi chiudere tutte le finestre dell'app e riaprirla.
La configurazione del database e gli utenti sono quelli già esistenti.

Documentazione:
https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site
https://support.apple.com/en-gb/guide/iphone/iphea86e5236/27/ios/27
