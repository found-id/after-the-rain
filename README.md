# After the Rain

Monorepo lengkap untuk game **After the Rain**, mencakup versi **Unreal Engine** dan versi **Web**.

## Struktur Repositori

- [`unreal-engine/`](./unreal-engine/) — Proyek Unreal Engine (`AfterTheRain.uproject`, `Source/`, `Content/`, `Config/`, `Source_Assets/`, `Scripts/`, `Tools/`, dan skrip build).
- [`web/`](./web/) — Proyek versi Web (`index.html`, `src/`, `assets/`, `vendor/`, `docs/`, `tools/`).

## Cara Menjalankan

### Unreal Engine
1. Buka `unreal-engine/AfterTheRain.uproject` dengan Unreal Engine 5.
2. Atau gunakan skrip yang tersedia di dalam `unreal-engine/` (`BANGUN.bat`, `MAINKAN.bat`, `BUNGKUS.bat`).
3. Catatan: Folder hasil build/cache (`Binaries/`, `Intermediate/`, `Saved/`, `DerivedDataCache/`, `Rilis/`) serta plugin upscaler pihak ketiga (`Plugins/`: DLSS/FSR/XeSS) tidak ikut disimpan di repo karena ukurannya sangat besar.

### Web
```bash
cd web
npm install
npm run dev
```
Atau jalankan `web/MAINKAN.bat`.
