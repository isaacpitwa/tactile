// Tactile · HoldButton 0.1.0 · Jetpack Compose
// Spec: components/controls/hold-button/component.yaml
package tactile.controls

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.waitForUpOrCancellation
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import tactile.TactileHaptic
import tactile.TactileTokens
import tactile.tactileHaptic
import tactile.tactileReducedMotion

/**
 * A button you press and hold to confirm. A fill sweeps across while the finger stays down; letting go
 * early springs the fill back, and reaching the end confirms with a haptic and a short pop.
 *
 * Screen reader users skip the hold: activating the button confirms directly.
 *
 * @param label Text shown on the button while idle and holding.
 * @param onConfirm Called once when the hold completes, or when a screen reader user activates the button.
 * @param modifier Modifier applied to the button.
 * @param confirmedLabel Text shown after confirming. Falls back to [label] when null.
 * @param holdDurationMillis How long the finger must stay down to confirm, in milliseconds.
 * @param resetAfterMillis How long the confirmed state stays before the button resets, in milliseconds. 0 keeps it confirmed.
 * @param enabled When false the button is dimmed and ignores touches and accessibility actions.
 */
@Composable
fun HoldButton(
    label: String,
    onConfirm: () -> Unit,
    modifier: Modifier = Modifier,
    confirmedLabel: String? = null,
    holdDurationMillis: Int = 1200,
    resetAfterMillis: Int = 1000,
    enabled: Boolean = true,
) {
    val colors = TactileTokens.colors()
    val reduced = tactileReducedMotion()
    val view = LocalView.current
    val scope = rememberCoroutineScope()
    val progress = remember { Animatable(0f) }
    val scale = remember { Animatable(1f) }
    var confirmed by remember { mutableStateOf(false) }
    val currentOnConfirm by rememberUpdatedState(onConfirm)
    val currentResetAfter by rememberUpdatedState(resetAfterMillis)
    val shape = RoundedCornerShape(TactileTokens.Shape.radiusMd)

    fun confirm() {
        if (confirmed) return
        confirmed = true
        view.tactileHaptic(TactileHaptic.Success)
        currentOnConfirm()
        scope.launch {
            progress.snapTo(1f)
            // The pop: a bouncy spring back to full size from the pressed scale.
            if (reduced) scale.snapTo(1f) else scale.animateTo(1f, TactileTokens.Roles.success.spring.spec())
        }
        if (currentResetAfter > 0) {
            scope.launch {
                delay(currentResetAfter.toLong())
                confirmed = false
                if (reduced) {
                    progress.animateTo(0f, tween(TactileTokens.REDUCED_FADE_MS))
                } else {
                    progress.animateTo(0f, TactileTokens.Roles.exit.spring.spec())
                }
            }
        }
    }

    val shownLabel = if (confirmed) confirmedLabel ?: label else label
    val textStyle = TextStyle(fontSize = TactileTokens.TypeSize.body, fontWeight = TactileTokens.TypeWeight.semibold)

    Box(
        modifier = modifier
            .graphicsLayer {
                scaleX = scale.value
                scaleY = scale.value
                alpha = if (enabled) 1f else 0.45f
            }
            .defaultMinSize(minHeight = 52.dp)
            .clip(shape)
            .background(colors.surfaceRaised)
            .border(1.dp, colors.outline, shape)
            .drawBehind {
                val width = size.width * progress.value
                val start = if (layoutDirection == LayoutDirection.Rtl) size.width - width else 0f
                drawRect(colors.accent, topLeft = Offset(start, 0f), size = Size(width, size.height))
            }
            .semantics(mergeDescendants = true) {
                role = Role.Button
                if (confirmed) stateDescription = "Confirmed"
                if (enabled) {
                    onClick(label = "confirm") {
                        confirm()
                        true
                    }
                } else {
                    disabled()
                }
            }
            .pointerInput(enabled, holdDurationMillis, reduced) {
                if (!enabled) return@pointerInput
                awaitEachGesture {
                    awaitFirstDown()
                    if (confirmed) return@awaitEachGesture
                    view.tactileHaptic(TactileHaptic.Tick)
                    scope.launch {
                        if (reduced) scale.snapTo(0.97f) else scale.animateTo(0.96f, TactileTokens.Roles.press.spring.spec())
                    }
                    // The fill tracks time linearly, so the end of the hold is predictable.
                    val fill = scope.launch {
                        val remaining = ((1f - progress.value) * holdDurationMillis).toInt()
                        progress.animateTo(1f, tween(remaining, easing = LinearEasing))
                        confirm()
                    }
                    // Null when the finger slides off the button or the gesture is taken by a parent.
                    waitForUpOrCancellation()
                    if (!confirmed) {
                        fill.cancel()
                        scope.launch {
                            if (reduced) {
                                progress.animateTo(0f, tween(TactileTokens.REDUCED_FADE_MS))
                            } else {
                                progress.animateTo(0f, TactileTokens.Roles.release.spring.spec())
                            }
                        }
                        scope.launch {
                            if (reduced) scale.snapTo(1f) else scale.animateTo(1f, TactileTokens.Roles.release.spring.spec())
                        }
                    }
                }
            },
        contentAlignment = Alignment.Center,
    ) {
        BasicText(
            text = shownLabel,
            style = textStyle.copy(color = colors.onSurface),
            modifier = Modifier.padding(horizontal = 20.dp, vertical = 14.dp),
        )
        // The same label in the accent's text color, clipped to the fill, so the text stays readable as the fill passes.
        Box(
            modifier = Modifier
                .matchParentSize()
                .drawWithContent {
                    val width = size.width * progress.value
                    val start = if (layoutDirection == LayoutDirection.Rtl) size.width - width else 0f
                    clipRect(left = start, right = start + width) { this@drawWithContent.drawContent() }
                },
            contentAlignment = Alignment.Center,
        ) {
            BasicText(
                text = shownLabel,
                style = textStyle.copy(color = colors.onAccent),
                modifier = Modifier.padding(horizontal = 20.dp, vertical = 14.dp),
            )
        }
    }
}
