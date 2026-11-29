// Usage example. Becomes the Compose snippet on the docs page.
package tactile.examples

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import tactile.controls.HoldButton

@Composable
fun HoldButtonExample(onDelete: () -> Unit) {
    HoldButton(
        label = "Hold to delete account",
        confirmedLabel = "Deleted",
        onConfirm = onDelete,
        modifier = Modifier.fillMaxWidth(),
    )
}
