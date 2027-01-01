using UnrealBuildTool;
public class AfterTheRain : ModuleRules {
 public AfterTheRain(ReadOnlyTargetRules Target) : base(Target) {
  PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
  PublicDependencyModuleNames.AddRange(new string[] { "Core", "CoreUObject", "Engine", "InputCore", "Json", "Slate", "SlateCore", "AudioMixer", "RenderCore", "RHI", "Reflex", "DLSSBlueprint" }); } }
