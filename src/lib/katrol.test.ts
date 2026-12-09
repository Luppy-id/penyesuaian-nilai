import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeKatrol,
  DEFAULT_PARAMS,
  validateManualOverride,
  validateParams,
} from './katrol';
import type { KatrolMethod, KatrolParams, StudentRecord } from './types';

function makeStudents(): StudentRecord[] {
  const scores: Array<{ kelas: string; nilai: number | null; nama?: string }> = [
    { kelas: 'VIII-A', nilai: 0, nama: 'Absen Nol' },
    { kelas: 'VIII-A', nilai: null, nama: 'Kosong Tidak Hadir' },
    { kelas: 'VIII-A', nilai: 22 },
    { kelas: 'VIII-A', nilai: 26 },
    { kelas: 'VIII-A', nilai: 38 },
    { kelas: 'VIII-B', nilai: 45 },
    { kelas: 'VIII-B', nilai: 45 }, // identical score test
    { kelas: 'VIII-B', nilai: 55 },
    { kelas: 'VIII-B', nilai: 62 },
    { kelas: 'VIII-C', nilai: 68 },
    { kelas: 'VIII-C', nilai: 68 }, // identical score test
    { kelas: 'VIII-C', nilai: 70 },
    { kelas: 'VIII-C', nilai: 75 },
    { kelas: 'VIII-D', nilai: 82 },
    { kelas: 'VIII-D', nilai: 88 },
    { kelas: 'VIII-D', nilai: 90 },
    { kelas: 'VIII-D', nilai: 94 },
    { kelas: 'VIII-D', nilai: 98 }, // above M when M=95
  ];

  return scores.map((item, idx) => ({
    id: `s-${idx + 1}`,
    rowIndex: idx + 5,
    no: idx + 1,
    nama: item.nama ?? `Siswa ${idx + 1}`,
    nisn: `01231458${String(idx + 1).padStart(2, '0')}`,
    kelas: item.kelas,
    nilaiAsli: item.nilai,
  }));
}

const METHODS: KatrolMethod[] = [
  'proporsional',
  'tambah_tetap',
  'akar_kuadrat',
  'skala_linear',
  'target_rata_rata',
];

const PARAM_COMBOS: Array<Partial<KatrolParams>> = [
  { kkm: 70, nilaiMinimal: 0, nilaiMaksimal: 100, batasKenaikanAktif: true, batasKenaikanMaksimal: 15, batasAtasTanpaKatrol: 90 },
  { kkm: 75, nilaiMinimal: 55, nilaiMaksimal: 95, batasKenaikanAktif: true, batasKenaikanMaksimal: 15, batasAtasTanpaKatrol: 90 },
  { kkm: 70, nilaiMinimal: 60, nilaiMaksimal: 92, batasKenaikanAktif: false, batasKenaikanMaksimal: 10, batasAtasTanpaKatrol: 92 },
  { kkm: 80, nilaiMinimal: 50, nilaiMaksimal: 100, batasKenaikanAktif: true, batasKenaikanMaksimal: 12, batasAtasTanpaKatrol: 88 },
  { kkm: 65, nilaiMinimal: 40, nilaiMaksimal: 90, batasKenaikanAktif: true, batasKenaikanMaksimal: 20, batasAtasTanpaKatrol: 90 },
];

test('validasi parameter menolak kombinasi tidak valid (0 <= Min < KKM <= Maks <= 100)', () => {
  assert.equal(validateParams({ ...DEFAULT_PARAMS, nilaiMinimal: 70, kkm: 70 }).valid, false);
  assert.equal(validateParams({ ...DEFAULT_PARAMS, nilaiMinimal: 75, kkm: 70 }).valid, false);
  assert.equal(validateParams({ ...DEFAULT_PARAMS, kkm: 96, nilaiMaksimal: 95 }).valid, false);
  assert.equal(validateParams({ ...DEFAULT_PARAMS, nilaiMaksimal: 105 }).valid, false);
  assert.equal(validateParams({ ...DEFAULT_PARAMS, nilaiMinimal: -1 }).valid, false);

  // Valid boundary: Min < KKM == Maks <= 100
  assert.equal(
    validateParams({ ...DEFAULT_PARAMS, nilaiMinimal: 60, kkm: 80, nilaiMaksimal: 80 }).valid,
    true
  );
});

test('semua 5 metode dan kombinasi KKM/Min/Maks memenuhi 5 prinsip keadilan utama', () => {
  const students = makeStudents();

  for (const metode of METHODS) {
    for (const combo of PARAM_COMBOS) {
      const params: KatrolParams = {
        ...DEFAULT_PARAMS,
        ...combo,
        metode,
        cakupan: 'angkatan',
      };

      const res = computeKatrol(students, params);
      assert.equal(res.valid, true, `Params should be valid for ${metode}`);

      const participating = res.students.filter((s) => s.isParticipating);
      const nonParticipating = res.students.filter((s) => !s.isParticipating);

      // (e) Siswa bernilai 0 atau kosong tidak ikut dikatrol
      assert.equal(nonParticipating.length, 2);
      for (const s of nonParticipating) {
        assert.equal(s.statusAkhir, 'Tidak ada nilai');
        assert.equal(s.selisih, null);
        if (s.nilaiAsli === 0) {
          assert.equal(s.nilaiPenyesuaian, 0);
        } else {
          assert.equal(s.nilaiPenyesuaian, null);
        }
      }

      // (a) Tidak ada nilai turun & (c) Tidak ada nilai di atas Nilai Maksimal kecuali nilai asli > M
      for (const s of participating) {
        const orig = s.nilaiAsli!;
        const adj = s.nilaiPenyesuaian!;
        assert.equal(Number.isInteger(adj), true, 'Hasil harus bilangan bulat');
        assert.ok(
          adj >= orig,
          `Nilai turun pada ${metode}: ${orig} -> ${adj}`
        );

        if (orig > params.nilaiMaksimal) {
          assert.equal(adj, orig, 'Nilai asli > Nilai Maksimal harus dipertahankan');
          assert.equal(s.isAboveMaxOriginal, true, 'Harus diberi penanda isAboveMaxOriginal');
        } else {
          assert.ok(
            adj <= params.nilaiMaksimal,
            `Nilai melebihi Maksimal (${params.nilaiMaksimal}) pada ${metode}: ${orig} -> ${adj}`
          );
        }

        if (params.nilaiMinimal > 0) {
          assert.ok(
            adj >= params.nilaiMinimal,
            `Nilai di bawah Nilai Minimal (${params.nilaiMinimal}) pada ${metode}: ${orig} -> ${adj}`
          );
        }
      }

      // (b) Urutan peringkat tidak terbalik (monoton tidak turun)
      // (d) Nilai asli sama menghasilkan nilai penyesuaian sama
      const sorted = [...participating].sort((a, b) => a.nilaiAsli! - b.nilaiAsli!);
      for (let i = 1; i < sorted.length; i++) {
        const prev = sorted[i - 1];
        const curr = sorted[i];
        assert.ok(
          curr.nilaiPenyesuaian! >= prev.nilaiPenyesuaian!,
          `Urutan terbalik pada ${metode} (Min=${params.nilaiMinimal}, Maks=${params.nilaiMaksimal}): ${prev.nilaiAsli}->${prev.nilaiPenyesuaian} vs ${curr.nilaiAsli}->${curr.nilaiPenyesuaian}`
        );
        if (curr.nilaiAsli === prev.nilaiAsli) {
          assert.equal(
            curr.nilaiPenyesuaian,
            prev.nilaiPenyesuaian,
            `Nilai asli sama (${curr.nilaiAsli}) menghasilkan hasil beda pada ${metode}`
          );
        }
      }
    }
  }
});

test('prioritas Nilai Minimal atas Batas Kenaikan Maksimal memunculkan peringatan konflik kuning', () => {
  const students = makeStudents();
  const res = computeKatrol(students, {
    ...DEFAULT_PARAMS,
    kkm: 70,
    nilaiMinimal: 55,
    nilaiMaksimal: 100,
    batasKenaikanAktif: true,
    batasKenaikanMaksimal: 15,
    metode: 'proporsional',
  });

  // Siswa dengan nilai asli 22, 26, 38 -> naik ke 55 (selisih 33, 29, 17 > 15)
  const s22 = res.students.find((s) => s.nilaiAsli === 22)!;
  const s26 = res.students.find((s) => s.nilaiAsli === 26)!;
  assert.equal(s22.nilaiPenyesuaian, 55);
  assert.equal(s26.nilaiPenyesuaian, 55);
  assert.equal(s22.exceededCapDueToMin, true);
  assert.equal(s26.exceededCapDueToMin, true);
  assert.equal(res.conflictCount, 3);
  assert.ok(res.warnings.some((w) => w.type === 'min_cap_conflict'));
});

test('Target Rata-rata mencapai target bila mungkin dan memberi alasan bila tidak mungkin', () => {
  const students = makeStudents();

  // Reachable target
  const resReachable = computeKatrol(students, {
    ...DEFAULT_PARAMS,
    metode: 'target_rata_rata',
    targetRataRata: 72,
    batasKenaikanAktif: false,
    batasAtasTanpaKatrol: 100,
  });
  assert.equal(resReachable.groupMeta[0].targetReachable, true);
  assert.ok(
    Math.abs((resReachable.overallStats.rataRataSesudah ?? 0) - 72) <= 0.6,
    `Rata-rata ${resReachable.overallStats.rataRataSesudah} harus mendekati 72`
  );

  // Unreachable high target (capped by batas kenaikan + nilai maksimal)
  const resTooHigh = computeKatrol(students, {
    ...DEFAULT_PARAMS,
    metode: 'target_rata_rata',
    targetRataRata: 98,
    nilaiMaksimal: 95,
    batasKenaikanAktif: true,
    batasKenaikanMaksimal: 10,
  });
  assert.equal(resTooHigh.groupMeta[0].targetReachable, false);
  assert.ok(resTooHigh.warnings.some((w) => w.type === 'target_unreachable'));
  assert.ok((resTooHigh.groupMeta[0].targetUnreachableReason ?? '').length > 10);
});

test('Override manual divalidasi ketat dan memperbarui status serta statistik', () => {
  const students = makeStudents();
  const base = computeKatrol(students, DEFAULT_PARAMS);
  const targetStudent = base.students.find((s) => s.nilaiAsli === 62)!;

  // Invalid: below original
  assert.equal(
    validateManualOverride(targetStudent, 60, 'Alasan cukup panjang', DEFAULT_PARAMS).valid,
    false
  );
  // Invalid: empty reason
  assert.equal(
    validateManualOverride(targetStudent, 75, '  ', DEFAULT_PARAMS).valid,
    false
  );
  // Invalid: above Nilai Maksimal
  assert.equal(
    validateManualOverride(targetStudent, 96, 'Remedial tuntas', {
      ...DEFAULT_PARAMS,
      nilaiMaksimal: 95,
    }).valid,
    false
  );
  // Valid override
  assert.equal(
    validateManualOverride(targetStudent, 75, 'Tugas remedial selesai', DEFAULT_PARAMS).valid,
    true
  );

  const withOverride = computeKatrol(students, DEFAULT_PARAMS, {
    [targetStudent.id]: {
      studentId: targetStudent.id,
      nilaiOverride: 75,
      alasan: 'Tugas remedial selesai',
      updatedAt: '2026-12-08T10:00:00Z',
    },
  });
  const updated = withOverride.students.find((s) => s.id === targetStudent.id)!;
  assert.equal(updated.nilaiPenyesuaian, 75);
  assert.equal(updated.isOverride, true);
  assert.equal(updated.statusAkhir, 'Tuntas');
});
