import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { computeHistogramBins, formatNumId } from '../lib/katrol';
import type { AdjustedStudent, GroupStatistics } from '../lib/types';

interface ChartsSectionProps {
  students: AdjustedStudent[];
  classStats: GroupStatistics[];
  kkm: number;
}

export function ChartsSection({ students, classStats, kkm }: ChartsSectionProps) {
  const histogramData = computeHistogramBins(students);

  // Locate the bin where KKM sits for the histogram vertical reference line
  const kkmBinLabel =
    histogramData.find((bin) => kkm >= bin.min && kkm <= bin.max)?.label ?? '61–70';

  const classChartData = classStats.map((st) => ({
    kelas: st.groupName,
    Sebelum: st.rataRataSebelum !== null ? Number(st.rataRataSebelum.toFixed(2)) : 0,
    Sesudah: st.rataRataSesudah !== null ? Number(st.rataRataSesudah.toFixed(2)) : 0,
  }));

  return (
    <section id="grafik" aria-label="Grafik Distribusi dan Rata-rata Kelas" className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      {/* Histogram Distribusi Nilai */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 min-w-0">
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900">
            Distribusi Nilai Sebelum vs Sesudah
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Jumlah peserta ujian per rentang 10 poin · Garis putus menandai rentang KKM ({kkm})
          </p>
        </div>

        <div className="w-full h-[270px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={histogramData}
              margin={{ top: 18, right: 12, left: -16, bottom: 4 }}
              barGap={2}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="label"
                interval={0}
                tick={{ fontSize: 10, fill: '#475569' }}
                axisLine={{ stroke: '#CBD5E1' }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: '#475569' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: '#F1F5F9' }}
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#CBD5E1',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
                formatter={(value, name) => [`${value} siswa`, name === 'sebelum' ? 'Sebelum' : 'Sesudah']}
                labelFormatter={(label) => `Rentang Nilai ${label}`}
              />
              <Legend
                iconType="square"
                wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                formatter={(val) => (val === 'sebelum' ? 'Nilai Asli' : 'Nilai Penyesuaian')}
              />
              <ReferenceLine
                x={kkmBinLabel}
                stroke="#D97706"
                strokeDasharray="4 4"
                strokeWidth={1.5}
                label={{
                  value: `KKM ${kkm}`,
                  position: 'top',
                  fill: '#B45309',
                  fontSize: 11,
                  fontWeight: 600,
                }}
              />
              <Bar dataKey="sebelum" name="sebelum" fill="#94A3B8" radius={[3, 3, 0, 0]} />
              <Bar dataKey="sesudah" name="sesudah" fill="#0F766E" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Rata-rata Per Kelas */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 min-w-0">
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900">
            Rata-rata Nilai Per Kelas
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Perbandingan rata-rata sebelum dan sesudah katrol terhadap garis KKM ({kkm})
          </p>
        </div>

        <div className="w-full h-[270px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={classChartData}
              margin={{ top: 18, right: 56, left: -12, bottom: 4 }}
              barGap={4}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="kelas"
                tick={{ fontSize: 11, fill: '#475569' }}
                axisLine={{ stroke: '#CBD5E1' }}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fontSize: 11, fill: '#475569' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: '#F1F5F9' }}
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#CBD5E1',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
                formatter={(value, name) => [
                  formatNumId(typeof value === 'number' ? value : Number(value)),
                  name === 'Sebelum' ? 'Rata-rata Asli' : 'Rata-rata Penyesuaian',
                ]}
              />
              <Legend
                iconType="square"
                wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                formatter={(val) => (val === 'Sebelum' ? 'Rata-rata Asli' : 'Rata-rata Penyesuaian')}
              />
              <ReferenceLine
                y={kkm}
                stroke="#D97706"
                strokeDasharray="4 4"
                strokeWidth={1.5}
                label={{
                  value: `KKM ${kkm}`,
                  position: 'right',
                  fill: '#B45309',
                  fontSize: 11,
                  fontWeight: 600,
                }}
              />
              <Bar dataKey="Sebelum" name="Sebelum" fill="#0284C7" fillOpacity={0.45} radius={[3, 3, 0, 0]} maxBarSize={36} />
              <Bar dataKey="Sesudah" name="Sesudah" fill="#0F766E" radius={[3, 3, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
