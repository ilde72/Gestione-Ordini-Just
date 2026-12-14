# Gestione Ordini Just

Web app in italiano per Google Apps Script e Fogli Google: ordini, clienti,
promozioni, listino, sconti e pagamenti.

## Prova locale

Apri `ANTEPRIMA (apri nel browser).html`. Qualsiasi PIN funziona nella demo.
Le modifiche rimangono in memoria fino alla chiusura o al ricaricamento della pagina.

Il file Excel e l'anteprima contengono **ordini dimostrativi e 147 clienti fittizi**,
chiamati `Cliente1`, `Cliente2`, ecc. Nomi, date, prodotti acquistati, quantità,
importi e stati dei pagamenti degli ordini sono generati per la demo e non
riproducono lo storico dei clienti reali. Listino, sconti e regole sono conservati.
Il catalogo incluso è una copia di esempio, non un listino aggiornato ufficiale.

## Installazione su Google

Segui `ISTRUZIONI.txt`: importa l'Excel come Foglio Google, aggiungi `Code.gs`
e `Index.html` al progetto Apps Script collegato, imposta la proprietà script `PIN`
e distribuisci l'app web. GitHub ospita i sorgenti: il server dell'app gira su Google.

I fogli devono chiamarsi `Ordini`, `Promo`, `Listino`, `Sconti`, `Regole`.
Mantieni le intestazioni originali della prima riga.

## Rigenerare l'anteprima

Con Python 3 e le dipendenze installate:

```sh
python -m pip install -r requirements.txt
python strumenti/aggiorna_anteprima.py
```

Il generatore accetta solo nomi `ClienteN` e note vuote nei dati degli ordini
destinati alla demo. Questo controllo aiuta a prevenire caricamenti accidentali,
ma non sostituisce la revisione dei dati prima di pubblicarli.

## Dati privati

Conserva i dati operativi nel tuo Foglio Google privato, separato da questa demo.
Non aggiungere al repository esportazioni reali, backup originali, tabelle di
corrispondenza dei clienti, credenziali, PIN, IBAN o link personali di pagamento.
Il PIN e le configurazioni dei pagamenti sono gestiti nelle proprietà script di
Google Apps Script e non sono inclusi nei sorgenti.

Le note libere degli ordini e del listino sono state svuotate e i metadati
dell'Excel sostituiti con valori generici. L'anteprima incorpora solo i dati della demo.
