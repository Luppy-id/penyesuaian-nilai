import test from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import {
  createDemoTemplateBuffer,
  exportKatrolWorkbook,
  getExportFileName,
  parseExcelBuffer,
} from './excel';
import { computeKatrol, DEFAULT_PARAMS } from './katrol';

test('parseExcelBuffer mendeteksi header dinamis dan mempertahankan angka nol di depan NISN', async () => {
  const demoBuf = await createDemoTemplateBuffer();
  const parsed = await parseExcelBuffer(
    demoBuf,
    'Rekap Penilaian Per Siswa - PAS 1 2026 BTQ 8.xlsx',
    false
  );

  assert.equal(parsed.headerMap.headerEndRow, 4);
  assert.equal(parsed.headerMap.namaCol, 2);
  assert.equal(parsed.headerMap.nisnCol, 3);
  assert.equal(parsed.headerMap.asliCol, 5);
  assert.equal(parsed.headerMap.penyesuaianCol, 6);
  assert.equal(parsed.headerMap.statusCol, 7);
  assert.equal(parsed.students.length, 24);
  assert.equal(parsed.students[0].nisn, '0123145841');
  assert.equal(parsed.students[0].nisn.startsWith('0'), true);
});

test('exportKatrolWorkbook mempertahankan merge, style, NISN, hanya mengisi kolom F & G, dan membuat Sheet 2', async () => {
  const demoBuf = await createDemoTemplateBuffer();
  const parsed = await parseExcelBuffer(
    demoBuf,
    'Rekap Penilaian Per Siswa - PAS 1 2026 BTQ 8.xlsx',
    false
  );

  const params = {
    ...DEFAULT_PARAMS,
    kkm: 70,
    nilaiMinimal: 55,
    nilaiMaksimal: 95,
  };
  const targetStudent = parsed.students[2]; // Bagas Adi Nugroho (58)
  const overrides = {
    [targetStudent.id]: {
      studentId: targetStudent.id,
      nilaiOverride: 72,
      alasan: 'Menyelesaikan tugas tambahan',
      updatedAt: '2026-12-08T12:00:00Z',
    },
  };

  const result = computeKatrol(parsed.students, params, overrides);
  const exportedBuf = await exportKatrolWorkbook(parsed, params, result);

  // Re-open exported workbook to inspect Sheet 1 & Sheet 2
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(exportedBuf);

  assert.equal(wb.worksheets.length, 2);
  const sheet1 = wb.worksheets[0];
  const sheet2 = wb.getWorksheet('Catatan Penyesuaian');
  assert.ok(sheet2, 'Sheet 2 "Catatan Penyesuaian" harus ada');

  // Verify title merge & header merges preserved
  assert.equal(sheet1.getCell('A1').value, 'Rekap Penilaian Per Siswa - PAS 1 2026 BTQ 8');
  assert.equal(sheet1.getCell('A1').isMerged, true);
  assert.equal(sheet1.getCell('E3').isMerged, true);

  // Verify NISN untouched with leading zero
  assert.equal(sheet1.getCell('C5').value, '0123145841');

  // Verify column widths & header fill preserved
  assert.equal(sheet1.getColumn(2).width, 28);
  assert.ok(sheet1.getCell('A3').fill, 'Fill header asli harus tetap ada');

  // Verify Col F and G populated accurately
  const rowBagas = sheet1.getRow(targetStudent.rowIndex);
  assert.equal(rowBagas.getCell(6).value, 72);
  assert.equal(rowBagas.getCell(7).value, 'Tuntas');

  // Verify zero-score student (Joko Susanto) gets 0 & "Tidak ada nilai"
  const joko = result.students.find((s) => s.nilaiAsli === 0)!;
  assert.equal(sheet1.getRow(joko.rowIndex).getCell(6).value, 0);
  assert.equal(sheet1.getRow(joko.rowIndex).getCell(7).value, 'Tidak ada nilai');

  // Verify filename format
  assert.equal(
    getExportFileName('Rekap Penilaian Per Siswa - PAS 1 2026 BTQ 8.xlsx'),
    'Rekap Penilaian Per Siswa - PAS 1 2026 BTQ 8_KATROL.xlsx'
  );
});

test('parseExcelBuffer menolak file non-.xlsx dan file tanpa header yang sesuai', async () => {
  const emptyBuf = new ArrayBuffer(8);
  await assert.rejects(
    () => parseExcelBuffer(emptyBuf, 'nilai.csv', false),
    /\.xlsx/i
  );

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Sheet1');
  ws.addRow(['Kolom A', 'Kolom B']);
  ws.addRow(['Data 1', 'Data 2']);
  const raw = await wb.xlsx.writeBuffer();
  const buf = (raw as unknown as Uint8Array).buffer.slice(
    (raw as unknown as Uint8Array).byteOffset,
    (raw as unknown as Uint8Array).byteOffset + (raw as unknown as Uint8Array).byteLength
  ) as ArrayBuffer;

  await assert.rejects(
    () => parseExcelBuffer(buf, 'salah.xlsx', false),
    /Nama Siswa/i
  );
});
