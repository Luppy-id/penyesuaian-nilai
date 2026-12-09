import type {
  AdjustedStudent,
  GroupMeta,
  GroupStatistics,
  KatrolComputationResult,
  KatrolMethod,
  KatrolParams,
  KatrolWarning,
  ManualOverride,
  StudentRecord,
  StudentStatus,
  ValidationResult,
} from './types';

export const DEFAULT_PARAMS: KatrolParams = {
  kkm: 70,
  nilaiMaksimal: 100,
  nilaiMinimal: 0,
  batasKenaikanAktif: true,
  batasKenaikanMaksimal: 15,
  batasAtasTanpaKatrol: 90,
  metode: 'proporsional',
  cakupan: 'angkatan',
  faktorK: 0.3,
  poinTetap: 10,
  targetRataRata: 78,
};

export interface MethodMetadata {
  id: KatrolMethod;
  nama: string;
  rekomendasi?: boolean;
  rumus: string;
  penjelasan: string;
}

export const KATROL_METHODS: MethodMetadata[] = [
  {
    id: 'proporsional',
    nama: 'Proporsional',
    rekomendasi: true,
    rumus: "n' = n + k × (M − n)",
    penjelasan:
      'Siswa dengan nilai rendah naik lebih banyak, sedangkan siswa bernilai tinggi naik lebih sedikit secara proporsional menuju Nilai Maksimal (M).',
  },
  {
    id: 'tambah_tetap',
    nama: 'Tambah Poin Tetap',
    rumus: "n' = n + X",
    penjelasan:
      'Setiap siswa yang ikut ujian mendapat tambahan poin seragam (+X), tetap dibatasi oleh Nilai Maksimal dan Batas Atas Tanpa Katrol.',
  },
  {
    id: 'akar_kuadrat',
    nama: 'Akar Kuadrat',
    rumus: "n' = √(n × M)",
    penjelasan:
      'Kurva akar kuadrat yang mengangkat nilai rendah lebih kuat dibanding nilai tinggi, setara 10 × √n saat Nilai Maksimal = 100.',
  },
  {
    id: 'skala_linear',
    nama: 'Skala Linear (Min-Max)',
    rumus: "n' = Min + ((n − n_min) / (n_max − n_min)) × (M − Min)",
    penjelasan:
      'Memetakan nilai terendah ke Nilai Minimal dan nilai tertinggi ke Nilai Maksimal secara linear. Sensitif terhadap nilai ekstrem (outlier).',
  },
  {
    id: 'target_rata_rata',
    nama: 'Target Rata-rata',
    rumus: 'Cari k otomatis (Proporsional) hingga rata-rata = Target',
    penjelasan:
      'Mencari faktor k metode Proporsional secara otomatis dengan binary search agar rata-rata kelas/angkatan mendekati target sambil mematuhi seluruh aturan keadilan.',
  },
];

export function validateParams(params: KatrolParams): ValidationResult {
  const errors: string[] = [];

  const checkFinite = (val: number, label: string) => {
    if (typeof val !== 'number' || Number.isNaN(val) || !Number.isFinite(val)) {
      errors.push(`${label} harus berupa angka yang valid.`);
      return false;
    }
    return true;
  };

  const okMin = checkFinite(params.nilaiMinimal, 'Nilai Minimal');
  const okKkm = checkFinite(params.kkm, 'KKM / Batas Tuntas');
  const okMax = checkFinite(params.nilaiMaksimal, 'Nilai Maksimal');
  const okBatasAtas = checkFinite(params.batasAtasTanpaKatrol, 'Batas Atas Tanpa Katrol');

  if (okMin && params.nilaiMinimal < 0) {
    errors.push('Nilai Minimal tidak boleh kurang dari 0.');
  }
  if (okMax && params.nilaiMaksimal > 100) {
    errors.push('Nilai Maksimal tidak boleh melebihi 100.');
  }
  if (okMin && okKkm && !(params.nilaiMinimal < params.kkm)) {
    errors.push(
      `Nilai Minimal (${params.nilaiMinimal}) harus lebih kecil dari KKM (${params.kkm}).`
    );
  }
  if (okKkm && okMax && !(params.kkm <= params.nilaiMaksimal)) {
    errors.push(
      `KKM (${params.kkm}) tidak boleh lebih besar dari Nilai Maksimal (${params.nilaiMaksimal}).`
    );
  }
  if (okMin && okMax && params.nilaiMinimal > params.nilaiMaksimal) {
    errors.push(
      `Nilai Minimal (${params.nilaiMinimal}) tidak boleh melebihi Nilai Maksimal (${params.nilaiMaksimal}).`
    );
  }
  if (
    okBatasAtas &&
    (params.batasAtasTanpaKatrol < 0 || params.batasAtasTanpaKatrol > 100)
  ) {
    errors.push('Batas Atas Tanpa Katrol harus berada di antara 0 dan 100.');
  }

  if (params.batasKenaikanAktif) {
    const okCap = checkFinite(params.batasKenaikanMaksimal, 'Batas Kenaikan Maksimal');
    if (okCap && (params.batasKenaikanMaksimal < 0 || params.batasKenaikanMaksimal > 100)) {
      errors.push('Batas Kenaikan Maksimal harus berada di antara 0 dan 100.');
    }
  }

  if (params.metode === 'proporsional') {
    const okK = checkFinite(params.faktorK, 'Faktor k');
    if (okK && (params.faktorK < 0 || params.faktorK > 1)) {
      errors.push('Faktor k (Proporsional) harus berada di antara 0 dan 1.');
    }
  } else if (params.metode === 'tambah_tetap') {
    const okX = checkFinite(params.poinTetap, 'Tambahan Poin');
    if (okX && (params.poinTetap < 0 || params.poinTetap > 100)) {
      errors.push('Tambahan Poin harus berada di antara 0 dan 100.');
    }
  } else if (params.metode === 'target_rata_rata') {
    const okTarget = checkFinite(params.targetRataRata, 'Target Rata-rata');
    if (okTarget && (params.targetRataRata < 1 || params.targetRataRata > 100)) {
      errors.push('Target Rata-rata harus berada di antara 1 dan 100.');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function isStudentParticipating(nilaiAsli: number | null | undefined): nilaiAsli is number {
  return typeof nilaiAsli === 'number' && Number.isFinite(nilaiAsli) && nilaiAsli > 0;
}

export function determineStatus(nilai: number | null, kkm: number, isParticipating: boolean): StudentStatus {
  if (!isParticipating || nilai === null) {
    return 'Tidak ada nilai';
  }
  return nilai >= kkm ? 'Tuntas' : 'Belum Tuntas';
}

interface GuardedScoreOutput {
  adjusted: number;
  isAboveMaxOriginal: boolean;
  exceededCapDueToMin: boolean;
}

/**
 * Penjaga Keadilan (Fairness Guard) for a single participating student's raw score.
 * Guarantees Rules 1–6 mathematically:
 * 1. Never lowers a score (if original > M, original is preserved & flagged).
 * 2. Monotonically non-decreasing in original score when rawScore is monotonically non-decreasing.
 * 3. Katrol output never exceeds nilaiMaksimal (except already-higher original scores).
 * 4. Nilai Minimal applies to all participating students (n > 0) and takes priority over Batas Kenaikan Maksimal.
 * 5. Non-participating students (0/null) are handled before this function.
 * 6. Rounded to integer, then rules 1–5 are re-verified.
 */
export function applyFairnessGuardSingle(
  original: number,
  rawScore: number,
  params: KatrolParams
): GuardedScoreOutput {
  const {
    nilaiMaksimal: M,
    nilaiMinimal: minFloor,
    batasKenaikanAktif,
    batasKenaikanMaksimal: maxCap,
    batasAtasTanpaKatrol: noBoostThreshold,
  } = params;

  // Rule 1 exception: original already exceeds Nilai Maksimal -> preserve original, flag it
  if (original > M) {
    return {
      adjusted: Math.round(original),
      isAboveMaxOriginal: true,
      exceededCapDueToMin: false,
    };
  }

  let candidate: number;

  if (original >= noBoostThreshold) {
    // Batas Atas Tanpa Katrol: not boosted further, except Rule 4 if minFloor > original
    candidate = original;
  } else {
    candidate = rawScore;

    // Rule 4 (part A): apply Batas Kenaikan Maksimal before Nilai Minimal
    if (batasKenaikanAktif) {
      candidate = Math.min(candidate, original + maxCap);
    }

    // Rule 2 & 3: cap at Nilai Maksimal, AND do not overtake students frozen at Batas Atas Tanpa Katrol
    const effectiveCeiling = Math.min(M, noBoostThreshold);
    candidate = Math.min(candidate, effectiveCeiling);
  }

  // Rule 1: never decrease below original
  candidate = Math.max(candidate, original);

  // Rule 4 (part B): Nilai Minimal takes priority over Batas Kenaikan Maksimal
  if (minFloor > 0 && candidate < minFloor) {
    candidate = Math.min(minFloor, M);
  }

  // Rule 6: round to integer
  let rounded = Math.round(candidate);

  // Re-verify Rules 1–5 after rounding
  const roundedOriginal = Math.round(original);
  if (rounded < roundedOriginal) {
    rounded = roundedOriginal;
  }
  if (rounded > M) {
    rounded = Math.floor(M);
  }
  if (original < noBoostThreshold && rounded > Math.min(M, noBoostThreshold)) {
    // Only allow exceeding noBoostThreshold if minFloor forced it
    const ceil = Math.min(M, noBoostThreshold);
    if (!(minFloor > ceil && rounded <= Math.round(minFloor))) {
      rounded = Math.floor(ceil);
    }
  }
  if (batasKenaikanAktif) {
    const capCeiling = Math.floor(original + maxCap);
    // Only allow exceeding capCeiling if Nilai Minimal requires it
    if (rounded > capCeiling && !(minFloor > capCeiling)) {
      rounded = Math.max(roundedOriginal, capCeiling);
    }
  }
  if (minFloor > 0 && rounded < Math.ceil(minFloor) && minFloor <= M) {
    rounded = Math.round(minFloor);
  }
  // Final safety check for Rule 1
  if (rounded < roundedOriginal) {
    rounded = roundedOriginal;
  }

  const exceededCapDueToMin =
    batasKenaikanAktif && minFloor > 0 && rounded - original > maxCap + 1e-9;

  return {
    adjusted: rounded,
    isAboveMaxOriginal: false,
    exceededCapDueToMin,
  };
}

function computeRawScore(
  original: number,
  params: KatrolParams,
  linearBounds?: { nMin: number; nMax: number },
  overrideK?: number
): number {
  const M = params.nilaiMaksimal;

  switch (params.metode) {
    case 'proporsional':
    case 'target_rata_rata': {
      const k = overrideK ?? params.faktorK;
      if (original >= M) return original;
      return original + k * (M - original);
    }
    case 'tambah_tetap': {
      return original + params.poinTetap;
    }
    case 'akar_kuadrat': {
      if (original >= M) return original;
      return Math.sqrt(original * M);
    }
    case 'skala_linear': {
      if (!linearBounds) return original;
      const { nMin, nMax } = linearBounds;
      const targetLow = Math.max(nMin, params.nilaiMinimal);
      if (nMax <= nMin) {
        return Math.max(original, Math.min(M, targetLow));
      }
      if (original >= M) return original;
      const ratio = (original - nMin) / (nMax - nMin);
      const effectiveTop = Math.max(targetLow, M);
      return targetLow + ratio * (effectiveTop - targetLow);
    }
  }
}

function computePercentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function detectLinearOutliers(participating: StudentRecord[]): {
  warning?: string;
  outliers: string[];
} {
  if (participating.length < 4) return { outliers: [] };

  const scores = participating
    .map((s) => s.nilaiAsli as number)
    .sort((a, b) => a - b);

  const q1 = computePercentile(scores, 0.25);
  const q3 = computePercentile(scores, 0.75);
  const iqr = q3 - q1;
  const lowerFence = q1 - 1.5 * iqr;
  const upperFence = q3 + 1.5 * iqr;

  const minGap = scores[1] - scores[0];
  const maxGap = scores[scores.length - 1] - scores[scores.length - 2];

  const outlierStudents = participating.filter((s) => {
    const v = s.nilaiAsli as number;
    if (iqr > 0 && (v < lowerFence || v > upperFence)) return true;
    if (v === scores[0] && minGap >= 15) return true;
    if (v === scores[scores.length - 1] && maxGap >= 15) return true;
    return false;
  });

  if (outlierStudents.length === 0) return { outliers: [] };

  const names = outlierStudents
    .slice(0, 3)
    .map((s) => `${s.nama} (${s.nilaiAsli})`)
    .join(', ');
  const extra =
    outlierStudents.length > 3 ? ` dan ${outlierStudents.length - 3} siswa lainnya` : '';

  return {
    outliers: outlierStudents.map((s) => s.nama),
    warning: `Terdeteksi ${outlierStudents.length} nilai ekstrem (outlier) seperti ${names}${extra}. Pada metode Skala Linear, nilai ekstrem dapat menekan atau melebarkan kenaikan siswa lain.`,
  };
}

function evaluateGroupWithK(
  participating: StudentRecord[],
  params: KatrolParams,
  k: number
): { avg: number; scores: Map<string, GuardedScoreOutput> } {
  const scores = new Map<string, GuardedScoreOutput>();
  let sum = 0;

  for (const s of participating) {
    const orig = s.nilaiAsli as number;
    const raw = computeRawScore(orig, params, undefined, k);
    const out = applyFairnessGuardSingle(orig, raw, params);
    scores.set(s.id, out);
    sum += out.adjusted;
  }

  return {
    avg: participating.length > 0 ? sum / participating.length : 0,
    scores,
  };
}

function solveTargetAverageK(
  participating: StudentRecord[],
  params: KatrolParams
): {
  resolvedK: number;
  reachable: boolean;
  achievedAvg: number;
  reason?: string;
} {
  if (participating.length === 0) {
    return {
      resolvedK: 0,
      reachable: false,
      achievedAvg: 0,
      reason: 'Tidak ada siswa peserta ujian (nilai > 0) pada kelompok ini.',
    };
  }

  const target = params.targetRataRata;
  const eval0 = evaluateGroupWithK(participating, params, 0);
  const eval1 = evaluateGroupWithK(participating, params, 1);

  if (target < eval0.avg - 0.05) {
    const constraints: string[] = ['aturan nilai tidak boleh turun'];
    if (params.nilaiMinimal > 0) {
      constraints.push(`Nilai Minimal (${params.nilaiMinimal})`);
    }
    return {
      resolvedK: 0,
      reachable: false,
      achievedAvg: eval0.avg,
      reason: `Target rata-rata ${formatNumId(target)} lebih rendah dari batas bawah rata-rata yang mungkin (${formatNumId(eval0.avg)}) karena ${constraints.join(' dan ')}.`,
    };
  }

  if (target > eval1.avg + 0.05) {
    const limiters: string[] = [`Nilai Maksimal (${params.nilaiMaksimal})`];
    if (params.batasKenaikanAktif) {
      limiters.push(`Batas Kenaikan Maksimal (+${params.batasKenaikanMaksimal})`);
    }
    if (params.batasAtasTanpaKatrol < params.nilaiMaksimal) {
      limiters.push(`Batas Atas Tanpa Katrol (${params.batasAtasTanpaKatrol})`);
    }
    return {
      resolvedK: 1,
      reachable: false,
      achievedAvg: eval1.avg,
      reason: `Target rata-rata ${formatNumId(target)} tidak dapat dicapai. Rata-rata maksimal yang mungkin dicapai adalah ${formatNumId(eval1.avg)} karena dibatasi oleh ${limiters.join(', ')}.`,
    };
  }

  // Binary search k in [0, 1]
  let lo = 0;
  let hi = 1;
  let bestK = 0;
  let bestAvg = eval0.avg;
  let bestDiff = Math.abs(eval0.avg - target);

  if (Math.abs(eval1.avg - target) < bestDiff) {
    bestK = 1;
    bestAvg = eval1.avg;
    bestDiff = Math.abs(eval1.avg - target);
  }

  for (let iter = 0; iter < 40; iter++) {
    const mid = (lo + hi) / 2;
    const res = evaluateGroupWithK(participating, params, mid);
    const diff = Math.abs(res.avg - target);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestK = mid;
      bestAvg = res.avg;
    }
    if (res.avg < target) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  return {
    resolvedK: Math.round(bestK * 10000) / 10000,
    reachable: true,
    achievedAvg: bestAvg,
  };
}

/**
 * Guarantees group-level monotonicity and equal-input -> equal-output invariant
 * across all participating students in a group.
 */
function enforceGroupFairness(
  participating: StudentRecord[],
  guardedMap: Map<string, GuardedScoreOutput>
): void {
  // Group by exact original score to guarantee identical inputs get identical outputs
  const byOriginal = new Map<number, StudentRecord[]>();
  for (const s of participating) {
    const orig = s.nilaiAsli as number;
    const list = byOriginal.get(orig) ?? [];
    list.push(s);
    byOriginal.set(orig, list);
  }

  const sortedOriginals = Array.from(byOriginal.keys()).sort((a, b) => a - b);
  let prevAdjusted = -Infinity;

  for (const orig of sortedOriginals) {
    const studentsWithScore = byOriginal.get(orig)!;
    const firstOut = guardedMap.get(studentsWithScore[0].id)!;
    let enforcedVal = firstOut.adjusted;
    if (enforcedVal < prevAdjusted) {
      enforcedVal = prevAdjusted;
    }
    for (const s of studentsWithScore) {
      const current = guardedMap.get(s.id)!;
      guardedMap.set(s.id, {
        ...current,
        adjusted: enforcedVal,
      });
    }
    prevAdjusted = enforcedVal;
  }
}

export function computeGroupStatistics(
  groupName: string,
  students: AdjustedStudent[]
): GroupStatistics {
  const totalSiswa = students.length;
  const participating = students.filter((s) => s.isParticipating);
  const jumlahPeserta = participating.length;
  const jumlahTidakAdaNilai = totalSiswa - jumlahPeserta;

  if (jumlahPeserta === 0) {
    return {
      groupName,
      totalSiswa,
      jumlahPeserta: 0,
      jumlahTidakAdaNilai,
      rataRataSebelum: null,
      rataRataSesudah: null,
      medianSebelum: null,
      medianSesudah: null,
      simpanganBakuSebelum: null,
      simpanganBakuSesudah: null,
      minSebelum: null,
      minSesudah: null,
      maxSebelum: null,
      maxSesudah: null,
      tuntasSebelum: 0,
      persenTuntasSebelum: 0,
      tuntasSesudah: 0,
      persenTuntasSesudah: 0,
      jumlahSiswaNaik: 0,
      rataRataKenaikan: 0,
      kenaikanTerbesar: 0,
      baruTuntas: 0,
    };
  }

  const beforeVals = participating.map((s) => s.nilaiAsli as number);
  const afterVals = participating.map((s) => s.nilaiPenyesuaian as number);
  const deltas = participating.map((s) => (s.selisih ?? 0));

  const mean = (arr: number[]) => arr.reduce((a, b) => a + b, 0) / arr.length;
  const median = (arr: number[]) => {
    const sorted = [...arr].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 0
      ? (sorted[mid - 1] + sorted[mid]) / 2
      : sorted[mid];
  };
  const stdDev = (arr: number[], avg: number) => {
    const variance =
      arr.reduce((sum, x) => sum + (x - avg) * (x - avg), 0) / arr.length;
    return Math.sqrt(variance);
  };

  const rataRataSebelum = mean(beforeVals);
  const rataRataSesudah = mean(afterVals);
  const medianSebelum = median(beforeVals);
  const medianSesudah = median(afterVals);
  const simpanganBakuSebelum = stdDev(beforeVals, rataRataSebelum);
  const simpanganBakuSesudah = stdDev(afterVals, rataRataSesudah);

  const minSebelum = Math.min(...beforeVals);
  const maxSebelum = Math.max(...beforeVals);
  const minSesudah = Math.min(...afterVals);
  const maxSesudah = Math.max(...afterVals);

  const tuntasSebelum = participating.filter((s) => s.statusAsli === 'Tuntas').length;
  const tuntasSesudah = participating.filter((s) => s.statusAkhir === 'Tuntas').length;
  const baruTuntas = participating.filter(
    (s) => s.statusAsli === 'Belum Tuntas' && s.statusAkhir === 'Tuntas'
  ).length;

  const jumlahSiswaNaik = deltas.filter((d) => d > 0).length;
  const rataRataKenaikan = mean(deltas);
  const kenaikanTerbesar = Math.max(...deltas, 0);

  return {
    groupName,
    totalSiswa,
    jumlahPeserta,
    jumlahTidakAdaNilai,
    rataRataSebelum,
    rataRataSesudah,
    medianSebelum,
    medianSesudah,
    simpanganBakuSebelum,
    simpanganBakuSesudah,
    minSebelum,
    minSesudah,
    maxSebelum,
    maxSesudah,
    tuntasSebelum,
    persenTuntasSebelum: (tuntasSebelum / jumlahPeserta) * 100,
    tuntasSesudah,
    persenTuntasSesudah: (tuntasSesudah / jumlahPeserta) * 100,
    jumlahSiswaNaik,
    rataRataKenaikan,
    kenaikanTerbesar,
    baruTuntas,
  };
}

export function validateManualOverride(
  student: AdjustedStudent,
  newValue: number,
  alasan: string,
  params: KatrolParams
): ValidationResult {
  const errors: string[] = [];

  if (!student.isParticipating || student.nilaiAsli === null) {
    errors.push('Siswa tanpa nilai (0/kosong) tidak dapat di-override.');
    return { valid: false, errors };
  }

  if (typeof newValue !== 'number' || Number.isNaN(newValue) || !Number.isFinite(newValue)) {
    errors.push('Nilai override harus berupa angka bulat yang valid.');
  } else {
    if (!Number.isInteger(newValue)) {
      errors.push('Nilai override harus berupa bilangan bulat.');
    }
    if (newValue < student.nilaiAsli) {
      errors.push(
        `Nilai tidak boleh di bawah nilai asli siswa (${student.nilaiAsli}).`
      );
    }
    const maxAllowed = Math.max(params.nilaiMaksimal, student.nilaiAsli);
    if (newValue > maxAllowed) {
      errors.push(
        `Nilai override tidak boleh melebihi Nilai Maksimal (${params.nilaiMaksimal}).`
      );
    }
  }

  if (!alasan || alasan.trim().length < 3) {
    errors.push('Alasan override wajib diisi (minimal 3 karakter) untuk catatan audit.');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function formatNumId(value: number | null, decimals = 2): string {
  if (value === null || !Number.isFinite(value)) return '—';
  return value.toLocaleString('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Pure main computation function for Penyesuaian Nilai.
 * Computes adjusted grades, statistics, warnings, and applies valid manual overrides.
 */
export function computeKatrol(
  students: StudentRecord[],
  params: KatrolParams,
  overrides: Record<string, ManualOverride> = {}
): KatrolComputationResult {
  const validation = validateParams(params);
  if (!validation.valid) {
    const emptyStats = computeGroupStatistics('Seluruh Angkatan', []);
    return {
      valid: false,
      errors: validation.errors,
      students: [],
      overallStats: emptyStats,
      classStats: [],
      warnings: [],
      groupMeta: [],
      conflictCount: 0,
      aboveMaxOriginalCount: 0,
    };
  }

  // Partition students into processing groups based on cakupan
  const groups = new Map<string, StudentRecord[]>();
  if (params.cakupan === 'angkatan') {
    groups.set('Seluruh Angkatan', students);
  } else {
    for (const s of students) {
      const key = s.kelas || 'Tanpa Kelas';
      const arr = groups.get(key) ?? [];
      arr.push(s);
      groups.set(key, arr);
    }
  }

  const guardedByStudentId = new Map<string, GuardedScoreOutput>();
  const groupMeta: GroupMeta[] = [];
  const warnings: KatrolWarning[] = [];

  if (params.cakupan === 'per_kelas' && groups.size > 1) {
    warnings.push({
      id: 'scope-per-kelas',
      type: 'scope_per_kelas',
      title: 'Cakupan Per Kelas Aktif',
      message:
        'Penyesuaian per kelas dapat menghasilkan perlakuan berbeda untuk nilai asli yang sama antar kelas bila rata-rata atau rentang nilai antar kelas berbeda. Untuk soal ujian yang sama, cakupan "Satu angkatan sekaligus" lebih disarankan.',
    });
  }

  for (const [groupName, groupStudents] of groups.entries()) {
    const participating = groupStudents.filter((s) => isStudentParticipating(s.nilaiAsli));
    const meta: GroupMeta = { groupName };

    if (participating.length === 0) {
      groupMeta.push(meta);
      continue;
    }

    let linearBounds: { nMin: number; nMax: number } | undefined;
    let resolvedK: number | undefined;

    if (params.metode === 'skala_linear') {
      const vals = participating.map((s) => s.nilaiAsli as number);
      linearBounds = {
        nMin: Math.min(...vals),
        nMax: Math.max(...vals),
      };
      const outlierCheck = detectLinearOutliers(participating);
      if (outlierCheck.warning) {
        meta.linearOutlierWarning = outlierCheck.warning;
        meta.linearOutliers = outlierCheck.outliers;
        warnings.push({
          id: `linear-outlier-${groupName}`,
          type: 'linear_outlier',
          title:
            params.cakupan === 'per_kelas'
              ? `Outlier Skala Linear (${groupName})`
              : 'Outlier Ekstrem pada Skala Linear',
          message: outlierCheck.warning,
        });
      }
    } else if (params.metode === 'target_rata_rata') {
      const solved = solveTargetAverageK(participating, params);
      resolvedK = solved.resolvedK;
      meta.resolvedK = solved.resolvedK;
      meta.targetReachable = solved.reachable;
      meta.targetAchievedAvg = solved.achievedAvg;
      meta.targetUnreachableReason = solved.reason;

      if (!solved.reachable && solved.reason) {
        warnings.push({
          id: `target-unreachable-${groupName}`,
          type: 'target_unreachable',
          title:
            params.cakupan === 'per_kelas'
              ? `Target Rata-rata Tidak Tercapai (${groupName})`
              : 'Target Rata-rata Tidak Dapat Dicapai',
          message: solved.reason,
        });
      }
    }

    const groupGuarded = new Map<string, GuardedScoreOutput>();
    for (const s of participating) {
      const orig = s.nilaiAsli as number;
      const raw = computeRawScore(orig, params, linearBounds, resolvedK);
      const out = applyFairnessGuardSingle(orig, raw, params);
      groupGuarded.set(s.id, out);
    }

    // Enforce group-level fairness (identical input -> identical output & monotonicity)
    enforceGroupFairness(participating, groupGuarded);

    for (const [id, out] of groupGuarded.entries()) {
      guardedByStudentId.set(id, out);
    }

    groupMeta.push(meta);
  }

  let conflictCount = 0;
  let aboveMaxOriginalCount = 0;

  const adjustedStudents: AdjustedStudent[] = students.map((s) => {
    const participating = isStudentParticipating(s.nilaiAsli);
    if (!participating) {
      return {
        ...s,
        isParticipating: false,
        nilaiKatrolOtomatis: s.nilaiAsli === 0 ? 0 : null,
        nilaiPenyesuaian: s.nilaiAsli === 0 ? 0 : null,
        selisih: null,
        statusAsli: 'Tidak ada nilai',
        statusAkhir: 'Tidak ada nilai',
        isAboveMaxOriginal: false,
        exceededCapDueToMin: false,
        isOverride: false,
      };
    }

    const orig = s.nilaiAsli as number;
    const guarded = guardedByStudentId.get(s.id)!;
    if (guarded.exceededCapDueToMin) conflictCount++;
    if (guarded.isAboveMaxOriginal) aboveMaxOriginalCount++;

    const autoVal = guarded.adjusted;
    const override = overrides[s.id];
    let finalVal = autoVal;
    let isOverride = false;
    let overrideAlasan: string | undefined;

    if (override) {
      const maxAllowed = Math.max(params.nilaiMaksimal, orig);
      if (
        Number.isInteger(override.nilaiOverride) &&
        override.nilaiOverride >= orig &&
        override.nilaiOverride <= maxAllowed &&
        override.alasan.trim().length > 0
      ) {
        finalVal = override.nilaiOverride;
        isOverride = true;
        overrideAlasan = override.alasan.trim();
      }
    }

    return {
      ...s,
      isParticipating: true,
      nilaiKatrolOtomatis: autoVal,
      nilaiPenyesuaian: finalVal,
      selisih: finalVal - orig,
      statusAsli: determineStatus(orig, params.kkm, true),
      statusAkhir: determineStatus(finalVal, params.kkm, true),
      isAboveMaxOriginal: guarded.isAboveMaxOriginal,
      exceededCapDueToMin: guarded.exceededCapDueToMin,
      isOverride,
      overrideAlasan,
    };
  });

  const overallStats = computeGroupStatistics('Seluruh Angkatan', adjustedStudents);

  // Per-class statistics (always computed for dashboard & export breakdown)
  const classNames = Array.from(new Set(adjustedStudents.map((s) => s.kelas || 'Tanpa Kelas')));
  const classStats = classNames.map((kelas) =>
    computeGroupStatistics(
      kelas,
      adjustedStudents.filter((s) => (s.kelas || 'Tanpa Kelas') === kelas)
    )
  );

  // Rule 4 conflict warning
  if (conflictCount > 0) {
    warnings.push({
      id: 'min-cap-conflict',
      type: 'min_cap_conflict',
      title: 'Konflik Nilai Minimal vs Batas Kenaikan',
      message: `${conflictCount} siswa memiliki kenaikan melebihi Batas Kenaikan Maksimal (+${params.batasKenaikanMaksimal} poin) karena Nilai Minimal (${params.nilaiMinimal}) diprioritaskan.`,
    });
  }

  // Average increase > 15 warning (Section 7)
  if (overallStats.rataRataKenaikan > 15) {
    warnings.push({
      id: 'high-avg-increase',
      type: 'high_avg_increase',
      title: 'Kenaikan Rata-rata Cukup Tinggi',
      message: `Rata-rata nilai naik sebesar +${formatNumId(overallStats.rataRataKenaikan)} poin (melebihi 15 poin). Pertimbangkan meninjau ulang parameter agar tetap proporsional dan mudah dipertanggungjawabkan.`,
    });
  }

  // Students whose original score already exceeded Nilai Maksimal
  if (aboveMaxOriginalCount > 0) {
    warnings.push({
      id: 'above-max-original',
      type: 'above_max_original',
      title: 'Nilai Asli Melebihi Nilai Maksimal',
      message: `${aboveMaxOriginalCount} siswa sudah memiliki nilai asli di atas Nilai Maksimal (${params.nilaiMaksimal}). Nilai asli mereka dipertahankan (tidak diturunkan) sesuai prinsip keadilan.`,
    });
  }

  return {
    valid: true,
    errors: [],
    students: adjustedStudents,
    overallStats,
    classStats,
    warnings,
    groupMeta,
    conflictCount,
    aboveMaxOriginalCount,
  };
}

export interface HistogramBin {
  label: string;
  min: number;
  max: number;
  sebelum: number;
  sesudah: number;
}

export function computeHistogramBins(students: AdjustedStudent[]): HistogramBin[] {
  const bins: HistogramBin[] = [
    { label: '1–10', min: 1, max: 10, sebelum: 0, sesudah: 0 },
    { label: '11–20', min: 11, max: 20, sebelum: 0, sesudah: 0 },
    { label: '21–30', min: 21, max: 30, sebelum: 0, sesudah: 0 },
    { label: '31–40', min: 31, max: 40, sebelum: 0, sesudah: 0 },
    { label: '41–50', min: 41, max: 50, sebelum: 0, sesudah: 0 },
    { label: '51–60', min: 51, max: 60, sebelum: 0, sesudah: 0 },
    { label: '61–70', min: 61, max: 70, sebelum: 0, sesudah: 0 },
    { label: '71–80', min: 71, max: 80, sebelum: 0, sesudah: 0 },
    { label: '81–90', min: 81, max: 90, sebelum: 0, sesudah: 0 },
    { label: '91–100', min: 91, max: 100, sebelum: 0, sesudah: 0 },
  ];

  const findBinIndex = (val: number) => {
    if (val <= 10) return 0;
    if (val >= 91) return 9;
    return Math.min(9, Math.floor((val - 1) / 10));
  };

  for (const s of students) {
    if (!s.isParticipating || s.nilaiAsli === null || s.nilaiPenyesuaian === null) continue;
    bins[findBinIndex(s.nilaiAsli)].sebelum++;
    bins[findBinIndex(s.nilaiPenyesuaian)].sesudah++;
  }

  return bins;
}
