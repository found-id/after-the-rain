#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "ATRWorld.generated.h"
class USoundBase; class USoundAttenuation; class UStaticMesh; class UMaterialParameterCollection;
// Kumpulan instance satu model (rumput, kerikil, pohon). Data transform dibaca dari JSON hasil ekspor web saat dunia disusun.
UCLASS() class AFTERTHERAIN_API AATRInstances : public AActor {
 GENERATED_BODY()
public:
 AATRInstances();
 UPROPERTY(VisibleAnywhere, Category = "ATR") float CullA = 0; UPROPERTY(VisibleAnywhere, Category = "ATR") float CullB = 0;
 UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category = "ATR") TObjectPtr<class UHierarchicalInstancedStaticMeshComponent> Inst;
 /** Hanya di editor: buat LOD otomatis (persen segitiga, ukuran layar). */
 UFUNCTION(BlueprintCallable, Category = "ATR") static bool MakeLods(UStaticMesh* Mesh, const TArray<float>& Percent, const TArray<float>& Screen);
 /** Hanya di editor: tabrakan mengikuti bentuk model. Mengembalikan jumlah jaring fisika. */
 UFUNCTION(BlueprintCallable, Category = "ATR") static int32 MakeSolid(UStaticMesh* Mesh);
 UFUNCTION(BlueprintCallable, Category = "ATR") int32 Fill(UStaticMesh* Mesh, const FString& JsonPath, const FString& Key, float CullStart, float CullEnd, bool bShadow, bool bCollide);
};
// Cuaca dan suara: intensitas hujan bernapas pelan, tetes, burung, katak, guntur, piano.
UCLASS() class AFTERTHERAIN_API AATRWorld : public AActor {
 GENERATED_BODY()
public:
 AATRWorld();
 virtual void Tick(float Dt) override; virtual void BeginPlay() override; float Vol[7] = { 1, 1, 1, 1, 1, 1, 1 }; bool bBreath = true, bMirrorOn = true, bMirrorAlways = false; TMap<TObjectPtr<AActor>, float> Base;
 void PlayStep(const FVector& Feet);
 UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "ATR") TArray<TObjectPtr<USoundBase>> StepStone;
 UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "ATR") TArray<TObjectPtr<USoundBase>> StepGravel;
 UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "ATR") TArray<TObjectPtr<USoundBase>> StepMud;
 UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "ATR") TArray<TObjectPtr<USoundBase>> StepGrass;
 UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "ATR") TArray<TObjectPtr<USoundBase>> StepWood;
 UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "ATR") TArray<TObjectPtr<USoundBase>> StepWater;
 UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "ATR") TArray<TObjectPtr<USoundBase>> Drips;
 UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "ATR") TArray<TObjectPtr<USoundBase>> Birds;
 UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "ATR") TArray<TObjectPtr<USoundBase>> Frogs;
 UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "ATR") TArray<TObjectPtr<USoundBase>> Thunder;
 UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "ATR") TArray<TObjectPtr<USoundBase>> Piano;
 UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "ATR") TObjectPtr<USoundAttenuation> Near;
 UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "ATR") TObjectPtr<USoundAttenuation> Far;
 UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "ATR") TObjectPtr<UMaterialParameterCollection> Weather;
 UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "ATR") TArray<TObjectPtr<AActor>> RainLoops;
 UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "ATR") TObjectPtr<AActor> Mirror;
 UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "ATR") TArray<TObjectPtr<AActor>> EnvLoops;
 UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "ATR", meta = (ClampMin = 0, ClampMax = 1)) float Rain = .58f;
private:
 void Play(const TArray<TObjectPtr<USoundBase>>& A, const FVector& P, float Vol, USoundAttenuation* At);
 float TDrip = 1, TBird = 6, TFrog = 3, TThunder = 30, TPiano = 5, Now = .58f;
};
