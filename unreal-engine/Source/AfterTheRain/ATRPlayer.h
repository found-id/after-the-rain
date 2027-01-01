#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "GameFramework/GameModeBase.h"
#include "ATRPlayer.generated.h"
class UCameraComponent;
// Pemain orang pertama: jalan, lari, duduk di bangku, preset grafis (1-4), F3 statistik.
UCLASS() class AFTERTHERAIN_API AATRPlayer : public ACharacter {
 GENERATED_BODY()
public:
 AATRPlayer();
 virtual void BeginPlay() override; virtual void EndPlay(const EEndPlayReason::Type R) override;
 virtual void Tick(float Dt) override;
 virtual void SetupPlayerInputComponent(UInputComponent* In) override;
 UPROPERTY(VisibleAnywhere) TObjectPtr<UCameraComponent> Cam;
 void Quit(); void SetCine(bool b); void SetSpec(bool b); void OpenMenu(); void CloseMenu(); void ApplySetting(const FString& K, float X); static bool HasDLSS(); static bool HasXeSS(); static bool HasReflex(); void UpTest(float Dt);
private:
 class AATRWorld* World() const; void ToggleSpec(); void Photo(); void Fly(float Dt); void Focus(float Dt); void Faster(); void Slower(); void Mpc(const TCHAR* N, float X); void MenuTest(float Dt);
 bool bSpec = false, bMenu = false; FVector SpecBack = FVector::ZeroVector, SpecVel = FVector::ZeroVector; FVector2D SpecIn = FVector2D::ZeroVector; float BaseFov = 74, Sens = 1, InvY = 1, BobK = 1, FocusD = 500, FpsAvg = 60; int32 Dof = 0, Hud = 0; bool bBars = false, bFG = false; TSharedPtr<class SATRMenu> Menu; TSharedPtr<class SWidget> HudW;
 void Tour(float Dt); void Bench(float Dt); void Walk(float Dt); float TourT = 0, TourS = 0, TourMax = 0; int32 TourI = -1, TourN = 0; bool bShot = false;
 void Upscale(int32 I); void FrameGen(int32 I); void ToggleCine(); void Cine(float Dt); bool bCine = false; bool bFading = false; float CineT = 0; int32 CineI = -1; void Fwd(float V); void Side(float V); void Turn(float V); void Look(float V);
 void RunOn(); void RunOff(); void Sit(); void Stats();
 template<int32 Q> void Quality() { SetQuality(Q); }
 void SetQuality(int32 Q); void Step();
 float Stride = 0, Bob = 0, SeatA = 0; bool bSeated = false; FVector SeatFrom = FVector::ZeroVector;
};
UCLASS() class AFTERTHERAIN_API AATRGameMode : public AGameModeBase { GENERATED_BODY() public: AATRGameMode(); };
