/**
 * App Ordini – server (Google Apps Script)
 * I dati stanno nei fogli del Foglio Google a cui è collegato questo script.
 * Il PIN si imposta in: Impostazioni progetto > Proprietà script > PIN
 */

var SHEETS = {
  ordini:  { name: 'Ordini',  cols: ['ID','DATA','NOME','QUANTITA','PRODOTTO','TIPOLOGIA','PREZZO','MAGAZ','PAGAMENTO','QT','NOTA1','NOTA2','NOTA3','PAGATO','SCORTA'], prefix: 'o' },
  promo:   { name: 'Promo',   cols: ['ID','DATA','NOME','QUANTITA','PRODOTTO','TIPOLOGIA','PREZZO','MAGAZ','PAGAMENTO','QT','NOTA1','NOTA2','NOTA3','PAGATO','SCORTA'], prefix: 'p' },
  listino: { name: 'Listino', cols: ['ID','PRODOTTO','TIPOLOGIA','CODICE','ML','PREZZO','NOTA'], prefix: 'l' },
  sconti:  { name: 'Sconti',  cols: ['ID','PRODOTTO','PREZZO','SCONTO','SCONTO2','PR_SCONTATO','PR_SCONTATO2','PR_SCONTATO3','NASCOSTO'], prefix: 's' },
  regole:  { name: 'Regole',  cols: ['ID','A','B','C','D','E','F','G','H'], prefix: 'n' }
};
var NUMERIC = { QUANTITA: 1, PREZZO: 1, ML: 1, SCONTO: 1, SCONTO2: 1, PR_SCONTATO: 1, PR_SCONTATO2: 1, PR_SCONTATO3: 1 };

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Ordini in corso')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.DEFAULT);
}

var PAYMENT_CHANNELS = ['CONTANTI', 'PAYPAL', 'BONIFICO', 'SATISPAY', 'REVOLUT'];

function loadPayments_() {
  var props = PropertiesService.getScriptProperties();
  var payments = {};
  PAYMENT_CHANNELS.forEach(function (key) {
    var value = props.getProperty('PAYMENT_' + key);
    if (value) payments[key] = JSON.parse(value);
  });
  return payments;
}

function savePayment_(payload) {
  if (!payload || PAYMENT_CHANNELS.indexOf(payload.key) === -1) {
    throw new Error('Metodo di pagamento non valido.');
  }
  var link = String(payload.link || '').trim();
  var message = String(payload.message || '').trim();
  if (link && !/^https:\/\/[^\s]+$/i.test(link)) {
    throw new Error('Inserisci un link HTTPS valido.');
  }
  if (link.length > 1000 || message.length > 1000) {
    throw new Error('Link e testo possono contenere al massimo 1000 caratteri ciascuno.');
  }
  var payment = { link: link, message: message };
  var props = PropertiesService.getScriptProperties();
  var property = 'PAYMENT_' + payload.key;
  if (link || message) props.setProperty(property, JSON.stringify(payment));
  else props.deleteProperty(property);
  return payment;
}

/** Unico punto di ingresso chiamato dalla pagina. */
function api(pin, action, payload) {
  checkPin_(pin);
  if (action === 'login') return true;
  if (action === 'load') {
    var data = loadAll_();
    data.pagamenti = loadPayments_();
    return data;
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (action === 'savePayment') return savePayment_(payload);
    if (action === 'save') return saveRow_(payload.sheet, payload.row);
    if (action === 'saveMany') return payload.rows.map(function (r) { return saveRow_(payload.sheet, r); });
    if (action === 'add')  return addRows_(payload.sheet, payload.rows);
    if (action === 'del')  return deleteRow_(payload.sheet, payload.id);
    throw new Error('Azione sconosciuta: ' + action);
  } finally {
    lock.releaseLock();
  }
}

/**
 * DA ESEGUIRE UNA SOLA VOLTA dall'editor (menu a tendina in alto > aggiornaColonne > Esegui).
 * Aggiunge le colonne PAGATO e SCORTA ai fogli Ordini e Promo senza toccare gli altri dati:
 *  - "SCORTA" scritto in MAGAZ o PAGAMENTO viene spostato nella colonna SCORTA (= SI)
 *  - Contanti/PayPal/Bonifico/Satispay/Revolut scritti in MAGAZ o PAGAMENTO vanno in PAGATO
 *  - gli ordini fino al 13/11/2026 ancora senza pagamento diventano PAGATO = SI
 * Si può rieseguire senza danni: non sovrascrive pagamenti già indicati.
 */
function aggiornaColonne() {
  var canali = PAYMENT_CHANNELS;
  var limite = new Date(2026, 10, 13, 23, 59, 59);
  var esito = [];
  ['ordini', 'promo'].forEach(function (key) {
    var def = SHEETS[key], sh = sheet_(key), h = header_(sh, def);
    var last = sh.getLastRow();
    if (last < 2) return;
    var rng = sh.getRange(2, 1, last - 1, h.width), vals = rng.getValues();
    var nScorta = 0, nPagati = 0;
    vals.forEach(function (r) {
      ['MAGAZ', 'PAGAMENTO'].forEach(function (c) {
        var v = String(r[h.idx[c]]).trim().toUpperCase();
        if (v === 'SCORTA') { r[h.idx.SCORTA] = 'SI'; r[h.idx[c]] = ''; nScorta++; }
        else if (canali.indexOf(v) >= 0 && !r[h.idx.PAGATO]) { r[h.idx.PAGATO] = v; nPagati++; }
      });
      var d = r[h.idx.DATA];
      if (!r[h.idx.PAGATO] && d instanceof Date && d <= limite && (r[h.idx.PRODOTTO] || r[h.idx.NOME])) { r[h.idx.PAGATO] = 'SI'; nPagati++; }
    });
    rng.setValues(vals);
    esito.push(def.name + ': ' + nScorta + ' righe di scorta, ' + nPagati + ' righe segnate pagate');
  });
  Logger.log(esito.join('\n'));
}

/**
 * DA ESEGUIRE UNA SOLA VOLTA dall'editor (menu a tendina in alto > unificaNomiProdotti > Esegui),
 * DOPO aver incollato il nuovo listino nel foglio Listino.
 * Rinomina nei fogli Ordini, Promo e Sconti i prodotti scritti con il nome del vecchio listino,
 * usando il nome del listino attuale, e assegna PROMOZIONALE (o la famiglia giusta) ai vecchi
 * prodotti fuori listino che non hanno la famiglia. Si può rieseguire senza danni.
 */
// prodotti fuori dal listino attuale (vecchi promozionali): famiglia da assegnare se manca
var FAMIGLIE_VECCHIE = {"ATMOSFERA VERDE": "PROMOZIONALE", "CESTINI": "PROMOZIONALE", "CONTORNO OCCHI E LABBRA": "PROMOZIONALE", "CREMINE": "PROMOZIONALE", "DOCCIA UOMO": "PROMOZIONALE", "FORNELLETTO OCRA": "PROMOZIONALE", "FORNELLETTO VERDE": "PROMOZIONALE", "ORDINET": "PROMOZIONALE", "REG PAD CASA SHAMPOO VOLUMIZZANTE LATTE SPRAY CAPELLI + TELO": "PROMOZIONALE", "SET BELLEZZA": "PROMOZIONALE", "SET BENEFICO 2024": "PROMOZIONALE", "SET BENESSERE CREMINE": "PROMOZIONALE", "SET BURRI": "PROMOZIONALE", "SET ESTATE 2023": "PROMOZIONALE", "SET MAMMA 2023": "PROMOZIONALE", "SET MY STYLE": "PROMOZIONALE", "SET VOGLIA DI CRESCERE": "PROMOZIONALE", "TONICO ESSENZIALE": "PROMOZIONALE", "EUCASOL META PREZZO": "SPECIFICI", "GEL INTIMO RPD": "INTIM"};
var NOMI_VECCHI = {"VIVISAL": "BAGNO VIVISAL", "SCRUB DETOX": "SCRUB DETOX VIVISAL", "DOCCIA GEL LATTE MIELE E RISO": "DOCCIA GEL LATTE MIELE RISO", "COLLUTTORIO": "COLLUTORIO", "INTEGRATORE": "+ENERGY", "GEL INTIMO": "GEL INTIM", "CREMA LAMELLODERM": "CREMA LAMELLODERM REPAIR", "DOCCIA LAMELLODERM": "DOCCIA LAMELLODERM CALM", "IDROGEL ULTRA IDRATANTE": "IDROGEL ULTRA-IDRATANTE", "IDROGEL": "IDROGEL ULTRA-IDRATANTE", "SHAMPOO TEATREE": "SHAMPOO TEA TREE", "BALSAMO DISCIPLINARE": "BALSAMO DISCIPLINANTE", "LATTE SPRAY CAPELLI RIPARATORE": "LATTE SPRAY RIPARATORE", "CANI E GATTI": "SHAMPOO CANI E GATTI", "DIFFUSORE ULTRASUONI": "DIFFUSORE A ULTRASUONI", "CREMA FANGO": "CREMA FANGO TERMALE", "BABY DOCCIA": "BABY BAGNO DOCCIA", "BALSAMO LABBRA": "CREMA LABBRA", "SIERO VISO": "SIERO ULTRA-RIGENERANTE", "OLIO GEL PEELING": "CREMA PEELING", "INTENSIVA CREMA 24H": "CREMA 24H RIMPOLPANTE", "SET RIGENARAZIONE BORDEAUX": "SET RIGENERAZIONE BORDEAUX", "SET RIGENARAZIONE ROSA": "SET RIGENERAZIONE ROSA", "SET RIGENARAZIONE VERDE": "SET RIGENERAZIONE VERDE"};
function unificaNomiProdotti() {
  var esito = [];
  ['ordini', 'promo', 'sconti'].forEach(function (key) {
    var def = SHEETS[key], sh = sheet_(key), h = header_(sh, def), last = sh.getLastRow();
    if (last < 2) return;
    var rng = sh.getRange(2, h.idx.PRODOTTO + 1, last - 1, 1), vals = rng.getValues(), n = 0;
    vals.forEach(function (r) {
      var v = String(r[0]).trim().replace(/\s+/g, ' ').toUpperCase();
      if (NOMI_VECCHI[v]) { r[0] = NOMI_VECCHI[v]; n++; }
    });
    rng.setValues(vals);
    if (key !== 'sconti') {
      var trng = sh.getRange(2, h.idx.TIPOLOGIA + 1, last - 1, 1), tv = trng.getValues(), nf = 0;
      vals.forEach(function (r, i) {
        var v = String(r[0]).trim().replace(/\s+/g, ' ').toUpperCase();
        if (FAMIGLIE_VECCHIE[v] && !String(tv[i][0]).trim()) { tv[i][0] = FAMIGLIE_VECCHIE[v]; nf++; }
      });
      trng.setValues(tv);
      n += ' nomi, ' + nf + ' famiglie';
    }
    esito.push(def.name + ': ' + n + ' aggiornati');
  });
  Logger.log(esito.join(' | '));
}

function checkPin_(pin) {
  var real = PropertiesService.getScriptProperties().getProperty('PIN');
  if (!real) throw new Error('PIN non impostato: aggiungi la proprietà script "PIN" nelle impostazioni del progetto.');
  if (String(pin || '') !== String(real)) {
    Utilities.sleep(800);
    throw new Error('PIN errato');
  }
}

function sheet_(key) {
  var def = SHEETS[key];
  if (!def) throw new Error('Foglio sconosciuto: ' + key);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(def.name);
  if (!sh) {
    sh = ss.insertSheet(def.name);
    sh.getRange(1, 1, 1, def.cols.length).setValues([def.cols]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function header_(sh, def) {
  var lastCol = Math.max(sh.getLastColumn(), 1);
  var head = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) { return String(h).trim().toUpperCase(); });
  var idx = {};
  def.cols.forEach(function (c) {
    var i = head.indexOf(c);
    if (i < 0) { // colonna mancante: la aggiunge in fondo
      i = head.length; head.push(c);
      sh.getRange(1, i + 1).setValue(c).setFontWeight('bold');
    }
    idx[c] = i;
  });
  return { idx: idx, width: head.length };
}

function toClient_(v, col, tz) {
  if (v === '' || v === null) return null;
  if (v instanceof Date) return Utilities.formatDate(v, tz, 'yyyy-MM-dd');
  if (NUMERIC[col]) return typeof v === 'number' ? v : (isNaN(Number(String(v).replace(',', '.'))) ? String(v) : Number(String(v).replace(',', '.')));
  return String(v);
}

function toSheet_(v, col) {
  if (v === undefined || v === null || v === '') return '';
  if (col === 'DATA') {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
    return m ? new Date(+m[1], +m[2] - 1, +m[3], 12) : v;
  }
  return v;
}

function loadAll_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var tz = ss.getSpreadsheetTimeZone();
  var out = {};
  Object.keys(SHEETS).forEach(function (key) {
    var def = SHEETS[key], sh = sheet_(key), h = header_(sh, def);
    var last = sh.getLastRow(), rows = [];
    if (last > 1) {
      var vals = sh.getRange(2, 1, last - 1, h.width).getValues();
      vals.forEach(function (r) {
        var o = {}, any = false;
        def.cols.forEach(function (c) { var v = toClient_(r[h.idx[c]], c, tz); if (v !== null) { o[c] = v; if (c !== 'ID') any = true; } });
        if (any) rows.push(o);
      });
    }
    out[key] = rows;
  });
  out.at = new Date().toISOString();
  return out;
}

function findRow_(sh, h, id) {
  var last = sh.getLastRow();
  if (last < 2) return -1;
  var ids = sh.getRange(2, h.idx.ID + 1, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(id)) return i + 2;
  return -1;
}

function rowValues_(def, h, row, existing) {
  var arr = existing ? existing.slice() : new Array(h.width).fill('');
  def.cols.forEach(function (c) { if (c in row) arr[h.idx[c]] = toSheet_(row[c], c); });
  return arr;
}

function newId_(def) {
  return def.prefix + Utilities.getUuid().replace(/-/g, '').slice(0, 10);
}

function saveRow_(key, row) {
  var def = SHEETS[key], sh = sheet_(key), h = header_(sh, def);
  if (!row || !row.ID) throw new Error('Riga senza ID');
  var r = findRow_(sh, h, row.ID);
  if (r < 0) { sh.appendRow(rowValues_(def, h, row)); return row; }
  var range = sh.getRange(r, 1, 1, h.width);
  range.setValues([rowValues_(def, h, row, range.getValues()[0])]);
  return row;
}

function addRows_(key, rows) {
  var def = SHEETS[key], sh = sheet_(key), h = header_(sh, def);
  var vals = rows.map(function (row) {
    if (!row.ID) row.ID = newId_(def);
    return rowValues_(def, h, row);
  });
  if (vals.length) sh.getRange(sh.getLastRow() + 1, 1, vals.length, h.width).setValues(vals);
  return rows;
}

function deleteRow_(key, id) {
  var def = SHEETS[key], sh = sheet_(key), h = header_(sh, def);
  var r = findRow_(sh, h, id);
  if (r > 0) sh.deleteRow(r);
  return true;
}
