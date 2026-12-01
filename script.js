/* =========================================================
   CONFIGURAÇÃO DE FERIADOS
   =========================================================
   Aqui você define os feriados. Já estão inclusos:
   - Nacionais (fixos e móveis)
   - Estaduais do Rio de Janeiro
   - Municipais da cidade do Rio de Janeiro (capital)

   Se você estiver em outra cidade do estado (Niterói,
   Petrópolis, etc.), basta comentar/remover os municipais
   da capital e adicionar os da sua cidade abaixo.
   ========================================================= */

// Feriados fixos (mês, dia, nome)
const FIXED_HOLIDAYS = [
  // === NACIONAIS ===
  { m: 1,  d: 1,  name: 'Confraternização Universal' },
  { m: 4,  d: 21, name: 'Tiradentes' },
  { m: 5,  d: 1,  name: 'Dia do Trabalho' },
  { m: 9,  d: 7,  name: 'Independência do Brasil' },
  { m: 10, d: 12, name: 'Nossa Senhora Aparecida' },
  { m: 11, d: 2,  name: 'Finados' },
  { m: 11, d: 15, name: 'Proclamação da República' },
  { m: 12, d: 25, name: 'Natal' },

  // === ESTADUAIS RJ ===
  { m: 4,  d: 23, name: 'São Jorge (Estadual RJ)' },
  { m: 11, d: 20, name: 'Consciência Negra (Estadual RJ)' },

  // === MUNICIPAIS - CIDADE DO RIO DE JANEIRO ===
  { m: 1,  d: 20, name: 'São Sebastião (Municipal RJ Capital)' },

  // === ADICIONE AQUI feriados de outras cidades, se necessário ===
  // Exemplo para Niterói:
  // { m: 11, d: 22, name: 'N. S. da Conceição (Municipal Niterói)' },
];

// Feriados móveis (baseados na Páscoa) - em dias de deslocamento
const MOVING_HOLIDAYS = [
  { offset: -48, name: 'Carnaval (Segunda)' },
  { offset: -47, name: 'Carnaval (Terça)' },
  { offset: -2,  name: 'Sexta-feira Santa' },
  { offset: 60,  name: 'Corpus Christi' },
];

/* =========================================================
   ALGORITMO DA PÁSCOA (Meeus/Jones/Butcher)
   Retorna um objeto Date com a data do Domingo de Páscoa.
   ========================================================= */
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
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3 = março, 4 = abril
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

/* Monta o conjunto de feriados de um ano (chave: "YYYY-MM-DD") */
function getHolidaysOfYear(year) {
  const holidays = new Map(); // chave -> nome

  // Fixos
  for (const h of FIXED_HOLIDAYS) {
    const key = `${year}-${String(h.m).padStart(2,'0')}-${String(h.d).padStart(2,'0')}`;
    holidays.set(key, h.name);
  }

  // Móveis (baseados na Páscoa)
  const easter = computeEaster(year);
  for (const h of MOVING_HOLIDAYS) {
    const d = new Date(easter);
    d.setDate(easter.getDate() + h.offset);
    const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    holidays.set(key, h.name);
  }

  return holidays;
}

// Cache de feriados por ano (evita recalcular)
const holidaysCache = {};
function getHolidays(year) {
  if (!holidaysCache[year]) holidaysCache[year] = getHolidaysOfYear(year);
  return holidaysCache[year];
}

// Verifica se uma data é feriado. Retorna o nome ou null.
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

/* =========================================================
   ATUALIZAÇÃO DO CAMPO "DAY" + INDICADOR DE FERIADO
   ========================================================= */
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
   LÓGICA DE CÁLCULO DAS HORAS
   =========================================================
   Regra: se for feriado (ou override manual), tratar como
   domingo (100% 24h para ambos Onshore e Offshore).
   ========================================================= */
function getOnshoreBuckets(dow) {
  if (dow === 0) return { normal: [], p50: [], p100: [[0,1440]] };
  if (dow === 6) return { normal: [], p50: [[300,720]], p100: [[0,300],[720,1440]] };
  return {
    normal: [[420,960]],
    p50: [[300,420],[960,1320]],
    p100: [[0,300],[1320,1440]]
  };
}

function getOffshoreBuckets(dow) {
  if (dow === 0) return { normal: [], p100: [[0,1440]] };
  if (dow === 6) return { normal: [], p100: [[0,300],[720,1440]] };
  return {
    normal: [[420,960]],
    p100: [[0,300],[1320,1440]]
  };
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

function computeHours(dateStr, data, isHolidayOverride) {
  const d = parseDate(dateStr);
  if (!d) return null;

  // Se for feriado OU override manual, trata como domingo
  const isHoliday = isHolidayOverride || getHolidayName(d) !== null;
  const dow = isHoliday ? 0 : d.getDay();

  const onB = getOnshoreBuckets(dow);
  const offB = getOffshoreBuckets(dow);

  let off = { normal:0, p100:0 };
  let on  = { normal:0, p50:0, p100:0 };

  const addPeriods = [
    { f: data.workFrom, t: data.workTo },
    { f: data.travFrom, t: data.travTo },
    { f: data.waitFrom, t: data.waitTo }
  ];
  for (const p of addPeriods) {
    const f = timeToMin(p.f), t = timeToMin(p.t);
    if (f == null || t == null) continue;
    const onR = distributePeriod(onB, f, t);
    const offR = distributePeriod(offB, f, t);
    on.normal += onR.normal; on.p50 += onR.p50; on.p100 += onR.p100;
    off.normal += offR.normal; off.p100 += offR.p100;
  }

  const mf = timeToMin(data.mealFrom), mt = timeToMin(data.mealTo);
  if (mf != null && mt != null) {
    const onMeal = subtractMeal(onB, mf, mt);
    const offMeal = subtractMeal(offB, mf, mt);
    on.normal  -= onMeal.normal;  on.p50  -= onMeal.p50;  on.p100 -= onMeal.p100;
    off.normal -= offMeal.normal; off.p100 -= offMeal.p100;
  }

  const fix = v => { v = Math.round(v*10)/10; return v < 0.05 ? 0 : v; };
  return {
    offNormal: fix(off.normal),
    off100:    fix(off.p100),
    onNormal:  fix(on.normal),
    on50:      fix(on.p50),
    on100:     fix(on.p100),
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
  const override = document.getElementById('holidayOverride').checked;
  const r = computeHours(dateStr, data, override);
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
['workFrom','workTo','mealFrom','mealTo','travFrom','travTo','waitFrom','waitTo']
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
  const hasAnyTime = data.workFrom || data.mealFrom || data.travFrom || data.waitFrom;
  if (!hasAnyTime) {
    alert('Preencha ao menos um período de tempo.'); return;
  }
  const hours = computeHours(data.date, data, data.holidayOverride);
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
}

function editEntry(id) {
  const e = entries.find(x => x.id === id);
  if (!e) return;
  document.getElementById('inDate').value = e.date;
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
  // Re-dispara o evento para atualizar o indicador de feriado
  document.getElementById('inDate').dispatchEvent(new Event('input'));
  editingId = id;
  updatePreview();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function deleteEntry(id) {
  if (!confirm('Deseja realmente excluir este registro?')) return;
  entries = entries.filter(e => e.id !== id);
  renderTable();
}

function renderTable() {
  const tbody = document.getElementById('entriesBody');
  if (entries.length === 0) {
    tbody.innerHTML = '<tr><td colspan="17" class="empty-msg">Nenhum registro incluído ainda.</td></tr>';
    return;
  }
  let html = '';
  let tot = { offNormal:0, off100:0, onNormal:0, on50:0, on100:0 };
  for (const e of entries) {
    const holMark = e.hours.isHoliday ? ' 🎉' : '';
    html += `<tr>
      <td>${e.date}${holMark}</td><td>${e.day}</td>
      <td>${e.workFrom||''}</td><td>${e.workTo||''}</td>
      <td>${e.mealFrom||''}</td><td>${e.mealTo||''}</td>
      <td>${e.travFrom||''}</td><td>${e.travTo||''}</td>
      <td>${e.waitFrom||''}</td><td>${e.waitTo||''}</td>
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
    <td colspan="10" style="text-align:right;">TOTAIS →</td>
    <td>${tot.offNormal.toFixed(1)}</td>
    <td>${tot.off100.toFixed(1)}</td>
    <td>${tot.onNormal.toFixed(1)}</td>
    <td>${tot.on50.toFixed(1)}</td>
    <td>${tot.on100.toFixed(1)}</td>
    <td colspan="2"></td>
  </tr>`;
  tbody.innerHTML = html;
}

/* =========================================================
   FINALIZAR E EXPORTAR EXCEL (PAISAGEM)
   ========================================================= */
function finishReport() {
  if (entries.length === 0) {
    alert('Inclua ao menos um registro antes de finalizar.'); return;
  }
  document.getElementById('btnExport').style.display = 'inline-block';
  alert('Relatório finalizado! Clique em "Exportar Excel" para gerar o arquivo.');
  exportExcel();
}

async function exportExcel() {
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('Timesheet', {
    pageSetup: {
      orientation: 'landscape',
      paperSize: 9,
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: { left:0.3, right:0.3, top:0.5, bottom:0.5, header:0.3, footer:0.3 }
    }
  });

  const headerInfo = [
    ['Timesheet Number:', document.getElementById('tsNumber').value,
     'OS:',              document.getElementById('os').value],
    ['Customer:',        document.getElementById('customer').value,
     'Installation:',    document.getElementById('installation').value],
    ['Location:',        document.getElementById('location').value,
     'Name:',            document.getElementById('name').value],
    ['Embark:',          document.getElementById('embark').value,
     'Disembark:',       document.getElementById('disembark').value]
  ];
  headerInfo.forEach(row => ws.addRow(row));
  ws.addRow([]);

  const titleRow = ws.addRow(['TIMESHEET - REGISTRO DE ATIVIDADES']);
  ws.mergeCells(titleRow.number, 1, titleRow.number, 17);
  titleRow.getCell(1).font = { bold:true, size:14, color:{argb:'FF1E3A8A'} };
  titleRow.getCell(1).alignment = { horizontal:'center' };
  ws.addRow([]);

  const h1 = ws.addRow([
    'Date','Day','Working','','Meal','','Travelling','','Waiting','',
    'Offshore','','Onshore / Onboard','','','Remark',''
  ]);
  const h2 = ws.addRow([
    '','','From','To','From','To','From','To','From','To',
    'Normal','100%','Normal','50%','100%','',''
  ]);

  [h1, h2].forEach(r => {
    r.eachCell(c => {
      c.font = { bold:true, color:{argb:'FFFFFFFF'} };
      c.fill = { type:'pattern', pattern:'solid', fgColor:{argb:'FF1E3A8A'} };
      c.alignment = { horizontal:'center', vertical:'middle', wrapText:true };
      c.border = { top:{style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} };
    });
  });

  for (let c=11; c<=12; c++) {
    h1.getCell(c).fill = { type:'pattern', pattern:'solid', fgColor:{argb:'FF059669'} };
    h2.getCell(c).fill = { type:'pattern', pattern:'solid', fgColor:{argb:'FF059669'} };
  }
  for (let c=13; c<=15; c++) {
    h1.getCell(c).fill = { type:'pattern', pattern:'solid', fgColor:{argb:'FFDC2626'} };
    h2.getCell(c).fill = { type:'pattern', pattern:'solid', fgColor:{argb:'FFDC2626'} };
  }

  ws.mergeCells(h1.number, 3, h1.number, 4);
  ws.mergeCells(h1.number, 5, h1.number, 6);
  ws.mergeCells(h1.number, 7, h1.number, 8);
  ws.mergeCells(h1.number, 9, h1.number, 10);
  ws.mergeCells(h1.number, 11, h1.number, 12);
  ws.mergeCells(h1.number, 13, h1.number, 15);
  ws.mergeCells(h1.number, 17, h2.number, 17);
  ws.mergeCells(h1.number, 1, h2.number, 1);
  ws.mergeCells(h1.number, 2, h2.number, 2);

  let tot = { offNormal:0, off100:0, onNormal:0, on50:0, on100:0 };
  for (const e of entries) {
    const dateCell = e.hours.isHoliday ? `${e.date} 🎉` : e.date;
    const r = ws.addRow([
      dateCell, e.day,
      e.workFrom||'', e.workTo||'',
      e.mealFrom||'', e.mealTo||'',
      e.travFrom||'', e.travTo||'',
      e.waitFrom||'', e.waitTo||'',
      e.hours.offNormal, e.hours.off100,
      e.hours.onNormal,  e.hours.on50, e.hours.on100,
      e.remark||'', ''
    ]);
    r.eachCell(c => {
      c.border = { top:{style:'thin'}, left:{style:'thin'}, bottom:{style:'thin'}, right:{style:'thin'} };
      c.alignment = { horizontal:'center', vertical:'middle' };
    });
    r.getCell(16).alignment = { horizontal:'left', vertical:'middle', wrapText:true };
    // Destaca visualmente linhas de feriado
    if (e.hours.isHoliday) {
      r.getCell(1).fill = { type:'pattern', pattern:'solid', fgColor:{argb:'FFFEF3C7'} };
    }
    tot.offNormal += e.hours.offNormal;
    tot.off100    += e.hours.off100;
    tot.onNormal  += e.hours.onNormal;
    tot.on50      += e.hours.on50;
    tot.on100     += e.hours.on100;
  }

  const tr = ws.addRow(['','','','','','','','','','','','','','','','','']);
  ws.mergeCells(tr.number, 1, tr.number, 10);
  tr.getCell(1).value = 'TOTAIS →';
  tr.getCell(1).font = { bold:true };
  tr.getCell(1).alignment = { horizontal:'right', vertical:'middle' };
  tr.getCell(11).value = tot.offNormal;
  tr.getCell(12).value = tot.off100;
  tr.getCell(13).value = tot.onNormal;
  tr.getCell(14).value = tot.on50;
  tr.getCell(15).value = tot.on100;
  tr.eachCell(c => {
    c.border = { top:{style:'medium'}, left:{style:'thin'}, bottom:{style:'medium'}, right:{style:'thin'} };
    c.fill = { type:'pattern', pattern:'solid', fgColor:{argb:'FFFEF3C7'} };
    c.font = { bold:true, color:{argb:'FF1E3A8A'} };
    c.alignment = { horizontal:'center', vertical:'middle' };
  });
  tr.getCell(1).alignment = { horizontal:'right', vertical:'middle' };

  ws.columns = [
    {width:13},{width:6},
    {width:7},{width:7},{width:7},{width:7},
    {width:8},{width:8},{width:7},{width:7},
    {width:9},{width:7},{width:9},{width:7},{width:7},
    {width:30},{width:2}
  ];

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const tsNum = document.getElementById('tsNumber').value || 'Timesheet';
  a.href = url;
  a.download = `${tsNum.replace(/\s+/g,'_')}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}