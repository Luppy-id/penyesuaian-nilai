import { Edit3, Trash2 } from 'lucide-react';
import { formatNumId } from '../lib/katrol';
import type { AdjustedStudent, GroupStatistics } from '../lib/types';

interface DetailedStatsSectionProps {
  overallStats: GroupStatistics;
  classStats: GroupStatistics[];
  overriddenStudents: AdjustedStudent[];
  onEditOverride: (student: AdjustedStudent) => void;
  onRemoveOverride: (studentId: string) => void;
}

export function DetailedStatsSection({
  overallStats,
  classStats,
  overriddenStudents,
  onEditOverride,
  onRemoveOverride,
}: DetailedStatsSectionProps) {
  const rows = [overallStats, ...classStats];

  return (
    <div className="space-y-6">
      {/* Statistik Detail Per Kelas & Total */}
      <section
        id="statistik"
        aria-label="Statistik Detail Sebelum dan Sesudah"
        className="bg-white border border-slate-200 rounded-xl overflow-hidden"
      >
        <div className="p-5 border-b border-slate-200">
          <h2 className="text-base font-bold text-slate-900">
            Statistik Lengkap Sebelum vs Sesudah
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Dihitung dari siswa peserta ujian (nilai asli &gt; 0). Data ini turut dicatat di
            Sheet 2 &ldquo;Catatan Penyesuaian&rdquo; saat ekspor Excel.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-3 pl-5 pr-3 whitespace-nowrap">Kelompok</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Peserta</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Rata-rata</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Median</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Simp. Baku</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Min – Maks</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Tuntas</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Naik / Rata2 / Maks</th>
                <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">Baru Tuntas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((st) => {
                const isTotal = st.groupName === 'Seluruh Angkatan';
                return (
                  <tr
                    key={st.groupName}
                    className={isTotal ? 'bg-teal-50/40 font-semibold text-slate-900' : 'text-slate-700 hover:bg-slate-50/70'}
                  >
                    <td className="py-3 pl-5 pr-3 whitespace-nowrap">
                      {st.groupName}
                      {st.jumlahTidakAdaNilai > 0 && (
                        <span className="block text-[11px] font-normal text-slate-500">
                          {st.jumlahTidakAdaNilai} tdk ada nilai
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      {st.jumlahPeserta}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      <span className="text-slate-400">{formatNumId(st.rataRataSebelum)}</span>
                      <span className="mx-1 text-slate-400">→</span>
                      <span className="text-slate-900">{formatNumId(st.rataRataSesudah)}</span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      <span className="text-slate-400">{formatNumId(st.medianSebelum, 1)}</span>
                      <span className="mx-1 text-slate-400">→</span>
                      <span className="text-slate-900">{formatNumId(st.medianSesudah, 1)}</span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      <span className="text-slate-400">{formatNumId(st.simpanganBakuSebelum)}</span>
                      <span className="mx-1 text-slate-400">→</span>
                      <span className="text-slate-900">{formatNumId(st.simpanganBakuSesudah)}</span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      <span className="text-slate-400">
                        {st.minSebelum ?? '—'}–{st.maxSebelum ?? '—'}
                      </span>
                      <span className="mx-1 text-slate-400">→</span>
                      <span className="text-slate-900">
                        {st.minSesudah ?? '—'}–{st.maxSesudah ?? '—'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      <span className="text-slate-400">
                        {st.tuntasSebelum} ({formatNumId(st.persenTuntasSebelum, 0)}%)
                      </span>
                      <span className="mx-1 text-slate-400">→</span>
                      <span className="text-teal-800 font-semibold">
                        {st.tuntasSesudah} ({formatNumId(st.persenTuntasSesudah, 0)}%)
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      {st.jumlahSiswaNaik} · +{formatNumId(st.rataRataKenaikan, 1)} · +{st.kenaikanTerbesar}
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right font-mono tabular-nums whitespace-nowrap text-emerald-700 font-semibold">
                      +{st.baruTuntas}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Audit Trail Override Manual */}
      <section
        id="audit-override"
        aria-label="Catatan Audit Override Manual"
        className="bg-white border border-slate-200 rounded-xl overflow-hidden"
      >
        <div className="p-5 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Catatan Audit Override Manual ({overriddenStudents.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Setiap penyesuaian manual di luar rumus otomatis tercatat di sini dan disertakan
              pada dokumen transparansi Excel.
            </p>
          </div>
        </div>

        {overriddenStudents.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">
            Belum ada override manual. Seluruh siswa saat ini menggunakan perhitungan otomatis
            yang seragam. Klik tombol <strong className="font-medium text-slate-700">Override</strong> pada
            baris siswa di tabel untuk mencatat penyesuaian khusus.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 pl-5 pr-3">Nama Siswa</th>
                  <th className="py-2.5 px-3">NISN</th>
                  <th className="py-2.5 px-3">Kelas</th>
                  <th className="py-2.5 px-3 text-right">Asli</th>
                  <th className="py-2.5 px-3 text-right">Otomatis</th>
                  <th className="py-2.5 px-3 text-right">Override</th>
                  <th className="py-2.5 px-3">Alasan</th>
                  <th className="py-2.5 pl-3 pr-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {overriddenStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pl-5 pr-3 font-medium text-slate-900">{s.nama}</td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-xs text-slate-600">
                      {s.nisn || '—'}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-700">{s.kelas}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                      {s.nilaiAsli}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-500">
                      {s.nilaiKatrolOtomatis}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-sky-800">
                      {s.nilaiPenyesuaian}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-700 max-w-xs">
                      {s.overrideAlasan}
                    </td>
                    <td className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEditOverride(s)}
                          aria-label={`Edit override ${s.nama}`}
                          className="p-1.5 text-slate-600 hover:text-teal-800 hover:bg-slate-100 rounded-md transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveOverride(s.id)}
                          aria-label={`Hapus override ${s.nama}`}
                          className="p-1.5 text-slate-600 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
