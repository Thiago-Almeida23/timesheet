/* =========================================================
   CONFIGURAÇÃO DE FERIADOS
   ========================================================= */
const FIXED_HOLIDAYS = [
  { m: 1,  d: 1,  name: 'Confraternização Universal' },
  { m: 4,  d: 21, name: 'Tiradentes' },
  { m: 5,  d: 1,  name: 'Dia do Trabalho' },
  { m: 9,  d: 7,  name: 'Independência do Brasil' },
  { m: 10, d: 12, name: 'Nossa Senhora Aparecida' },
  { m: 11, d: 2,  name: 'Finados' },
  { m: 11, d: 15, name: 'Proclamação da República' },
  { m: 12, d: 25, name: 'Natal' },
  { m: 4,  d: 23, name: 'São Jorge (Estadual RJ)' },
  { m: 11, d: 20, name: 'Consciência Negra (Estadual RJ)' },
  { m: 1,  d: 20, name: 'São Sebastião (Municipal RJ Capital)' },
];

const MOVING_HOLIDAYS = [
  { offset: -48, name: 'Carnaval (Segunda)' },
  { offset: -47, name: 'Carnaval (Terça)' },
  { offset: -2,  name: 'Sexta-feira Santa' },
  { offset: 60,  name: 'Corpus Christi' },
];

function computeEaster(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

function getHolidaysOfYear(year) {
  const holidays = new Map();
  for (const h of FIXED_HOLIDAYS) {
    const key = `${year}-${String(h.m).padStart(2,'0')}-${String(h.d).padStart(2,'0')}`;
    holidays.set(key, h.name);
  }
  const easter = computeEaster(year);
  for (const h of MOVING_HOLIDAYS) {
    const d = new Date(easter);
    d.setDate(easter.getDate() + h.offset);
    const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    holidays.set(key, h.name);
  }
  return holidays;
}

const holidaysCache = {};
function getHolidays(year) {
  if (!holidaysCache[year]) holidaysCache[year] = getHolidaysOfYear(year);
  return holidaysCache[year];
}

function getHolidayName(date) {
  const key = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  return getHolidays(date.getFullYear()).get(key) || null;
}

/* =========================================================
   UTILITÁRIOS DE DATA E HORA
   ========================================================= */
const DAY_NAMES = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

function formatDateInput(input) {
  input.addEventListener('input', e => {
    let v = e.target.value.replace(/\D/g,'');
    if (v.length > 8) v = v.slice(0,8);
    if (v.length >= 5) v = v.slice(0,2)+'/'+v.slice(2,4)+'/'+v.slice(4);
    else if (v.length >= 3) v = v.slice(0,2)+'/'+v.slice(2);
    e.target.value = v;
  });
}
formatDateInput(document.getElementById('embark'));
formatDateInput(document.getElementById('disembark'));
formatDateInput(document.getElementById('inDate'));

function parseDate(str) {
  if (!str) return null;
  const m = str.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const d = new Date(+m[3], +m[2]-1, +m[1]);
  return isNaN(d) ? null : d;
}

function timeToMin(t) {
  if (!t) return null;
  const [h,m] = t.split(':').map(Number);
  return h*60 + m;
}

document.getElementById('inDate').addEventListener('input', e => {
  const d = parseDate(e.target.value);
  const dayEl = document.getElementById('inDay');
  const holidayEl = document.getElementById('holidayInfo');
  if (!d) {
    dayEl.textContent = '--';
    holidayEl.classList.remove('active');
    updatePreview();
    return;
  }
  dayEl.textContent = DAY_NAMES[d.getDay()];
  const holName = getHolidayName(d);
  if (holName) {
    holidayEl.textContent = `🎉 Feriado: ${holName}`;
    holidayEl.classList.add('active');
  } else {
    holidayEl.classList.remove('active');
  }
  updatePreview();
});

/* =========================================================
   LOCALSTORAGE - PERSISTÊNCIA DE DADOS
   ========================================================= */
const STORAGE_KEY = 'timesheet_data';

function saveToStorage() {
  const data = {
    header: {
      tsNumber: document.getElementById('tsNumber').value,
      os: document.getElementById('os').value,
      customer: document.getElementById('customer').value,
      installation: document.getElementById('installation').value,
      location: document.getElementById('location').value,
      name: document.getElementById('name').value,
      embark: document.getElementById('embark').value,
      disembark: document.getElementById('disembark').value
    },
    entries: entries
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function loadFromStorage() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return;

  try {
    const data = JSON.parse(stored);
    
    if (data.header) {
      document.getElementById('tsNumber').value = data.header.tsNumber || '';
      document.getElementById('os').value = data.header.os || '';
      document.getElementById('customer').value = data.header.customer || '';
      document.getElementById('installation').value = data.header.installation || '';
      document.getElementById('location').value = data.header.location || '';
      document.getElementById('name').value = data.header.name || '';
      document.getElementById('embark').value = data.header.embark || '';
      document.getElementById('disembark').value = data.header.disembark || '';
    }
    
    if (data.entries && Array.isArray(data.entries)) {
      entries = data.entries;
      renderTable();
    }
  } catch (error) {
    console.error('Erro ao carregar dados do localStorage:', error);
  }
}

function clearAllData() {
  if (!confirm('Tem certeza que deseja apagar TODOS os dados e começar um novo preenchimento?\n\nEsta ação não pode ser desfeita!')) {
    return;
  }
  
  if (!confirm('Confirmação final: Todos os dados serão perdidos permanentemente. Continuar?')) {
    return;
  }
  
  localStorage.removeItem(STORAGE_KEY);
  entries = [];
  
  ['tsNumber','os','customer','installation','location','name','embark','disembark']
    .forEach(id => document.getElementById(id).value = '');
  
  clearForm();
  renderTable();
  
  document.getElementById('btnExport').style.display = 'none';
  
  alert('Todos os dados foram apagados. Você pode começar um novo preenchimento.');
}

['tsNumber','os','customer','installation','location','name','embark','disembark']
  .forEach(id => {
    document.getElementById(id).addEventListener('input', saveToStorage);
  });

loadFromStorage();

/* =========================================================
   LÓGICA DE CÁLCULO DAS HORAS
   ========================================================= */
function getOnshoreBuckets(dow) {
  if (dow === 0) return { normal: [], p50: [], p100: [[0,1440]] };
  if (dow === 6) return { normal: [], p50: [[300,720]], p100: [[0,300],[720,1440]] };
  return { normal: [[420,960]], p50: [[300,420],[960,1320]], p100: [[0,300],[1320,1440]] };
}

/*
  OFFSHORE — REGRA TEMPORÁRIA (aguardando confirmação)
  Enquanto as regras de sábado/domingo não são confirmadas,
  todas as horas trabalhadas caem em "Normal", independente
  do dia da semana. Isso garante que:
    Working 07:00-19:00 = 12h
    Meal 1h             = -1h
    Total               = 11h em Normal
*/
function getOffshoreBuckets(dow) {
  // Todas as horas do dia caem em Normal
  return { normal: [[0,1440]], p100: [] };
}

function intersectMinutes(intervals, a, b) {
  if (a >= b) return 0;
  let total = 0;
  for (const [s,e] of intervals) {
    const x = Math.max(a,s), y = Math.min(b,e);
    if (y > x) total += (y-x);
  }
  return total;
}

function distributePeriod(buckets, fromMin, toMin) {
  if (fromMin == null || toMin == null) return { normal:0, p50:0, p100:0 };
  let periods = (toMin > fromMin) ? [[fromMin, toMin]] : [[fromMin, 1440],[0, toMin]];
  let normal=0, p50=0, p100=0;
  for (const [a,b] of periods) {
    normal += intersectMinutes(buckets.normal||[], a, b);
    p50    += intersectMinutes(buckets.p50||[],    a, b);
    p100   += intersectMinutes(buckets.p100||[],   a, b);
  }
  return { normal: normal/60, p50: p50/60, p100: p100/60 };
}

function subtractMeal(buckets, fromMin, toMin) {
  if (fromMin == null || toMin == null) return { normal:0, p50:0, p100:0 };
  let periods = (toMin > fromMin) ? [[fromMin,toMin]] : [[fromMin,1440],[0,toMin]];
  let normal=0, p50=0, p100=0;
  for (const [a,b] of periods) {
    normal += intersectMinutes(buckets.normal||[], a, b);
    p50    += intersectMinutes(buckets.p50||[],    a, b);
    p100   += intersectMinutes(buckets.p100||[],   a, b);
  }
  return { normal: normal/60, p50: p50/60, p100: p100/60 };
}

function computeHours(dateStr, data, workType, isHolidayOverride) {
  const d = parseDate(dateStr);
  if (!d) return null;

  const isHoliday = isHolidayOverride || getHolidayName(d) !== null;
  const dow = isHoliday ? 0 : d.getDay();

  let off = { normal:0, p100:0 };
  let on  = { normal:0, p50:0, p100:0 };

  const calcOff = (workType === 'Offshore');
  const calcOn  = (workType === 'Onshore/Onboard');

  const addPeriods = [
    { f: data.workFrom, t: data.workTo },
    { f: data.travFrom, t: data.travTo },
    { f: data.waitFrom, t: data.waitTo }
  ];

  for (const p of addPeriods) {
    const f = timeToMin(p.f), t = timeToMin(p.t);
    if (f == null || t == null) continue;
    
    if (calcOn) {
      const onB = getOnshoreBuckets(dow);
      const onR = distributePeriod(onB, f, t);
      on.normal += onR.normal; on.p50 += onR.p50; on.p100 += onR.p100;
    }
    if (calcOff) {
      const offB = getOffshoreBuckets(dow);
      const offR = distributePeriod(offB, f, t);
      off.normal += offR.normal; off.p100 += offR.p100;
    }
  }

  const mf = timeToMin(data.mealFrom), mt = timeToMin(data.mealTo);
  if (mf != null && mt != null) {
    if (calcOn) {
      const onB = getOnshoreBuckets(dow);
      const onMeal = subtractMeal(onB, mf, mt);
      on.normal -= onMeal.normal; on.p50 -= onMeal.p50; on.p100 -= onMeal.p100;
    }
    if (calcOff) {
      const offB = getOffshoreBuckets(dow);
      const offMeal = subtractMeal(offB, mf, mt);
      off.normal -= offMeal.normal; off.p100 -= offMeal.p100;
    }
  }

  const fix = v => { v = Math.round(v*10)/10; return v < 0.05 ? 0 : v; };
  return {
    offNormal: fix(calcOff ? off.normal : 0),
    off100:    fix(calcOff ? off.p100 : 0),
    onNormal:  fix(calcOn  ? on.normal : 0),
    on50:      fix(calcOn  ? on.p50 : 0),
    on100:     fix(calcOn  ? on.p100 : 0),
    isHoliday: isHoliday
  };
}

/* =========================================================
   PREVIEW EM TEMPO REAL
   ========================================================= */
function updatePreview() {
  const data = {
    workFrom: document.getElementById('workFrom').value,
    workTo:   document.getElementById('workTo').value,
    mealFrom: document.getElementById('mealFrom').value,
    mealTo:   document.getElementById('mealTo').value,
    travFrom: document.getElementById('travFrom').value,
    travTo:   document.getElementById('travTo').value,
    waitFrom: document.getElementById('waitFrom').value,
    waitTo:   document.getElementById('waitTo').value
  };
  const dateStr = document.getElementById('inDate').value;
  const workType = document.getElementById('workType').value;
  const override = document.getElementById('holidayOverride').checked;
  
  const r = computeHours(dateStr, data, workType, override);
  if (!r) {
    ['prevOffNormal','prevOff100','prevOnNormal','prevOn50','prevOn100']
      .forEach(id => document.getElementById(id).textContent = '0.0');
    return;
  }
  document.getElementById('prevOffNormal').textContent = r.offNormal.toFixed(1);
  document.getElementById('prevOff100').textContent    = r.off100.toFixed(1);
  document.getElementById('prevOnNormal').textContent  = r.onNormal.toFixed(1);
  document.getElementById('prevOn50').textContent      = r.on50.toFixed(1);
  document.getElementById('prevOn100').textContent     = r.on100.toFixed(1);
}

['workFrom','workTo','mealFrom','mealTo','travFrom','travTo','waitFrom','waitTo','workType']
  .forEach(id => document.getElementById(id).addEventListener('change', updatePreview));
document.getElementById('holidayOverride').addEventListener('change', updatePreview);

/* =========================================================
   GERENCIAMENTO DE ENTRADAS
   ========================================================= */
let entries = [];
let editingId = null;

function collectFormData() {
  return {
    date:     document.getElementById('inDate').value,
    workType: document.getElementById('workType').value,
    workFrom: document.getElementById('workFrom').value,
    workTo:   document.getElementById('workTo').value,
    mealFrom: document.getElementById('mealFrom').value,
    mealTo:   document.getElementById('mealTo').value,
    travFrom: document.getElementById('travFrom').value,
    travTo:   document.getElementById('travTo').value,
    waitFrom: document.getElementById('waitFrom').value,
    waitTo:   document.getElementById('waitTo').value,
    remark:   document.getElementById('inRemark').value,
    holidayOverride: document.getElementById('holidayOverride').checked
  };
}

function clearForm() {
  ['inDate','workFrom','workTo','mealFrom','mealTo','travFrom','travTo','waitFrom','waitTo','inRemark']
    .forEach(id => document.getElementById(id).value = '');
  document.getElementById('workType').value = 'Onshore/Onboard';
  document.getElementById('holidayOverride').checked = false;
  document.getElementById('inDay').textContent = '--';
  document.getElementById('holidayInfo').classList.remove('active');
  updatePreview();
  editingId = null;
}

function addEntry() {
  const data = collectFormData();
  if (!data.date || !parseDate(data.date)) {
    alert('Informe uma data válida (dd/mm/aaaa).'); return;
  }
  
  const hasAnyTime = (data.workFrom && data.workTo) || 
                     (data.mealFrom && data.mealTo) || 
                     (data.travFrom && data.travTo) || 
                     (data.waitFrom && data.waitTo);
                     
  if (!hasAnyTime) {
    alert('Preencha ao menos um período de tempo (From e To).'); return;
  }

  const hours = computeHours(data.date, data, data.workType, data.holidayOverride);
  const day = DAY_NAMES[parseDate(data.date).getDay()];
  const entry = { ...data, hours, day, id: editingId || Date.now() };

  if (editingId) {
    const idx = entries.findIndex(e => e.id === editingId);
    entries[idx] = entry;
  } else {
    entries.push(entry);
  }
  clearForm();
  renderTable();
  saveToStorage();
}

function editEntry(id) {
  const e = entries.find(x => x.id === id);
  if (!e) return;
  document.getElementById('inDate').value = e.date;
  document.getElementById('workType').value = e.workType;
  document.getElementById('inDay').textContent = e.day;
  document.getElementById('workFrom').value = e.workFrom || '';
  document.getElementById('workTo').value   = e.workTo   || '';
  document.getElementById('mealFrom').value = e.mealFrom || '';
  document.getElementById('mealTo').value   = e.mealTo   || '';
  document.getElementById('travFrom').value = e.travFrom || '';
  document.getElementById('travTo').value   = e.travTo   || '';
  document.getElementById('waitFrom').value = e.waitFrom || '';
  document.getElementById('waitTo').value   = e.waitTo   || '';
  document.getElementById('inRemark').value = e.remark   || '';
  document.getElementById('holidayOverride').checked = !!e.holidayOverride;
  
  document.getElementById('inDate').dispatchEvent(new Event('input'));
  editingId = id;
  updatePreview();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function deleteEntry(id) {
  if (!confirm('Deseja realmente excluir este registro?')) return;
  entries = entries.filter(e => e.id !== id);
  renderTable();
  saveToStorage();
}

function renderTable() {
  const tbody = document.getElementById('entriesBody');
  if (entries.length === 0) {
    tbody.innerHTML = '<tr><td colspan="18" class="empty-msg">Nenhum registro incluído ainda.</td></tr>';
    return;
  }
  let html = '';
  let tot = { offNormal:0, off100:0, onNormal:0, on50:0, on100:0 };
  for (const e of entries) {
    const holMark = e.hours.isHoliday ? ' 🎉' : '';
    html += `<tr>
      <td>${e.date}${holMark}</td><td>${e.day}</td><td>${e.workType}</td>
      <td>${e.workFrom||'-'}</td><td>${e.workTo||'-'}</td>
      <td>${e.mealFrom||'-'}</td><td>${e.mealTo||'-'}</td>
      <td>${e.travFrom||'-'}</td><td>${e.travTo||'-'}</td>
      <td>${e.waitFrom||'-'}</td><td>${e.waitTo||'-'}</td>
      <td>${e.hours.offNormal.toFixed(1)}</td>
      <td>${e.hours.off100.toFixed(1)}</td>
      <td>${e.hours.onNormal.toFixed(1)}</td>
      <td>${e.hours.on50.toFixed(1)}</td>
      <td>${e.hours.on100.toFixed(1)}</td>
      <td style="text-align:left;font-size:0.85em;">${e.remark||''}</td>
      <td>
        <button class="btn-edit" onclick="editEntry(${e.id})">✏️</button>
        <button class="btn-delete" onclick="deleteEntry(${e.id})">🗑️</button>
      </td>
    </tr>`;
    tot.offNormal += e.hours.offNormal;
    tot.off100    += e.hours.off100;
    tot.onNormal  += e.hours.onNormal;
    tot.on50      += e.hours.on50;
    tot.on100     += e.hours.on100;
  }
  html += `<tr class="totals-row">
    <td colspan="11" style="text-align:right;">TOTAIS →</td>
    <td>${tot.offNormal.toFixed(1)}</td>
    <td>${tot.off100.toFixed(1)}</td>
    <td>${tot.onNormal.toFixed(1)}</td>
    <td>${tot.on50.toFixed(1)}</td>
    <td>${tot.on100.toFixed(1)}</td>
    <td colspan="3"></td>
  </tr>`;
  tbody.innerHTML = html;
}

/* =========================================================
   CONFIGURAÇÃO DA LOGO FIXA
   ========================================================= */
const COMPANY_LOGO_BASE64 = "";
const COMPANY_LOGO_PATH = "logo.png";

/* =========================================================
   FINALIZAR E EXPORTAR EXCEL
   ========================================================= */
function finishReport() {
  if (entries.length === 0) {
    alert('Inclua ao menos um registro antes de finalizar.'); return;
  }
  document.getElementById('btnExport').style.display = 'inline-block';
  exportExcel();
}

async function loadFixedLogoBase64() {
  if (COMPANY_LOGO_BASE64 && COMPANY_LOGO_BASE64.trim() !== "") {
    const logo = COMPANY_LOGO_BASE64.trim();
    if (logo.startsWith("data:image")) return logo;
    return `data:image/png;base64,${logo}`;
  }

  try {
    const response = await fetch(COMPANY_LOGO_PATH);
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.warn("Logo não encontrada. Exportando sem logo.", error);
    return null;
  }
}

function getExcelImageExtension(base64) {
  if (!base64) return "png";
  if (base64.startsWith("data:image/jpeg")) return "jpeg";
  if (base64.startsWith("data:image/jpg")) return "jpeg";
  if (base64.startsWith("data:image/png")) return "png";
  return "png";
}

function applyCellStyle(cell, style = {}) {
  if (style.font) cell.font = style.font;
  if (style.fill) cell.fill = style.fill;
  if (style.alignment) cell.alignment = style.alignment;
  if (style.border) cell.border = style.border;
  if (style.numFmt) cell.numFmt = style.numFmt;
}

function mergeAndSet(ws, rowNum, startCol, endCol, value, style = {}) {
  if (endCol > startCol) {
    ws.mergeCells(rowNum, startCol, rowNum, endCol);
  }
  const row = ws.getRow(rowNum);
  for (let c = startCol; c <= endCol; c++) {
    applyCellStyle(row.getCell(c), style);
  }
  const cell = row.getCell(startCol);
  cell.value = value;
  applyCellStyle(cell, style);
  return cell;
}

async function exportExcel() {
  const workbook = new ExcelJS.Workbook();

  const ws = workbook.addWorksheet("Timesheet", {
    pageSetup: {
      orientation: "landscape",
      paperSize: 9,
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      horizontalCentered: true,
      margins: {
        left: 0.35, right: 0.35,
        top: 0.45, bottom: 0.45,
        header: 0.2, footer: 0.2
      }
    }
  });

  ws.columns = [
    { width: 15 }, { width: 7 }, { width: 16 },
    { width: 8 }, { width: 8 }, { width: 8 }, { width: 8 },
    { width: 8 }, { width: 8 }, { width: 8 }, { width: 8 },
    { width: 10 }, { width: 8 },
    { width: 10 }, { width: 8 }, { width: 8 },
    { width: 38 }
  ];

  const COLORS = {
    blue: "FF1E3A8A",
    blueLight: "FFEAF0FB",
    white: "FFFFFFFF",
    grayBorder: "FFCBD5E1",
    text: "FF333333",
    green: "FF059669",
    red: "FFDC2626",
    yellow: "FFFEF3C7"
  };

  const thinBorder = {
    top: { style: "thin", color: { argb: COLORS.grayBorder } },
    left: { style: "thin", color: { argb: COLORS.grayBorder } },
    bottom: { style: "thin", color: { argb: COLORS.grayBorder } },
    right: { style: "thin", color: { argb: COLORS.grayBorder } }
  };

  const labelStyle = {
    font: { bold: true, size: 10, color: { argb: COLORS.blue } },
    fill: { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.blueLight } },
    alignment: { horizontal: "left", vertical: "middle", wrapText: true },
    border: thinBorder
  };

  const valueStyle = {
    font: { bold: false, size: 10, color: { argb: COLORS.text } },
    fill: { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.white } },
    alignment: { horizontal: "left", vertical: "middle", wrapText: true },
    border: thinBorder
  };

  for (let r = 1; r <= 5; r++) {
    ws.getRow(r).height = r === 1 ? 32 : 28;
  }

  ws.mergeCells("A1:C5");
  for (let r = 1; r <= 5; r++) {
    for (let c = 1; c <= 3; c++) {
      const cell = ws.getRow(r).getCell(c);
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.white } };
      cell.border = thinBorder;
    }
  }

  mergeAndSet(ws, 1, 4, 17, "TIMESHEET REPORT", {
    font: { bold: true, size: 16, color: { argb: COLORS.white } },
    fill: { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.blue } },
    alignment: { horizontal: "center", vertical: "middle" },
    border: thinBorder
  });

  function addHeaderInfo(rowNum, leftLabel, leftValue, rightLabel, rightValue) {
    mergeAndSet(ws, rowNum, 4, 5, `${leftLabel}:`, labelStyle);
    mergeAndSet(ws, rowNum, 6, 8, leftValue || "", valueStyle);
    mergeAndSet(ws, rowNum, 9, 10, `${rightLabel}:`, labelStyle);
    mergeAndSet(ws, rowNum, 11, 17, rightValue || "", valueStyle);
  }

  addHeaderInfo(2, "Timesheet Number", document.getElementById("tsNumber").value,
                    "OS", document.getElementById("os").value);
  addHeaderInfo(3, "Customer", document.getElementById("customer").value,
                    "Installation", document.getElementById("installation").value);
  addHeaderInfo(4, "Location", document.getElementById("location").value,
                    "Name", document.getElementById("name").value);
  addHeaderInfo(5, "Embark", document.getElementById("embark").value,
                    "Disembark", document.getElementById("disembark").value);

  const logoBase64 = await loadFixedLogoBase64();
  if (logoBase64) {
    const imageId = workbook.addImage({
      base64: logoBase64,
      extension: getExcelImageExtension(logoBase64)
    });
    ws.addImage(imageId, {
      tl: { col: 0.25, row: 0.35 },
      ext: { width: 190, height: 70 }
    });
  }

  ws.getRow(6).height = 10;

  const h1 = ws.addRow([
    "Date","Day","Type",
    "Working","","Meal","","Travelling","","Waiting","",
    "Offshore","","Onshore / Onboard","","",
    "Remark"
  ]);
  const h2 = ws.addRow([
    "","","",
    "From","To","From","To","From","To","From","To",
    "Normal","100%","Normal","50%","100%",""
  ]);

  h1.height = 25;
  h2.height = 23;

  [h1, h2].forEach(row => {
    for (let c = 1; c <= 17; c++) {
      applyCellStyle(row.getCell(c), {
        font: { bold: true, color: { argb: COLORS.white } },
        fill: { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.blue } },
        alignment: { horizontal: "center", vertical: "middle", wrapText: true },
        border: thinBorder
      });
    }
  });

  for (let c = 12; c <= 13; c++) {
    h1.getCell(c).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.green } };
    h2.getCell(c).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.green } };
  }
  for (let c = 14; c <= 16; c++) {
    h1.getCell(c).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.red } };
    h2.getCell(c).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.red } };
  }

  ws.mergeCells(h1.number, 4, h1.number, 5);
  ws.mergeCells(h1.number, 6, h1.number, 7);
  ws.mergeCells(h1.number, 8, h1.number, 9);
  ws.mergeCells(h1.number, 10, h1.number, 11);
  ws.mergeCells(h1.number, 12, h1.number, 13);
  ws.mergeCells(h1.number, 14, h1.number, 16);
  ws.mergeCells(h1.number, 1, h2.number, 1);
  ws.mergeCells(h1.number, 2, h2.number, 2);
  ws.mergeCells(h1.number, 3, h2.number, 3);
  ws.mergeCells(h1.number, 17, h2.number, 17);

  const tot = { offNormal:0, off100:0, onNormal:0, on50:0, on100:0 };

  for (const e of entries) {
    const dateCell = e.hours.isHoliday ? `${e.date} (Feriado)` : e.date;
    const r = ws.addRow([
      dateCell, e.day, e.workType,
      e.workFrom || "", e.workTo || "",
      e.mealFrom || "", e.mealTo || "",
      e.travFrom || "", e.travTo || "",
      e.waitFrom || "", e.waitTo || "",
      e.hours.offNormal, e.hours.off100,
      e.hours.onNormal, e.hours.on50, e.hours.on100,
      e.remark || ""
    ]);
    r.height = 30;

    for (let c = 1; c <= 17; c++) {
      applyCellStyle(r.getCell(c), {
        font: { size: 9, color: { argb: COLORS.text } },
        alignment: { horizontal: "center", vertical: "middle", wrapText: true },
        border: thinBorder
      });
    }

    for (let c = 4; c <= 11; c++) {
      r.getCell(c).numFmt = "@";
    }
    for (let c = 12; c <= 16; c++) {
      r.getCell(c).numFmt = "0.0";
    }

    r.getCell(17).alignment = { horizontal: "left", vertical: "middle", wrapText: true };

    if (e.hours.isHoliday) {
      r.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } };
    }

    tot.offNormal += e.hours.offNormal;
    tot.off100    += e.hours.off100;
    tot.onNormal  += e.hours.onNormal;
    tot.on50      += e.hours.on50;
    tot.on100     += e.hours.on100;
  }

  const totalRow = ws.addRow(["","","","","","","","","","","","","","","","",""]);
  totalRow.height = 26;

  mergeAndSet(ws, totalRow.number, 1, 11, "TOTAIS", {
    font: { bold: true, size: 11, color: { argb: COLORS.blue } },
    fill: { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } },
    alignment: { horizontal: "right", vertical: "middle" },
    border: thinBorder
  });

  totalRow.getCell(12).value = Number(tot.offNormal.toFixed(1));
  totalRow.getCell(13).value = Number(tot.off100.toFixed(1));
  totalRow.getCell(14).value = Number(tot.onNormal.toFixed(1));
  totalRow.getCell(15).value = Number(tot.on50.toFixed(1));
  totalRow.getCell(16).value = Number(tot.on100.toFixed(1));
  totalRow.getCell(17).value = "";

  for (let c = 12; c <= 17; c++) {
    applyCellStyle(totalRow.getCell(c), {
      font: { bold: true, size: 10, color: { argb: COLORS.blue } },
      fill: { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.yellow } },
      alignment: { horizontal: "center", vertical: "middle" },
      border: thinBorder,
      numFmt: c <= 16 ? "0.0" : undefined
    });
  }

  ws.addRow([]).height = 12;

  function addObservationBlock(title) {
    const titleRow = ws.addRow([title]);
    titleRow.height = 24;
    mergeAndSet(ws, titleRow.number, 1, 17, title, {
      font: { bold: true, size: 11, color: { argb: COLORS.blue } },
      fill: { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.blueLight } },
      alignment: { horizontal: "left", vertical: "middle" },
      border: thinBorder
    });

    const answerRow = ws.addRow([""]);
    answerRow.height = 45;
    mergeAndSet(ws, answerRow.number, 1, 17, "", {
      font: { size: 10, color: { argb: COLORS.text } },
      fill: { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.white } },
      alignment: { horizontal: "left", vertical: "top", wrapText: true },
      border: thinBorder
    });
  }

  addObservationBlock("Scope of work summary:");
  addObservationBlock("Service during day off:");
  addObservationBlock("Days worked beyond the 14-day offshore limit:");

  ws.addRow([]).height = 22;

  const signatureRanges = [
    { start: 2,  end: 4,  label: "Customer" },
    { start: 7,  end: 10, label: "Service Engineer" },
    { start: 13, end: 16, label: "Service Manager" }
  ];

  const signatureLineRow = ws.addRow([""]);
  signatureLineRow.height = 40;

  signatureRanges.forEach(item => {
    mergeAndSet(ws, signatureLineRow.number, item.start, item.end, "", {
      border: {
        bottom: { style: "thin", color: { argb: "FF000000" } }
      }
    });
  });

  const signatureTextRow = ws.addRow([""]);
  signatureTextRow.height = 22;

  signatureRanges.forEach(item => {
    mergeAndSet(ws, signatureTextRow.number, item.start, item.end, item.label, {
      font: { bold: true, size: 10, color: { argb: COLORS.text } },
      alignment: { horizontal: "center", vertical: "top" }
    });
  });

  ws.pageSetup.printArea = `A1:Q${ws.rowCount}`;
  ws.views = [{ state: "normal", showGridLines: false }];

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const tsNum = document.getElementById("tsNumber").value || "Timesheet";
  const safeFileName = tsNum.replace(/[\\/:*?"<>|]/g, "_").replace(/\s+/g, "_");
  a.href = url;
  a.download = `${safeFileName}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}