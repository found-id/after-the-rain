#include "ATRMenu.h"
#include "ATRPlayer.h"
#include "GameFramework/InputSettings.h"
#include "GameFramework/PlayerController.h"
#include "GameFramework/PlayerInput.h"
#include "HAL/IConsoleManager.h"
#include "Misc/ConfigCacheIni.h"
#include "Misc/Paths.h"
#include "Styling/CoreStyle.h"
#include "Widgets/Input/SButton.h"
#include "Widgets/Input/SSlider.h"
#include "Widgets/Layout/SBorder.h"
#include "Widgets/Layout/SBox.h"
#include "Widgets/Layout/SScrollBox.h"
#include "Widgets/SBoxPanel.h"
#include "Widgets/SOverlay.h"
#include "Widgets/Text/STextBlock.h"
#define T_(S) FString(TEXT(S))
static FString Ini() { return FPaths::ProjectSavedDir() / TEXT("ATR.ini"); }
FATRSettings& FATRSettings::Get() { static FATRSettings S; return S; }
FATRSettings::FATRSettings() {
 auto C = [&](int32 T, const TCHAR* K, const TCHAR* L, const TCHAR* Tip, float D, std::initializer_list<TPair<const TCHAR*, const TCHAR*>> X) { FATROpt O; O.Tab = T; O.Key = K; O.Label = L; O.Tip = Tip; O.Def = D; for (auto& P : X) O.Ch.Emplace(P.Key, P.Value); All.Add(O); };
 auto S = [&](int32 T, const TCHAR* K, const TCHAR* L, const TCHAR* Tip, float D, float A, float B, const TCHAR* Cv = TEXT("")) { FATROpt O; O.Tab = T; O.Key = K; O.Label = L; O.Tip = Tip; O.Def = D; O.Min = A; O.Max = B; O.Cvar = Cv; All.Add(O); };
#define P_(A, B) TPair<const TCHAR*, const TCHAR*>(TEXT(A), TEXT(B))
 C(0, TEXT("res"), TEXT("Resolusi"), TEXT("Ukuran gambar akhir di layar."), 2, { P_("1280 x 720", ""), P_("1600 x 900", ""), P_("1920 x 1080", ""), P_("2560 x 1440", "") });
 C(0, TEXT("win"), TEXT("Mode layar"), TEXT("Tanpa bingkai paling nyaman untuk pindah aplikasi."), 1, { P_("Layar penuh", ""), P_("Tanpa bingkai", ""), P_("Jendela", "") });
 C(0, TEXT("vsync"), TEXT("VSync"), TEXT("Mencegah gambar robek, menambah sedikit jeda."), 0, { P_("Mati", "r.VSync=0"), P_("Nyala", "r.VSync=1") });
 C(0, TEXT("cap"), TEXT("Batas FPS"), TEXT("Batasi supaya laptop lebih dingin dan hening."), 6, { P_("30", "t.MaxFPS=30"), P_("45", "t.MaxFPS=45"), P_("60", "t.MaxFPS=60"), P_("90", "t.MaxFPS=90"), P_("120", "t.MaxFPS=120"), P_("144", "t.MaxFPS=144"), P_("Tanpa batas", "t.MaxFPS=0") });
 C(0, TEXT("hud"), TEXT("Penghitung FPS"), TEXT("Tampil di pojok kanan atas."), 0, { P_("Mati", ""), P_("FPS", ""), P_("Lengkap", "") });
 C(1, TEXT("preset"), TEXT("Preset kualitas"), TEXT("Mengubah semua setelan grafis di bawah sekaligus."), 2, { P_("Ringan", ""), P_("Sedang", ""), P_("Tinggi", ""), P_("Ultra", ""), P_("Sinematik", ""), P_("Kustom", "") });
 C(1, TEXT("up"), TEXT("Upscaler / anti-aliasing"), TEXT("Menghitung gambar lebih kecil lalu mempertajamnya. DLSS memakai inti AI di kartu RTX."), 0, { P_("TSR (Unreal)", ""), P_("NVIDIA DLSS", ""), P_("AMD FSR", ""), P_("Intel XeSS", ""), P_("TAA", ""), P_("FXAA", "") });
 C(1, TEXT("upq"), TEXT("Mode upscaler"), TEXT("Makin kecil persennya makin ringan, makin besar makin tajam."), 2, { P_("Asli / DLAA (100%)", "r.ScreenPercentage=100"), P_("Ultra Quality (77%)", "r.ScreenPercentage=77"), P_("Quality (67%)", "r.ScreenPercentage=67"), P_("Balanced (58%)", "r.ScreenPercentage=58"), P_("Performance (50%)", "r.ScreenPercentage=50"), P_("Ultra Performance (33%)", "r.ScreenPercentage=33.4") });
 C(1, TEXT("fg"), TEXT("Frame generation"), TEXT("Menyisipkan gambar buatan supaya terlihat lebih mulus. Paling bagus bila FPS dasar sudah di atas 60."), 0, { P_("Mati", ""), P_("AMD FSR (2x)", "") });
 C(1, TEXT("reflex"), TEXT("NVIDIA Reflex"), TEXT("Mengurangi jeda antara mouse dan layar."), 0, { P_("Mati", ""), P_("Nyala", ""), P_("Nyala + Boost", "") });
 S(1, TEXT("sharp"), TEXT("Ketajaman"), TEXT("Penajaman gambar akhir."), .4f, 0, 2, TEXT("r.Tonemapper.Sharpen"));
 C(1, TEXT("tex"), TEXT("Kualitas tekstur"), TEXT("Lebih tinggi butuh lebih banyak VRAM."), 3, { P_("Rendah", "r.MipMapLODBias=2;r.Streaming.PoolSize=800"), P_("Sedang", "r.MipMapLODBias=1;r.Streaming.PoolSize=1200"), P_("Tinggi", "r.MipMapLODBias=0;r.Streaming.PoolSize=1800"), P_("Ultra", "r.MipMapLODBias=0;r.Streaming.PoolSize=2600") });
 C(1, TEXT("aniso"), TEXT("Filter anisotropik"), TEXT("Tekstur jalan tetap tajam dari sudut miring."), 2, { P_("2x", "r.MaxAnisotropy=2"), P_("4x", "r.MaxAnisotropy=4"), P_("8x", "r.MaxAnisotropy=8"), P_("16x", "r.MaxAnisotropy=16") });
 C(1, TEXT("shadow"), TEXT("Bayangan"), TEXT("Salah satu yang paling berat di hutan."), 2, { P_("Mati", "r.ShadowQuality=0"), P_("Rendah", "r.ShadowQuality=2;r.Shadow.MaxCSMResolution=512;r.Shadow.CSM.MaxCascades=1;r.Shadow.DistanceScale=0.6"), P_("Sedang", "r.ShadowQuality=4;r.Shadow.MaxCSMResolution=1024;r.Shadow.CSM.MaxCascades=2;r.Shadow.DistanceScale=0.85"), P_("Tinggi", "r.ShadowQuality=5;r.Shadow.MaxCSMResolution=2048;r.Shadow.CSM.MaxCascades=2;r.Shadow.DistanceScale=1"), P_("Ultra", "r.ShadowQuality=5;r.Shadow.MaxCSMResolution=2048;r.Shadow.CSM.MaxCascades=4;r.Shadow.DistanceScale=1.6") });
 C(1, TEXT("contact"), TEXT("Bayangan kontak"), TEXT("Bayangan halus di sela benda kecil."), 1, { P_("Mati", "r.ContactShadows=0"), P_("Nyala", "r.ContactShadows=1") });
 C(1, TEXT("ao"), TEXT("Bayangan celah (AO)"), TEXT("Gelap lembut di sudut dan sela benda."), 2, { P_("Mati", "r.AmbientOcclusionLevels=0"), P_("Rendah", "r.AmbientOcclusionLevels=1"), P_("Sedang", "r.AmbientOcclusionLevels=2"), P_("Tinggi", "r.AmbientOcclusionLevels=3") });
 C(1, TEXT("gi"), TEXT("Cahaya pantul (GI)"), TEXT("Lumen paling realistis tetapi jauh lebih berat."), 0, { P_("Mati", "r.DynamicGlobalIlluminationMethod=0;r.DistanceFieldAO=0"), P_("Distance field AO", "r.DynamicGlobalIlluminationMethod=0;r.DistanceFieldAO=1"), P_("Lumen (berat)", "r.DynamicGlobalIlluminationMethod=1;r.DistanceFieldAO=1") });
 S(1, TEXT("grass"), TEXT("Jarak rumput dan daun"), TEXT("Sejauh apa rumput digambar."), 1, .4f, 2.5f);
 C(1, TEXT("lod"), TEXT("Detail model"), TEXT("Detail pohon di kejauhan."), 2, { P_("Rendah", "r.StaticMeshLODDistanceScale=2.2"), P_("Sedang", "r.StaticMeshLODDistanceScale=1.5"), P_("Tinggi", "r.StaticMeshLODDistanceScale=1"), P_("Ultra", "r.StaticMeshLODDistanceScale=0.6") });
 C(1, TEXT("rainq"), TEXT("Lapisan hujan"), TEXT("Jumlah lapisan tetes dari dekat sampai jauh."), 3, { P_("Mati", ""), P_("Dekat", ""), P_("Dekat + sedang", ""), P_("Lengkap", "") });
 C(1, TEXT("mist"), TEXT("Awan rendah dan kabut danau"), TEXT("Awan yang menempel di bukit."), 1, { P_("Mati", ""), P_("Nyala", "") });
 C(1, TEXT("vfog"), TEXT("Kabut volumetrik"), TEXT("Udara lembap di antara pohon."), 0, { P_("Mati", "r.VolumetricFog=0"), P_("Nyala", "r.VolumetricFog=1") });
 S(2, TEXT("wet"), TEXT("Kilap basah"), TEXT("Seberapa mengilap batu, kayu, dan tanah."), .85f, 0, 1);
 S(2, TEXT("puddle"), TEXT("Genangan"), TEXT("Luas air yang menggenang di jalan dan tanah."), .68f, 0, 1);
 C(2, TEXT("mirror"), TEXT("Cermin danau"), TEXT("Resolusi pantulan asli pada danau dan genangan."), 2, { P_("Mati", ""), P_("25%", ""), P_("50%", ""), P_("75%", ""), P_("100%", "") });
 C(2, TEXT("mirrora"), TEXT("Kapan cermin dihitung"), TEXT("Hemat otomatis: mati saat danau tidak terlihat."), 0, { P_("Hemat otomatis", ""), P_("Selalu", "") });
 C(2, TEXT("mirroro"), TEXT("Isi cermin"), TEXT("Tanpa rumput dan kerikil lebih ringan."), 0, { P_("Pohon dan bangunan saja", ""), P_("Semua benda", "") });
 C(2, TEXT("refm"), TEXT("Metode refleksi permukaan"), TEXT("Lumen memantulkan benda di luar layar, tetapi berat."), 0, { P_("Layar (SSR)", "r.ReflectionMethod=2"), P_("Lumen (berat)", "r.ReflectionMethod=1"), P_("Mati", "r.ReflectionMethod=0") });
 C(2, TEXT("ssr"), TEXT("Kualitas SSR"), TEXT("Jumlah sinar pantulan layar."), 3, { P_("Mati", "r.SSR.Quality=0"), P_("Rendah", "r.SSR.Quality=1"), P_("Sedang", "r.SSR.Quality=2"), P_("Tinggi", "r.SSR.Quality=3"), P_("Sinematik", "r.SSR.Quality=4") });
 S(2, TEXT("ssrr"), TEXT("Batas kekasaran SSR"), TEXT("Makin tinggi, permukaan agak kasar ikut memantul."), .5f, .1f, 1, TEXT("r.SSR.MaxRoughness"));
 C(2, TEXT("lumq"), TEXT("Kualitas refleksi Lumen"), TEXT("Hanya berlaku bila metode Lumen dipakai."), 0, { P_("Hemat", "r.Lumen.Reflections.DownsampleFactor=2"), P_("Penuh", "r.Lumen.Reflections.DownsampleFactor=1") });
 S(2, TEXT("wave"), TEXT("Kekuatan riak danau"), TEXT("0 = kaca, 2 = beriak kuat."), 1, 0, 2);
 S(2, TEXT("wrough"), TEXT("Kelembutan pantulan danau"), TEXT("Rendah = tajam seperti cermin."), 1, 0, 2.5f);
 S(3, TEXT("fov"), TEXT("Sudut pandang (FOV)"), TEXT("Lebar pandangan saat berjalan."), 74, 50, 110); S(3, TEXT("exp"), TEXT("Kecerahan"), TEXT("Pencahayaan keseluruhan."), .62f, -1.5f, 2.f); S(3, TEXT("con"), TEXT("Kontras"), TEXT(""), 1.2f, .8f, 1.5f); S(3, TEXT("sat"), TEXT("Kepekatan warna"), TEXT(""), 1.06f, 0, 1.6f); S(3, TEXT("temp"), TEXT("Suhu warna"), TEXT("Rendah = lebih dingin."), 6250, 4500, 8500);
 S(3, TEXT("bloom"), TEXT("Cahaya berpendar"), TEXT(""), .7f, 0, 2); S(3, TEXT("vig"), TEXT("Tepi gelap (vignette)"), TEXT(""), .5f, 0, 1); S(3, TEXT("grain"), TEXT("Butiran film"), TEXT(""), .2f, 0, 1); S(3, TEXT("fringe"), TEXT("Pecah warna lensa"), TEXT(""), .25f, 0, 2);
 C(3, TEXT("dof"), TEXT("Fokus dangkal"), TEXT("Fokus mengikuti apa yang kamu lihat."), 0, { P_("Mati", ""), P_("Halus", ""), P_("Kuat", "") }); S(3, TEXT("blur"), TEXT("Blur gerak"), TEXT(""), 0, 0, 1); C(3, TEXT("bars"), TEXT("Bingkai bioskop"), TEXT("Bidang gambar 2.39:1."), 0, { P_("Mati", ""), P_("Nyala", "") }); S(3, TEXT("bob"), TEXT("Goyangan langkah"), TEXT("Turunkan bila pusing."), 1, 0, 2);
 S(4, TEXT("a0"), TEXT("Volume utama"), TEXT(""), 1, 0, 1); S(4, TEXT("a1"), TEXT("Hujan"), TEXT(""), 1, 0, 2); S(4, TEXT("a2"), TEXT("Angin dan danau"), TEXT(""), 1, 0, 2); S(4, TEXT("a3"), TEXT("Langkah kaki"), TEXT(""), 1, 0, 2); S(4, TEXT("a4"), TEXT("Tetes, burung, katak"), TEXT(""), 1, 0, 2); S(4, TEXT("a5"), TEXT("Guntur"), TEXT(""), 1, 0, 2); S(4, TEXT("a6"), TEXT("Piano"), TEXT(""), 1, 0, 2);
 S(5, TEXT("rain"), TEXT("Deras hujan"), TEXT("Dari gerimis sampai deras."), .58f, 0, 1); C(5, TEXT("breath"), TEXT("Hujan berubah pelan"), TEXT("Kadang menguat, kadang mereda."), 1, { P_("Mati", ""), P_("Nyala", "") }); S(5, TEXT("wind"), TEXT("Kekuatan angin"), TEXT("Goyangan daun dan rumput."), 1, 0, 3);
 S(6, TEXT("sens"), TEXT("Kepekaan mouse"), TEXT(""), 1, .1f, 4); C(6, TEXT("inv"), TEXT("Balik sumbu Y"), TEXT(""), 0, { P_("Mati", ""), P_("Nyala", "") });
 S(7, TEXT("fly"), TEXT("Kecepatan terbang"), TEXT("Roda mouse juga mengubahnya saat terbang. Tahan Shift untuk 4x."), 5, .3f, 40); S(7, TEXT("smooth"), TEXT("Kehalusan gerak kamera"), TEXT("Tinggi = melayang seperti drone."), .5f, 0, 1);
 Keys = { { T_("Fwd"), T_("Maju"), 1, "W" }, { T_("Fwd"), T_("Mundur"), -1, "S" }, { T_("Side"), T_("Kanan"), 1, "D" }, { T_("Side"), T_("Kiri"), -1, "A" }, { T_("Run"), T_("Lari / terbang cepat"), 0, "LeftShift" }, { T_("Sit"), T_("Duduk"), 0, "E" }, { T_("Cine"), T_("Mode film"), 0, "C" }, { T_("Spec"), T_("Kamera bebas"), 0, "V" }, { T_("Photo"), T_("Ambil foto"), 0, "F12" }, { T_("Stats"), T_("Statistik"), 0, "F3" } };
 for (const FATROpt& O : All) Val.Add(O.Key, O.Def); for (const FATRKey& K : Keys) Bind.Add(K.Label, K.Def);
}
bool FATRSettings::Has(const TCHAR* C) { return IConsoleManager::Get().FindConsoleVariable(C) != nullptr; }
bool FATRSettings::Usable(const FATROpt& O, int32 C) const {
 if (O.Key == TEXT("up")) return C == 1 ? AATRPlayer::HasDLSS() : C == 2 ? Has(TEXT("r.FidelityFX.FSR.Enabled")) : C == 3 ? AATRPlayer::HasXeSS() : true;
 if (O.Key == TEXT("fg")) return C == 0 || Has(TEXT("r.FidelityFX.FI.Enabled"));
 if (O.Key == TEXT("reflex")) return C == 0 || AATRPlayer::HasReflex();
 return O.Key != TEXT("preset") || C < 5;
}
void FATRSettings::Cvars(const FString& L) { TArray<FString> A; L.ParseIntoArray(A, TEXT(";")); for (const FString& X : A) { FString K, V; if (X.Split(TEXT("="), &K, &V)) if (IConsoleVariable* C = IConsoleManager::Get().FindConsoleVariable(*K)) C->Set(*V, ECVF_SetByConsole); } }
void FATRSettings::Load() { for (const FATROpt& O : All) { float F; if (GConfig->GetFloat(TEXT("Setelan"), *O.Key, F, Ini())) Val[O.Key] = O.IsSlider() ? FMath::Clamp(F, O.Min, O.Max) : FMath::Clamp(F, 0.f, O.Ch.Num() - 1.f); } for (const FATRKey& K : Keys) { FString F; if (GConfig->GetString(TEXT("Tombol"), *K.Label, F, Ini()) && FKey(*F).IsValid()) Bind[K.Label] = *F; } }
void FATRSettings::Save() { for (auto& P : Val) GConfig->SetFloat(TEXT("Setelan"), *P.Key, P.Value, Ini()); for (auto& P : Bind) GConfig->SetString(TEXT("Tombol"), *P.Key, *P.Value.ToString(), Ini()); GConfig->Flush(false, Ini()); }
void FATRSettings::Apply(const FATROpt& O) { const float X = Val[O.Key]; if (O.IsSlider()) { if (O.Cvar.Len()) Cvars(FString::Printf(TEXT("%s=%f"), *O.Cvar, X)); } else Cvars(O.Ch[FMath::Clamp(FMath::RoundToInt(X), 0, O.Ch.Num() - 1)].Value); if (AATRPlayer* P = Player.Get()) P->ApplySetting(O.Key, X); }
void FATRSettings::Set(const FString& K, float X, bool bSave) {
 const FATROpt* O = Find(K); if (!O) return; Val[K] = X; if (K == TEXT("preset")) { Preset(FMath::RoundToInt(X)); if (bSave) Save(); return; } Apply(*O);
 static const TSet<FString> G = { T_("upq"), T_("tex"), T_("shadow"), T_("ao"), T_("gi"), T_("grass"), T_("lod"), T_("rainq"), T_("vfog"), T_("mirror"), T_("mirroro"), T_("refm"), T_("ssr") }; if (G.Contains(K)) Val[TEXT("preset")] = 5; if (bSave) Save();
}
void FATRSettings::Preset(int32 P) {
 if (P > 4) return; static const TCHAR* K[] = { TEXT("upq"), TEXT("tex"), TEXT("shadow"), TEXT("ao"), TEXT("gi"), TEXT("grass"), TEXT("lod"), TEXT("rainq"), TEXT("vfog"), TEXT("mirror"), TEXT("mirroro"), TEXT("refm"), TEXT("ssr") };
 static const float V[][5] = { { 4, 3, 2, 1, 0 }, { 1, 2, 3, 3, 3 }, { 1, 2, 2, 3, 4 }, { 1, 2, 2, 3, 3 }, { 0, 0, 0, 1, 2 }, { .6f, .8f, 1, 1.4f, 2 }, { 0, 1, 2, 3, 3 }, { 2, 3, 3, 3, 3 }, { 0, 0, 0, 0, 1 }, { 1, 2, 2, 3, 4 }, { 0, 0, 0, 1, 1 }, { 0, 0, 0, 0, 1 }, { 1, 2, 3, 3, 4 } };
 for (int32 i = 0; i < UE_ARRAY_COUNT(K); i++) { Val[K[i]] = V[i][P]; if (const FATROpt* O = Find(K[i])) Apply(*O); } Val[TEXT("preset")] = P;
}
void FATRSettings::ApplyAll() { for (const FATROpt& O : All) if (O.Key != TEXT("preset")) { if (!O.IsSlider() && !Usable(O, FMath::RoundToInt(Val[O.Key]))) Val[O.Key] = 0; Apply(O); } ApplyKeys(); }
void FATRSettings::Reset() { for (const FATROpt& O : All) Val[O.Key] = O.Def; for (const FATRKey& K : Keys) Bind[K.Label] = K.Def; ApplyAll(); Save(); }
void FATRSettings::ApplyKeys() {
 UInputSettings* S = GetMutableDefault<UInputSettings>(); for (const FATRKey& K : Keys) { if (K.Scale != 0) { TArray<FInputAxisKeyMapping> M; S->GetAxisMappingByName(*K.Name, M); for (auto& X : M) if (X.Scale == K.Scale && X.Key != EKeys::Up && X.Key != EKeys::Down) S->RemoveAxisMapping(X, false); S->AddAxisMapping(FInputAxisKeyMapping(*K.Name, FKey(Bind[K.Label]), K.Scale), false); } else { TArray<FInputActionKeyMapping> M; S->GetActionMappingByName(*K.Name, M); for (auto& X : M) S->RemoveActionMapping(X, false); S->AddActionMapping(FInputActionKeyMapping(*K.Name, FKey(Bind[K.Label])), false); } }
 S->ForceRebuildKeymaps();
}
// ---------- tampilan ----------
static FSlateFontInfo F(int32 S, const TCHAR* W = TEXT("Regular")) { return FCoreStyle::GetDefaultFontStyle(W, S); }
static const FSlateBrush* White() { return FCoreStyle::Get().GetBrush("GenericWhiteBox"); }
static const FButtonStyle* Flat() { static FButtonStyle B = [] { FButtonStyle X; FSlateBrush N = *White(); N.TintColor = FLinearColor(1, 1, 1, 0); FSlateBrush H = *White(); H.TintColor = FLinearColor(1, 1, 1, .1f); FSlateBrush P = *White(); P.TintColor = FLinearColor(1, 1, 1, .2f); return X.SetNormal(N).SetHovered(H).SetPressed(P).SetNormalPadding(FMargin(10, 5)).SetPressedPadding(FMargin(10, 5)); }(); return &B; }
static const FLinearColor Ink(.88f, .92f, .92f), Dim(.52f, .6f, .6f), Acc(.55f, .8f, .74f);
static TSharedRef<SWidget> Btn(const FString& L, TFunction<void()> Fn, TAttribute<FSlateColor> C = FSlateColor(Ink), int32 Sz = 14) { return SNew(SButton).ButtonStyle(Flat()).IsFocusable(false).OnClicked_Lambda([Fn] { Fn(); return FReply::Handled(); })[SNew(STextBlock).Text(FText::FromString(L)).Font(F(Sz)).ColorAndOpacity(C)]; }
TSharedRef<SWidget> SATRMenu::Row(const FATROpt& O) {
 const FString K = O.Key; TSharedRef<SHorizontalBox> H = SNew(SHorizontalBox); H->AddSlot().FillWidth(1).VAlign(VAlign_Center)[SNew(STextBlock).Text(FText::FromString(O.Label)).Font(F(13)).ColorAndOpacity(Ink)];
 if (O.IsSlider()) {
  const float A = O.Min, B = O.Max; H->AddSlot().AutoWidth().VAlign(VAlign_Center)[SNew(SBox).WidthOverride(240)[SNew(SSlider).IsFocusable(false).SliderBarColor(Dim).SliderHandleColor(Acc).Value_Lambda([K, A, B] { return (FATRSettings::Get().V(*K) - A) / (B - A); }).OnValueChanged_Lambda([K, A, B](float X) { FATRSettings::Get().Set(K, A + X * (B - A), false); }).OnMouseCaptureEnd_Lambda([] { FATRSettings::Get().Save(); })]];
  H->AddSlot().AutoWidth().VAlign(VAlign_Center)[SNew(SBox).WidthOverride(64).Padding(FMargin(12, 0, 0, 0))[SNew(STextBlock).Font(F(12)).ColorAndOpacity(Dim).Text_Lambda([K, B] { return FText::FromString(FString::SanitizeFloat(FMath::RoundToFloat(FATRSettings::Get().V(*K) * (B > 50 ? 1 : 100)) / (B > 50 ? 1 : 100), 0)); })]];
 } else {
  auto Step = [this, K](int32 D) { FATRSettings& S = FATRSettings::Get(); const FATROpt* P = S.Find(K); int32 X = S.I(*K); for (int32 i = 0; i < P->Ch.Num(); i++) { X = (X + D + P->Ch.Num()) % P->Ch.Num(); if (S.Usable(*P, X)) break; } S.Set(K, X); };
  H->AddSlot().AutoWidth()[Btn(T_("<"), [Step] { Step(-1); }, FSlateColor(Acc))]; H->AddSlot().AutoWidth().VAlign(VAlign_Center)[SNew(SBox).WidthOverride(236).HAlign(HAlign_Center)[SNew(STextBlock).Font(F(13)).ColorAndOpacity(Ink).Text_Lambda([K] { FATRSettings& S = FATRSettings::Get(); const FATROpt* P = S.Find(K); return FText::FromString(P->Ch[FMath::Clamp(S.I(*K), 0, P->Ch.Num() - 1)].Key); })]]; H->AddSlot().AutoWidth()[Btn(T_(">"), [Step] { Step(1); }, FSlateColor(Acc))];
 }
 const FString Tp = O.Tip; return SNew(SBorder).BorderImage(White()).Padding(FMargin(14, 7)).BorderBackgroundColor(FLinearColor(1, 1, 1, .028f)).ToolTipText(FText::FromString(Tp))[SNew(SVerticalBox) + SVerticalBox::Slot().AutoHeight()[H] + SVerticalBox::Slot().AutoHeight()[SNew(STextBlock).Visibility(Tp.Len() ? EVisibility::HitTestInvisible : EVisibility::Collapsed).Text(FText::FromString(Tp)).Font(F(10)).ColorAndOpacity(Dim).AutoWrapText(true)]];
}
void SATRMenu::Fill() {
 List->ClearChildren(); FATRSettings& S = FATRSettings::Get(); auto Add = [&](TSharedRef<SWidget> W) { List->AddSlot().Padding(0, 0, 0, 4)[W]; };
 if (Tab == 7) { Add(Btn(T_("Jalan biasa"), [this] { if (auto* P = Player.Get()) { P->SetCine(false); P->SetSpec(false); P->CloseMenu(); } }, FSlateColor(Acc), 15)); Add(Btn(T_("Kamera bebas: terbang dan tembus benda (V)"), [this] { if (auto* P = Player.Get()) { P->SetCine(false); P->SetSpec(true); P->CloseMenu(); } }, FSlateColor(Acc), 15)); Add(Btn(T_("Mode film: kamera berjalan sendiri (C)"), [this] { if (auto* P = Player.Get()) { P->SetCine(true); P->CloseMenu(); } }, FSlateColor(Acc), 15)); }
 for (const FATROpt& O : S.All) if (O.Tab == Tab) Add(Row(O));
 if (Tab == 7) Add(SNew(STextBlock).Font(F(12)).ColorAndOpacity(Dim).AutoWrapText(true).Text(FText::FromString(T_("Saat terbang: WASD bergerak ke arah pandangan, Spasi atau E naik, Ctrl atau Q turun, Shift cepat, roda mouse mengatur kecepatan. Tekan V lagi untuk kembali ke tempat semula. F12 menyimpan foto."))));
 if (Tab == 6) for (const FATRKey& K : S.Keys) { const FString L = K.Label; Add(SNew(SHorizontalBox) + SHorizontalBox::Slot().FillWidth(1).VAlign(VAlign_Center).Padding(14, 0)[SNew(STextBlock).Text(FText::FromString(L)).Font(F(13)).ColorAndOpacity(Ink)] + SHorizontalBox::Slot().AutoWidth()[SNew(SButton).ButtonStyle(Flat()).IsFocusable(false).OnClicked_Lambda([this, L] { Wait = L; return FReply::Handled().SetUserFocus(AsShared()); })[SNew(STextBlock).Font(F(13)).ColorAndOpacity(Acc).Text_Lambda([this, L] { return Wait == L ? FText::FromString(T_("tekan tombol baru...")) : FKey(FATRSettings::Get().Bind[L]).GetDisplayName(); })]]); }
}
void SATRMenu::Construct(const FArguments& A, AATRPlayer* P) {
 Player = P; static const TCHAR* N[] = { TEXT("Tampilan"), TEXT("Grafis"), TEXT("Air dan refleksi"), TEXT("Gaya film"), TEXT("Suara"), TEXT("Cuaca"), TEXT("Kontrol"), TEXT("Kamera") }; TSharedRef<SVerticalBox> Tabs = SNew(SVerticalBox);
 Tabs->AddSlot().AutoHeight().Padding(10, 0, 0, 2)[SNew(STextBlock).Text(FText::FromString(T_("After the Rain"))).Font(F(22, TEXT("Light"))).ColorAndOpacity(Ink)]; Tabs->AddSlot().AutoHeight().Padding(10, 0, 0, 22)[SNew(STextBlock).Text(FText::FromString(T_("Lakeside"))).Font(F(12)).ColorAndOpacity(Dim)];
 Tabs->AddSlot().AutoHeight().Padding(0, 0, 0, 14)[Btn(T_("Lanjut bermain"), [this] { if (auto* X = Player.Get()) X->CloseMenu(); }, FSlateColor(Acc), 15)];
 for (int32 i = 0; i < 8; i++) Tabs->AddSlot().AutoHeight()[Btn(N[i], [this, i] { Tab = i; Fill(); }, TAttribute<FSlateColor>::CreateLambda([this, i] { return FSlateColor(Tab == i ? Ink : Dim); }), 15)];
 Tabs->AddSlot().FillHeight(1)[SNew(SBox)]; Tabs->AddSlot().AutoHeight()[Btn(T_("Kembalikan setelan awal"), [this] { FATRSettings::Get().Reset(); Fill(); }, FSlateColor(Dim), 12)]; Tabs->AddSlot().AutoHeight()[Btn(T_("Keluar dari game"), [this] { if (auto* X = Player.Get()) X->Quit(); }, FSlateColor(FLinearColor(.85f, .5f, .42f)), 14)];
 ChildSlot.HAlign(HAlign_Left)[SNew(SBorder).BorderImage(White()).BorderBackgroundColor(FLinearColor(.006f, .012f, .013f, .86f)).Padding(FMargin(22, 34))[SNew(SHorizontalBox) + SHorizontalBox::Slot().AutoWidth()[SNew(SBox).WidthOverride(230)[Tabs]] + SHorizontalBox::Slot().AutoWidth().Padding(20, 0, 0, 0)[SNew(SBox).WidthOverride(640)[SAssignNew(List, SScrollBox)]]]]; Fill();
}
FReply SATRMenu::OnPreviewKeyDown(const FGeometry& G, const FKeyEvent& E) {
 if (Wait.Len()) { if (E.GetKey() != EKeys::Escape) { FATRSettings& S = FATRSettings::Get(); S.Bind[Wait] = E.GetKey().GetFName(); S.ApplyKeys(); S.Save(); } Wait.Empty(); return FReply::Handled(); }
 if (E.GetKey() == EKeys::Escape) { if (auto* P = Player.Get()) P->CloseMenu(); return FReply::Handled(); } return FReply::Unhandled();
}
