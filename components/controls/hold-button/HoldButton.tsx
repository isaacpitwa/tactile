// Tactile · HoldButton 0.1.0 · React Native
// Spec: components/controls/hold-button/component.yaml
import { useCallback, useEffect, useRef, useState } from "react";
import {
  type AccessibilityActionEvent,
  type LayoutChangeEvent,
  Pressable,
  type StyleProp,
  StyleSheet,
  Text,
  type ViewStyle,
} from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import {
  REDUCED_FADE_MS,
  roles,
  shape,
  tactileHaptic,
  typeSize,
  typeWeight,
  useTactileColors,
} from "../tokens";

export type HoldButtonProps = {
  /** Text shown on the button while idle and holding. */
  label: string;
  /** Called once when the hold completes, or when a screen reader user activates the button. */
  onConfirm: () => void;
  /** Text shown after confirming. Falls back to `label` when null. */
  confirmedLabel?: string | null;
  /** How long the finger must stay down to confirm, in milliseconds. */
  holdDurationMillis?: number;
  /** How long the confirmed state stays before the button resets, in milliseconds. 0 keeps it confirmed. */
  resetAfterMillis?: number;
  /** When false the button is dimmed and ignores touches and accessibility actions. */
  enabled?: boolean;
  /** Style applied to the outer container (margins, width). */
  style?: StyleProp<ViewStyle>;
};

/**
 * A button you press and hold to confirm. A fill sweeps across while the finger stays down; letting go
 * early springs the fill back, and reaching the end confirms with a haptic and a short pop.
 *
 * Screen reader users skip the hold: activating the button confirms directly.
 */
export function HoldButton({
  label,
  onConfirm,
  confirmedLabel = null,
  holdDurationMillis = 1200,
  resetAfterMillis = 1000,
  enabled = true,
  style,
}: HoldButtonProps) {
  const colors = useTactileColors();
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);
  const scale = useSharedValue(1);
  const width = useSharedValue(0);
  const [confirmed, setConfirmed] = useState(false);
  const confirmedRef = useRef(false);
  const onConfirmRef = useRef(onConfirm);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    onConfirmRef.current = onConfirm;
  }, [onConfirm]);

  useEffect(
    () => () => {
      if (resetTimer.current) clearTimeout(resetTimer.current);
    },
    [],
  );

  const confirm = useCallback(() => {
    if (confirmedRef.current) return;
    confirmedRef.current = true;
    setConfirmed(true);
    tactileHaptic("success");
    onConfirmRef.current();
    progress.value = 1;
    // The pop: a bouncy spring back to full size from the pressed scale.
    scale.value = reduced ? 1 : withSpring(1, roles.success.spring);
    if (resetAfterMillis > 0) {
      resetTimer.current = setTimeout(() => {
        confirmedRef.current = false;
        setConfirmed(false);
        progress.value = reduced
          ? withTiming(0, { duration: REDUCED_FADE_MS })
          : withSpring(0, roles.exit.spring);
      }, resetAfterMillis);
    }
  }, [progress, scale, reduced, resetAfterMillis]);

  const onPressIn = useCallback(() => {
    if (!enabled || confirmedRef.current) return;
    tactileHaptic("tick");
    scale.value = reduced ? 0.97 : withSpring(0.96, roles.press.spring);
    // The fill tracks time linearly, so the end of the hold is predictable.
    const remaining = (1 - progress.value) * holdDurationMillis;
    progress.value = withTiming(1, { duration: remaining, easing: Easing.linear }, (finished) => {
      "worklet";
      if (finished) scheduleOnRN(confirm);
    });
  }, [enabled, reduced, holdDurationMillis, progress, scale, confirm]);

  // Also fires when the finger slides off the button or a parent scroll view takes the touch.
  const onPressOut = useCallback(() => {
    if (confirmedRef.current) return;
    cancelAnimation(progress);
    progress.value = reduced
      ? withTiming(0, { duration: REDUCED_FADE_MS })
      : withSpring(0, roles.release.spring);
    scale.value = reduced ? 1 : withSpring(1, roles.release.spring);
  }, [progress, scale, reduced]);

  const onAccessibilityAction = useCallback(
    (event: AccessibilityActionEvent) => {
      if (event.nativeEvent.actionName === "activate" && enabled) confirm();
    },
    [enabled, confirm],
  );

  const onLayout = useCallback(
    (event: LayoutChangeEvent) => {
      width.value = event.nativeEvent.layout.width;
    },
    [width],
  );

  const containerStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const fillStyle = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));
  const overlayLabelStyle = useAnimatedStyle(() => ({ width: width.value }));

  const shownLabel = confirmed ? (confirmedLabel ?? label) : label;
  const text = { fontSize: typeSize.body, fontWeight: typeWeight.semibold } as const;

  return (
    <Pressable
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      disabled={!enabled}
      accessibilityRole="button"
      accessibilityLabel={shownLabel}
      accessibilityHint="Double tap to confirm."
      accessibilityState={{ disabled: !enabled }}
      accessibilityValue={confirmed ? { text: "Confirmed" } : undefined}
      accessibilityActions={[{ name: "activate" }]}
      onAccessibilityAction={onAccessibilityAction}
      style={style}
    >
      <Animated.View
        onLayout={onLayout}
        style={[
          styles.button,
          { backgroundColor: colors.surfaceRaised, borderColor: colors.outline, opacity: enabled ? 1 : 0.45 },
          containerStyle,
        ]}
      >
        <Animated.View style={[styles.fill, { backgroundColor: colors.accent }, fillStyle]} />
        <Text style={[styles.label, text, { color: colors.onSurface }]}>{shownLabel}</Text>
        {/* The same label in the accent's text color, clipped to the fill, so the text stays readable as the fill passes. */}
        <Animated.View style={[styles.fill, styles.clip, fillStyle]} pointerEvents="none">
          <Animated.View style={[styles.overlayLabel, overlayLabelStyle]}>
            <Text style={[styles.label, text, { color: colors.onAccent }]}>{shownLabel}</Text>
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: shape.radiusMd,
    borderWidth: 1,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  fill: { position: "absolute", start: 0, top: 0, bottom: 0 },
  clip: { overflow: "hidden" },
  overlayLabel: { position: "absolute", start: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  label: { paddingHorizontal: 20, paddingVertical: 14, textAlign: "center" },
});
