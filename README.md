# Gestione Ordini Just

Applicazione web per gestire gli ordini dei prodotti Just da computer e telefono. L’interfaccia è realizzata con HTML, CSS e JavaScript; Google Apps Script legge e salva i dati in un Foglio Google.

## Cosa permette di fare

- Registrare e modificare ordini e promozioni.
- Consultare ordini per data e cliente, cercarli e filtrare quelli pagati o da pagare.
- Gestire prodotti, listino e sconti.
- Segnare i pagamenti e visualizzare gli importi ancora da incassare.
- Consultare lo storico dei clienti e una dashboard con vendite e statistiche.
- Tenere traccia della scorta, separandola dai totali degli ordini.

L’accesso all’app richiede un PIN configurato nelle proprietà di Apps Script. I dati dell’app pubblicata si trovano nel Foglio Google collegato allo script.

## File del progetto

Il codice e i file di supporto sono nella cartella `Just_App_Ordini_Google`. `Code.gs` contiene la parte server e `Index.html` l’interfaccia. `ISTRUZIONI.txt` spiega come configurare l’app su Google.

`ANTEPRIMA (apri nel browser).html` permette di provare l’interfaccia in locale: le modifiche fatte nell’anteprima non vengono salvate.
Su GitHub apri README.md, premi l’icona della matita, incol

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

