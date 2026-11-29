package dev.tactile

import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTouchInput
import dev.tactile.controls.HoldButton
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class HoldButtonTest {
    @get:Rule
    val rule = createComposeRule()

    private val button = hasText("Hold to delete", substring = true)

    @Test
    fun confirmsOnceAfterAFullHold() {
        var confirms = 0
        rule.mainClock.autoAdvance = false
        rule.setContent { HoldButton(label = "Hold to delete", confirmedLabel = "Deleted", onConfirm = { confirms++ }) }
        rule.onNode(button).performTouchInput { down(center) }
        rule.mainClock.advanceTimeBy(1_300)
        assertEquals(1, confirms)
        rule.onNode(hasText("Deleted", substring = true)).assertExists()
        rule.onNode(hasText("Deleted", substring = true)).performTouchInput { up() }
        rule.mainClock.advanceTimeBy(2_000)
        rule.onNode(button).assertExists()
        assertEquals(1, confirms)
    }

    @Test
    fun releasingEarlyDoesNotConfirm() {
        var confirms = 0
        rule.mainClock.autoAdvance = false
        rule.setContent { HoldButton(label = "Hold to delete", onConfirm = { confirms++ }) }
        rule.onNode(button).performTouchInput { down(center) }
        rule.mainClock.advanceTimeBy(600)
        rule.onNode(button).performTouchInput { up() }
        rule.mainClock.advanceTimeBy(2_000)
        assertEquals(0, confirms)
    }

    @Test
    fun slidingOffTheButtonCancelsTheHold() {
        var confirms = 0
        rule.mainClock.autoAdvance = false
        rule.setContent { HoldButton(label = "Hold to delete", onConfirm = { confirms++ }) }
        rule.onNode(button).performTouchInput {
            down(center)
            moveTo(Offset(centerX, height * 6f))
        }
        rule.mainClock.advanceTimeBy(1_500)
        rule.onNode(button).performTouchInput { up() }
        assertEquals(0, confirms)
    }

    @Test
    fun disabledButtonIgnoresHolds() {
        var confirms = 0
        rule.mainClock.autoAdvance = false
        rule.setContent { HoldButton(label = "Hold to delete", enabled = false, onConfirm = { confirms++ }) }
        rule.onNode(button).performTouchInput { down(center) }
        rule.mainClock.advanceTimeBy(1_500)
        rule.onNode(button).performTouchInput { up() }
        assertEquals(0, confirms)
        rule.onNode(button).assert(SemanticsMatcher.keyIsDefined(SemanticsProperties.Disabled))
    }

    @Test
    fun screenReadersConfirmWithASingleActivation() {
        var confirms = 0
        rule.setContent { HoldButton(label = "Hold to delete", onConfirm = { confirms++ }) }
        rule.onNode(button)
            .assert(hasClickAction())
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Button))
            .performSemanticsAction(SemanticsActions.OnClick)
        assertEquals(1, confirms)
    }
}
