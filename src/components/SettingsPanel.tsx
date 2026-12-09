import { useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { formatNumId, KATROL_METHODS } from '../lib/katrol';
import type { GroupMeta, KatrolMethod, KatrolParams } from '../lib/types';

interface SettingsPanelProps {
  params: KatrolParams;
  onChange: (next: KatrolParams) => void;
  onResetParams: () => void;
  groupMeta: GroupMeta[];
  classCount: number;
}

interface NumericSliderFieldProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  hint?: string;
  disabled?: boolean;
  hasError?: boolean;
  onChange: (val: number) => void;
}

function NumericSliderField({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  hint,
  disabled = false,
  hasError = false,
  onChange,
}: NumericSliderFieldProps) {
  const handleNumberChange = (raw: string) => {
    if (raw === '') {
      onChange(Number.NaN);
      return;
    }
    const parsed = Number(raw);
    onChange(parsed);
  };

  const sliderVal = Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <label
          htmlFor={id}
          className={`text-sm font-medium ${disabled ? 'text-slate-400' : 'text-slate-800'}`}
        >
          {label}
        </label>
        <div className="flex items-center gap-1.5 shrink-0">
          <input
            id={id}
            type="number"
            min={min}
            max={max}
            step={step}
            disabled={disabled}
            value={Number.isFinite(value) ? value : ''}
            onChange={(e) => handleNumberChange(e.target.value)}
            className={`w-20 px-2.5 py-1 text-right font-mono tabular-nums text-sm rounded-md border bg-white transition-colors focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-700 disabled:bg-slate-100 disabled:text-slate-400 ${
              hasError ? 'border-rose-500 text-rose-900 bg-rose-50/40' : 'border-slate-300 text-slate-900'
            }`}
          />
          {unit && <span className="text-xs text-slate-500 w-7">{unit}</span>}
        </div>
      </div>

      <input
        type="range"
        aria-label={`Slider ${label}`}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        value={sliderVal}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 bg-slate-200 rounded-lg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
      />

      {hint && <p className="text-xs text-slate-500 leading-relaxed">{hint}</p>}
    </div>
  );
}

export function SettingsPanel({
  params,
  onChange,
  onResetParams,
  groupMeta,
  classCount,
}: SettingsPanelProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const update = <K extends keyof KatrolParams>(key: K, val: KatrolParams[K]) => {
    onChange({ ...params, [key]: val });
  };

  const minErr =
    !Number.isFinite(params.nilaiMinimal) ||
    params.nilaiMinimal < 0 ||
    (Number.isFinite(params.kkm) && params.nilaiMinimal >= params.kkm);
  const kkmErr =
    !Number.isFinite(params.kkm) ||
    (Number.isFinite(params.nilaiMinimal) && params.nilaiMinimal >= params.kkm) ||
    (Number.isFinite(params.nilaiMaksimal) && params.kkm > params.nilaiMaksimal);
  const maxErr =
    !Number.isFinite(params.nilaiMaksimal) ||
    params.nilaiMaksimal > 100 ||
    (Number.isFinite(params.kkm) && params.kkm > params.nilaiMaksimal);

  const activeMethod = KATROL_METHODS.find((m) => m.id === params.metode)!;

  return (
    <aside aria-label="Panel Pengaturan Penyesuaian" className="w-full">
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden lg:sticky lg:top-20 lg:max-h-[calc(100vh-5.5rem)] lg:flex lg:flex-col">
        {/* Header — clickable accordion toggle on mobile */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0 bg-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <SlidersHorizontal className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 whitespace-nowrap">
                Pengaturan Katrol
              </h2>
              <p className="text-xs text-slate-500 truncate lg:hidden">
                KKM {Number.isFinite(params.kkm) ? params.kkm : '—'} · Maks{' '}
                {Number.isFinite(params.nilaiMaksimal) ? params.nilaiMaksimal : '—'} ·{' '}
                {activeMethod.nama}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onResetParams}
              title="Kembalikan pengaturan ke nilai awal"
              className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="settings-panel-body"
              className="lg:hidden inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-md transition-colors whitespace-nowrap"
            >
              <span>{mobileOpen ? 'Tutup' : 'Ubah'}</span>
              {mobileOpen ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Body */}
        <div
          id="settings-panel-body"
          className={`${mobileOpen ? 'block' : 'hidden'} lg:block lg:overflow-y-auto divide-y divide-slate-100`}
        >
          {/* Section 1: Batas Nilai */}
          <div className="p-5 space-y-5">
            <h3 className="text-xs font-semibold text-slate-500 tracking-wide">
              Batas Nilai & Ketuntasan
            </h3>

            <NumericSliderField
              id="input-kkm"
              label="KKM / Batas Tuntas"
              value={params.kkm}
              min={1}
              max={100}
              hasError={kkmErr}
              hint='Nilai akhir ≥ KKM berstatus "Tuntas".'
              onChange={(v) => update('kkm', v)}
            />

            <NumericSliderField
              id="input-nilai-maksimal"
              label="Nilai Maksimal"
              value={params.nilaiMaksimal}
              min={1}
              max={100}
              hasError={maxErr}
              hint="Batas atas hasil katrol. Nilai asli di atas angka ini tetap dipertahankan."
              onChange={(v) => update('nilaiMaksimal', v)}
            />

            <NumericSliderField
              id="input-nilai-minimal"
              label="Nilai Minimal"
              value={params.nilaiMinimal}
              min={0}
              max={99}
              hasError={minErr}
              hint="Batas bawah nilai akhir peserta ujian (0 = nonaktif)."
              onChange={(v) => update('nilaiMinimal', v)}
            />
          </div>

          {/* Section 2: Pengendalian Kenaikan */}
          <div className="p-5 space-y-5">
            <h3 className="text-xs font-semibold text-slate-500 tracking-wide">
              Pengendalian Kenaikan
            </h3>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="toggle-batas-kenaikan"
                  className="text-sm font-medium text-slate-800 cursor-pointer"
                >
                  Aktifkan Batas Kenaikan Maksimal
                </label>
                <input
                  id="toggle-batas-kenaikan"
                  type="checkbox"
                  checked={params.batasKenaikanAktif}
                  onChange={(e) => update('batasKenaikanAktif', e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 accent-teal-700 text-teal-700 focus:ring-teal-600 cursor-pointer"
                />
              </div>

              <NumericSliderField
                id="input-batas-kenaikan"
                label="Maksimal Kenaikan"
                value={params.batasKenaikanMaksimal}
                min={0}
                max={50}
                unit="poin"
                disabled={!params.batasKenaikanAktif}
                hint={
                  params.batasKenaikanAktif
                    ? 'Membatasi tambahan poin per siswa, kecuali diprioritaskan oleh Nilai Minimal.'
                    : 'Batas kenaikan dimatikan — tidak ada batas tambahan poin per siswa.'
                }
                onChange={(v) => update('batasKenaikanMaksimal', v)}
              />
            </div>

            <NumericSliderField
              id="input-batas-atas-tanpa-katrol"
              label="Batas Atas Tanpa Katrol"
              value={params.batasAtasTanpaKatrol}
              min={0}
              max={100}
              hint="Nilai asli ≥ angka ini tidak dinaikkan lagi."
              onChange={(v) => update('batasAtasTanpaKatrol', v)}
            />
          </div>

          {/* Section 3: Cakupan */}
          <div className="p-5 space-y-3">
            <h3 className="text-xs font-semibold text-slate-500 tracking-wide">
              Cakupan Penyesuaian
            </h3>
            <div
              role="group"
              aria-label="Pilih cakupan penyesuaian"
              className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg"
            >
              <button
                type="button"
                onClick={() => update('cakupan', 'angkatan')}
                aria-pressed={params.cakupan === 'angkatan'}
                className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  params.cakupan === 'angkatan'
                    ? 'bg-white text-teal-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Satu Angkatan
              </button>
              <button
                type="button"
                onClick={() => update('cakupan', 'per_kelas')}
                aria-pressed={params.cakupan === 'per_kelas'}
                className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  params.cakupan === 'per_kelas'
                    ? 'bg-white text-teal-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Per Kelas ({classCount})
              </button>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              {params.cakupan === 'angkatan'
                ? 'Direkomendasikan saat soal ujian sama — perlakuan seragam untuk seluruh kelas.'
                : 'Catatan: penyesuaian per kelas bisa menghasilkan nilai akhir berbeda untuk nilai asli yang sama antar kelas.'}
            </p>
          </div>

          {/* Section 4: Metode Katrol */}
          <div className="p-5 space-y-4">
            <h3 className="text-xs font-semibold text-slate-500 tracking-wide">
              Metode Katrol
            </h3>

            <div className="space-y-1.5" role="radiogroup" aria-label="Pilih metode katrol">
              {KATROL_METHODS.map((m) => {
                const isSelected = params.metode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => update('metode', m.id as KatrolMethod)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors ${
                      isSelected
                        ? 'border-teal-700 bg-teal-50/60 text-slate-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{m.nama}</span>
                      {m.rekomendasi && (
                        <span className="text-xs font-semibold text-teal-800">
                          Rekomendasi
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs font-mono text-slate-500 truncate">
                      {m.rumus}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Active Method Description & Specific Controls */}
            <div className="pt-3 border-t border-slate-100 space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                {activeMethod.penjelasan}
              </p>

              {params.metode === 'proporsional' && (
                <NumericSliderField
                  id="input-faktor-k"
                  label="Faktor Proporsional (k)"
                  value={params.faktorK}
                  min={0}
                  max={1}
                  step={0.01}
                  hint="Semakin besar k (0,00 – 1,00), semakin besar dorongan kenaikan menuju Nilai Maksimal."
                  onChange={(v) => update('faktorK', v)}
                />
              )}

              {params.metode === 'tambah_tetap' && (
                <NumericSliderField
                  id="input-poin-tetap"
                  label="Tambahan Poin (X)"
                  value={params.poinTetap}
                  min={0}
                  max={50}
                  step={1}
                  unit="poin"
                  hint="Poin tetap yang ditambahkan ke setiap siswa peserta ujian."
                  onChange={(v) => update('poinTetap', v)}
                />
              )}

              {params.metode === 'target_rata_rata' && (
                <div className="space-y-3">
                  <NumericSliderField
                    id="input-target-rata"
                    label="Target Rata-rata"
                    value={params.targetRataRata}
                    min={1}
                    max={100}
                    step={0.5}
                    hint="Aplikasi mencari nilai k (metode Proporsional) secara otomatis lewat binary search."
                    onChange={(v) => update('targetRataRata', v)}
                  />
                  {groupMeta.length > 0 && (
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1 text-xs">
                      <p className="font-semibold text-slate-700">
                        Hasil Pencarian Otomatis (k):
                      </p>
                      {groupMeta.map((g) => (
                        <div
                          key={g.groupName}
                          className="flex items-center justify-between gap-2 text-slate-600 tabular-nums"
                        >
                          <span className="truncate">{g.groupName}</span>
                          <span className="font-mono text-slate-900 shrink-0">
                            k = {formatNumId(g.resolvedK ?? null, 3)} · rata2{' '}
                            {formatNumId(g.targetAchievedAvg ?? null)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            {/* Mobile-only Reset button inside expanded drawer */}
            <div className="pt-3 border-t border-slate-100 lg:hidden">
              <button
                type="button"
                onClick={onResetParams}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Pengaturan & Override</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
