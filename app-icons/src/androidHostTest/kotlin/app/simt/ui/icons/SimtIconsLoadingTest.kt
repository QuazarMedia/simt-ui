package app.simt.ui.icons

import androidx.compose.ui.graphics.vector.ImageVector
import org.junit.Assert.assertEquals
import org.junit.Test
import java.lang.reflect.Modifier

/** Defines the icon classes afresh, so that no other test has read an icon from them. */
private class UnreadIcons : ClassLoader(UnreadIcons::class.java.classLoader) {
    override fun loadClass(
        name: String,
        resolve: Boolean,
    ): Class<*> {
        if (!name.startsWith("app.simt.ui.icons.Simt")) return super.loadClass(name, resolve)
        findLoadedClass(name)?.let { return it }
        val bytes = parent.getResourceAsStream(name.replace('.', '/') + ".class")!!.use { it.readBytes() }
        return defineClass(name, bytes, 0, bytes.size)
    }

    fun holder(name: String): Class<*> = Class.forName("app.simt.ui.icons.$name", true, this)
}

private fun Class<*>.built(): List<String> =
    declaredFields
        .filter { Modifier.isStatic(it.modifiers) && it.type == ImageVector::class.java }
        .filter {
            it.isAccessible = true
            it.get(null) != null
        }.map { it.name }

class SimtIconsLoadingTest {
    private val holders = listOf("SimtIcons", "SimtSelectedIcons", "SimtStatusIcons", "SimtStatusSelectedIcons")

    @Test
    fun loadingBuildsNothingAndReadingOneIconBuildsOnlyThatOne() {
        val loader = UnreadIcons()
        val classes = holders.map(loader::holder)
        val icons = classes.first()
        val instance = icons.getField("INSTANCE").get(null)
        listOf("getSelected", "getStatus", "getStatusSelected").forEach { icons.getMethod(it).invoke(instance) }
        assertEquals(List(holders.size) { emptyList<String>() }, classes.map { it.built() })

        icons.getMethod("getBell").invoke(instance)
        assertEquals(listOf("_bell"), icons.built())
    }
}
