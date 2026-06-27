import { v, type Infer } from "convex/values";

/**
 * Per-team broadcast voice. Stored on the team; defaults applied in code so a
 * team works before the coach customizes anything.
 */
export const broadcastSettingsValidator = v.object({
  greeting: v.string(),
  closing: v.string(),
  signature: v.string(),
  quickTemplates: v.array(v.string()),
});

export type BroadcastSettings = Infer<typeof broadcastSettingsValidator>;

/** The coach's default one-tap quick-update templates. All editable per team. */
export const DEFAULT_QUICK_TEMPLATES: readonly string[] = [
  "Practice cancelled today.",
  "Practice time changed to ___.",
  "Game time changed to ___.",
  "Location moved to ___.",
  "Field change: now at ___.",
  "There has been a schedule change. Updated details below: ___",
];

export function defaultBroadcastSettings(teamName: string): BroadcastSettings {
  return {
    greeting: `Dear ${teamName} Families,`,
    closing: "Be the Best!",
    signature: "- Coach",
    quickTemplates: [...DEFAULT_QUICK_TEMPLATES],
  };
}

/** Saved settings with defaults filled in for any blank field. */
export function resolveBroadcastSettings(
  saved: BroadcastSettings | null | undefined,
  teamName: string,
): BroadcastSettings {
  const defaults = defaultBroadcastSettings(teamName);
  if (!saved) return defaults;
  return {
    greeting: saved.greeting.trim() || defaults.greeting,
    closing: saved.closing.trim() || defaults.closing,
    signature: saved.signature.trim() || defaults.signature,
    quickTemplates:
      saved.quickTemplates.length > 0 ? saved.quickTemplates : defaults.quickTemplates,
  };
}
