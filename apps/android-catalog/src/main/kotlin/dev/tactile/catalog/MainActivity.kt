package dev.tactile.catalog

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import dev.tactile.TactileTokens

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent { CatalogApp() }
    }
}

@Composable
fun CatalogApp() {
    val colors = TactileTokens.colors()
    var open by rememberSaveable { mutableStateOf<String?>(null) }
    val entry = catalog.firstOrNull { it.slug == open }
    BackHandler(enabled = entry != null) { open = null }
    Box(Modifier.fillMaxSize().background(colors.surface).safeDrawingPadding()) {
        if (entry == null) HomeScreen(onOpen = { open = it }) else DemoScreen(entry, onBack = { open = null })
    }
}

@Composable
private fun HomeScreen(onOpen: (String) -> Unit) {
    val colors = TactileTokens.colors()
    val title = TextStyle(color = colors.onSurface, fontSize = TactileTokens.TypeSize.display, fontWeight = TactileTokens.TypeWeight.semibold)
    val name = TextStyle(color = colors.onSurface, fontSize = TactileTokens.TypeSize.title, fontWeight = TactileTokens.TypeWeight.semibold)
    val muted = TextStyle(color = colors.onSurfaceMuted, fontSize = TactileTokens.TypeSize.body)
    val section = TextStyle(color = colors.onSurfaceMuted, fontSize = TactileTokens.TypeSize.caption, fontWeight = TactileTokens.TypeWeight.semibold)
    LazyColumn(Modifier.fillMaxSize()) {
        item { BasicText("Tactile", style = title, modifier = Modifier.padding(20.dp).semantics { heading() }) }
        for ((category, entries) in catalog.groupBy { it.category }) {
            item { BasicText(category.uppercase(), style = section, modifier = Modifier.padding(start = 20.dp, top = 12.dp, bottom = 4.dp)) }
            items(entries, key = { it.slug }) { entry ->
                Column(
                    Modifier
                        .fillMaxWidth()
                        .clickable { onOpen(entry.slug) }
                        .padding(horizontal = 20.dp, vertical = 12.dp),
                ) {
                    BasicText(entry.name, style = name)
                    BasicText(entry.description, style = muted, maxLines = 2, overflow = TextOverflow.Ellipsis)
                }
            }
        }
    }
}

@Composable
private fun DemoScreen(entry: CatalogEntry, onBack: () -> Unit) {
    val colors = TactileTokens.colors()
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp)) {
        BasicText(
            "‹ All components",
            style = TextStyle(color = colors.accent, fontSize = TactileTokens.TypeSize.body, fontWeight = TactileTokens.TypeWeight.semibold),
            modifier = Modifier.clickable(onClick = onBack).padding(vertical = 8.dp),
        )
        BasicText(
            entry.name,
            style = TextStyle(color = colors.onSurface, fontSize = TactileTokens.TypeSize.display, fontWeight = TactileTokens.TypeWeight.semibold),
            modifier = Modifier.padding(top = 8.dp).semantics { heading() },
        )
        BasicText(entry.description, style = TextStyle(color = colors.onSurfaceMuted, fontSize = TactileTokens.TypeSize.body), modifier = Modifier.padding(top = 8.dp))
        Spacer(Modifier.height(28.dp))
        Demo(entry.slug)
    }
}
