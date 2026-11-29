package dev.tactile.catalog

import org.junit.Assert.assertTrue
import org.junit.Test

class CatalogTest {
    @Test
    fun everyComponentInTheRegistryHasADemo() {
        val missing = catalog.map { it.slug }.filterNot { it in demos }
        assertTrue("No demo in Demos.kt for: $missing", missing.isEmpty())
    }
}
