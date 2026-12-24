export type EarnedBadgeIconName =
  | "ShieldCheck"
  | "Crosshair"
  | "Zap"
  | "TrendingUp"
  | "Flame";

export type EarnedBadgeTone = "emerald" | "cyan" | "amber" | "blue" | "rose";

export interface EarnedBadge {
  label:
    | "Zero Penalty"
    | "Sniper"
    | "Speed Demon"
    | "Steady Pace"
    | "Comeback Mode";
  iconName: EarnedBadgeIconName;
  tone: EarnedBadgeTone;
}

export interface EarnedBadgeInput {
  correct: number;
  wrong: number;
  skipped: number;
  total: number;
  timeTakenSec: number;
  totalTimeSec: number;
}

/** Select a deterministic badge based on the candidate's result and pace. */
export function getEarnedBadge(input: EarnedBadgeInput): EarnedBadge {
  const attempted = Math.max(
    0,
    Math.min(input.total - input.skipped, input.correct + input.wrong)
  );
  const accuracy = attempted > 0 ? (input.correct / attempted) * 100 : 0;

  if (input.wrong === 0 && input.correct > 0) {
    return {
      label: "Zero Penalty",
      iconName: "ShieldCheck",
      tone: "emerald",
    };
  }
  if (accuracy >= 90 && attempted >= 3) {
    return { label: "Sniper", iconName: "Crosshair", tone: "cyan" };
  }
  if (
    input.timeTakenSec <= input.totalTimeSec * 0.6 &&
    accuracy >= 70
  ) {
    return { label: "Speed Demon", iconName: "Zap", tone: "amber" };
  }
  if (accuracy >= 50) {
    return { label: "Steady Pace", iconName: "TrendingUp", tone: "blue" };
  }
  return { label: "Comeback Mode", iconName: "Flame", tone: "rose" };
}
