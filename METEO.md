# Configurazione meteo-marina — v0.8.1.1

## Aggiornamento dalla v0.7.1
Sovrascrivere i file del repository con quelli dello ZIP, senza eliminare la cartella .git.
Non occorrono nuove query SQL né credenziali: la v0.3/v0.4 aveva già predisposto
`spots.timezone` e `spots.weather_config` (JSONB), che le RPC cloud già leggono e salvano.
La scheda media, le note riviste e gli allegati non vengono modificati.
La configurazione segue l'archivio selezionato: locale in IndexedDB oppure account cloud in Supabase.

## Impostare uno spot
1. Impostazioni → Spot → Mappa, accanto allo spot esistente. Creando un nuovo spot da Impostazioni si apre automaticamente la finestra; Annulla lascia comunque lo spot registrato.
2. Selezionare Punto vento e toccare la mappa. Zoom e trascinamento consentono di spostarsi nel mondo; per spot senza punti, l'app cerca il nome della località con Open-Meteo Geocoding (dati GeoNames) e centra la vista sul primo risultato a zoom 10. Se mancano risultati, resta la vista di partenza; cerca un comune vicino nel campo Cerca località. Se ci sono omonimi puoi selezionare un risultato diverso. Nessuna geolocalizzazione del dispositivo. Per gli spot con punti salvati l’app conserva l'inquadratura dei punti. La ricerca non imposta coordinate né fuso orario; trasmette soltanto il termine di ricerca al servizio geografico.
3. Selezionare Punto onde e toccare la mappa nel tratto di mare rappresentativo. I punti possono coincidere (Copia punto vento) oppure essere distinti. Il punto onde è facoltativo; anche il vento può essere lasciato non configurato.
4. Si possono inserire direttamente latitudine e longitudine WGS84 in gradi decimali, anche con virgola decimale. Centra sui punti li inquadra sulla mappa. Rimuovi punto svuota le due coordinate del relativo modello. Per un punto mancante non sono usate coordinate fittizie.
5. Selezionare i modelli, predefiniti ECMWF IFS 9 km (vento) ed ECMWF WAM 9 km (onde).
6. Indicare il fuso orario IANA del luogo, ad esempio Europe/Rome, Africa/Johannesburg, Atlantic/Canary o Asia/Muscat. È obbligatorio per un punto configurato; non viene dedotto dal fuso del telefono.
7. Salva punti. Riaprire la mappa per verificare la persistenza.

L'aggiunta rapida dello spot durante la registrazione di un'uscita resta invariata; la mappa si configura successivamente in Impostazioni.
La mappa usa Leaflet 1.9.4 da CDN (versione fissata e SRI) e tessere © OpenStreetMap contributors; è necessaria Internet per visualizzarla. In caso di problemi si possono comunque inserire e salvare manualmente le coordinate. Le tessere non sono scaricate in anticipo né inserite nella cache PWA.

## Struttura dati
Esempio puramente illustrativo, non coordinate consigliate per uno spot reale:
```json
{
  "timezone": "Europe/Rome",
  "weatherConfig": {
    "version": 1,
    "provider": "open-meteo",
    "wind": {"lat": 43.000000, "lon": 10.000000, "model": "ecmwf_ifs_9km"},
    "waves": {"lat": 43.000000, "lon": 9.950000, "model": "ecmwf_wam_9km"}
  }
}
```
wind o waves possono essere null; weatherConfig è null se nessun punto è definito.
Gli identificatori dei modelli sono interni, non i parametri delle API. La v0.8.2
verificherà la corrispondenza agli endpoint, la copertura temporale, i parametri
disponibili (raffiche e periodo di picco inclusi), le coordinate di griglia e
l'effettiva disponibilità dei dati. Non viene ancora fatta alcuna richiesta meteo-marina.

## Test consigliati
- Configurare lo stesso spot con due punti distinti, riaprire, verificare valori e modelli.
- Provare coordinate manuali, un solo punto e punti coincidenti.
- Verificare che un fuso non valido, un punto incompleto o coordinate fuori intervallo non siano salvati.
- Annullare una modifica e verificare che i dati precedenti restino invariati.
- In cloud verificare nel Table Editor → spots, colonne weather_config e timezone.
- Verificare su iPhone che sia possibile trascinare, ingrandire e toccare la mappa e scorrere fino a Salva punti.

## Riferimenti
- https://leafletjs.com/download
- https://operations.osmfoundation.org/policies/tiles/
- https://open-meteo.com/en/docs/historical-weather-api
- https://open-meteo.com/en/docs/marine-weather-api

- https://open-meteo.com/en/docs/geocoding-api
- https://www.geonames.org/
