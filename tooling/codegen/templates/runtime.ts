// Runtime helpers shared by every component. Appended to the generated token file.

/** The four named haptic events. */
export type TactileHaptic = "tick" | "press" | "success" | "error";

type ExpoHaptics = {
  selectionAsync(): Promise<void>;
  impactAsync(style: unknown): Promise<void>;
  notificationAsync(type: unknown): Promise<void>;
  ImpactFeedbackStyle: { Light: unknown };
  NotificationFeedbackType: { Success: unknown; Error: unknown };
};

let expoHaptics: ExpoHaptics | null | undefined;

function loadHaptics(): ExpoHaptics | null {
  if (expoHaptics !== undefined) return expoHaptics;
  try {
    // Optional peer dependency: haptics are skipped when expo-haptics is not installed.
    expoHaptics = require("expo-haptics") as ExpoHaptics;
  } catch {
    expoHaptics = null;
  }
  return expoHaptics;
}

/** Plays a haptic event if expo-haptics is installed. Safe to call from the JS thread only. */
export function tactileHaptic(haptic: TactileHaptic): void {
  const h = loadHaptics();
  if (!h) return;
  const done = () => undefined;
  switch (haptic) {
    case "tick":
      h.selectionAsync().catch(done);
      break;
    case "press":
      h.impactAsync(h.ImpactFeedbackStyle.Light).catch(done);
      break;
    case "success":
      h.notificationAsync(h.NotificationFeedbackType.Success).catch(done);
      break;
    case "error":
      h.notificationAsync(h.NotificationFeedbackType.Error).catch(done);
      break;
  }
}
