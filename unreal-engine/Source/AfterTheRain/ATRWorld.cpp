#include "ATRWorld.h"
#include "Components/AudioComponent.h"
#include "Camera/PlayerCameraManager.h"
#include "Components/PlanarReflectionComponent.h"
#include "Components/HierarchicalInstancedStaticMeshComponent.h"
#include "Dom/JsonObject.h"
#include "Engine/StaticMesh.h"
#include "Kismet/GameplayStatics.h"
#include "Kismet/KismetMaterialLibrary.h"
#include "Misc/FileHelper.h"
#include "PhysicsEngine/BodySetup.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "Sound/AmbientSound.h"
#include "Sound/SoundBase.h"
AATRInstances::AATRInstances() { Inst = CreateDefaultSubobject<UHierarchicalInstancedStaticMeshComponent>(TEXT("Inst")); RootComponent = Inst; Inst->SetMobility(EComponentMobility::Static); }
int32 AATRInstances::Fill(UStaticMesh* Mesh, const FString& Path, const FString& Key, float C0, float C1, bool bShadow, bool bCollide) {
 FString S; TSharedPtr<FJsonObject> J; if (!Mesh || !FFileHelper::LoadFileToString(S, *Path) || !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(S), J) || !J.IsValid()) return -1;
 const TArray<TSharedPtr<FJsonValue>>* A; if (!J->TryGetArrayField(Key, A)) return -1;
 TArray<FTransform> X; X.Reserve(A->Num());
 // web (Y ke atas, meter) -> Unreal (Z ke atas, cm): tukar Y dan Z
 for (const auto& V : *A) { const auto& E = V->AsArray(); auto N = [&](int32 i) { return E[i]->AsNumber(); }; X.Emplace(FQuat(-N(3), -N(5), -N(4), N(6)).GetNormalized(), FVector(N(0), N(2), N(1)) * 100., FVector(N(7), N(9), N(8))); }
 CullA = C0; CullB = C1; Inst->SetStaticMesh(Mesh); Inst->ClearInstances(); Inst->AddInstances(X, false, false); Inst->SetCullDistances(C0, C1); Inst->SetCastShadow(bShadow);
 Inst->SetCollisionProfileName(bCollide ? TEXT("BlockAll") : TEXT("NoCollision")); return X.Num();
}
bool AATRInstances::MakeLods(UStaticMesh* M, const TArray<float>& P, const TArray<float>& S) {
#if WITH_EDITOR
 if (!M || P.Num() != S.Num()) return false; M->Modify(); M->SetAutoComputeLODScreenSize(false); M->SetNumSourceModels(P.Num());
 for (int32 i = 0; i < P.Num(); i++) { FStaticMeshSourceModel& L = M->GetSourceModel(i); L.ScreenSize = FPerPlatformFloat(S[i]); if (i) { L.BuildSettings = M->GetSourceModel(0).BuildSettings; L.ReductionSettings.PercentTriangles = P[i]; } }
 M->PostEditChange(); M->MarkPackageDirty(); return true;
#else
 return false;
#endif
}
int32 AATRInstances::MakeSolid(UStaticMesh* M) {
#if WITH_EDITOR
 if (!M) return -1; M->Modify(); int32 Was = 0; const int32 Num = M->GetNumSections(0);
 for (int32 i = 0; i < Num; i++) { FMeshSectionInfo I = M->GetSectionInfoMap().Get(0, i); Was += I.bEnableCollision; I.bEnableCollision = true; M->GetSectionInfoMap().Set(0, i, I); M->GetOriginalSectionInfoMap().Set(0, i, I); }
 M->CreateBodySetup(); UBodySetup* B = M->GetBodySetup(); const bool Never = B->bNeverNeedsCookedCollisionData; B->CollisionTraceFlag = CTF_UseComplexAsSimple; B->bNeverNeedsCookedCollisionData = false; B->bMeshCollideAll = true;
 B->DefaultInstance.SetCollisionProfileName(TEXT("BlockAll")); M->PostEditChange(); B->InvalidatePhysicsData(); B->CreatePhysicsMeshes(); M->MarkPackageDirty();
 UE_LOG(LogTemp, Display, TEXT("ATRSOLID %s bagian=%d tadinyaAktif=%d never=%d jaring=%d"), *M->GetName(), Num, Was, Never, B->TriMeshGeometries.Num()); return B->TriMeshGeometries.Num();
#else
 return 0;
#endif
}
AATRWorld::AATRWorld() { PrimaryActorTick.bCanEverTick = true; RootComponent = CreateDefaultSubobject<USceneComponent>(TEXT("Root")); }
void AATRWorld::Play(const TArray<TObjectPtr<USoundBase>>& A, const FVector& P, float Loud, USoundAttenuation* At) { if (A.Num()) UGameplayStatics::PlaySoundAtLocation(this, A[FMath::RandHelper(A.Num())], P, Loud, FMath::FRandRange(.93f, 1.07f), 0, At); }
void AATRWorld::PlayStep(const FVector& F) {
 FHitResult H; FCollisionQueryParams Q; Q.bReturnFaceIndex = true; if (APawn* Pw = UGameplayStatics::GetPlayerPawn(this, 0)) Q.AddIgnoredActor(Pw);
 const TArray<TObjectPtr<USoundBase>>* A = &StepMud;
 if (F.Z < -8) A = &StepWater;
 else if (GetWorld()->LineTraceSingleByChannel(H, F + FVector(0, 0, 60), F - FVector(0, 0, 60), ECC_Visibility, Q) && H.GetActor()) { const AActor* T = H.GetActor(); if (T->ActorHasTag("Wood")) A = &StepWood; else if (T->ActorHasTag("Stone")) A = &StepStone; else if (T->ActorHasTag("Ground")) A = FMath::PerlinNoise2D(FVector2D(F.X, F.Y) * .008) > 0 ? &StepGrass : &StepMud; }
 Play(*A, F, FMath::FRandRange(.35f, .5f) * Vol[3], Near);
}
void AATRWorld::BeginPlay() { for (auto* A : { &RainLoops, &EnvLoops }) for (AActor* R : *A) if (AAmbientSound* S = Cast<AAmbientSound>(R)) Base.Add(R, S->GetAudioComponent()->VolumeMultiplier); Super::BeginPlay(); }
void AATRWorld::Tick(float Dt) {
 Super::Tick(Dt); const float T = GetWorld()->GetTimeSeconds(); const float Want = FMath::Clamp(Rain * (1.f + (bBreath ? .33f : 0.f) * FMath::PerlinNoise1D(T * .012f) * 2.f), 0.f, 1.f); Now = FMath::FInterpTo(Now, Want, Dt, .45f);
 if (Weather) UKismetMaterialLibrary::SetScalarParameterValue(this, Weather, TEXT("Rain"), Now);
 for (AActor* R : RainLoops) if (AAmbientSound* S = Cast<AAmbientSound>(R)) S->GetAudioComponent()->SetVolumeMultiplier(FMath::Pow(Now / .58f, .75f) * Base.FindRef(R) * Vol[1]); for (AActor* R : EnvLoops) if (AAmbientSound* S = Cast<AAmbientSound>(R)) S->GetAudioComponent()->SetVolumeMultiplier(Base.FindRef(R) * Vol[2]);
 // Cermin danau (danau ada di arah -Y) hanya dihitung saat danau mungkin terlihat; hemat besar di hutan.
 if (Mirror) if (const APlayerCameraManager* CM = UGameplayStatics::GetPlayerCameraManager(this, 0)) { const float Y = CM->GetCameraRotation().Yaw, HF = CM->GetFOVAngle() * .5f + 6; const bool See = bMirrorOn && (bMirrorAlways || CM->GetCameraLocation().Y < 60 || FMath::Sin(FMath::DegreesToRadians(Y - HF)) < .1f || FMath::Sin(FMath::DegreesToRadians(Y + HF)) < .1f); if (USceneComponent* C = Mirror->FindComponentByClass<UPlanarReflectionComponent>()) if (C->GetVisibleFlag() != See) C->SetVisibility(See); }
 const APawn* Pw = UGameplayStatics::GetPlayerPawn(this, 0); if (!Pw) return; const FVector P = Pw->GetActorLocation(); auto Ring = [&](float A, float B, float Z) { const float R = FMath::FRandRange(A, B), W = FMath::FRand() * 2 * PI; return FVector(P.X + FMath::Cos(W) * R, P.Y + FMath::Sin(W) * R, Z); };
 if ((TDrip -= Dt) < 0) { TDrip = FMath::FRandRange(.08f, .6f) / (.4f + Now); const float W = FMath::FRand() * 2 * PI, R = FMath::FRandRange(60.f, 500.f); Play(Drips, FVector(-105 + FMath::Cos(W) * R, 115 + FMath::Sin(W) * R, 0), .16f * Vol[4], Near); }
 if ((TBird -= Dt) < 0) { TBird = FMath::FRandRange(5.f, 17.f) * (1 + Now); Play(Birds, Ring(1800, 4500, 900), .5f * Vol[4], Far); }
 if ((TFrog -= Dt) < 0) { TFrog = FMath::FRandRange(2.f, 7.f); Play(Frogs, Ring(900, 2200, 0), .3f * Vol[4], Far); }
 if ((TThunder -= Dt) < 0) { TThunder = FMath::FRandRange(50.f, 120.f); Play(Thunder, Ring(2500, 4500, 3000), .8f * Vol[5], Far); }
 if ((TPiano -= Dt) < 0 && Piano.Num()) { TPiano = FMath::FRandRange(22.f, 36.f); UGameplayStatics::PlaySound2D(this, Piano[FMath::RandHelper(Piano.Num())], .28f * Vol[6]); }
}
