import { Download, FileSpreadsheet } from 'lucide-react';

interface TopBarProps {
  hasData: boolean;
  canExport: boolean;
  isExporting: boolean;
  overrideCount: number;
  onExport: () => void;
  onLoadDemo: () => void;
}

export function TopBar({
  hasData,
  canExport,
  isExporting,
  overrideCount,
  onExport,
  onLoadDemo,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark (single text element) */}
        <a
          href="#top"
          className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 rounded"
        >
          Penyesuaian Nilai
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        {hasData ? (
          <nav
            aria-label="Navigasi bagian"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#ringkasan"
              className="hover:text-teal-800 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Ringkasan
            </a>
            <a
              href="#grafik"
              className="hover:text-teal-800 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Grafik
            </a>
            <a
              href="#daftar-siswa"
              className="hover:text-teal-800 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Daftar Siswa
            </a>
            <a
              href="#statistik"
              className="hover:text-teal-800 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Statistik
            </a>
            <a
              href="#audit-override"
              className="hover:text-teal-800 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Override ({overrideCount})
            </a>
          </nav>
        ) : (
          <nav
            aria-label="Navigasi informasi"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#unggah"
              className="hover:text-teal-800 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Unggah File
            </a>
            <a
              href="#prinsip-keadilan"
              className="hover:text-teal-800 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Prinsip Keadilan
            </a>
            <a
              href="#format-template"
              className="hover:text-teal-800 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Format Template
            </a>
          </nav>
        )}

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center shrink-0">
          {hasData ? (
            <button
              type="button"
              onClick={onExport}
              disabled={!canExport || isExporting}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isExporting ? 'Mengekspor...' : 'Ekspor Excel'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onLoadDemo}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              <FileSpreadsheet className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Coba Data Contoh</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
