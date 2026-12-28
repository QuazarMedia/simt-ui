# Module app-icons

SIMT Icons of `app.simt.ui.icons` as Compose `ImageVector`s, for Android API 28+ and Kotlin consumers targeting `iosArm64` or `iosSimulatorArm64`. It depends on Compose UI alone, with no Material theme, so a watch app can use it.

## Taking an icon

An app that uses `app-ui` has the icons already, as part of its API. Any other module declares `app.simt:app-icons`.

```kotlin
import app.simt.ui.icons.SimtIcons

Icon(SimtIcons.ArrowLeft, "Back")
Icon(if (favourite) SimtIcons.Selected.Star else SimtIcons.Star, "Favourite")
```

`SimtIcons.ArrowLeft` is the icon at rest and goes wherever an `ImageVector` goes, such as Material's `Icon`, whose tint colours it. `SimtIcons.Selected.Star` is the drawing for something chosen or on: the line closes and what it encloses is tinted. Say the selection as state or text too.

Each vector is built when it is first read and then kept, so an icon that is never read costs nothing at run time and a shrinker removes it.

## Small icons

An icon is drawn 24 dp with a 1.25 line. Below 20 dp the line is 1.65: draw `icon.forIconSize(size)` at that size (`app-ui`'s `SimtIcon` does). It keeps its result, and returns every other vector unchanged.

## Status dot

A dot is only for unread, live or online. Take the drawing with room for it and add the dot in the colour of that meaning, because an icon has one tint:

```kotlin
import app.simt.ui.icons.simtStatusDot

val bell = SimtIcons.Status.Bell
Icon(bell, "Notifications, unread", Modifier.size(24.dp).simtStatusDot(color, mirrored = bell.autoMirror))
```

`SimtIcons.StatusSelected` holds the selected drawings with the same room.

## Turning by a bearing

A compass, a radar or a guidance bar turns `SimtIcons.Heading`, which points straight up, not `SimtIcons.Navigation`, which points to the upper right: `Modifier.graphicsLayer { rotationZ = turnDegrees }`.

## Right to left

An icon that points somewhere has `autoMirror` and flips in a right-to-left layout. Pass it to `simtStatusDot` as `mirrored`, so that the dot moves with the room kept for it.

## Android drawables

Some places take a resource id and no `ImageVector`: a widget, a Wear tile or complication, a shortcut, a notification action or the manifest. These are Android resources; on iOS take the `ImageVector`. In such a place use `app.simt.ui.icons.R.drawable.simt_arrow_left`: `simt_` and the icon's name with `_` for `-`.

Each drawable holds the resting drawing with the regular 1.25 line, in black, and flips in a right-to-left layout if the icon points somewhere. The caller sets the tint. An app that shrinks its resources keeps only the drawables it names.
