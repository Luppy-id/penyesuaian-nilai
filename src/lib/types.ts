export type KatrolMethod =
  | 'proporsional'
  | 'tambah_tetap'
  | 'akar_kuadrat'
  | 'skala_linear'
  | 'target_rata_rata';

export type KatrolScope = 'angkatan' | 'per_kelas';

export type StudentStatus = 'Tuntas' | 'Belum Tuntas' | 'Tidak ada nilai';

export interface KatrolParams {
  kkm: number;
  nilaiMaksimal: number;
  nilaiMinimal: number;
  batasKenaikanAktif: boolean;
  batasKenaikanMaksimal: number;
  batasAtasTanpaKatrol: number;
  metode: KatrolMethod;
  cakupan: KatrolScope;
  faktorK: number; // 0..1 for Proporsional
  poinTetap: number; // 0..100 for Tambah Poin Tetap
  targetRataRata: number; // 1..100 for Target Rata-rata
}

export interface StudentRecord {
  id: string;
  rowIndex: number; // 1-indexed Excel row number
  no: number | string;
  nama: string;
  nisn: string; // ALWAYS string to preserve leading zeros
  kelas: string;
  nilaiAsli: number | null; // null if blank in Excel
}

export interface ManualOverride {
  studentId: string;
  nilaiOverride: number;
  alasan: string;
  updatedAt: string;
}

export interface AdjustedStudent extends StudentRecord {
  isParticipating: boolean;
  nilaiKatrolOtomatis: number | null;
  nilaiPenyesuaian: number | null;
  selisih: number | null;
  statusAsli: StudentStatus;
  statusAkhir: StudentStatus;
  isAboveMaxOriginal: boolean;
  exceededCapDueToMin: boolean;
  isOverride: boolean;
  overrideAlasan?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export interface GroupMeta {
  groupName: string; // 'Seluruh Angkatan' or class name
  resolvedK?: number;
  targetReachable?: boolean;
  targetAchievedAvg?: number;
  targetUnreachableReason?: string;
  linearOutlierWarning?: string;
  linearOutliers?: string[];
}

export interface GroupStatistics {
  groupName: string;
  totalSiswa: number;
  jumlahPeserta: number;
  jumlahTidakAdaNilai: number;
  rataRataSebelum: number | null;
  rataRataSesudah: number | null;
  medianSebelum: number | null;
  medianSesudah: number | null;
  simpanganBakuSebelum: number | null;
  simpanganBakuSesudah: number | null;
  minSebelum: number | null;
  minSesudah: number | null;
  maxSebelum: number | null;
  maxSesudah: number | null;
  tuntasSebelum: number;
  persenTuntasSebelum: number;
  tuntasSesudah: number;
  persenTuntasSesudah: number;
  jumlahSiswaNaik: number;
  rataRataKenaikan: number;
  kenaikanTerbesar: number;
  baruTuntas: number;
}

export interface KatrolWarning {
  id: string;
  type:
    | 'min_cap_conflict'
    | 'high_avg_increase'
    | 'above_max_original'
    | 'linear_outlier'
    | 'target_unreachable'
    | 'scope_per_kelas';
  title: string;
  message: string;
}

export interface KatrolComputationResult {
  valid: boolean;
  errors: string[];
  students: AdjustedStudent[];
  overallStats: GroupStatistics;
  classStats: GroupStatistics[];
  warnings: KatrolWarning[];
  groupMeta: GroupMeta[];
  conflictCount: number;
  aboveMaxOriginalCount: number;
}

export interface HeaderMap {
  headerEndRow: number;
  noCol: number | null;
  namaCol: number;
  nisnCol: number | null;
  kelasCol: number | null;
  asliCol: number;
  penyesuaianCol: number | null;
  statusCol: number | null;
}

export interface ParsedWorkbookData {
  fileName: string;
  sheetName: string;
  titleText: string;
  headerMap: HeaderMap;
  students: StudentRecord[];
  classes: string[];
  fileWarnings: string[];
  originalBuffer: ArrayBuffer;
  isDemoData: boolean;
}
