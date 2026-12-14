"""Rigenera "ANTEPRIMA (apri nel browser).html" da Index.html + i dati di "DATI ORDINI per Google.xlsx".
Uso:  python strumenti/aggiorna_anteprima.py      (dalla cartella del progetto o da qui)
Serve Python con openpyxl  (pip install openpyxl)."""
import openpyxl, json, datetime, re, sys, os
root = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
wb = openpyxl.load_workbook(root + '/DATI ORDINI per Google.xlsx')
SHEETS = {'ordini':'Ordini','promo':'Promo','listino':'Listino','sconti':'Sconti','regole':'Regole'}
NUM = {'QUANTITA','PREZZO','ML','SCONTO','SCONTO2','PR_SCONTATO','PR_SCONTATO2','PR_SCONTATO3'}
DB = {}
for k, n in SHEETS.items():
    ws = wb[n]; head = [str(c.value).strip().upper() for c in ws[1]]; rows = []
    for r in ws.iter_rows(min_row=2, values_only=True):
        o = {}
        for h, v in zip(head, r):
            if v is None or v == '': continue
            if isinstance(v, datetime.datetime): v = v.strftime('%Y-%m-%d')
            elif isinstance(v, float) and v.is_integer(): v = int(v)
            elif not isinstance(v, (int, float)): v = str(v)
            o[h] = v
        if any(h != 'ID' for h in o): rows.append(o)
    DB[k] = rows
# La versione distribuibile non deve incorporare anagrafiche o note operative.
for key in ('ordini', 'promo'):
    for row in DB[key]:
        if row.get('NOME') and not re.fullmatch(r'Cliente[1-9]\d*', str(row['NOME'])):
            raise SystemExit('Anteprima non generata: usa soltanto clienti fittizi ClienteN.')
        if any(row.get(h) not in (None, '') for h in ('MAGAZ', 'PAGAMENTO', 'QT', 'NOTA1', 'NOTA2', 'NOTA3')):
            raise SystemExit('Anteprima non generata: elimina le note operative dalla demo.')
pv = root + '/ANTEPRIMA (apri nel browser).html'
old = open(pv, encoding='utf-8', newline='').read().replace('\r\n', '\n')
shim = re.search(r'<script>\n/\* ANTEPRIMA LOCALE.*?</script>\n', old, re.S).group(0)
shim = re.sub(r'  const DB = .*\n', lambda m: '  const DB = ' + json.dumps(DB, ensure_ascii=False) + '; let seq = 1;\n', shim, count=1)
idx = open(root + '/Index.html', encoding='utf-8', newline='').read().replace('\r\n', '\n')
anchor = '<script>\n/* ================= configurazione'
assert idx.count(anchor) == 1
out = idx.replace(anchor, shim + anchor)
open(pv, 'w', encoding='utf-8', newline='').write(out.replace('\n', '\r\n'))
print({k: len(v) for k, v in DB.items()})
