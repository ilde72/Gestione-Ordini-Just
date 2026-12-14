# Gestione Ordini Just

Web app Google Apps Script (prima si chiamava "Ordini in corso") per gestire ordini, promozioni, listino e sconti di prodotti Just. Interfaccia in italiano.

## File
- `Index.html`: tutta l'interfaccia (HTML + CSS + JS in un file). In Apps Script il file si chiama **Index**.
- `Code.gs`: server Apps Script. In Apps Script il file si chiama **Codice.gs**. Contiene anche funzioni da eseguire una sola volta dall'editor (`aggiornaColonne`, `unificaNomiProdotti`).
- `ANTEPRIMA (apri nel browser).html`: Index.html + dati incorporati + finto `google.script.run`. Non va caricata su Google. Si rigenera con `python strumenti/aggiorna_anteprima.py` dopo ogni modifica a Index.html o ai dati.
- `DATI ORDINI per Google.xlsx`: dati dimostrativi, usati per l'anteprima. I dati operativi devono rimanere nel Foglio Google privato collegato allo script (fogli Ordini, Promo, Listino, Sconti, Regole). Non rinominare fogli o intestazioni della riga 1.
- `ISTRUZIONI.txt`: istruzioni per l'utente sulla prima messa online.

I file usano fine riga CRLF.

## Messa online
L'utente incolla a mano Index.html e Code.gs nell'editor Apps Script (progetto "Just"), salva, poi **Esegui il deployment → Gestisci deployment → matita → Versione: Nuova versione**. Mai "Nuovo deployment": cambierebbe il link /exec, che deve restare sempre lo stesso.

## Regole di dominio
- Listino = 104 prodotti del catalogo Just (famiglie nell'ordine del catalogo cartaceo, con codice, formato e prezzo) + i promozionali (famiglia PROMOZIONALE), che vanno sempre tenuti. Tutto ciò che non è nel catalogo è promozionale.
- I nomi vecchi dei prodotti sono mappati su quelli nuovi (`ALIAS` in Index.html, `NOMI_VECCHI` in Code.gs). L'abbinamento è stato fatto per nome, famiglia e prezzo.
- La scorta non entra nei totali della vista Ordini.
- "Da pagare" va in rosso pieno.
