package app.simt.ui.components.controls

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.test.assertHasNoClickAction
import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.assertWidthIsAtLeast
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.performClick
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class MapToolboxTest {
    @get:Rule
    val compose = createComposeRule()

    @Test
    fun `buttons with an icon or with their own content are named, large enough and take the tint`() {
        val pressed = mutableListOf<String>()
        var tint = Color.Unspecified
        compose.setContent {
            MaterialTheme {
                MapToolbox(contentColor = Color.Red) {
                    MapControlButton(Icons.Default.Add, onClick = { pressed += "icon" }, contentDescription = "Closer")
                    MapControlButton(onClick = { pressed += "own" }, contentDescription = "Heading up") {
                        tint = LocalContentColor.current
                        Text("N")
                    }
                }
            }
        }

        for (name in listOf("Closer", "Heading up")) {
            compose.onNodeWithContentDescription(name).assertWidthIsAtLeast(48.dp).assertHeightIsAtLeast(48.dp).performClick()
        }
        assertEquals(listOf("icon", "own"), pressed)
        assertEquals(Color.Red, tint)
    }

    @Test
    fun `the scale is read out and is no button`() {
        compose.setContent { MaterialTheme { MapScale("50 m", 80.dp, "Map scale: 50 m") } }

        compose.onNodeWithContentDescription("Map scale: 50 m").assertHasNoClickAction()
    }
}
