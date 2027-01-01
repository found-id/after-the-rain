using UnrealBuildTool;
public class AfterTheRainTarget : TargetRules {
 public AfterTheRainTarget(TargetInfo Target) : base(Target) {
  Type = TargetType.Game; DefaultBuildSettings = BuildSettingsVersion.Latest; IncludeOrderVersion = EngineIncludeOrderVersion.Latest; ExtraModuleNames.Add("AfterTheRain"); } }
