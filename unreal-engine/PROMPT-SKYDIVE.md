Tolong pasang Unreal Engine 5 di laptop Windows 11 saya, lalu jalankan pembangun proyek game saya. Kerjakan berurutan, hemat langkah, dan jelaskan dengan bahasa awam.

KONDISI
- Laptop: Ryzen 7 7735HS, RAM 16 GB, RTX 3050 6GB. Kosong: C: ±39 GB, E: ±245 GB (SSD eksternal USB).
- Epic Games Launcher sudah terpasang. Visual Studio Build Tools 2022 (MSVC 14.44) dan Windows SDK 26100 juga sudah ada.
- Proyek: E:\AfterTheRainUE. Kodenya dikerjakan Claude Code.

LANGKAH
1. Buka Epic Games Launcher. Kalau yang login bukan akun saya, BERHENTI dan minta saya logout serta login sendiri. Jangan mengetik, meminta, atau menyimpan password maupun kode OTP. Persetujuan lisensi (EULA) juga saya yang klik.
2. Unreal Engine > Library > + > pilih UE 5 stabil terbaru (bukan Preview). Lokasi: E:\UnrealEngine, sehingga hasilnya E:\UnrealEngine\UE_5.x.
3. Options: centang Core Components saja. Matikan Starter Content, Templates, Engine Source, Editor symbols for debugging, Android, iOS, Linux, dan platform lain. Klik Install dan tunggu sampai selesai.
4. Pastikan file E:\UnrealEngine\UE_5.x\Engine\Binaries\Win64\UnrealEditor.exe ada.
5. Buka Command Prompt biasa (bukan Administrator), jalankan:
   cd /d E:\AfterTheRainUE
   BANGUN.bat > bangun_log.txt 2>&1
   Pertama kali bisa lama. Jangan tutup jendelanya dan jangan cabut SSD.
6. Kalau log menyebut MSVC, .NET, atau Windows SDK kurang atau tidak cocok, pasang HANYA komponen yang disebut lewat Visual Studio Installer (Build Tools 2022 > Modify), lalu ulangi langkah 5 sekali.
7. Kalau Saved\build_report.txt berisi SELESAI, jalankan MAINKAN.bat, tunggu shader selesai, lalu ambil screenshot.

BATASAN
- Jangan ubah isi Source, Scripts, Config, dan Source_Assets. Kalau ada error kode, laporkan saja; Claude yang memperbaiki.
- Jangan uninstall atau menghapus GTA, game lain, atau file apa pun. Jangan menutup terminal atau program saya yang sedang berjalan.
- Unduh hanya dari Epic Games dan Microsoft. Jangan matikan antivirus.
- Kalau ruang C: tinggal di bawah 15 GB, berhenti dan beri tahu saya.

LAPORAN AKHIR (singkat)
- Versi dan lokasi Unreal
- BANGUN.bat berhasil atau gagal, ditambah 40 baris terakhir bangun_log.txt
- Isi Saved\build_report.txt
- Screenshot game kalau berhasil terbuka
- Hal yang masih harus saya lakukan sendiri
