import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Download,
  FileSpreadsheet,
  Lock,
  Upload,
} from 'lucide-react';

interface UploadScreenProps {
  onFileSelected: (file: File) => void;
  onLoadDemo: () => void;
  onDownloadTemplate: () => void;
  uploadError: string | null;
  isLoading: boolean;
}

export function UploadScreen({
  onFileSelected,
  onLoadDemo,
  onDownloadTemplate,
  uploadError,
  isLoading,
}: UploadScreenProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
      e.target.value = '';
    }
  };

  return (
    <main id="top" className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-12">
      {/* Hero & Upload Area */}
      <section id="unggah" className="grid lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <p className="text-xs font-semibold text-teal-800 tracking-wide">
              Alat Bantu Guru · Pemrosesan Lokal di Browser
            </p>
            <h1
              className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight"
              style={{ textWrap: 'balance' }}
            >
              Sesuaikan nilai siswa secara adil, transparan, dan siap diaudit
            </h1>
            <p className="text-base text-slate-600 leading-relaxed">
              Unggah rekap penilaian Excel Anda, atur KKM dan batas penyesuaian secara
              langsung, pantau dampaknya lewat grafik dan statistik, lalu ekspor kembali
              tanpa merusak format template asli.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onLoadDemo}
                disabled={isLoading}
                className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              >
                Coba data contoh (24 siswa)
              </button>
              <button
                type="button"
                onClick={onDownloadTemplate}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              >
                <Download className="w-4 h-4 text-slate-500" aria-hidden="true" />
                <span>Unduh template .xlsx</span>
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-start gap-3 text-sm text-slate-600">
            <Lock className="w-4 h-4 text-teal-700 mt-0.5 shrink-0" aria-hidden="true" />
            <p className="leading-relaxed">
              <strong className="font-semibold text-slate-800">Privasi terjaga 100%:</strong>{' '}
              Seluruh nama siswa, NISN, dan nilai diproses langsung di browser Anda, tidak
              dikirim ke server mana pun, dan tidak disimpan di penyimpanan lokal browser.
            </p>
          </div>
        </div>

        <div className="lg:col-span-6 flex">
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`w-full flex flex-col items-center justify-center bg-white border-2 border-dashed rounded-xl p-8 sm:p-10 text-center transition-colors ${
              isDragging
                ? 'border-teal-600 bg-teal-50/40'
                : 'border-slate-300 hover:border-teal-600/70'
            }`}
          >
            <input
              ref={fileInputRef}
              id="excel-file-input"
              type="file"
              accept=".xlsx"
              onChange={handleInputChange}
              className="sr-only"
              aria-label="Pilih file Excel .xlsx"
            />
            <div className="mx-auto w-12 h-12 rounded-lg bg-teal-50 border border-teal-200/80 flex items-center justify-center mb-4">
              <FileSpreadsheet className="w-6 h-6 text-teal-700" aria-hidden="true" />
            </div>

            <h2 className="text-lg font-semibold text-slate-900">
              Seret & lepas file Excel (.xlsx) di sini
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
              Mendukung template Rekap Penilaian Per Siswa dengan header merge otomatis.
              Angka 0 di depan NISN tetap dijaga sebagai teks.
            </p>

            <div className="mt-6">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>{isLoading ? 'Membaca file...' : 'Pilih File .xlsx dari Perangkat'}</span>
              </button>
            </div>

            <p className="mt-4 text-xs text-slate-500">
              Hanya format Microsoft Excel (.xlsx) · Deteksi kolom otomatis
            </p>

            {uploadError && (
              <div
                role="alert"
                className="mt-6 text-left bg-rose-50 border border-rose-200 rounded-lg p-4 flex items-start gap-3 text-sm text-rose-900"
              >
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Gagal membaca file Excel</p>
                  <p className="mt-0.5 text-rose-800">{uploadError}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Fairness Principles Section */}
      <section id="prinsip-keadilan" className="pt-8 border-t border-slate-200">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">
            Prinsip Keadilan yang Dijaga Otomatis
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Setiap metode penyesuaian melewati penjaga keadilan agar hasil selalu konsisten
            dan mudah dipertanggungjawabkan ke kepala sekolah maupun wali murid.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          <div className="space-y-2">
            <h3 className="text-base font-semibold text-slate-900">
              01. Tidak Ada Nilai Turun
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Nilai akhir selalu lebih besar atau sama dengan nilai asli. Jika ada nilai
              asli yang sudah melebihi Nilai Maksimal pilihan guru, nilai asli tersebut
              dipertahankan dan diberi penanda.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-base font-semibold text-slate-900">
              02. Peringkat Tidak Terbalik
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Fungsi bersifat monoton tidak turun: siswa bernilai asli lebih tinggi tidak
              pernah berakhir di bawah siswa bernilai lebih rendah, dan nilai asli yang
              sama selalu menghasilkan nilai akhir yang sama.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-base font-semibold text-slate-900">
              03. Transparan & Siap Audit
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Siswa bernilai 0 atau kosong tidak ikut dikatrol. Setiap override manual
              wajib mencantumkan alasan, dan seluruh parameter serta statistik dicatat
              otomatis pada sheet kedua saat ekspor Excel.
            </p>
          </div>
        </div>
      </section>

      {/* Expected Template Guide */}
      <section id="format-template" className="pt-8 border-t border-slate-200">
        <div className="grid md:grid-cols-12 gap-6 items-start">
          <div className="md:col-span-4">
            <h2 className="text-lg font-bold text-slate-900">
              Kompatibilitas Template Excel
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              Aplikasi mendeteksi posisi header secara dinamis sehingga berbagai jumlah
              siswa dan kelas tetap terbaca akurat.
            </p>
          </div>
          <div className="md:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 text-xs font-medium text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>Format Referensi: Rekap Penilaian Per Siswa</span>
              <span aria-hidden="true">·</span>
              <span>Merge, lebar kolom, border & font dipertahankan</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="bg-slate-50 text-slate-700 border-b border-slate-200">
                    <th className="px-4 py-2.5 font-semibold">Kolom</th>
                    <th className="px-4 py-2.5 font-semibold">Header Terdeteksi</th>
                    <th className="px-4 py-2.5 font-semibold">Perlakuan Saat Ekspor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  <tr>
                    <td className="px-4 py-2 font-mono">A – D</td>
                    <td className="px-4 py-2">No, Nama Siswa, NISN, Kelas</td>
                    <td className="px-4 py-2 text-slate-600">Tidak diubah (NISN dijaga sebagai teks)</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 font-mono">E</td>
                    <td className="px-4 py-2">Nilai → Asli</td>
                    <td className="px-4 py-2 text-slate-600">Tidak diubah (sumber perhitungan)</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 font-mono font-semibold text-teal-800">F – G</td>
                    <td className="px-4 py-2 font-medium text-teal-900">Penyesuaian & Status</td>
                    <td className="px-4 py-2 text-teal-800 font-medium">Diisi otomatis tanpa mengubah gaya sel</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 font-mono">Sheet 2</td>
                    <td className="px-4 py-2">Catatan Penyesuaian</td>
                    <td className="px-4 py-2 text-slate-600">Dibuat otomatis berisi parameter, statistik & override</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
