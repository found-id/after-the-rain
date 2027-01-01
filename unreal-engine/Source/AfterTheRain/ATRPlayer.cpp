#include "ATRPlayer.h"
#include "ATRWorld.h"
#include "ATRMenu.h"
#include "ReflexBlueprint.h"
#include "DLSSLibrary.h"
extern ENGINE_API float GAverageFPS;
#include "AudioDevice.h"
#include "Components/HierarchicalInstancedStaticMeshComponent.h"
#include "Engine/GameViewportClient.h"
#include "Kismet/KismetMaterialLibrary.h"
#include "RenderTimer.h"
#include "RHI.h"
#include "DynamicRHI.h"
#include "RenderCore.h"
#include "Widgets/Layout/SBox.h"
#include "Widgets/Text/STextBlock.h"
#include "Misc/CommandLine.h"
#include "Misc/Paths.h"
#include "UnrealClient.h"
#include "Camera/CameraComponent.h"
#include "Camera/PlayerCameraManager.h"
#include "Components/CapsuleComponent.h"
#include "Components/InputComponent.h"
#include "Engine/Engine.h"
#include "EngineUtils.h"
#include "Components/AudioComponent.h"
#include "UObject/UObjectIterator.h"
#include "Components/PlanarReflectionComponent.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/GameUserSettings.h"
#include "GameFramework/PlayerController.h"
AATRPlayer::AATRPlayer() {
 PrimaryActorTick.bCanEverTick = true; GetCapsuleComponent()->InitCapsuleSize(28.f, 82.f);
 Cam = CreateDefaultSubobject<UCameraComponent>(TEXT("Cam")); Cam->SetupAttachment(GetCapsuleComponent()); Cam->SetRelativeLocation(FVector(0, 0, 76)); Cam->bUsePawnControlRotation = true; Cam->SetFieldOfView(74.f);
 UCharacterMovementComponent* M = GetCharacterMovement(); M->MaxWalkSpeed = 155.f; M->MaxAcceleration = 700.f; M->BrakingDecelerationWalking = 600.f; M->MaxStepHeight = 42.f; M->SetWalkableFloorAngle(50.f); M->bUseFlatBaseForFloorChecks = true;
}
void AATRPlayer::BeginPlay() {
 Super::BeginPlay(); if (GEngine) GEngine->AddOnScreenDebugMessage(1, 9.f, FColor::White, TEXT("WASD jalan | Shift lari | E duduk | C mode film | V kamera bebas | Esc pengaturan"));
 FATRSettings& S = FATRSettings::Get(); S.Player = this; S.Load(); S.ApplyAll();
 if (GEngine && GEngine->GameViewport) { HudW = SNew(SBox).HAlign(HAlign_Right).VAlign(VAlign_Top).Padding(18).Visibility(EVisibility::HitTestInvisible)[SNew(STextBlock).Font(FCoreStyle::GetDefaultFontStyle("Regular", 14)).ShadowOffset(FVector2D(1, 1)).Text_Lambda([this] { return Hud == 0 ? FText::GetEmpty() : FText::FromString(Hud == 1 ? FString::Printf(TEXT("%.0f FPS"), FpsAvg) : FString::Printf(TEXT("%.0f FPS   %.1f ms\nLogika %.1f   Gambar %.1f   GPU %.1f ms\nPosisi %s"), FpsAvg, 1000 / FMath::Max(FpsAvg, 1.f), FPlatformTime::ToMilliseconds(GGameThreadTime), FPlatformTime::ToMilliseconds(GRenderThreadTime), FPlatformTime::ToMilliseconds(RHIGetGPUFrameCycles()), *GetActorLocation().ToCompactString())); })]; GEngine->GameViewport->AddViewportWidgetContent(HudW.ToSharedRef(), 5); }
}
void AATRPlayer::EndPlay(const EEndPlayReason::Type R) { if (GEngine && GEngine->GameViewport) { if (HudW) GEngine->GameViewport->RemoveViewportWidgetContent(HudW.ToSharedRef()); if (Menu) GEngine->GameViewport->RemoveViewportWidgetContent(Menu.ToSharedRef()); } HudW.Reset(); Menu.Reset(); Super::EndPlay(R); }
AATRWorld* AATRPlayer::World() const { for (TActorIterator<AATRWorld> It(GetWorld()); It; ++It) return *It; return nullptr; }
void AATRPlayer::OpenMenu() {
 if (bMenu || !GEngine || !GEngine->GameViewport) return; bMenu = true; if (!Menu) Menu = SNew(SATRMenu, this); else Menu->Fill(); GEngine->GameViewport->AddViewportWidgetContent(Menu.ToSharedRef(), 10); GEngine->ClearOnScreenDebugMessages();
 if (APlayerController* P = Cast<APlayerController>(Controller)) { FInputModeUIOnly M; M.SetWidgetToFocus(Menu); P->SetInputMode(M); P->SetShowMouseCursor(true); P->FlushPressedKeys(); } }
void AATRPlayer::CloseMenu() { if (!bMenu) return; bMenu = false; FATRSettings::Get().Save(); GEngine->GameViewport->RemoveViewportWidgetContent(Menu.ToSharedRef()); if (APlayerController* P = Cast<APlayerController>(Controller)) { P->SetInputMode(FInputModeGameOnly()); P->SetShowMouseCursor(false); } }
void AATRPlayer::ToggleSpec() { SetCine(false); SetSpec(!bSpec); }
void AATRPlayer::SetSpec(bool b) {
 if (b == bSpec) return; if (b && bSeated) Sit(); bSpec = b; SpecVel = FVector::ZeroVector; SetActorEnableCollision(!b); GetCharacterMovement()->StopMovementImmediately();
 if (b) { SpecBack = GetActorLocation(); GetCharacterMovement()->DisableMovement(); } else { SetActorLocation(SpecBack + FVector(0, 0, 3), false, nullptr, ETeleportType::TeleportPhysics); GetCharacterMovement()->SetMovementMode(MOVE_Walking); }
}
void AATRPlayer::Fly(float Dt) {
 APlayerController* P = Cast<APlayerController>(Controller); if (!P) return; const FATRSettings& S = FATRSettings::Get(); const FRotator R = GetControlRotation(); float Up = 0; if (P->IsInputKeyDown(EKeys::SpaceBar) || P->IsInputKeyDown(EKeys::E)) Up += 1; if (P->IsInputKeyDown(EKeys::LeftControl) || P->IsInputKeyDown(EKeys::Q)) Up -= 1;
 FVector D = R.Vector() * SpecIn.X + FRotationMatrix(R).GetUnitAxis(EAxis::Y) * SpecIn.Y + FVector::UpVector * Up; D = D.GetClampedToMaxSize(1); const bool bFast = GetCharacterMovement()->MaxWalkSpeed > 200; SpecVel = FMath::VInterpTo(SpecVel, D * S.V(TEXT("fly")) * 100 * (bFast ? 4 : 1), Dt, FMath::Lerp(14.f, 1.6f, S.V(TEXT("smooth")))); FVector L = GetActorLocation() + SpecVel * Dt; L.X = FMath::Clamp(L.X, -90000., 90000.); L.Y = FMath::Clamp(L.Y, -90000., 90000.); L.Z = FMath::Clamp(L.Z, -2000., 40000.); SetActorLocation(L); SpecIn = FVector2D::ZeroVector; Cam->SetRelativeLocation(FVector(0, 0, 76));
}
void AATRPlayer::Faster() { if (bSpec) { FATRSettings& S = FATRSettings::Get(); S.Set(TEXT("fly"), FMath::Min(S.V(TEXT("fly")) * 1.2f, 40.f), false); } }
void AATRPlayer::Slower() { if (bSpec) { FATRSettings& S = FATRSettings::Get(); S.Set(TEXT("fly"), FMath::Max(S.V(TEXT("fly")) / 1.2f, .3f), false); } }
void AATRPlayer::Photo() { FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir() / TEXT("Foto") / FDateTime::Now().ToString(TEXT("Foto_%Y%m%d_%H%M%S.png")), false, false); }
void AATRPlayer::Focus(float Dt) { if (!Dof || bCine) return; FHitResult H; const FVector A = Cam->GetComponentLocation(); FCollisionQueryParams Q; Q.AddIgnoredActor(this); const float D = GetWorld()->LineTraceSingleByChannel(H, A, A + Cam->GetForwardVector() * 6000, ECC_Visibility, Q) ? FMath::Max(H.Distance, 60.f) : 6000; FocusD = FMath::FInterpTo(FocusD, D, Dt, 4); Cam->PostProcessSettings.DepthOfFieldFocalDistance = FocusD; }
static bool CV(const TCHAR* N, float X) { if (IConsoleVariable* C = IConsoleManager::Get().FindConsoleVariable(N)) { C->Set(X, ECVF_SetByConsole); return true; } return false; }
void AATRPlayer::Mpc(const TCHAR* N, float X) { if (AATRWorld* W = World()) if (W->Weather) UKismetMaterialLibrary::SetScalarParameterValue(this, W->Weather, N, X); }
bool AATRPlayer::HasDLSS() { return UDLSSLibrary::IsDLSSSupported(); }
static int32 CI(const TCHAR* N) { IConsoleVariable* C = IConsoleManager::Get().FindConsoleVariable(N); return C ? C->GetInt() : 0; }
bool AATRPlayer::HasXeSS() { return CI(TEXT("r.XeSS.Supported")) != 0; }
bool AATRPlayer::HasReflex() { return UReflexBlueprintLibrary::GetReflexAvailable(); }
void AATRPlayer::Upscale(int32 I) {
 const int32 Q = FMath::Clamp(FATRSettings::Get().I(TEXT("upq")), 0, 5); static const int32 Fq[] = { 0, 1, 1, 2, 3, 4 }, Xq[] = { 6, 4, 3, 2, 1, 0 }; static const float Sp[] = { 100, 77, 67, 58, 50, 33.4f };
 CV(TEXT("r.NGX.DLSS.Enable"), I == 1); CV(TEXT("r.FidelityFX.FSR.QualityMode"), Fq[Q]); CV(TEXT("r.FidelityFX.FSR.Enabled"), I == 2); CV(TEXT("r.XeSS.Quality"), Xq[Q]); CV(TEXT("r.XeSS.Enabled"), I == 3); CV(TEXT("r.ScreenPercentage"), I == 5 ? 100 : Sp[Q]);
}
void AATRPlayer::FrameGen(int32 I) { CV(TEXT("r.FidelityFX.FI.Enabled"), I == 1); CV(TEXT("r.FidelityFX.FI.UpdateGlobalFrameTime"), I == 1); bFG = I == 1; }
// Pengujian: -ATRUp mengukur tiap upscaler dan frame generation di pandangan hutan+danau.
void AATRPlayer::UpTest(float Dt) {
 TourT += Dt; if (TourT < 14 || !Controller) return; FATRSettings& S = FATRSettings::Get(); const FATROpt* O = S.Find(TEXT("up")); const float T = TourT - 14, Each = 5; const int32 I = FMath::FloorToInt(T / Each);
 SetActorEnableCollision(false); GetCharacterMovement()->DisableMovement(); SetActorLocation(FVector(300, 500, 89)); Controller->SetControlRotation(FRotator(0, -160 + 4 * FMath::Sin(TourT), 0));
 const int32 N = 8; if (I != TourI) { if (TourI >= 0 && TourN > 0) UE_LOG(LogTemp, Display, TEXT("ATRTUR %s%s fps=%.1f tampil=%.1f"), *O->Ch[FMath::Min(TourI < 6 ? TourI : TourI == 6 ? 2 : 0, 5)].Key, TourI > 5 ? TEXT(" + frame gen") : TEXT(""), TourN / TourS, GAverageFPS); TourI = I; TourN = 0; TourS = 0; bShot = false; if (I >= N) { FGenericPlatformMisc::RequestExit(false); return; } const int32 U = I < 6 ? I : I == 6 ? 2 : 0; if (!S.Usable(*O, U)) { UE_LOG(LogTemp, Display, TEXT("ATRTUR %s tidak tersedia"), *O->Ch[U].Key); TourN = -99999; return; } S.Set(TEXT("up"), U, false); S.Set(TEXT("fg"), I > 5 ? 1 : 0, false); }
 const float X = FMath::Fmod(T, Each); if (X > 2) { TourN++; TourS += Dt; } if (X > 4.5f && !bShot && TourN > 0) { bShot = true; FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir() / TEXT("Tur") / FString::Printf(TEXT("up%d.png"), I), false, false); }
}
void AATRPlayer::ApplySetting(const FString& K, float X) {
 const int32 I = FMath::RoundToInt(X); AATRWorld* W = World(); FPostProcessSettings& S = Cam->PostProcessSettings; auto Is = [&](const TCHAR* N) { return K == N; };
#define PP(N, F, E) if (Is(TEXT(N))) { S.bOverride_##F = true; S.F = E; return; }
 PP("exp", AutoExposureBias, X) PP("con", ColorContrast, FVector4(X, X, X, 1)) PP("sat", ColorSaturation, FVector4(X, X, X, 1)) PP("temp", WhiteTemp, X) PP("bloom", BloomIntensity, X) PP("vig", VignetteIntensity, X) PP("grain", FilmGrainIntensity, X) PP("fringe", SceneFringeIntensity, X) PP("blur", MotionBlurAmount, X)
 if (Is(TEXT("res")) || Is(TEXT("win"))) { if (FParse::Param(FCommandLine::Get(), TEXT("windowed"))) return; const FATRSettings& Q = FATRSettings::Get(); static const FIntPoint R[] = { { 1280, 720 }, { 1600, 900 }, { 1920, 1080 }, { 2560, 1440 } }; if (UGameUserSettings* G = GEngine->GetGameUserSettings()) { const EWindowMode::Type M = Q.I(TEXT("win")) == 0 ? EWindowMode::Fullscreen : Q.I(TEXT("win")) == 1 ? EWindowMode::WindowedFullscreen : EWindowMode::Windowed; const FIntPoint Z = R[FMath::Clamp(Q.I(TEXT("res")), 0, 3)]; if (G->GetScreenResolution() != Z || G->GetFullscreenMode() != M) { G->SetScreenResolution(Z); G->SetFullscreenMode(M); G->ApplyResolutionSettings(false); G->SaveSettings(); } } }
 else if (Is(TEXT("hud"))) Hud = I; else if (Is(TEXT("fov"))) { BaseFov = X; if (!bCine) Cam->SetFieldOfView(X); } else if (Is(TEXT("sens"))) Sens = X; else if (Is(TEXT("inv"))) InvY = I ? -1 : 1; else if (Is(TEXT("bob"))) BobK = X;
 else if (Is(TEXT("bars"))) { bBars = I > 0; Cam->bConstrainAspectRatio = bBars || bCine; Cam->AspectRatio = 2.39f; } else if (Is(TEXT("dof"))) { Dof = I; if (!bCine) { S.bOverride_DepthOfFieldFstop = S.bOverride_DepthOfFieldFocalDistance = I > 0; S.DepthOfFieldFstop = I > 1 ? 1.8f : 4.f; } }
 else if (Is(TEXT("wet"))) Mpc(TEXT("Wet"), X); else if (Is(TEXT("puddle"))) Mpc(TEXT("Puddle"), X); else if (Is(TEXT("wave"))) Mpc(TEXT("Wave"), X); else if (Is(TEXT("wrough"))) Mpc(TEXT("WRough"), X); else if (Is(TEXT("wind"))) Mpc(TEXT("Wind"), X);
 else if (Is(TEXT("a0"))) { if (FAudioDeviceHandle H = GetWorld()->GetAudioDevice()) H->SetTransientPrimaryVolume(X); } else if (W && K.Len() == 2 && K[0] == 'a' && FChar::IsDigit(K[1])) W->Vol[K[1] - '0'] = X; else if (W && Is(TEXT("rain"))) W->Rain = X; else if (W && Is(TEXT("breath"))) W->bBreath = I > 0;
 else if (W && Is(TEXT("mirrora"))) W->bMirrorAlways = I > 0;
 else if (Is(TEXT("mirror"))) { if (W) W->bMirrorOn = I > 0; for (TObjectIterator<UPlanarReflectionComponent> It; It; ++It) if (It->GetWorld() == GetWorld()) { It->ScreenPercentage = FMath::Max(25, I * 25); It->MarkRenderStateDirty(); } }
 else if (Is(TEXT("mirroro"))) { for (TObjectIterator<UPlanarReflectionComponent> It; It; ++It) if (It->GetWorld() == GetWorld()) { It->HiddenActors.Reset(); for (TActorIterator<AActor> A(GetWorld()); A; ++A) if (A->ActorHasTag("Hujan") || (I == 0 && A->ActorHasTag("Kecil"))) It->HiddenActors.Add(*A); } }
 else if (Is(TEXT("mist")) || Is(TEXT("rainq"))) { for (TActorIterator<AActor> A(GetWorld()); A; ++A) { if (Is(TEXT("mist")) && A->ActorHasTag("Awan")) A->SetActorHiddenInGame(I == 0); if (Is(TEXT("rainq"))) for (int32 L = 0; L < 3; L++) if (A->ActorHasTag(*FString::Printf(TEXT("Lapis%d"), L))) A->SetActorHiddenInGame(I <= L); } }
 else if (Is(TEXT("grass"))) { for (TActorIterator<AATRInstances> A(GetWorld()); A; ++A) if (A->CullB > 0) A->Inst->SetCullDistances(A->CullA * X, A->CullB * X); }
 else if (Is(TEXT("up"))) { CV(TEXT("r.AntiAliasingMethod"), I == 5 ? 1 : I == 4 ? 2 : 4); Upscale(I); } else if (Is(TEXT("upq"))) Upscale(FATRSettings::Get().I(TEXT("up"))); else if (Is(TEXT("fg"))) FrameGen(I); else if (Is(TEXT("reflex"))) { if (HasReflex()) UReflexBlueprintLibrary::SetReflexMode(I == 0 ? EReflexMode::Disabled : I == 1 ? EReflexMode::Enabled : EReflexMode::EnabledPlusBoost); }
}
void AATRPlayer::SetupPlayerInputComponent(UInputComponent* In) {
 In->BindAction("Cine", IE_Pressed, this, &AATRPlayer::ToggleCine); In->BindAction("Spec", IE_Pressed, this, &AATRPlayer::ToggleSpec); In->BindAction("Photo", IE_Pressed, this, &AATRPlayer::Photo); In->BindKey(EKeys::Escape, IE_Pressed, this, &AATRPlayer::OpenMenu); In->BindKey(EKeys::MouseScrollUp, IE_Pressed, this, &AATRPlayer::Faster); In->BindKey(EKeys::MouseScrollDown, IE_Pressed, this, &AATRPlayer::Slower); In->BindAxis("Fwd", this, &AATRPlayer::Fwd); In->BindAxis("Side", this, &AATRPlayer::Side); In->BindAxis("Turn", this, &AATRPlayer::Turn); In->BindAxis("Look", this, &AATRPlayer::Look);
 In->BindAction("Run", IE_Pressed, this, &AATRPlayer::RunOn); In->BindAction("Run", IE_Released, this, &AATRPlayer::RunOff); In->BindAction("Sit", IE_Pressed, this, &AATRPlayer::Sit); In->BindAction("Stats", IE_Pressed, this, &AATRPlayer::Stats);
 In->BindAction("Q1", IE_Pressed, this, &AATRPlayer::Quality<0>); In->BindAction("Q2", IE_Pressed, this, &AATRPlayer::Quality<1>); In->BindAction("Q3", IE_Pressed, this, &AATRPlayer::Quality<2>); In->BindAction("Q4", IE_Pressed, this, &AATRPlayer::Quality<3>);
}
void AATRPlayer::Quit() { if (APlayerController* P = Cast<APlayerController>(Controller)) P->ConsoleCommand(TEXT("quit")); }
// Mode film: kamera berjalan sendiri, layar 2.39:1, fokus dangkal. Tombol jalan apa pun mengembalikan kendali.
void AATRPlayer::ToggleCine() { SetCine(!bCine); }
void AATRPlayer::SetCine(bool b) {
 if (b == bCine) return; bCine = b; CineT = 0; CineI = -1; Cam->bConstrainAspectRatio = b; Cam->AspectRatio = 2.39f; Cam->bUsePawnControlRotation = !b; FPostProcessSettings& S = Cam->PostProcessSettings; S.bOverride_DepthOfFieldFstop = S.bOverride_DepthOfFieldFocalDistance = b;
 if (!b) { Cam->bConstrainAspectRatio = bBars; ApplySetting(TEXT("dof"), Dof); Cam->SetRelativeRotation(FRotator::ZeroRotator); Cam->SetFieldOfView(BaseFov); if (APlayerController* P = Cast<APlayerController>(Controller)) if (P->PlayerCameraManager) P->PlayerCameraManager->StopCameraFade(); } else if (GEngine) GEngine->ClearOnScreenDebugMessages();
}
void AATRPlayer::Cine(float Dt) {
 struct FS { FVector A, B; FRotator Ra, Rb; float Fov, Focus, Stop; };
 static const FS S[] = { { FVector(345, 435, 152), FVector(300, 400, 150), FRotator(-3, -119, 0), FRotator(-3, -117, 0), 72, 480, 2.8f }, { FVector(150, -70, 42), FVector(110, -75, 48), FRotator(-7, -84, 0), FRotator(-5, -88, 0), 46, 260, 1.6f }, { FVector(-90, 430, 160), FVector(-40, 415, 165), FRotator(5, -72, 0), FRotator(3, -66, 0), 58, 420, 2.f },
  { FVector(360, 560, 168), FVector(250, 520, 165), FRotator(2, -160, 0), FRotator(2, -163, 0), 60, 620, 2.4f }, { FVector(2090, -860, 210), FVector(2050, -830, 214), FRotator(1, 157, 0), FRotator(1, 154, 0), 34, 2600, 2.f }, { FVector(-560, 120, 150), FVector(-600, 90, 150), FRotator(1, -136, 0), FRotator(1, -138, 0), 40, 2100, 2.f } };
 const float Len = 10.f; const int32 Num = UE_ARRAY_COUNT(S); CineT += Dt; const int32 I = FMath::FloorToInt(CineT / Len) % Num; const float T = FMath::Fmod(CineT, Len), K = FMath::SmoothStep(0.f, 1.f, T / Len); const FS& Q = S[I]; APlayerController* P = Cast<APlayerController>(Controller);
 if (I != CineI) { CineI = I; Cam->SetFieldOfView(Q.Fov); FPostProcessSettings& PS = Cam->PostProcessSettings; PS.DepthOfFieldFstop = Q.Stop; PS.DepthOfFieldFocalDistance = Q.Focus; if (P && P->PlayerCameraManager) P->PlayerCameraManager->StartCameraFade(1, 0, 1.1f, FLinearColor::Black); bFading = false; }
 if (!bFading && T > Len - .9f) { bFading = true; if (P && P->PlayerCameraManager) P->PlayerCameraManager->StartCameraFade(0, 1, .85f, FLinearColor::Black, false, true); }
 const float W = GetWorld()->GetTimeSeconds(); const FVector H(FMath::PerlinNoise1D(W * .31f), FMath::PerlinNoise1D(W * .27f + 50), FMath::PerlinNoise1D(W * .35f + 90));
 Cam->SetWorldLocationAndRotation(FMath::Lerp(Q.A, Q.B, K) + H * 1.2f, FMath::Lerp(Q.Ra, Q.Rb, K) + FRotator(H.X * .35f, H.Y * .35f, H.Z * .2f));
}
void AATRPlayer::Fwd(float V) { if (V == 0) return; SetCine(false); if (bSpec) { SpecIn.X = V; return; } if (bSeated) Sit(); AddMovementInput(FRotator(0, GetControlRotation().Yaw, 0).Vector(), V); }
void AATRPlayer::Side(float V) { if (V == 0) return; SetCine(false); if (bSpec) { SpecIn.Y = V; return; } if (bSeated) Sit(); AddMovementInput(FRotationMatrix(FRotator(0, GetControlRotation().Yaw, 0)).GetUnitAxis(EAxis::Y), V); }
void AATRPlayer::Turn(float V) { AddControllerYawInput(V * Sens); }
void AATRPlayer::Look(float V) { AddControllerPitchInput(V * Sens * InvY); }
void AATRPlayer::RunOn() { GetCharacterMovement()->MaxWalkSpeed = 360.f; }
void AATRPlayer::RunOff() { GetCharacterMovement()->MaxWalkSpeed = 155.f; }
void AATRPlayer::Stats() { if (APlayerController* P = Cast<APlayerController>(Controller)) { P->ConsoleCommand(TEXT("stat fps")); P->ConsoleCommand(TEXT("stat unit")); } }
void AATRPlayer::SetQuality(int32 Q) { FATRSettings::Get().Set(TEXT("preset"), Q); }
void AATRPlayer::Sit() {
 if (bSpec) return;
 // bangku web di (0, 1.12) m, menghadap danau (-Z web = -Y Unreal)
 const FVector Bench(0, 112, 0); const FVector L = GetActorLocation();
 if (bSeated) { bSeated = false; SetActorLocation(FVector(FMath::Clamp(L.X, -80., 80.), 112 + 95, SeatFrom.Z + 5)); GetCharacterMovement()->SetMovementMode(MOVE_Walking); SetActorEnableCollision(true); return; }
 if (FVector::Dist2D(L, Bench) > 230) return;
 bSeated = true; SeatFrom = L; SetActorEnableCollision(false); GetCharacterMovement()->DisableMovement(); GetCharacterMovement()->StopMovementImmediately();
 SetActorLocation(FVector(FMath::Clamp(L.X, -50., 50.), 115, 124 - 76)); if (Controller) Controller->SetControlRotation(FRotator(0, -90, 0));
}
void AATRPlayer::Step() { for (TActorIterator<AATRWorld> It(GetWorld()); It; ++It) { It->PlayStep(GetActorLocation() - FVector(0, 0, 80)); break; } }
// Pengujian: jalankan dengan -ATRShots untuk memotret beberapa titik dan mencatat FPS, lalu keluar.
void AATRPlayer::Tour(float Dt) {
 struct FV { const TCHAR* N; FVector P; FRotator R; };
 static const FV Vs[] = { { TEXT("0_mulai"), FVector::ZeroVector, FRotator::ZeroRotator }, { TEXT("1_bangku"), FVector(0, 115, 130), FRotator(-3, -90, 0) }, { TEXT("2_air_dekat"), FVector(150, -60, 130), FRotator(-28, -80, 0) },
  { TEXT("3_ke_hutan"), FVector(0, 300, 165), FRotator(3, 90, 0) }, { TEXT("4_kiri"), FVector(300, 500, 165), FRotator(0, -160, 0) }, { TEXT("5_tanah"), FVector(720, 430, 105), FRotator(-15, -158, 0) }, { TEXT("6_atas"), FVector(900, 900, 700), FRotator(-14, -125, 0) } };
 const int32 Num = UE_ARRAY_COUNT(Vs); const float First = 20.f, Each = 5.f; TourT += Dt; const int32 I = TourT < First ? 0 : 1 + FMath::FloorToInt((TourT - First) / Each); if (I >= Num + 6) { UE_LOG(LogTemp, Display, TEXT("ATRTUR selesai")); FGenericPlatformMisc::RequestExit(false); return; }
 if (I >= Num) { const float X = FMath::Fmod(TourT - First, Each); if (I != TourI) { TourI = I; TourN = 0; TourS = 0; TourMax = 0; bShot = false; SetCine(true); } CineT = (I - Num) * 10 + 1.5f + X; if (X > 2 && X < Each - .8f) { TourN++; TourS += Dt; TourMax = FMath::Max(TourMax, Dt); } if (X > Each - .6f && !bShot) { bShot = true; UE_LOG(LogTemp, Display, TEXT("ATRTUR film%d fps=%.1f terlama=%.1fms"), I - Num, TourN / FMath::Max(TourS, .001f), TourMax * 1000); FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir() / TEXT("Tur") / FString::Printf(TEXT("film%d.png"), I - Num), false, false); } return; }
 const float In = I == 0 ? TourT - (First - Each) : FMath::Fmod(TourT - First, Each);
 if (I > 0 && Controller) Controller->SetControlRotation(Vs[I].R);
 if (TourI < 0) { TArray<FHitResult> H; GetWorld()->LineTraceMultiByObjectType(H, GetActorLocation(), GetActorLocation() - FVector(0, 0, 1000), FCollisionObjectQueryParams(FCollisionObjectQueryParams::AllObjects)); for (const FHitResult& X : H) UE_LOG(LogTemp, Display, TEXT("ATRTUR bawah kaki: %s z=%.1f"), *GetNameSafe(X.GetActor()), X.ImpactPoint.Z); }
 if (I != TourI) { TourI = I; TourN = 0; TourS = 0; TourMax = 0; bShot = false; if (I > 0) { SetActorEnableCollision(false); GetCharacterMovement()->DisableMovement(); SetActorLocation(Vs[I].P - FVector(0, 0, 76)); if (Controller) Controller->SetControlRotation(Vs[I].R); } }
 if (In > 2.f && In < Each - .8f) { TourN++; TourS += Dt; TourMax = FMath::Max(TourMax, Dt); }
 if (In > Each - .6f && !bShot) { bShot = true; UE_LOG(LogTemp, Display, TEXT("ATRTUR %s fps=%.1f terlama=%.1fms pos=%s"), Vs[I].N, TourN / FMath::Max(TourS, .001f), TourMax * 1000, *GetActorLocation().ToString()); FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir() / TEXT("Tur") / Vs[I].N + TEXT(".png"), false, false); }
}
// Pengujian: -ATRWalk menguji jalan ke danau (harus tertahan), dermaga, hutan (lari), dan duduk.
void AATRPlayer::Walk(float Dt) {
 TourT += Dt; const float T = TourT - 10; if (T < 0 || !Controller) return; const int32 I = FMath::FloorToInt(T / 9); struct FS { const TCHAR* N; FVector P; float Yaw; bool Run; }; auto Log = [&](const TCHAR* N) { UE_LOG(LogTemp, Display, TEXT("ATRTUR %s pos=%s laju=%.0f jatuh=%d duduk=%d kamera=%s"), N, *GetActorLocation().ToString(), GetVelocity().Size2D(), GetCharacterMovement()->IsFalling(), bSeated, *Cam->GetComponentLocation().ToString()); };
 static const FS S[] = { { TEXT("ke_danau"), FVector(272, 320, 90), -90, false }, { TEXT("dermaga"), FVector(1735, -80, 125), -65.9f, false }, { TEXT("hutan_lari"), FVector(0, 500, 110), 90, true }, { TEXT("tembus_pohon"), FVector(300, 215, 95), 180, false } };
 if (I < 4) { if (I != TourI) { TourI = I; TourN = 0; RunOff(); SetActorLocation(S[I].P); if (S[I].Run) RunOn(); } Controller->SetControlRotation(FRotator(0, S[I].Yaw, 0)); Fwd(1); if (TourN == 0 && FMath::Fmod(T, 9.f) > 1.5f) { TourN = 1; Log(TEXT("  sedang")); } if (TourN == 1 && FMath::Fmod(T, 9.f) > 8.6f) { TourN = 2; Log(S[I].N); } return; }
 if (TourI == 3) { TourI = 4; SetActorLocation(FVector(0, 260, 95)); GetCharacterMovement()->StopMovementImmediately(); Sit(); Log(TEXT("duduk")); } else if (TourI == 4 && T > 38) { TourI = 5; Sit(); } else if (TourI == 5 && T > 40) { Log(TEXT("berdiri")); for (TObjectIterator<UAudioComponent> It; It; ++It) if (It->GetWorld() == GetWorld()) UE_LOG(LogTemp, Display, TEXT("ATRTUR suara %s main=%d vol=%.2f"), *GetNameSafe(It->Sound), It->IsPlaying(), It->VolumeMultiplier); FGenericPlatformMisc::RequestExit(false); TourI = 6; }
}
// Pengujian: -ATRBench mematikan satu fitur tiap kali di pandangan terberat untuk mencari yang mahal.
void AATRPlayer::Bench(float Dt) {
 static const TCHAR* C[][2] = { { TEXT(""), TEXT("") }, { TEXT("r.VolumetricFog 0"), TEXT("r.VolumetricFog 1") }, { TEXT("r.ShadowQuality 0"), TEXT("r.ShadowQuality 5") }, { TEXT("show PlanarReflection"), TEXT("show PlanarReflection") }, { TEXT("cermin0"), TEXT("cermin1") }, { TEXT("r.SSR.Quality 0"), TEXT("r.SSR.Quality 3") },
  { TEXT("r.AmbientOcclusionLevels 0"), TEXT("r.AmbientOcclusionLevels -1") }, { TEXT("r.ScreenPercentage 50"), TEXT("r.ScreenPercentage 67") }, { TEXT("r.StaticMeshLODDistanceScale 2.5"), TEXT("r.StaticMeshLODDistanceScale 1") }, { TEXT("show Translucency"), TEXT("show Translucency") }, { TEXT("show InstancedGrass"), TEXT("show InstancedGrass") }, { TEXT("r.EarlyZPass 2"), TEXT("r.EarlyZPass 3") }, { TEXT(" "), TEXT(" ") } };
 APlayerController* PC = Cast<APlayerController>(Controller); if (!PC) return; const int32 Num = UE_ARRAY_COUNT(C); const float Each = 4.5f; TourT += Dt; if (TourT < 15) return; const float T = TourT - 15; const int32 I = FMath::FloorToInt(T / Each);
 SetActorEnableCollision(false); GetCharacterMovement()->DisableMovement(); SetActorLocation(FVector(0, 300, 89)); Controller->SetControlRotation(FRotator(3, 90, 0));
 auto Run = [&](const TCHAR* X) { if (FCString::Strncmp(X, TEXT("cermin"), 6) == 0) { for (TActorIterator<AActor> It(GetWorld()); It; ++It) if (It->GetClass()->GetName() == TEXT("PlanarReflection")) It->GetRootComponent()->GetOwner()->SetActorHiddenInGame(X[6] == '0'); for (TObjectIterator<UPlanarReflectionComponent> It; It; ++It) if (It->GetWorld() == GetWorld()) It->SetVisibility(X[6] == '1'); } else if (*X) PC->ConsoleCommand(X); };
 if (I != TourI) { if (TourI >= 0) { UE_LOG(LogTemp, Display, TEXT("ATRTUR %-34s %.2f ms (%.1f fps)"), C[TourI][0], 1000 * TourS / FMath::Max(TourN, 1), TourN / FMath::Max(TourS, .001f)); Run(C[TourI][1]); } if (I >= Num) { FGenericPlatformMisc::RequestExit(false); return; } TourI = I; TourN = 0; TourS = 0; Run(C[I][0]); }
 if (FMath::Fmod(T, Each) > 1.5f) { TourN++; TourS += Dt; }
}
// Pengujian: -ATRMenu memotret tiap tab, mencoba semua pilihan setelan, lalu terbang menembus pohon dan kembali.
void AATRPlayer::MenuTest(float Dt) {
 TourT += Dt; FATRSettings& S = FATRSettings::Get(); if (TourT < 12) return; const float T = TourT - 12; const int32 I = FMath::FloorToInt(T / 1.5f);
 if (I < 8) { OpenMenu(); if (I != TourI) { TourI = I; bShot = false; Menu->Tab = I; Menu->Fill(); } if (!bShot && FMath::Fmod(T, 1.5f) > .9f) { bShot = true; FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir() / TEXT("Tur") / FString::Printf(TEXT("menu%d.png"), I), true, false); } return; }
 if (TourI < 1000) { TourI = 1000; TourN = 0; CloseMenu(); }
 if (TourI == 1000) { static int32 Opt = 0, Ch = 0; static float Old = 0, W = 0; if ((W += Dt) < .12f) return; W = 0; if (Opt >= S.All.Num()) { UE_LOG(LogTemp, Display, TEXT("ATRTUR semua setelan dicoba: %d nilai"), TourN); S.Reset(); TourI = 1001; TourS = 0; SetActorLocation(FVector(150, 215, 95)); if (Controller) Controller->SetControlRotation(FRotator(5, 180, 0)); SetSpec(true); return; }
  const FATROpt& O = S.All[Opt]; if (Ch == 0) Old = S.V(*O.Key); const int32 Num = O.IsSlider() ? 3 : O.Ch.Num(); if (Ch < Num) { if (O.IsSlider() || S.Usable(O, Ch)) { S.Set(O.Key, O.IsSlider() ? FMath::Lerp(O.Min, O.Max, Ch * .5f) : Ch, false); TourN++; } Ch++; } else { S.Set(O.Key, Old, false); Ch = 0; Opt++; } return; }
 TourS += Dt; if (TourI == 1001) { Fwd(1); if (TourS > 4) { UE_LOG(LogTemp, Display, TEXT("ATRTUR terbang pos=%s laju=%.0f"), *GetActorLocation().ToString(), SpecVel.Size()); FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir() / TEXT("Tur/terbang.png"), false, false); TourI = 1002; } }
 else if (TourI == 1002 && TourS > 5) { SetSpec(false); TourI = 1003; } else if (TourI == 1003 && TourS > 6.5f) { UE_LOG(LogTemp, Display, TEXT("ATRTUR kembali pos=%s jatuh=%d"), *GetActorLocation().ToString(), GetCharacterMovement()->IsFalling()); TourI = 1004; FGenericPlatformMisc::RequestExit(false); }
}
void AATRPlayer::Tick(float Dt) {
 static const bool bUpT = FParse::Param(FCommandLine::Get(), TEXT("ATRUp")); if (bUpT) UpTest(Dt);
 static const bool bMenuT = FParse::Param(FCommandLine::Get(), TEXT("ATRMenu")); if (bMenuT) MenuTest(Dt);
 static const bool bWalk = FParse::Param(FCommandLine::Get(), TEXT("ATRWalk")); if (bWalk) Walk(Dt);
 static const bool bBench = FParse::Param(FCommandLine::Get(), TEXT("ATRBench")); if (bBench) Bench(Dt);
 static const bool bTour = FParse::Param(FCommandLine::Get(), TEXT("ATRShots")); if (bTour) Tour(Dt);
 Super::Tick(Dt); const float Sp = bSeated ? 0.f : GetVelocity().Size2D() / 100.f; const float Old = Stride; Stride += Sp * Dt / (Sp > 2.2f ? 1.05f : .74f);
 if (FMath::FloorToInt(Old) != FMath::FloorToInt(Stride) && Sp > .25f) Step();
 FpsAvg = bFG ? GAverageFPS : FMath::Lerp(FpsAvg, 1 / FMath::Max(Dt, .0005f), .05f); if (bCine) { Cine(Dt); return; } if (bSpec) { Fly(Dt); Focus(Dt); return; } Focus(Dt);
 Bob = FMath::FInterpTo(Bob, FMath::Clamp(Sp / 1.6f, 0.f, 1.3f) * BobK, Dt, 7.f) ; const float T = GetWorld()->GetTimeSeconds();
 Cam->SetRelativeLocation(FVector(0, FMath::Cos(Stride * PI) * 1.2f * Bob, 76 + FMath::Abs(FMath::Sin(Stride * PI)) * 2.f * Bob + .4f * FMath::Sin(T * 1.25f)));
}
AATRGameMode::AATRGameMode() { DefaultPawnClass = AATRPlayer::StaticClass(); }
