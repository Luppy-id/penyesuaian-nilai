import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  Edit3,
  MinusCircle,
  Search,
  XCircle,
} from 'lucide-react';
import type { AdjustedStudent } from '../lib/types';

interface StudentTableProps {
  students: AdjustedStudent[];
  classes: string[];
  onOpenOverride: (student: AdjustedStudent) => void;
}

type SortKey = 'no' | 'nama' | 'kelas' | 'nilaiAsli' | 'nilaiPenyesuaian' | 'selisih' | 'statusAkhir';
type SortDir = 'asc' | 'desc';
type StatusFilter = 'all' | 'Tuntas' | 'Belum Tuntas' | 'Tidak ada nilai' | 'override';

export function StudentTable({ students, classes, onOpenOverride }: StudentTableProps) {
  const [search, setSearch] = useState('');
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortKey, setSortKey] = useState<SortKey>('no');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'nilaiAsli' || key === 'nilaiPenyesuaian' || key === 'selisih' ? 'desc' : 'asc');
    }
  };

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();

    const filtered = students.filter((s) => {
      if (selectedClass !== 'all' && s.kelas !== selectedClass) return false;
      if (statusFilter === 'override' && !s.isOverride) return false;
      if (
        statusFilter !== 'all' &&
        statusFilter !== 'override' &&
        s.statusAkhir !== statusFilter
      ) {
        return false;
      }
      if (q) {
        const matchNama = s.nama.toLowerCase().includes(q);
        const matchNisn = s.nisn.toLowerCase().includes(q);
        const matchKelas = s.kelas.toLowerCase().includes(q);
        if (!matchNama && !matchNisn && !matchKelas) return false;
      }
      return true;
    });

    const mult = sortDir === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      switch (sortKey) {
        case 'no': {
          const na = typeof a.no === 'number' ? a.no : Number(a.no) || a.rowIndex;
          const nb = typeof b.no === 'number' ? b.no : Number(b.no) || b.rowIndex;
          return (na - nb) * mult;
        }
        case 'nama':
          return a.nama.localeCompare(b.nama, 'id') * mult;
        case 'kelas':
          return a.kelas.localeCompare(b.kelas, 'id') * mult;
        case 'nilaiAsli':
          return ((a.nilaiAsli ?? -1) - (b.nilaiAsli ?? -1)) * mult;
        case 'nilaiPenyesuaian':
          return ((a.nilaiPenyesuaian ?? -1) - (b.nilaiPenyesuaian ?? -1)) * mult;
        case 'selisih':
          return ((a.selisih ?? -999) - (b.selisih ?? -999)) * mult;
        case 'statusAkhir':
          return a.statusAkhir.localeCompare(b.statusAkhir, 'id') * mult;
      }
    });
  }, [students, search, selectedClass, statusFilter, sortKey, sortDir]);

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
    );
  };

  return (
    <section
      id="daftar-siswa"
      aria-label="Tabel Pratinjau Nilai Siswa"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      {/* Header & Controls */}
      <div className="p-5 border-b border-slate-200 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Tabel Pratinjau Nilai Siswa
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Menampilkan {filteredAndSorted.length} dari {students.length} siswa
              {selectedClass !== 'all' ? ` · Kelas ${selectedClass}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search input */}
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Cari nama siswa atau NISN"
                placeholder="Cari nama atau NISN..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-56 sm:w-64 pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-700"
              />
            </div>

            {/* Status filter */}
            <select
              aria-label="Filter berdasarkan status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-700"
            >
              <option value="all">Semua Status</option>
              <option value="Tuntas">Tuntas</option>
              <option value="Belum Tuntas">Belum Tuntas</option>
              <option value="Tidak ada nilai">Tidak ada nilai</option>
              <option value="override">Override Manual</option>
            </select>
          </div>
        </div>

        {/* Class filter segmented controls */}
        {classes.length > 1 && (
          <div
            role="group"
            aria-label="Filter berdasarkan kelas"
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit max-w-full"
          >
            <button
              type="button"
              onClick={() => setSelectedClass('all')}
              aria-pressed={selectedClass === 'all'}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                selectedClass === 'all'
                  ? 'bg-white text-teal-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua Kelas
            </button>
            {classes.map((cls) => (
              <button
                key={cls}
                type="button"
                onClick={() => setSelectedClass(cls)}
                aria-pressed={selectedClass === cls}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  selectedClass === cls
                    ? 'bg-white text-teal-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cls}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <th className="py-3 pl-5 pr-2 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => toggleSort('no')}
                  className="inline-flex items-center gap-1 hover:text-slate-900"
                >
                  <span>No</span>
                  {renderSortIcon('no')}
                </button>
              </th>
              <th className="py-3 px-3 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => toggleSort('nama')}
                  className="inline-flex items-center gap-1 hover:text-slate-900"
                >
                  <span>Nama Siswa</span>
                  {renderSortIcon('nama')}
                </button>
              </th>
              <th className="py-3 px-3 whitespace-nowrap">NISN</th>
              <th className="py-3 px-3 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => toggleSort('kelas')}
                  className="inline-flex items-center gap-1 hover:text-slate-900"
                >
                  <span>Kelas</span>
                  {renderSortIcon('kelas')}
                </button>
              </th>
              <th className="py-3 px-3 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => toggleSort('nilaiAsli')}
                  className="inline-flex items-center gap-1 hover:text-slate-900 ml-auto"
                >
                  <span>Asli</span>
                  {renderSortIcon('nilaiAsli')}
                </button>
              </th>
              <th className="py-3 px-3 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => toggleSort('nilaiPenyesuaian')}
                  className="inline-flex items-center gap-1 hover:text-slate-900 ml-auto"
                >
                  <span>Penyesuaian</span>
                  {renderSortIcon('nilaiPenyesuaian')}
                </button>
              </th>
              <th className="py-3 px-3 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => toggleSort('selisih')}
                  className="inline-flex items-center gap-1 hover:text-slate-900 ml-auto"
                >
                  <span>Selisih</span>
                  {renderSortIcon('selisih')}
                </button>
              </th>
              <th className="py-3 px-3 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => toggleSort('statusAkhir')}
                  className="inline-flex items-center gap-1 hover:text-slate-900"
                >
                  <span>Status</span>
                  {renderSortIcon('statusAkhir')}
                </button>
              </th>
              <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">Aksi</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {filteredAndSorted.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-10 px-5 text-center text-sm text-slate-500">
                  Tidak ada siswa yang sesuai dengan kata kunci atau filter saat ini.
                </td>
              </tr>
            ) : (
              filteredAndSorted.map((s) => {
                const newlyPassed =
                  s.statusAsli === 'Belum Tuntas' && s.statusAkhir === 'Tuntas';
                return (
                  <tr
                    key={s.id}
                    className={`hover:bg-slate-50/80 transition-colors ${
                      !s.isParticipating ? 'bg-slate-50/40 text-slate-500' : 'text-slate-800'
                    }`}
                  >
                    <td className="py-2.5 pl-5 pr-2 font-mono tabular-nums text-xs text-slate-500">
                      {s.no}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-slate-900 leading-snug">
                        {s.nama}
                      </div>
                      {(s.isOverride || s.isAboveMaxOriginal || s.exceededCapDueToMin) && (
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                          {s.isOverride && (
                            <span className="inline-flex items-center gap-1 text-sky-800 font-medium">
                              <Edit3 className="w-3 h-3" aria-hidden="true" />
                              <span>Override: {s.overrideAlasan}</span>
                            </span>
                          )}
                          {s.isAboveMaxOriginal && (
                            <span className="inline-flex items-center gap-1 text-amber-800 font-medium">
                              <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                              <span>Asli &gt; Maks (dipertahankan)</span>
                            </span>
                          )}
                          {s.exceededCapDueToMin && (
                            <span className="text-amber-700 font-medium">
                              Prioritas Nilai Minimal
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                      {s.nisn || '—'}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-700 whitespace-nowrap">
                      {s.kelas}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                      {s.nilaiAsli !== null ? s.nilaiAsli : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {s.nilaiPenyesuaian !== null ? s.nilaiPenyesuaian : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      {s.selisih === null ? (
                        <span className="text-slate-400">—</span>
                      ) : s.selisih > 0 ? (
                        <span className="font-semibold text-emerald-700">
                          +{s.selisih}
                        </span>
                      ) : (
                        <span className="text-slate-400">0</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {s.statusAkhir === 'Tuntas' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>
                            Tuntas{newlyPassed ? ' (baru)' : ''}
                          </span>
                        </span>
                      ) : s.statusAkhir === 'Belum Tuntas' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700">
                          <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Belum Tuntas</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                          <MinusCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Tidak ada nilai</span>
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        disabled={!s.isParticipating}
                        onClick={() => onOpenOverride(s)}
                        aria-label={`Override nilai ${s.nama}`}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                          !s.isParticipating
                            ? 'text-slate-300 cursor-not-allowed'
                            : s.isOverride
                              ? 'text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200'
                              : 'text-slate-700 hover:text-teal-900 hover:bg-slate-100 border border-slate-200'
                        }`}
                      >
                        <Edit3 className="w-3 h-3" aria-hidden="true" />
                        <span>{s.isOverride ? 'Ubah' : 'Override'}</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
