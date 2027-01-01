using UnrealBuildTool;
public class AfterTheRainEditorTarget : TargetRules {
 public AfterTheRainEditorTarget(TargetInfo Target) : base(Target) {
  Type = TargetType.Editor; DefaultBuildSettings = BuildSettingsVersion.Latest; IncludeOrderVersion = EngineIncludeOrderVersion.Latest; ExtraModuleNames.Add("AfterTheRain"); } }
