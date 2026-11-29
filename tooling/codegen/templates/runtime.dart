// Runtime helpers shared by every component. Appended to the generated token file.

/// The four named haptic events, mapped to the closest Flutter primitive.
enum TactileHaptic { tick, press, success, error }

/// Plays [haptic]. The platform skips it when the user has turned touch feedback off.
Future<void> tactileHaptic(TactileHaptic haptic) => switch (haptic) {
      TactileHaptic.tick => HapticFeedback.selectionClick(),
      TactileHaptic.press => HapticFeedback.lightImpact(),
      TactileHaptic.success => HapticFeedback.mediumImpact(),
      TactileHaptic.error => HapticFeedback.heavyImpact(),
    };

/// True when the user has asked for reduced motion.
bool tactileReducedMotion(BuildContext context) => MediaQuery.disableAnimationsOf(context);
