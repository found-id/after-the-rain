#pragma once
#include "CoreMinimal.h"
#include "Widgets/SCompoundWidget.h"
class AATRPlayer;
// Satu setelan: pilihan (Ch: label -> daftar "cvar=nilai;...") atau penggeser (Min..Max).
struct FATROpt { int32 Tab; FString Key, Label, Tip; float Def; TArray<TPair<FString, FString>> Ch; float Min = 0, Max = 1; FString Cvar; bool IsSlider() const { return Ch.Num() == 0; } };
struct FATRKey { FString Name, Label; float Scale; FName Def; };
class FATRSettings {
public:
 static FATRSettings& Get(); TArray<FATROpt> All; TArray<FATRKey> Keys; TMap<FString, float> Val; TMap<FString, FName> Bind; TWeakObjectPtr<AATRPlayer> Player;
 float V(const TCHAR* K) const { const float* F = Val.Find(K); return F ? *F : 0; } int32 I(const TCHAR* K) const { return FMath::RoundToInt(V(K)); }
 const FATROpt* Find(const FString& K) const { return All.FindByPredicate([&](const FATROpt& O) { return O.Key == K; }); }
 void Load(); void Save(); void Set(const FString& K, float X, bool bSave = true); void ApplyAll(); void Reset(); void Preset(int32 P); void ApplyKeys(); static bool Has(const TCHAR* Cvar); bool Usable(const FATROpt& O, int32 C) const;
private:
 FATRSettings(); void Apply(const FATROpt& O); static void Cvars(const FString& List);
};
class SATRMenu : public SCompoundWidget {
public:
 SLATE_BEGIN_ARGS(SATRMenu) {} SLATE_END_ARGS()
 void Construct(const FArguments& A, AATRPlayer* P); virtual bool SupportsKeyboardFocus() const override { return true; } virtual FReply OnPreviewKeyDown(const FGeometry& G, const FKeyEvent& E) override;
 int32 Tab = 1;
 void Fill();
private:
 TWeakObjectPtr<AATRPlayer> Player; TSharedPtr<class SScrollBox> List; FString Tip, Wait; TSharedRef<SWidget> Row(const FATROpt& O);
};
