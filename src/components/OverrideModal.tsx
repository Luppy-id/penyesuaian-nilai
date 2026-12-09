import React, { useEffect, useState } from 'react';
import { AlertCircle, Trash2, X } from 'lucide-react';
import { validateManualOverride } from '../lib/katrol';
import type { AdjustedStudent, KatrolParams } from '../lib/types';

interface OverrideModalProps {
  student: AdjustedStudent | null;
  params: KatrolParams;
  onSave: (studentId: string, nilaiOverride: number, alasan: string) => void;
  onRemove: (studentId: string) => void;
  onClose: () => void;
}

export function OverrideModal({
  student,
  params,
  onSave,
  onRemove,
  onClose,
}: OverrideModalProps) {
  const [nilaiStr, setNilaiStr] = useState('');
  const [alasan, setAlasan] = useState('');
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (student) {
      setNilaiStr(
        student.nilaiPenyesuaian !== null
          ? String(student.nilaiPenyesuaian)
          : student.nilaiAsli !== null
            ? String(student.nilaiAsli)
            : ''
      );
      setAlasan(student.overrideAlasan ?? '');
      setTouched(false);
    }
  }, [student]);

  useEffect(() => {
    if (!student) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [student, onClose]);

  if (!student) return null;

  const parsedValue = nilaiStr.trim() === '' ? Number.NaN : Number(nilaiStr);
  const validation = validateManualOverride(student, parsedValue, alasan, params);
  const minAllowed = student.nilaiAsli ?? 0;
  const maxAllowed = Math.max(params.nilaiMaksimal, minAllowed);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!validation.valid) return;
    onSave(student.id, parsedValue, alasan.trim());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="override-modal-title"
        className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <h2 id="override-modal-title" className="text-base font-bold text-slate-900">
            Override Manual Nilai Siswa
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog override"
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Student summary */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1 text-xs">
            <p className="text-sm font-semibold text-slate-900">{student.nama}</p>
            <p className="text-slate-600 font-mono tabular-nums">
              NISN {student.nisn || '—'} · {student.kelas}
            </p>
            <div className="pt-2 mt-2 border-t border-slate-200 flex items-center justify-between text-slate-700 font-mono tabular-nums">
              <span>Nilai Asli: <strong>{student.nilaiAsli}</strong></span>
              <span>Katrol Otomatis: <strong>{student.nilaiKatrolOtomatis}</strong></span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="override-score-input"
              className="block text-sm font-medium text-slate-800"
            >
              Nilai Penyesuaian Baru
            </label>
            <input
              id="override-score-input"
              type="number"
              min={minAllowed}
              max={maxAllowed}
              step={1}
              value={nilaiStr}
              onChange={(e) => {
                setNilaiStr(e.target.value);
                setTouched(true);
              }}
              className="w-full px-3 py-2 font-mono tabular-nums text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-700"
            />
            <p className="text-xs text-slate-500 tabular-nums">
              Rentang yang diizinkan: {minAllowed} – {maxAllowed} (bilangan bulat, tidak
              boleh di bawah nilai asli maupun melebihi Nilai Maksimal).
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="override-reason-input"
              className="block text-sm font-medium text-slate-800"
            >
              Alasan Override <span className="text-rose-600">*</span>
            </label>
            <textarea
              id="override-reason-input"
              rows={3}
              value={alasan}
              onChange={(e) => {
                setAlasan(e.target.value);
                setTouched(true);
              }}
              placeholder="Contoh: Siswa menyelesaikan tugas perbaikan / remedial tambahan"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-700"
            />
            <p className="text-xs text-slate-500">
              Wajib diisi. Alasan akan ditampilkan pada Sheet 2 &ldquo;Catatan
              Penyesuaian&rdquo; saat ekspor Excel.
            </p>
          </div>

          {touched && !validation.valid && (
            <div
              role="alert"
              className="bg-rose-50 border border-rose-200 rounded-lg p-3 flex items-start gap-2.5 text-xs text-rose-900"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
              <ul className="space-y-1 list-disc list-inside">
                {validation.errors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="pt-2 flex items-center justify-between gap-3">
            {student.isOverride ? (
              <button
                type="button"
                onClick={() => {
                  onRemove(student.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-lg transition-colors whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Hapus Override</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
              >
                Simpan Override
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
