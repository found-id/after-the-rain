# Lanjutan After the Rain
Catatan per 30 Des 2026.

## Selesai di putaran ini
- [x] **Crash setelah ±1 menit dengan suara menyala** (antrean otomasi audio dan panner HRTF menumpuk), `src/audio/audio.js`
- [x] Cemara dekat berisi dan hijau; batang hutan lebih terang; adaptasi mata di hutan (Pengaturan > Film)
- [x] Dermaga bisa dijalani sampai ujung, dengan suara langkah kayu
- [x] Goresan tetes tajuk yang terlalu tebal di dekat kamera
- [x] `MAINKAN.bat`, Microsoft Edge, layar penuh, batas FPS, kecepatan jalan/lari, sensitivitas, balik Y, volume tiap suara

- [x] Freeze awal hilang (suara dan langit di worker, shader disiapkan bertahap), unduhan 44 → 12 MB, kualitas otomatis, layar Mulai (31 Des 2026). Versi sebelumnya: tag git `web-v1`
- [x] Rilis: `node tools/build.mjs`; kirim ke VPS: `sh tools/kirim.sh` (rain.foundid.cv)

## Perlu dicek kamu
- [ ] Dengarkan kualitas suaranya
- [ ] Catat bagian yang masih kaku, jelek, atau sepi
- [ ] Kirim screenshot video TikTok (tautannya tidak bisa dibaca)

## Masih terbuka
- [ ] Sudut kiri pohon ke arah hutan masih 48 FPS di Tinggi 1080p tanpa resolusi otomatis (GPU 18 ms; MSAA ±4 ms, hutan ±5 ms). LOD daun mengurangi segitiga tetapi belum menaikkan FPS.
- [ ] Refleksi screen-space, parallax occlusion, KTX2/streaming tekstur
- [ ] Suara khusus saat menginjak genangan
- [ ] Belum diuji: layar sentuh, target FPS, kehalusan kamera, ayunan kepala

## Setelah versi web memuaskan
- [ ] Pilih engine berikutnya. Saran awal: Unreal Engine 5; bandingkan dengan Godot.
