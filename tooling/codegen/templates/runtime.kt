// Runtime helpers shared by every component. Appended to the generated token file.

/** The four named haptic events, mapped to the closest Android primitive. */
enum class TactileHaptic { Tick, Press, Success, Error }

/** Plays [haptic] unless the user has turned touch feedback off (the View checks that setting itself). */
fun android.view.View.tactileHaptic(haptic: TactileHaptic) {
    val modern = android.os.Build.VERSION.SDK_INT >= 30
    val constant = when (haptic) {
        TactileHaptic.Tick -> android.view.HapticFeedbackConstants.CLOCK_TICK
        TactileHaptic.Press -> android.view.HapticFeedbackConstants.VIRTUAL_KEY
        TactileHaptic.Success ->
            if (modern) android.view.HapticFeedbackConstants.CONFIRM else android.view.HapticFeedbackConstants.LONG_PRESS
        TactileHaptic.Error ->
            if (modern) android.view.HapticFeedbackConstants.REJECT else android.view.HapticFeedbackConstants.LONG_PRESS
    }
    performHapticFeedback(constant)
}

/** True when the user has turned animations off (Settings › Accessibility › Remove animations). */
@Composable
fun tactileReducedMotion(): Boolean {
    val context = androidx.compose.ui.platform.LocalContext.current
    return androidx.compose.runtime.remember(context) {
        android.provider.Settings.Global.getFloat(
            context.contentResolver,
            android.provider.Settings.Global.ANIMATOR_DURATION_SCALE,
            1f,
        ) == 0f
    }
}
