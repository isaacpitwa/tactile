package dev.tactile.catalog

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import dev.tactile.TactileTokens
import dev.tactile.controls.HoldButton

/** Every component's demo, by slug. Add an entry here when a component is added. */
val demos: Map<String, @Composable () -> Unit> = mapOf(
    "hold-button" to { HoldButtonDemo() },
)

@Composable
fun Demo(slug: String) {
    val demo = demos[slug]
    if (demo != null) demo() else BasicText("No demo for $slug yet.")
}

@Composable
private fun HoldButtonDemo() {
    var confirms by remember { mutableIntStateOf(0) }
    val colors = TactileTokens.colors()
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        HoldButton(label = "Hold to delete account", confirmedLabel = "Deleted", onConfirm = { confirms++ }, modifier = Modifier.fillMaxWidth())
        HoldButton(label = "Hold to send \$250", confirmedLabel = "Sent", holdDurationMillis = 2000, onConfirm = { confirms++ }, modifier = Modifier.fillMaxWidth())
        HoldButton(label = "Unavailable", enabled = false, onConfirm = { confirms++ }, modifier = Modifier.fillMaxWidth())
        BasicText(
            "Confirmed $confirms ${if (confirms == 1) "time" else "times"}",
            style = TextStyle(color = colors.onSurfaceMuted, textAlign = TextAlign.Center),
            modifier = Modifier.fillMaxWidth(),
        )
    }
}
