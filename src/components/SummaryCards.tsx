import { ArrowRight } from 'lucide-react';
import { formatNumId } from '../lib/katrol';
import type { GroupStatistics } from '../lib/types';

interface SummaryCardsProps {
  stats: GroupStatistics;
  kkm: number;
}

export function SummaryCards({ stats, kkm }: SummaryCardsProps) {
  const avgDelta =
    stats.rataRataSesudah !== null && stats.rataRataSebelum !== null
      ? stats.rataRataSesudah - stats.rataRataSebelum
      : 0;
  const passDelta = stats.persenTuntasSesudah - stats.persenTuntasSebelum;

  return (
    <section
      id="ringkasan"
      aria-label="Ringkasan Statistik Utama"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        {/* KPI 1: Rata-rata */}
        <div className="p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500">Rata-rata Nilai</p>
          <div className="flex items-baseline gap-2 font-mono tabular-nums">
            <span className="text-base text-slate-400">
              {formatNumId(stats.rataRataSebelum)}
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
            <span className="text-2xl font-bold text-slate-900">
              {formatNumId(stats.rataRataSesudah)}
            </span>
          </div>
          <p className="text-xs text-slate-600 tabular-nums">
            <span className={avgDelta > 15 ? 'font-semibold text-amber-700' : 'font-semibold text-teal-700'}>
              +{formatNumId(avgDelta)} poin
            </span>
            <span className="text-slate-400"> · </span>
            <span>Median {formatNumId(stats.medianSesudah, 1)}</span>
          </p>
        </div>

        {/* KPI 2: Ketuntasan */}
        <div className="p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500">
            Ketuntasan (≥ KKM {kkm})
          </p>
          <div className="flex items-baseline gap-2 font-mono tabular-nums">
            <span className="text-base text-slate-400">
              {formatNumId(stats.persenTuntasSebelum, 1)}%
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
            <span className="text-2xl font-bold text-slate-900">
              {formatNumId(stats.persenTuntasSesudah, 1)}%
            </span>
          </div>
          <p className="text-xs text-slate-600 tabular-nums">
            <span className="font-semibold text-teal-700">
              {stats.tuntasSesudah}/{stats.jumlahPeserta} peserta
            </span>
            <span className="text-slate-400"> · </span>
            <span>+{formatNumId(passDelta, 1)}%</span>
          </p>
        </div>

        {/* KPI 3: Kenaikan */}
        <div className="p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500">Statistik Kenaikan</p>
          <div className="flex items-baseline gap-2 font-mono tabular-nums">
            <span className="text-2xl font-bold text-slate-900">
              +{formatNumId(stats.rataRataKenaikan)}
            </span>
            <span className="text-xs font-sans text-slate-500">rata-rata</span>
          </div>
          <p className="text-xs text-slate-600 tabular-nums">
            <span>{stats.jumlahSiswaNaik} siswa naik</span>
            <span className="text-slate-400"> · </span>
            <span>Maks +{stats.kenaikanTerbesar} poin</span>
          </p>
        </div>

        {/* KPI 4: Baru Tuntas */}
        <div className="p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500">Baru Tuntas karena Katrol</p>
          <div className="flex items-baseline gap-2 font-mono tabular-nums">
            <span className="text-2xl font-bold text-teal-800">
              +{stats.baruTuntas}
            </span>
            <span className="text-xs font-sans text-slate-500">siswa</span>
          </div>
          <p className="text-xs text-slate-600 tabular-nums">
            <span>
              Rentang {stats.minSesudah ?? '—'}–{stats.maxSesudah ?? '—'}
            </span>
            {stats.jumlahTidakAdaNilai > 0 && (
              <>
                <span className="text-slate-400"> · </span>
                <span>{stats.jumlahTidakAdaNilai} tdk ada nilai</span>
              </>
            )}
          </p>
        </div>
      </div>
    </section>
  );
}
