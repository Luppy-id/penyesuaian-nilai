# Penyesuaian Nilai

Aplikasi bantu bagi pendidik untuk **mengonversi, menormalisasi, dan melakukan katrol nilai (grade curving)** pada skor mentah hasil evaluasi siswa secara otomatis, cepat, dan objektif.

Dengan aplikasi ini guru tidak perlu lagi menyusun rumus manual di spreadsheet: cukup masukkan nilai asli, pilih metode, dan hasil penyesuaian langsung tersedia.

## Fitur

- Penyesuaian nilai dengan beberapa metode:
  - **Skala linear (min-max):** nilai terendah dan tertinggi dipetakan ke batas yang ditentukan, jarak antar siswa tetap proporsional.
  - **Berbasis nilai tertinggi:** nilai tertinggi dijadikan 100, nilai lain menyesuaikan.
  - **Berbasis nilai rata-rata:** nilai digeser agar rata-rata kelas mencapai target.
- Nilai hasil katrol tidak pernah lebih rendah dari nilai asli dan tidak melebihi batas maksimum.
- Proses cepat untuk satu kelas penuh sekaligus.

> Sesuaikan daftar fitur di atas dengan kondisi aplikasi yang sebenarnya.

## Teknologi

- [Vite](https://vitejs.dev/) + TypeScript
- [Bun](https://bun.sh/) sebagai package manager
- Dibuat dari template [Google AI Studio](https://github.com/google-gemini/aistudio-repository-template)

## Persyaratan

- [Bun](https://bun.sh/) (atau Node.js 18+ bila memakai npm)

## Instalasi dan Menjalankan

1. Clone repositori:

   ```bash
   git clone https://github.com/Luppy-id/penyesuaian-nilai.git
   cd penyesuaian-nilai
   ```

2. Pasang dependensi:

   ```bash
   bun install
   ```

3. Salin file environment, lalu isi nilainya sesuai kebutuhan:

   ```bash
   cp .env.example .env.local
   ```

4. Jalankan mode pengembangan:

   ```bash
   bun run dev
   ```

   Buka alamat yang tampil di terminal (biasanya `http://localhost:3000` atau `http://localhost:5173`).

5. Build untuk produksi:

   ```bash
   bun run build
   ```

## Cara Penggunaan

1. Masukkan atau tempel daftar nilai asli siswa.
2. Pilih metode penyesuaian.
3. Atur parameter, misalnya nilai minimum, nilai maksimum, atau target rata-rata.
4. Lihat hasil katrol dan bandingkan dengan nilai asli.
5. Salin atau ekspor hasilnya ke buku nilai atau Excel.

## Rumus yang Digunakan

**Skala linear (min-max)**

```
nilai_baru = batas_bawah + (nilai - nilai_min) / (nilai_maks - nilai_min) × (batas_atas - batas_bawah)
```

**Berbasis nilai tertinggi**

```
nilai_baru = nilai / nilai_maks × 100
```

**Berbasis rata-rata (z-score)**

```
nilai_baru = target_rata2 + (nilai - rata2_kelas) / simpangan_baku × target_simpangan
```

Pada semua metode, hasil dibulatkan dan dibatasi maksimal 100, serta tidak boleh lebih rendah dari nilai asli.

## Struktur Proyek

```
penyesuaian-nilai/
├── src/              # Kode sumber aplikasi
├── index.html        # Titik masuk aplikasi
├── metadata.json     # Metadata aplikasi AI Studio
├── package.json      # Dependensi dan skrip
├── vite.config.ts    # Konfigurasi Vite
├── tsconfig.json     # Konfigurasi TypeScript
└── .env.example      # Contoh variabel environment
```

## Catatan

- Gunakan satu metode yang sama untuk seluruh siswa dalam satu kelas agar penilaian tetap adil.
- Jangan commit file `.env.local` karena dapat berisi kunci rahasia.

## Kontribusi

Saran dan perbaikan sangat diterima. Silakan buka *issue* atau kirim *pull request*.

## Lisensi

Proyek ini dirilis di bawah [Lisensi MIT](LICENSE).
