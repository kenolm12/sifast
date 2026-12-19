# SIFAST — Smart Attendance

Aplikasi dashboard admin absensi sekolah berbasis React + Vite + Firebase.

## Status fitur
- Login admin melalui Firebase Authentication (email/password).
- Dashboard statistik kehadiran hari ini.
- Tambah, cari, dan hapus data siswa.
- Akses kamera melalui HTTPS.
- Konfirmasi absensi oleh admin setelah pemeriksaan identitas langsung.
- Cegah absensi ganda pada tanggal yang sama (pemeriksaan aplikasi).
- Ekspor daftar absensi hari ini ke CSV.
- Firestore realtime listener.

**Penting:** fitur kamera pada versi ini hanya menampilkan preview. Tidak ada pengenalan identitas wajah otomatis, face embedding, atau penyimpanan foto biometrik. Jangan menganggap preview kamera sebagai hasil verifikasi wajah. Untuk siswa di bawah umur, penggunaan biometrik memerlukan penilaian dampak perlindungan data, persetujuan wali yang sah, dasar pemrosesan yang jelas, pembatasan akses/retensi, dan alternatif non-biometrik. Integrasi face matching tidak disertakan dalam starter ini.

## 1. Persiapan Firebase
1. Buat project di https://console.firebase.google.com/
2. Tambahkan aplikasi Web dan salin konfigurasi Firebase.
3. Authentication → Sign-in method → aktifkan Email/Password.
4. Authentication → Users → Add user untuk membuat akun admin.
5. Firestore Database → Create database.
6. Salin `firestore.rules` ke Firestore → Rules dan ganti `GANTI_DENGAN_EMAIL_ADMIN` dengan email admin yang persis.
7. Publish rules.

Jangan membuat pendaftaran admin publik. Buat akun admin dari Firebase Console dan batasi email admin melalui Firestore Rules. Untuk beberapa admin, tambahkan email yang diizinkan di fungsi `isAdmin()`.

## 2. Jalankan lokal (HP atau laptop)
Perlu Node.js 20+.
```bash
npm install
cp .env.example .env
```
Isi `.env` dengan nilai dari Firebase Project settings → Your apps. Lalu:
```bash
npm run dev -- --host 0.0.0.0
```
Buka alamat yang ditampilkan Vite. Kamera memerlukan localhost atau HTTPS.

## 3. Deploy GitHub Pages
1. Upload seluruh isi project ke repository GitHub, branch `main`.
2. Repository → Settings → Secrets and variables → Actions → New repository secret.
3. Tambahkan enam secrets dengan nama persis:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
4. Settings → Pages → Build and deployment → Source: **GitHub Actions**.
5. Push ke branch `main`, lalu cek tab Actions sampai workflow sukses.
6. Buka URL GitHub Pages yang ditampilkan workflow.

## 4. Catatan keamanan sebelum produksi
- Firebase Web API key bukan password; perlindungan data dilakukan dengan Authentication, Firestore Security Rules, dan konfigurasi project.
- Batasi akun admin, aktifkan MFA bila tersedia, dan jangan bagikan kredensial.
- Tambahkan App Check, audit log, backup, kebijakan retensi dan prosedur koreksi absensi sebelum pemakaian sekolah.
- Aturan contoh membatasi akses berdasarkan email admin. Untuk sistem lebih besar, gunakan custom claims yang diberikan oleh lingkungan admin tepercaya.
- Cegah duplikasi yang kuat sebaiknya memakai Cloud Functions/transaction dengan kunci siswa+tanggal, bukan hanya pemeriksaan di browser.
- GitHub Pages adalah hosting frontend statis. Firebase tetap menjadi backend.
