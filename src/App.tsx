import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  FileSpreadsheet,
  Lock,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { ChartsSection } from './components/ChartsSection';
import { DetailedStatsSection } from './components/DetailedStatsSection';
import { OverrideModal } from './components/OverrideModal';
import { SettingsPanel } from './components/SettingsPanel';
import { StudentTable } from './components/StudentTable';
import { SummaryCards } from './components/SummaryCards';
import { TopBar } from './components/TopBar';
import { UploadScreen } from './components/UploadScreen';
import {
  createDemoTemplateBuffer,
  exportKatrolWorkbook,
  getExportFileName,
  parseExcelBuffer,
} from './lib/excel';
import { computeKatrol, DEFAULT_PARAMS } from './lib/katrol';
import type {
  AdjustedStudent,
  KatrolParams,
  ManualOverride,
  ParsedWorkbookData,
} from './lib/types';

function triggerExcelDownload(buffer: ArrayBuffer, filename: string) {
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function App() {
  // All student data & parameters stay strictly in session memory (NEVER localStorage)
  const [workbookData, setWorkbookData] = useState<ParsedWorkbookData | null>(null);
  const [params, setParams] = useState<KatrolParams>(DEFAULT_PARAMS);
  const [overrides, setOverrides] = useState<Record<string, ManualOverride>>({});
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isLoadingFile, setIsLoadingFile] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [activeOverrideStudent, setActiveOverrideStudent] =
    useState<AdjustedStudent | null>(null);

  const replaceFileInputRef = useRef<HTMLInputElement>(null);

  const handleLoadDemo = useCallback(async () => {
    setIsLoadingFile(true);
    setUploadError(null);
    setExportNotice(null);
    try {
      const demoBuf = await createDemoTemplateBuffer();
      const parsed = await parseExcelBuffer(
        demoBuf,
        'Rekap Penilaian Per Siswa - PAS 1 2026 BTQ 8.xlsx',
        true
      );
      setWorkbookData(parsed);
      setOverrides({});
      setParams(DEFAULT_PARAMS);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Gagal memuat data contoh.'
      );
    } finally {
      setIsLoadingFile(false);
    }
  }, []);

  // Support ?autostart=1 to jump directly to workspace with demo dataset
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    if (query.get('autostart') === '1') {
      void handleLoadDemo();
    }
  }, [handleLoadDemo]);

  const handleFileSelected = async (file: File) => {
    setIsLoadingFile(true);
    setUploadError(null);
    setExportNotice(null);
    try {
      const buffer = await file.arrayBuffer();
      const parsed = await parseExcelBuffer(buffer, file.name, false);
      setWorkbookData(parsed);
      setOverrides({});
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Terjadi kesalahan saat membaca file Excel.'
      );
    } finally {
      setIsLoadingFile(false);
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const buf = await createDemoTemplateBuffer();
      triggerExcelDownload(buf, 'Template_Rekap_Penilaian_PAS_BTQ_8.xlsx');
    } catch {
      setUploadError('Gagal membuat file template contoh.');
    }
  };

  const result = useMemo(() => {
    if (!workbookData) return null;
    return computeKatrol(workbookData.students, params, overrides);
  }, [workbookData, params, overrides]);

  const handleSaveOverride = (
    studentId: string,
    nilaiOverride: number,
    alasan: string
  ) => {
    setOverrides((prev) => ({
      ...prev,
      [studentId]: {
        studentId,
        nilaiOverride,
        alasan,
        updatedAt: new Date().toISOString(),
      },
    }));
  };

  const handleRemoveOverride = (studentId: string) => {
    setOverrides((prev) => {
      const copy = { ...prev };
      delete copy[studentId];
      return copy;
    });
  };

  const handleResetAll = () => {
    setParams(DEFAULT_PARAMS);
    setOverrides({});
    setExportNotice(null);
  };

  const handleExport = async () => {
    if (!workbookData || !result || !result.valid) return;
    setIsExporting(true);
    setExportNotice(null);
    try {
      const outBuffer = await exportKatrolWorkbook(workbookData, params, result);
      const outName = getExportFileName(workbookData.fileName);
      triggerExcelDownload(outBuffer, outName);
      setExportNotice(`File "${outName}" berhasil diekspor (2 sheet: template asli + Catatan Penyesuaian).`);
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Gagal mengekspor file Excel.'
      );
    } finally {
      setIsExporting(false);
    }
  };

  const overriddenStudents = useMemo(() => {
    if (!result || !result.valid) return [];
    return result.students.filter((s) => s.isOverride);
  }, [result]);

  const classCountsSummary = useMemo(() => {
    if (!workbookData) return '';
    return workbookData.classes
      .map((cls) => {
        const cnt = workbookData.students.filter((s) => s.kelas === cls).length;
        return `${cls}: ${cnt}`;
      })
      .join(' · ');
  }, [workbookData]);

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F7F9FB] text-slate-900">
      <TopBar
        hasData={Boolean(workbookData)}
        canExport={Boolean(result?.valid)}
        isExporting={isExporting}
        overrideCount={overriddenStudents.length}
        onExport={handleExport}
        onLoadDemo={handleLoadDemo}
      />

      {!workbookData ? (
        <UploadScreen
          onFileSelected={handleFileSelected}
          onLoadDemo={handleLoadDemo}
          onDownloadTemplate={handleDownloadTemplate}
          uploadError={uploadError}
          isLoading={isLoadingFile}
        />
      ) : (
        <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6">
          {/* Two-column desktop layout: Settings left (360px), Main results right */}
          <div className="grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] gap-6 items-start">
            {/* Left Column: Settings */}
            <SettingsPanel
              params={params}
              onChange={setParams}
              onResetParams={handleResetAll}
              groupMeta={result?.groupMeta ?? []}
              classCount={workbookData.classes.length}
            />

            {/* Right Column: File Summary, Alerts, KPIs, Charts, Table, Stats */}
            <div className="min-w-0 space-y-6">
              {/* File Info & Privacy Bar */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-teal-50 border border-teal-200/80 flex items-center justify-center shrink-0 mt-0.5">
                      <FileSpreadsheet className="w-5 h-5 text-teal-700" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <h1 className="text-base font-bold text-slate-900 truncate">
                        {workbookData.titleText}
                      </h1>
                      <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                        {workbookData.isDemoData ? 'Data contoh' : workbookData.fileName}
                        <span className="text-slate-400"> · </span>
                        <strong className="font-semibold text-slate-800">
                          {workbookData.students.length} siswa
                        </strong>
                        {classCountsSummary && (
                          <>
                            <span className="text-slate-400"> · </span>
                            <span>{classCountsSummary}</span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      ref={replaceFileInputRef}
                      type="file"
                      accept=".xlsx"
                      className="sr-only"
                      aria-label="Ganti file Excel .xlsx"
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          void handleFileSelected(file);
                          e.target.value = '';
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => replaceFileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Upload className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                      <span>Ganti File</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setWorkbookData(null);
                        setOverrides({});
                        setParams(DEFAULT_PARAMS);
                        setUploadError(null);
                        setExportNotice(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Tutup File</span>
                    </button>
                  </div>
                </div>

                {/* Privacy reassurance line + file warnings */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-teal-700 shrink-0" aria-hidden="true" />
                    <span>
                      100% diproses di browser — data siswa tidak dikirim ke server & tidak
                      disimpan di localStorage.
                    </span>
                  </span>
                </div>

                {workbookData.fileWarnings.length > 0 && (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5 text-xs text-amber-900 space-y-1">
                    <p className="font-semibold flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
                      <span>Catatan Pemeriksaan File</span>
                    </p>
                    <ul className="list-disc list-inside space-y-0.5 text-amber-800">
                      {workbookData.fileWarnings.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {uploadError && (
                  <div
                    role="alert"
                    className="bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5 text-xs text-rose-900 flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{uploadError}</span>
                  </div>
                )}

                {exportNotice && (
                  <div
                    role="status"
                    className="bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5 text-xs text-emerald-900 font-medium"
                  >
                    {exportNotice}
                  </div>
                )}
              </div>

              {/* Real-time Parameter Validation Error State */}
              {result && !result.valid ? (
                <section
                  role="alert"
                  aria-label="Kesalahan Validasi Parameter"
                  className="bg-rose-50 border border-rose-300 rounded-xl p-6 space-y-3"
                >
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="space-y-2">
                      <h2 className="text-base font-bold text-rose-950">
                        Parameter Tidak Valid — Perhitungan Dihentikan Sementara
                      </h2>
                      <p className="text-sm text-rose-900">
                        Perbaiki aturan batas nilai berikut agar memenuhi syarat{' '}
                        <span className="font-mono font-semibold">
                          0 ≤ Nilai Minimal &lt; KKM ≤ Nilai Maksimal ≤ 100
                        </span>
                        :
                      </p>
                      <ul className="list-disc list-inside text-sm text-rose-900 space-y-1">
                        {result.errors.map((err) => (
                          <li key={err}>{err}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </section>
              ) : result && result.valid ? (
                <>
                  {/* Yellow Algorithm Warnings */}
                  {result.warnings.length > 0 && (
                    <section
                      aria-label="Peringatan Penyesuaian"
                      className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2.5"
                    >
                      {result.warnings.map((w) => (
                        <div key={w.id} className="flex items-start gap-2.5 text-sm text-amber-950">
                          <AlertTriangle
                            className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <div>
                            <span className="font-semibold">{w.title}: </span>
                            <span className="text-amber-900">{w.message}</span>
                          </div>
                        </div>
                      ))}
                    </section>
                  )}

                  {/* 4-Column KPI Summary Strip */}
                  <SummaryCards stats={result.overallStats} kkm={params.kkm} />

                  {/* Distribution & Per-Class Charts */}
                  <ChartsSection
                    students={result.students}
                    classStats={result.classStats}
                    kkm={params.kkm}
                  />

                  {/* Searchable & Sortable Preview Table */}
                  <StudentTable
                    students={result.students}
                    classes={workbookData.classes}
                    onOpenOverride={(st) => setActiveOverrideStudent(st)}
                  />

                  {/* Detailed Class Stats + Manual Override Audit Trail */}
                  <DetailedStatsSection
                    overallStats={result.overallStats}
                    classStats={result.classStats}
                    overriddenStudents={overriddenStudents}
                    onEditOverride={(st) => setActiveOverrideStudent(st)}
                    onRemoveOverride={handleRemoveOverride}
                  />
                </>
              ) : null}
            </div>
          </div>
        </main>
      )}

      {/* Quiet Footer */}
      <footer className="mt-auto border-t border-slate-200 bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>Penyesuaian Nilai · Alat Bantu Evaluasi Guru</span>
          <span>Semua perhitungan berjalan lokal di browser tanpa server.</span>
        </div>
      </footer>

      {/* Override Modal */}
      <OverrideModal
        student={activeOverrideStudent}
        params={params}
        onSave={handleSaveOverride}
        onRemove={handleRemoveOverride}
        onClose={() => setActiveOverrideStudent(null)}
      />
    </div>
  );
}
