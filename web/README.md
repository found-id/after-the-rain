# AFTER THE RAIN · Lakeside

Klik dua kali `MAINKAN.bat`, atau `node tools/serve.mjs 8080 --open`, lalu buka http://127.0.0.1:8080/ di Chrome/Edge. Tidak perlu npm atau build. Jangan dibuka lewat `file://`.

Kontrol: klik = mouse look + suara, WASD, Shift lari, E duduk, G pengaturan, P foto, M suara, F layar penuh, H HUD, F3 performa. Semua tombol bisa diganti.

## Struktur
- `src/main.js` perakitan & loop; `core/` uniform bersama dan aset; `shaders/` GLSL bersama + penambal material (basah, cermin, kabut)
- `water/` cincin hujan, cermin planar, permukaan danau; `weather/` hujan, percikan, tetesan tajuk
- `vegetation/` pohon ek, rumput GPU, tumbuhan bawah, hutan + impostor; `terrain/` bentuk dunia, paving, bangku, dermaga
- `rendering/pipeline.js` HDR, AO, kabut volumetrik, bloom, DOF, grading, FXAA, CAS
- `audio/`, `player/`, `settings/`, `optimization/`

`src/terrain/world.js` adalah sumber tunggal garis pantai, ketinggian, dan jalur. Versi asli ada di commit pertama git.
