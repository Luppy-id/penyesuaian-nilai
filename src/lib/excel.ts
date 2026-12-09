import ExcelJS from 'exceljs';
import { formatNumId, KATROL_METHODS } from './katrol';
import type {
  HeaderMap,
  KatrolComputationResult,
  KatrolParams,
  ParsedWorkbookData,
  StudentRecord,
} from './types';

function toArrayBuffer(data: ArrayBuffer | ArrayBufferView): ArrayBuffer {
  if (data instanceof ArrayBuffer) return data;
  return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
}

function getCellRawText(cell: ExcelJS.Cell): string {
  const val = cell.value;
  if (val === null || val === undefined) return '';
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'number' || typeof val === 'boolean') return String(val).trim();
  if (val instanceof Date) return val.toISOString();
  if (typeof val === 'object') {
    if ('richText' in val && Array.isArray(val.richText)) {
      return val.richText.map((part) => part.text ?? '').join('').trim();
    }
    if ('result' in val && val.result !== undefined && val.result !== null) {
      return String(val.result).trim();
    }
    if ('text' in val && typeof val.text === 'string') {
      return val.text.trim();
    }
  }
  return '';
}

/**
 * Extracts NISN strictly as a string, preserving leading zeros (e.g. "0123145841").
 */
export function extractNisnString(cell: ExcelJS.Cell): string {
  const val = cell.value;
  if (val === null || val === undefined) return '';
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'object' && 'richText' in val && Array.isArray(val.richText)) {
    return val.richText.map((part) => part.text ?? '').join('').trim();
  }
  if (typeof val === 'object' && 'result' in val && val.result !== undefined && val.result !== null) {
    if (typeof val.result === 'string') return val.result.trim();
  }
  if (typeof val === 'number') {
    const numFmt = typeof cell.numFmt === 'string' ? cell.numFmt : '';
    const zeroPadMatch = numFmt.match(/^0+$/);
    if (zeroPadMatch) {
      return String(Math.trunc(val)).padStart(zeroPadMatch[0].length, '0');
    }
    try {
      const formatted = cell.text?.trim();
      if (formatted && /^\d+$/.test(formatted)) {
        return formatted;
      }
    } catch {
      // Fallback to raw integer string
    }
    return String(Math.trunc(val));
  }
  return getCellRawText(cell);
}

function extractScoreNumber(cell: ExcelJS.Cell): { value: number | null; invalidText?: string } {
  const val = cell.value;
  if (val === null || val === undefined) return { value: null };

  if (typeof val === 'number') {
    if (Number.isNaN(val) || !Number.isFinite(val)) return { value: null };
    return { value: val };
  }

  let text = '';
  if (typeof val === 'string') {
    text = val.trim();
  } else if (typeof val === 'object' && 'result' in val) {
    if (typeof val.result === 'number' && Number.isFinite(val.result)) {
      return { value: val.result };
    }
    if (typeof val.result === 'string') {
      text = val.result.trim();
    }
  } else {
    text = getCellRawText(cell);
  }

  if (text === '' || text === '-' || text === '—') {
    return { value: null };
  }

  const normalized = text.replace(',', '.');
  const parsed = Number(normalized);
  if (!Number.isNaN(parsed) && Number.isFinite(parsed)) {
    return { value: parsed };
  }

  return { value: null, invalidText: text };
}

function normalizeHeader(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
}

/**
 * Dynamically detects header columns by scanning rows 1..25 without hardcoding row indices.
 */
export function detectHeaderMap(worksheet: ExcelJS.Worksheet): HeaderMap {
  const maxScanRow = Math.min(worksheet.rowCount || 25, 25);
  const maxScanCol = Math.min(Math.max(worksheet.columnCount || 15, 15), 30);

  let noCol: number | null = null;
  let namaCol: number | null = null;
  let nisnCol: number | null = null;
  let kelasCol: number | null = null;
  let asliCol: number | null = null;
  let penyesuaianCol: number | null = null;
  let statusCol: number | null = null;
  let headerStartRow: number | null = null;
  let headerEndRow = 0;

  for (let r = 1; r <= maxScanRow; r++) {
    const row = worksheet.getRow(r);
    let foundNamaInRow = false;
    let foundAsliInRow = false;

    for (let c = 1; c <= maxScanCol; c++) {
      const cell = row.getCell(c);
      // Skip non-master merged cells to avoid duplicate column hits
      if (cell.isMerged && cell.master && cell.master.address !== cell.address) {
        continue;
      }
      const txt = normalizeHeader(getCellRawText(cell));
      if (!txt) continue;

      if (txt === 'nama siswa' || txt === 'nama lengkap' || (txt === 'nama' && namaCol === null)) {
        namaCol = c;
        foundNamaInRow = true;
        if (headerStartRow === null) headerStartRow = r;
        headerEndRow = Math.max(headerEndRow, r);
      }
    }

    if (foundNamaInRow && headerStartRow !== null) {
      // Scan this row and the next 2 rows (for 2-row merged headers like E3:F3 "Nilai" -> E4 "Asli", F4 "Penyesuaian")
      const windowEnd = Math.min(headerStartRow + 2, maxScanRow);
      for (let hr = headerStartRow; hr <= windowEnd; hr++) {
        const hRow = worksheet.getRow(hr);
        for (let c = 1; c <= maxScanCol; c++) {
          const cell = hRow.getCell(c);
          if (cell.isMerged && cell.master && cell.master.address !== cell.address) {
            // Track vertical merge extent for headerEndRow
            const masterRowNum = Number(cell.master.row);
            if (masterRowNum >= headerStartRow && masterRowNum <= windowEnd) {
              headerEndRow = Math.max(headerEndRow, hr);
            }
            continue;
          }
          const txt = normalizeHeader(getCellRawText(cell));
          if (!txt) continue;

          if ((txt === 'no' || txt === 'no.') && noCol === null) {
            noCol = c;
            headerEndRow = Math.max(headerEndRow, hr);
          } else if (txt.includes('nisn') && nisnCol === null) {
            nisnCol = c;
            headerEndRow = Math.max(headerEndRow, hr);
          } else if (txt === 'kelas' && kelasCol === null) {
            kelasCol = c;
            headerEndRow = Math.max(headerEndRow, hr);
          } else if (
            (txt === 'asli' || txt === 'nilai asli' || txt === 'skor asli') &&
            asliCol === null
          ) {
            asliCol = c;
            foundAsliInRow = true;
            headerEndRow = Math.max(headerEndRow, hr);
          } else if (
            (txt === 'penyesuaian' ||
              txt === 'nilai penyesuaian' ||
              txt === 'nilai katrol' ||
              txt === 'katrol' ||
              txt === 'nilai akhir') &&
            penyesuaianCol === null
          ) {
            penyesuaianCol = c;
            headerEndRow = Math.max(headerEndRow, hr);
          } else if ((txt === 'status' || txt === 'keterangan') && statusCol === null) {
            statusCol = c;
            headerEndRow = Math.max(headerEndRow, hr);
          }
        }
      }
      if (foundAsliInRow || asliCol !== null) {
        break;
      }
    }
  }

  if (namaCol === null) {
    throw new Error(
      'Header tabel tidak ditemukan. Pastikan file Excel memiliki kolom "Nama Siswa".'
    );
  }

  if (asliCol === null) {
    throw new Error(
      'Kolom Nilai Asli tidak ditemukan. Pastikan header memiliki kolom "Asli" atau "Nilai Asli".'
    );
  }

  return {
    headerEndRow,
    noCol,
    namaCol,
    nisnCol,
    kelasCol,
    asliCol,
    penyesuaianCol,
    statusCol,
  };
}

export async function parseExcelBuffer(
  buffer: ArrayBuffer,
  fileName: string,
  isDemoData = false
): Promise<ParsedWorkbookData> {
  if (!isDemoData && !fileName.toLowerCase().endsWith('.xlsx')) {
    throw new Error(
      'Format file tidak didukung. Harap unggah file Microsoft Excel berekstensi .xlsx.'
    );
  }

  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(buffer);
  } catch {
    throw new Error(
      'File .xlsx tidak dapat dibaca atau rusak. Pastikan file adalah dokumen Excel (.xlsx) yang valid dan tidak terkunci kata sandi.'
    );
  }

  const worksheet = workbook.worksheets[0];
  if (!worksheet) {
    throw new Error('File Excel tidak memiliki lembar kerja (worksheet).');
  }

  const headerMap = detectHeaderMap(worksheet);
  const titleText = getCellRawText(worksheet.getRow(1).getCell(1)) || fileName.replace(/\.xlsx$/i, '');

  const students: StudentRecord[] = [];
  const fileWarnings: string[] = [];
  let blankOrZeroCount = 0;
  const outOfRangeNames: string[] = [];
  const invalidScoreCells: string[] = [];
  const nameCounter = new Map<string, number>();

  const totalRows = worksheet.rowCount;
  for (let r = headerMap.headerEndRow + 1; r <= totalRows; r++) {
    const row = worksheet.getRow(r);
    const nama = getCellRawText(row.getCell(headerMap.namaCol));

    // Ignore empty rows (or footer summary rows without student name)
    if (!nama) continue;

    const lowerNama = nama.toLowerCase();
    if (
      lowerNama === 'rata-rata' ||
      lowerNama === 'jumlah' ||
      lowerNama === 'total' ||
      lowerNama.startsWith('rata-rata ')
    ) {
      continue;
    }

    const noText = headerMap.noCol ? getCellRawText(row.getCell(headerMap.noCol)) : '';
    const parsedNo = /^\d+$/.test(noText) ? Number(noText) : noText || students.length + 1;

    const nisn = headerMap.nisnCol ? extractNisnString(row.getCell(headerMap.nisnCol)) : '';
    const kelas = headerMap.kelasCol
      ? getCellRawText(row.getCell(headerMap.kelasCol)) || 'Tanpa Kelas'
      : 'Semua Kelas';

    const scoreExtract = extractScoreNumber(row.getCell(headerMap.asliCol));
    if (scoreExtract.invalidText) {
      invalidScoreCells.push(`${nama} ("${scoreExtract.invalidText}")`);
    }

    const nilaiAsli = scoreExtract.value;
    if (nilaiAsli === null || nilaiAsli === 0) {
      blankOrZeroCount++;
    } else if (nilaiAsli < 0 || nilaiAsli > 100) {
      outOfRangeNames.push(`${nama} (${nilaiAsli})`);
    }

    const normName = nama.toLowerCase().replace(/\s+/g, ' ');
    nameCounter.set(normName, (nameCounter.get(normName) ?? 0) + 1);

    students.push({
      id: `row-${r}`,
      rowIndex: r,
      no: parsedNo,
      nama,
      nisn,
      kelas,
      nilaiAsli,
    });
  }

  if (students.length === 0) {
    throw new Error(
      'Header ditemukan, tetapi tidak ada baris data siswa yang terbaca di bawah header.'
    );
  }

  if (headerMap.penyesuaianCol === null || headerMap.statusCol === null) {
    fileWarnings.push(
      'Kolom "Penyesuaian" atau "Status" tidak terdeteksi di template. Saat ekspor, hasil akan ditulis di sebelah kolom Nilai Asli.'
    );
  }

  if (blankOrZeroCount > 0) {
    fileWarnings.push(
      `${blankOrZeroCount} siswa memiliki nilai asli kosong atau 0 (tidak dikatrol dan ditandai "Tidak ada nilai").`
    );
  }

  if (outOfRangeNames.length > 0) {
    fileWarnings.push(
      `Ditemukan ${outOfRangeNames.length} nilai di luar rentang 0–100: ${outOfRangeNames.slice(0, 4).join(', ')}${outOfRangeNames.length > 4 ? ', ...' : ''}.`
    );
  }

  if (invalidScoreCells.length > 0) {
    fileWarnings.push(
      `${invalidScoreCells.length} sel Nilai Asli berisi teks non-angka dan diperlakukan sebagai kosong: ${invalidScoreCells.slice(0, 3).join(', ')}.`
    );
  }

  const duplicateNames = Array.from(nameCounter.entries())
    .filter(([, count]) => count > 1)
    .map(([name]) => name);
  if (duplicateNames.length > 0) {
    fileWarnings.push(
      `Terdeteksi ${duplicateNames.length} nama siswa ganda (periksa NISN untuk memastikan bukan entri duplikat).`
    );
  }

  const classes = Array.from(new Set(students.map((s) => s.kelas)));

  return {
    fileName,
    sheetName: worksheet.name,
    titleText,
    headerMap,
    students,
    classes,
    fileWarnings,
    originalBuffer: buffer.slice(0),
    isDemoData,
  };
}

export function getExportFileName(originalFileName: string): string {
  const clean = originalFileName.replace(/\.xlsx$/i, '').trim() || 'Rekap_Nilai';
  return `${clean}_KATROL.xlsx`;
}

/**
 * Reloads the original workbook buffer and ONLY writes Col F (Penyesuaian) & Col G (Status)
 * on Sheet 1 (preserving all merges, widths, borders, fonts, colors), then adds
 * Sheet 2 "Catatan Penyesuaian" as a transparency audit document.
 */
export async function exportKatrolWorkbook(
  parsed: ParsedWorkbookData,
  params: KatrolParams,
  result: KatrolComputationResult
): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(parsed.originalBuffer.slice(0));

  const sheet1 = workbook.worksheets[0];
  if (!sheet1) {
    throw new Error('Sheet pertama tidak ditemukan pada workbook asli.');
  }

  const penyesuaianCol = parsed.headerMap.penyesuaianCol ?? parsed.headerMap.asliCol + 1;
  const statusCol = parsed.headerMap.statusCol ?? penyesuaianCol + 1;

  // ONLY fill Nilai Penyesuaian & Status on Sheet 1 — do not touch any other cells or styles
  for (const student of result.students) {
    const row = sheet1.getRow(student.rowIndex);
    const adjCell = row.getCell(penyesuaianCol);
    const statusCell = row.getCell(statusCol);

    if (student.isParticipating && student.nilaiPenyesuaian !== null) {
      adjCell.value = student.nilaiPenyesuaian;
    } else if (student.nilaiAsli === 0) {
      adjCell.value = 0;
    } else {
      adjCell.value = null;
    }

    statusCell.value = student.statusAkhir;
  }

  // Remove existing "Catatan Penyesuaian" if re-exporting
  const existingNote = workbook.getWorksheet('Catatan Penyesuaian');
  if (existingNote) {
    workbook.removeWorksheet(existingNote.id);
  }

  // Sheet 2: Transparency & Audit Report
  const sheet2 = workbook.addWorksheet('Catatan Penyesuaian');
  sheet2.columns = [
    { width: 28 },
    { width: 22 },
    { width: 16 },
    { width: 16 },
    { width: 16 },
    { width: 16 },
    { width: 18 },
    { width: 32 },
  ];

  const headerFill: ExcelJS.Fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0F766E' },
  };
  const subHeaderFill: ExcelJS.Fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFF1F5F9' },
  };
  const thinBorder: Partial<ExcelJS.Borders> = {
    top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  };

  const exportDateStr = new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'full',
    timeStyle: 'short',
  }).format(new Date());

  const methodMeta = KATROL_METHODS.find((m) => m.id === params.metode);

  sheet2.mergeCells('A1:H1');
  const titleCell = sheet2.getCell('A1');
  titleCell.value = 'CATATAN TRANSPARANSI PENYESUAIAN NILAI';
  titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = headerFill;
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  sheet2.getRow(1).height = 28;

  sheet2.addRow([]);

  const addSectionHeading = (label: string) => {
    const r = sheet2.addRow([label]);
    sheet2.mergeCells(r.number, 1, r.number, 8);
    const c = r.getCell(1);
    c.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF0F172A' } };
    c.fill = subHeaderFill;
    c.alignment = { vertical: 'middle', indent: 1 };
    r.height = 22;
  };

  addSectionHeading('1. Informasi Umum & Parameter Penyesuaian');

  const methodParamDetail = (() => {
    if (params.metode === 'proporsional') return `Faktor k = ${formatNumId(params.faktorK, 2)}`;
    if (params.metode === 'tambah_tetap') return `Tambahan poin X = +${params.poinTetap}`;
    if (params.metode === 'akar_kuadrat') return `n' = √(n × ${params.nilaiMaksimal})`;
    if (params.metode === 'skala_linear')
      return `Pemetaan linear ke [${params.nilaiMinimal > 0 ? params.nilaiMinimal : 'Min Asli'}, ${params.nilaiMaksimal}]`;
    const kSummary = result.groupMeta
      .map((g) =>
        g.resolvedK !== undefined
          ? `${g.groupName}: k = ${formatNumId(g.resolvedK, 4)} (rata-rata ${formatNumId(g.targetAchievedAvg ?? null)})`
          : g.groupName
      )
      .join('; ');
    return `Target rata-rata = ${formatNumId(params.targetRataRata, 1)} (${kSummary})`;
  })();

  const paramRows: Array<[string, string]> = [
    ['Tanggal & Waktu Ekspor', exportDateStr],
    ['File Sumber', parsed.fileName],
    ['Judul Dokumen', parsed.titleText],
    ['Cakupan Penyesuaian', params.cakupan === 'angkatan' ? 'Satu angkatan sekaligus' : 'Per kelas'],
    ['Metode Katrol', `${methodMeta?.nama ?? params.metode} (${methodMeta?.rumus ?? ''})`],
    ['Detail Parameter Metode', methodParamDetail],
    ['KKM / Batas Tuntas', String(params.kkm)],
    ['Nilai Maksimal (Batas Atas)', String(params.nilaiMaksimal)],
    [
      'Nilai Minimal (Batas Bawah)',
      params.nilaiMinimal > 0 ? String(params.nilaiMinimal) : 'Nonaktif (0)',
    ],
    [
      'Batas Kenaikan Maksimal',
      params.batasKenaikanAktif ? `+${params.batasKenaikanMaksimal} poin` : 'Nonaktif',
    ],
    ['Batas Atas Tanpa Katrol', `>= ${params.batasAtasTanpaKatrol} tidak dinaikkan`],
  ];

  for (const [label, value] of paramRows) {
    const r = sheet2.addRow([label, value]);
    sheet2.mergeCells(r.number, 2, r.number, 8);
    r.getCell(1).font = { bold: true, size: 10 };
    r.getCell(2).font = { size: 10 };
    for (let col = 1; col <= 8; col++) {
      r.getCell(col).border = thinBorder;
    }
  }

  sheet2.addRow([]);
  addSectionHeading('2. Ringkasan Statistik Sebelum vs Sesudah');

  const statsHeaders = [
    'Kelompok',
    'Peserta / Tidak Ada Nilai',
    'Rata-rata (Sblm → Ssdh)',
    'Median (Sblm → Ssdh)',
    'Simp. Baku (Sblm → Ssdh)',
    'Min–Max (Sblm → Ssdh)',
    'Tuntas (Sblm → Ssdh)',
    'Naik / Rata2 Naik / Maks / Baru Tuntas',
  ];
  const shRow = sheet2.addRow(statsHeaders);
  shRow.font = { bold: true, size: 10 };
  shRow.eachCell((cell) => {
    cell.fill = subHeaderFill;
    cell.border = thinBorder;
    cell.alignment = { vertical: 'middle', wrapText: true };
  });
  shRow.height = 26;

  const allStats = [result.overallStats, ...result.classStats];
  for (const st of allStats) {
    const r = sheet2.addRow([
      st.groupName,
      `${st.jumlahPeserta} peserta (${st.jumlahTidakAdaNilai} tdk ada nilai)`,
      `${formatNumId(st.rataRataSebelum)} → ${formatNumId(st.rataRataSesudah)}`,
      `${formatNumId(st.medianSebelum, 1)} → ${formatNumId(st.medianSesudah, 1)}`,
      `${formatNumId(st.simpanganBakuSebelum)} → ${formatNumId(st.simpanganBakuSesudah)}`,
      `${st.minSebelum ?? '—'}–${st.maxSebelum ?? '—'} → ${st.minSesudah ?? '—'}–${st.maxSesudah ?? '—'}`,
      `${st.tuntasSebelum} (${formatNumId(st.persenTuntasSebelum, 1)}%) → ${st.tuntasSesudah} (${formatNumId(st.persenTuntasSesudah, 1)}%)`,
      `${st.jumlahSiswaNaik} naik · +${formatNumId(st.rataRataKenaikan)} · maks +${st.kenaikanTerbesar} · ${st.baruTuntas} baru tuntas`,
    ]);
    r.font = { size: 10, bold: st.groupName === 'Seluruh Angkatan' };
    r.eachCell((cell) => {
      cell.border = thinBorder;
      cell.alignment = { vertical: 'middle', wrapText: true };
    });
  }

  if (result.warnings.length > 0) {
    sheet2.addRow([]);
    addSectionHeading('3. Catatan & Peringatan Algoritma');
    for (const w of result.warnings) {
      const r = sheet2.addRow([w.title, w.message]);
      sheet2.mergeCells(r.number, 2, r.number, 8);
      r.getCell(1).font = { bold: true, size: 10, color: { argb: 'FF92400E' } };
      r.getCell(2).font = { size: 10 };
      r.getCell(2).alignment = { wrapText: true };
      for (let col = 1; col <= 8; col++) {
        r.getCell(col).border = thinBorder;
      }
    }
  }

  sheet2.addRow([]);
  const overrideSectionNum = result.warnings.length > 0 ? 4 : 3;
  addSectionHeading(`${overrideSectionNum}. Daftar Override Manual`);

  const overriddenStudents = result.students.filter((s) => s.isOverride);
  if (overriddenStudents.length === 0) {
    const r = sheet2.addRow(['Tidak ada override manual. Seluruh nilai menggunakan perhitungan otomatis yang seragam.']);
    sheet2.mergeCells(r.number, 1, r.number, 8);
    r.getCell(1).font = { italic: true, size: 10, color: { argb: 'FF475569' } };
  } else {
    const ovHeaders = [
      'Nama Siswa',
      'NISN',
      'Kelas',
      'Nilai Asli',
      'Katrol Otomatis',
      'Nilai Override',
      'Selisih Akhir',
      'Alasan Override',
    ];
    const ovHeadRow = sheet2.addRow(ovHeaders);
    ovHeadRow.font = { bold: true, size: 10 };
    ovHeadRow.eachCell((cell) => {
      cell.fill = subHeaderFill;
      cell.border = thinBorder;
    });

    for (const s of overriddenStudents) {
      const r = sheet2.addRow([
        s.nama,
        s.nisn,
        s.kelas,
        s.nilaiAsli,
        s.nilaiKatrolOtomatis,
        s.nilaiPenyesuaian,
        s.selisih !== null ? `+${s.selisih}` : '—',
        s.overrideAlasan ?? '',
      ]);
      // Ensure NISN is stored explicitly as string with '@' text format
      const nisnCell = r.getCell(2);
      nisnCell.value = String(s.nisn);
      nisnCell.numFmt = '@';

      r.eachCell((cell) => {
        cell.border = thinBorder;
        cell.font = { size: 10 };
      });
    }
  }

  const outBuf = await workbook.xlsx.writeBuffer();
  return toArrayBuffer(outBuf as unknown as ArrayBuffer | ArrayBufferView);
}

/**
 * Generates an authentic template Excel workbook matching:
 * "Rekap Penilaian Per Siswa - PAS 1 2026 BTQ 8"
 * with merged A1:L1 title, merged 2-row headers (A3:A4..G3:G4),
 * styled borders/fonts/widths, and 24 realistic students with leading-zero NISNs.
 */
export async function createDemoTemplateBuffer(): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('Rekap Penilaian');

  // Column widths
  ws.columns = [
    { width: 6 },  // A: No
    { width: 28 }, // B: Nama Siswa
    { width: 15 }, // C: NISN
    { width: 11 }, // D: Kelas
    { width: 12 }, // E: Nilai Asli
    { width: 14 }, // F: Nilai Penyesuaian
    { width: 18 }, // G: Status
    { width: 10 }, // H..L spacer matching A1:L1 merge
    { width: 10 },
    { width: 10 },
    { width: 10 },
    { width: 10 },
  ];

  // Row 1: Title merged A1:L1
  ws.mergeCells('A1:L1');
  const titleCell = ws.getCell('A1');
  titleCell.value = 'Rekap Penilaian Per Siswa - PAS 1 2026 BTQ 8';
  titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF0F172A' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
  ws.getRow(1).height = 28;

  // Row 2: Blank spacer
  ws.getRow(2).height = 10;

  // Rows 3-4: Merged headers matching specification
  ws.mergeCells('A3:A4');
  ws.mergeCells('B3:B4');
  ws.mergeCells('C3:C4');
  ws.mergeCells('D3:D4');
  ws.mergeCells('E3:F3');
  ws.mergeCells('G3:G4');

  ws.getCell('A3').value = 'No';
  ws.getCell('B3').value = 'Nama Siswa';
  ws.getCell('C3').value = 'NISN';
  ws.getCell('D3').value = 'Kelas';
  ws.getCell('E3').value = 'Nilai';
  ws.getCell('E4').value = 'Asli';
  ws.getCell('F4').value = 'Penyesuaian';
  ws.getCell('G3').value = 'Status';

  const headerBorder: Partial<ExcelJS.Borders> = {
    top: { style: 'thin', color: { argb: 'FF334155' } },
    left: { style: 'thin', color: { argb: 'FF334155' } },
    bottom: { style: 'thin', color: { argb: 'FF334155' } },
    right: { style: 'thin', color: { argb: 'FF334155' } },
  };
  const headerFill: ExcelJS.Fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFDCFCE7' },
  };

  for (let r = 3; r <= 4; r++) {
    ws.getRow(r).height = 21;
    for (let c = 1; c <= 7; c++) {
      const cell = ws.getRow(r).getCell(c);
      cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF0F172A' } };
      cell.fill = headerFill;
      cell.border = headerBorder;
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
    }
  }

  const demoStudents: Array<{ nama: string; nisn: string; kelas: string; nilai: number | null }> = [
    { nama: 'Ahmad Fauzan Pratama', nisn: '0123145841', kelas: 'VIII-A', nilai: 86 },
    { nama: 'Aisyah Nurul Hidayah', nisn: '0123145842', kelas: 'VIII-A', nilai: 96 },
    { nama: 'Bagas Adi Nugroho', nisn: '0123145843', kelas: 'VIII-A', nilai: 58 },
    { nama: 'Citra Dewi Lestari', nisn: '0123145844', kelas: 'VIII-A', nilai: 72 },
    { nama: 'Dimas Arya Saputra', nisn: '0123145845', kelas: 'VIII-A', nilai: 22 },
    { nama: 'Eka Putri Ramadhani', nisn: '0123145846', kelas: 'VIII-A', nilai: 65 },
    { nama: 'Fajar Ramadhan', nisn: '0123145847', kelas: 'VIII-B', nilai: 68 },
    { nama: 'Gita Safitri Maharani', nisn: '0123145848', kelas: 'VIII-B', nilai: 91 },
    { nama: 'Hafiz Maulana Akbar', nisn: '0123145849', kelas: 'VIII-B', nilai: 48 },
    { nama: 'Intan Permata Sari', nisn: '0123145850', kelas: 'VIII-B', nilai: 74 },
    { nama: 'Joko Susanto', nisn: '0123145851', kelas: 'VIII-B', nilai: 0 },
    { nama: 'Kayla Azzahra Putri', nisn: '0123145852', kelas: 'VIII-B', nilai: 62 },
    { nama: 'Lutfi Hakim Wibowo', nisn: '0123145853', kelas: 'VIII-C', nilai: 55 },
    { nama: 'Mutiara Salsabila', nisn: '0123145854', kelas: 'VIII-C', nilai: 82 },
    { nama: 'Naufal Rizky Hidayat', nisn: '0123145855', kelas: 'VIII-C', nilai: 66 },
    { nama: 'Olivia Rahmawati', nisn: '0123145856', kelas: 'VIII-C', nilai: 79 },
    { nama: 'Putra Mahendra', nisn: '0123145857', kelas: 'VIII-C', nilai: 42 },
    { nama: 'Qonita Zahra Aulia', nisn: '0123145858', kelas: 'VIII-C', nilai: 88 },
    { nama: 'Rafi Kurniawan', nisn: '0123145859', kelas: 'VIII-D', nilai: 60 },
    { nama: 'Siti Aminah Khairunnisa', nisn: '0123145860', kelas: 'VIII-D', nilai: 94 },
    { nama: 'Taufik Hidayatullah', nisn: '0123145861', kelas: 'VIII-D', nilai: 52 },
    { nama: 'Umi Kalsum Nuraini', nisn: '0123145862', kelas: 'VIII-D', nilai: 68 },
    { nama: 'Vino Alfarizi', nisn: '0123145863', kelas: 'VIII-D', nilai: 34 },
    { nama: 'Zahra Nabila Husna', nisn: '0123145864', kelas: 'VIII-D', nilai: 76 },
  ];

  const dataBorder: Partial<ExcelJS.Borders> = {
    top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  };

  demoStudents.forEach((student, idx) => {
    const rowNum = 5 + idx;
    const row = ws.getRow(rowNum);
    row.height = 20;

    row.getCell(1).value = idx + 1;
    row.getCell(2).value = student.nama;
    row.getCell(3).value = student.nisn;
    row.getCell(3).numFmt = '@'; // Strict string format for leading zero
    row.getCell(4).value = student.kelas;
    row.getCell(5).value = student.nilai;
    row.getCell(6).value = null; // Initially empty
    row.getCell(7).value = 'Belum Diketahui';

    for (let c = 1; c <= 7; c++) {
      const cell = row.getCell(c);
      cell.font = { name: 'Calibri', size: 11, color: { argb: 'FF1E293B' } };
      cell.border = dataBorder;
      cell.alignment = {
        vertical: 'middle',
        horizontal: c === 2 ? 'left' : 'center',
      };
    }
  });

  const buf = await workbook.xlsx.writeBuffer();
  return toArrayBuffer(buf as unknown as ArrayBuffer | ArrayBufferView);
}
