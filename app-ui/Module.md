# Module app-ui

Generic, caller-state-owned Compose primitives in `app.simt.ui` for Android API 28+ and Kotlin consumers targeting `iosArm64` or `iosSimulatorArm64`. Said Elimam confirmed the required UI rights and granted Apache-2.0 licensing and public redistribution on 2026-11-17. Released versions and their contents are listed in the repository changelog.

Use the caller's Material3 theme. Labels, callbacks, state, window policy, reduced motion, visibility and host lifecycle remain application-owned. Resources are private and automatically packaged; callers do not reconstruct Android resource IDs or copy assets. English, French, Spanish and Arabic strings are preserved, with default English fallback for unsupported locales.

## Icons

The components draw [SIMT Icons](../app-icons/Module.md), and `app-icons` is part of the API of this module, so `SimtIcons` needs no further dependency. `SimtIcon` draws an icon at a size with the line that size needs, tinted with the content colour:

```kotlin
SimtIcon(SimtIcons.Trash, contentDescription = "Delete", size = 18.dp)
```

The Material icons are not a dependency; an app that uses them declares its own.

## Fields

`ClearableTextField` is a controlled string field. Edits are truncated to `maxLength` (default 1000; null removes the limit); this operates on Kotlin string length, not grapheme clusters or locale-aware input validation. The clear action appears only for nonempty values and emits an empty string, including when `readOnly` is true. Read-only prevents keyboard editing, not the deliberate clear action. `onClick` observes released field presses and uses the current callback after recomposition. Labels, clear description, error state, keyboard options and visual transformation are caller-configurable. Do not treat visual transformation as secure storage or logging protection.

`CityCountryFields` retains caller-owned city/country values. City edits are capped at `CITY_NAME_MAX_LENGTH` (30); country edits are capped at `COUNTRY_CODE_LENGTH` (2), then uppercased. It does not validate ISO codes, persist location data or perform geocoding.

`DebouncedTextField` wraps `ClearableTextField` with a caller-visible draft and trailing-edge debounce (300 ms by default). Only edits and clear actions publish after a quiet period; a replacement callback is used without restarting the pending delay. `RadioOptionLine` keeps selection caller-owned, makes both its label row and radio button select exactly once, and reveals its content only while selected. `SettingLine` renders a caller-owned `SimtSwitch`, or an enabled permission action when permission is missing; its permission button has a 48 dp minimum touch target. Labels and supporting copy remain caller-owned.

`AppMultiChoice` and `AppSingleChoice` expose remembered working selection state with minimum-selection and required-selection rules. Both use caller-owned options and Material3 chip semantics and support wrapping or horizontal scrolling. They report the current selection after every enabled choice tap, including a tap rejected by the minimum or required rule. `AppMultiChoice` also supports option tooltips and long-press callbacks without firing a tap. `AppSelectField` is a caller-controlled read-only anchor with a height-capped scrolling dropdown; selected rows carry a localized content description. Option payloads and the external source of truth remain caller-owned.

`DoubleLabelSwitch` keeps its two-state value caller-owned and animates between the corresponding labels and supporting text; disabled switches do not publish changes. In a light theme the thumb is solid `primary` and the inactive label is `onSurfaceVariant`. `TimePickerField` is an Android-only read-only `HH:mm` field backed by the shared `ContentDialog` and Material3 24-hour picker. Saving publishes a zero-padded time, cancelling publishes nothing, and the clear action publishes an empty string.

`IconPickerChip` and `IconPickerPalette` render caller-supplied glyphs with caller-owned expansion and selection. The palette scrolls an already-selected option into view when it opens and leaves later user scrolling untouched. `IconColorNameRow<T>` combines those primitives with a color palette and capped name field; icon payloads, colors, glyph rendering, optional option descriptions and the effective dark-theme flag stay caller-owned. `TLEField` is Android-only because it owns clipboard access and `java.time` validation. It sanitizes on blur or paste, publishes `TleValidation` with a resource-independent `TleValidationError`, and reports epoch freshness as fresh, stale, old or unknown.

## Lists and scrolling

`WindowedList` has a `LazyListScope` overload with a caller-supplied `LazyListState`, reverse layout and scroll policy, and a typed overload with mandatory stable keys, content types and an optional centered empty placeholder. Keys must follow item identity through reorder; choosing positional keys can lose remembered row state. Give lists bounded layout space rather than nesting unconstrained vertical scroll containers.

`ScrollEdgeEffect` decorates the supplied real `ScrollableState`; it does not make its child scrollable. Attach the same state to the actual list or scroll modifier. Its content has no BoxScope receiver, preserving surrounding caller layout scopes. Fades use an offscreen alpha mask against transparent content. Zero/inactive fades avoid the mask. Horizontal edges honor layout direction; use `reverseDirection` to match reversed content. An arrow moves out and back once when it appears and then stands still. Arrows are decorative, have no pointer handlers and do not become focus targets.

`ScrollEdgeEffectDefaults` exposes fade distances, arrow shift/duration, and a theme-derived tint. `LocalUiMotionEnabled = false` renders fades and visibility immediately and keeps the arrows still; it does not disable scrolling or independently control haptics.

## Layout primitives

`InfoRow` renders a caller-owned label/value pair with a decorative leading icon, optional trailing slot and optional click callback. `MetricBadge` renders a caller-owned value and uppercase label with an accent icon. `CustomToolbar` arranges caller-owned composable items in a horizontally scrolling Material3 card with shared scroll-edge effects. `AccordionGroup` renders a caller-controlled expandable canopy-glass panel with optional subtitle/count, tri-state action and long-press callback; its accessibility labels are caller-owned, its checkbox and disclosure targets are at least 48 dp, and `LocalUiMotionEnabled = false` applies expansion and collapse immediately. `EditableItemCard` renders caller-owned title/detail content with optional warning, title, view, edit and delete actions plus a replacement edit slot; `EditableItemViewAction` requires an explicit icon and description, all action targets are 48 dp, and disabled actions expose disabled semantics without invoking callbacks. `AppScreen` composes a full-screen header, content and optional footer from caller-owned strings and slots; it accepts an optional background renderer, applies horizontal/bottom safe-drawing insets, supports fixed or scrollable content with shared scroll edges, and applies its external modifier once to the root. All six use the caller's Material3 theme, expose an external modifier and keep labels, icons, colors and actions caller-owned.

## Map controls

`VerticalTwinControl` stacks two independently enabled icon actions in a slim, neutral capsule with a hairline; it takes `VerticalTwinControlDefaults.Size`, and the capsule is smaller than that touch area. `VerticalControl` is the same capsule for any number of `RowAction`s, each with its own 48 dp touch target. `MapToolbox` is the column of buttons at the bottom end of a map, in the colours of the theme; `MapScale` is the scale beside it, with no surface or border, so that it does not look like a button. `MapControlPanel` is a toolbox that is dark in every theme, for recenter, zoom-in and zoom-out actions, an optional value slot between the zoom actions, and a caller-owned additional-content slot. `MapControlButton` and `MapControlLabel` keep extra actions and readouts visually consistent with the built-ins. Labels, icons, tints, enabled state and callbacks remain caller-owned; every action exposes button semantics and a 48 dp minimum touch target.

## Tooltip and header

`SimtIconButton` is the button for one icon: its `label` is read by a screen reader and shown on a long press. `LongPressTooltip` does the same around any other button that handles its own taps.

`LongPressTooltipEffect` is for content that is not a button. It owns one combined click/long-click handler. A tap invokes the click callback; a long press displays the tooltip instead. Do not add a competing click handler to the child for the same action. The outer modifier positions the tooltip host; `contentModifier` customizes the anchor. `fillMaxHeight` defaults true, so pass false for an anchor inside a horizontally scrolling row or another unbounded-height context. `enabled` suppresses tap, long-press and tooltip input while preserving disabled semantics; `role` lets action anchors declare their accessibility role. The public tooltip-position type comes from Material3 and requires the matching Compose dependencies.

`TopOverlayHeader` is the one bar at the top of a screen or sheet: close or back at the start, the title with an optional icon and subtitle right after it, caller-owned tools at the end, and an optional content card hanging from it. The title and subtitle start beside the first button, mirrored in a right-to-left layout, and the icon is left out before the text gets too narrow: it goes where it does not fit beside the whole title on one line and would leave the title less than 144 dp. With `onTitleAreaClick` the whole title is one button; give it a `titleClickLabel`, and a `titleTrailingIcon` where a tap opens a choice.

`navigation` draws the first button: `Close` (an X, the default), `Back`, or `CloseDown` and `CloseUp` for a surface that leaves downward or upward. `Back` says "Back" and the others "Close", localized. `TopOverlayToolToggle` keeps enabled/selected state caller-owned; its callback receives the current `isOn` value, so the caller decides how to update state. A screen reader says whether a tool is on, so its `contentDescription` names the tool and stays the same in both states. The bar measures itself and the title and keeps as many buttons at its end as fit, four at most: all of up to four tools, otherwise up to three tools and a menu that lists the others by icon and `contentDescription`, so put the most used tools first and name every tool. A third and a fourth button show only beside the whole title; the title keeps 4 dp from the tools; two show while the title keeps 96 dp (more with a larger font), or all of itself where it is shorter; below that the menu alone holds every tool. A single tool is always on the bar, and one button more needs 8 dp to spare, so live text under the title does not make a button come and go. With two tools or more, the header asks `icon` for its intrinsic width, so it cannot be a `SubcomposeLayout` or a `BoxWithConstraints`. Tools and the first button use nonoverlapping 48 dp targets with 24 dp glyphs. Content cards enter/exit over 300 ms when motion is enabled, retain their last content during exit, and allow replacement/reentry; with motion disabled, visibility/removal is immediate.

`colors` adapts the bar to a screen: `TopOverlayHeaderDefaults.colors` follows the theme or a container and content color, and `darkColors` is for a screen that is dark in every theme, such as a camera's. Keep a container over a picture at least 88% opaque.

The header owns its outer padding (`TopOverlayHeaderDefaults.OuterPadding`) and stops at `MaxWidth` in the middle of a wide screen, so callers add neither. Top insets are applied by default; pass `applyTopInsets = false` when the host already owns them to avoid duplicate padding. The header is not a global safe-area or keyboard policy.

## Spacing

`SimtSpacing` in `app.simt.ui.theme` is the spacing scale of SIMT Design: `x4`, `x8`, `x12`, `x16`, `x20`, `x24`, `x32`, `x40`, `x48`, `x64`, `x80`, `x96` and `x128`. Every padding and every gap between components takes one of them. Sizes of icons, touch targets, borders and pictures are not spacing.

## Update feature

`app.simt.ui.features.update` bundles the in-app update prompt as a self-contained feature: the UI (`UpdateAvailableDialog`) and the update-check contract (`UpdateChecker` / `UpdateCheckResult`) live together so hosts wire one piece to the other.

`UpdateAvailableDialog` renders an animated gradient header banner with a pulsing update icon, the app name and current version, and a cancel/update action row. `appName` is interpolated into the title and description, so a single dialog adapts to whichever application launches it. The banner honors `LocalUiMotionEnabled`: with motion disabled it renders a static gradient with the centred icon instead of the particle and ring animation. Dismissal is caller-owned — `onDismiss` fires for the cancel button, the back press and outside clicks alike, and the dialog does not remove itself. Colours come from the caller's Material3 theme.

`UpdateChecker` is the platform-neutral check contract: `checkForUpdate()` returns `UpdateCheckResult.Available`, `NoUpdate` (the store answered: nothing to install) or `Unavailable` (no answer could be established), and reports failures as results instead of throwing. `PlayCoreUpdateChecker` (androidMain) implements it with Google Play in-app updates and owns all play-core wiring, so host apps never touch play-core types directly. Show the dialog when the check returns `Available`, and call `startUpdateFlow` from its update action.

## Onboarding feature

`app.simt.ui.features.onboarding` holds the guide. `GuideOverlay(steps, anchors, onEnd)` (commonMain) leads a new user across a screen: the star of the app icon flies to a part, the light opens there and a card beside it says one thing. Give each part to a `GuideAnchors` with `Modifier.guideAnchor(anchors, part)` and describe it with a `GuideStep(part, title, text, isRound)`. Put the overlay over the whole window, after the content and without insets; it keeps the card clear of the system bars and works in a dialog or with any offset, because parts are told by their window bounds.

A tap or "Next" goes to the next step, "Done" or a tap on the last one and "Skip" end the guide, and system Back goes one step back, on the first step it ends the guide too. The end fades the whole guide out in 150 ms and then calls `onEnd`, once; while it fades, taps and Back are caught and do nothing. Without motion `onEnd` is called at once, and a caller that removes the guide during the fade is not called. A part is brought into view before the flight. A step without a registered part is passed and not counted; a part that has no place for half a second is passed too. Until a part appears nothing is drawn and no tap or Back is caught, so a guide never counts as seen when it was not seen. The step and the end survive a configuration change. The overlay never removes itself from its caller.

Colors come from the theme; a red-light scheme gets no glow. The Cosmos tier sets the motion: a flight in Full, a short cross-fade in Reduced, everything at once in Static or with `LocalUiMotionEnabled` false. At rest no frame is asked for.

## Notifications feature

`app.simt.ui.features.notifications` (androidMain) is the system-notification kit: the `NotificationService` contract (channel creation, spec-to-`Notification` building, post/cancel, the runtime POST_NOTIFICATIONS check, one-shot vibration), `SystemNotificationService` — the platform `NotificationManager` / `NotificationCompat` implementation with a Hilt-free constructor, so the application binds it as a singleton in its own DI graph — and the declarative `NotificationSpec` whose defaults mirror `NotificationCompat.Builder`.

`NotificationActionBuilder` supplies the two reusable action factories: `bulkServiceAction` (tap delivers an intent back into a foreground service via `PendingIntent.getService`) and `broadcastAction` (one-shot actions delivered to a `BroadcastReceiver`), both immutable `PendingIntent`s with caller-chosen request codes. Applications keep their channel ids, icon resources and intent-action constants; the library ships no app-specific notification content.

## Auth feature

`app.simt.ui.features.auth` (androidMain) is the Google sign-in flow: `rememberGoogleSignInLauncher(webClientId, onIdToken, onError, onStart = {})` returns a `GoogleSignInLauncher` whose `launch()` runs the whole Credential Manager dance — a saved-account request (`GetGoogleIdOption`) with fallback to Google's full web sign-in (`GetSignInWithGoogleOption`) — and hands the resulting ID token to `onIdToken`, or a ready-to-display message to `onError`. `isSigningIn` tracks the in-flight attempt for button/progress UI, and `launch()` is a no-op while an attempt is running.

The `webClientId` parameter is the decoupling point: the application resolves the OAuth web client id itself — typically the `default_web_client_id` string the google-services plugin injects at build time — and passes it in, so the library reads no host resources. A blank or `placeholder` client id is rejected synchronously with a configuration error. The credential and googleid artifacts are `implementation`-scoped, so hosts never see `CredentialManager` types.

## QR feature

`app.simt.ui.features.qr` (androidMain, for the androidMain modal foundation and Android `LocalConfiguration`) is the QR render + scan surface: `QrCodeFullscreenOverlay(qrContent, label, contentDescription, onDismiss, downloadLabel, onDownload, shareLabel, onShare)` is the full-screen presentation (dark backdrop, white card, scale/fade entrance, optional download/share buttons) and `QRScannerOverlay(isScanned)` is the animated camera-scan mask — dark cutout, pulsing corner brackets, sweeping scan line, prompt label — drawn over whatever camera preview the host provides. The scan overlay is a pure drawing layer: it takes no camera handle, so the application composes it above its own scanner surface.

Both surfaces share `rememberSimtQrCodePainter`, the SIMT QR shape (rounded frame, circular balls, rounded dark pixels) backed by qrose, which is `implementation`-scoped — the public API exposes only Compose `Painter` and `String` types. `QRScannerOverlay`'s prompt text comes from the library's `simt_ui_qr_scanner_prompt` resource.

## Countdown and platform policies

`CountdownEffect` runs once per composition lifetime: changing configuration alone does not restart it. Use composition identity (for example `key`) to deliberately restart. It shows the positive start value down to one, waiting `tickMs` after each value; completion uses the latest `onFinished`. `onStart` is launched on the platform IO dispatcher as structured child work. It must not directly mutate platform UI and it is cancelled when the countdown leaves composition. Completion does not implicitly remove the composable; the caller controls the next screen or visibility.

`LocalUiMotionEnabled` and `LocalUiHapticsEnabled` are the [`app-motion` policies](../app-motion/Module.md); this library does not observe the host's lifecycle or system reduced-motion setting automatically. Disabled motion renders the countdown opaque at unit scale without animation; disabled haptics suppress feedback without suppressing timing/completion.

Android haptics preserve `CLOCK_TICK` for intermediate values and `LONG_PRESS` for the final value. iOS uses light and medium UIKit impact generators. These are real implementations, not no-op portability shims; compile/link and emulator checks do not establish physical feedback quality.

`Modifier.fullScreenTopInsets` and `fullScreenBottomInsets` pad and consume their respective inset sides. Android uses ignoring-visibility status/system-bar unions with cutouts, preserving immersive-overlay behavior. iOS uses safe drawing top and system-bar bottom. Bottom insets deliberately exclude IME. These helpers are not interchangeable with a host's ordinary `safeDrawing` policy or keyboard avoidance.

## Modals and shared components

The modal foundation extracted from simt-app `core:ui`: the canonical centered glass dialog, its preset dialogs, the full-screen sheet surface, the blocking loader, and the motion/tier tokens they drive.

### Dialogs (`app.simt.ui.components.dialogs`, androidMain)

`SimtDialog` is the Layer-1 canonical centered glass dialog: it owns the modal mechanics once (optional platform `Dialog` window hosting via `wrapInDialog`, suppressed window animations, tier-aware scale+fade entrance and exit) and renders an `Alert` panel (icon/title/text/action slots) or a `Glass` panel (free-form content plus an optional top-end close button). `onClose` renders only for the Glass variant, which does not display a `title`. `ContentDialog` draws its `overlay` over the whole window with its system bars, so content that must stay clear of them brings its own insets. `ContentDialog` and `ModalDefaults` expose the edge-to-edge `DialogProperties` for callers hosting their own dialogs.

Layer-2 presets built on it: `ConfirmDialog` (confirm/cancel callbacks, destructive styling, height-capped scrollable content, and `moreActions` for a question with more than one answer, stacked with cancel last), `PromptDialog`, `InfoDialog`, `ActionListDialog`, `DateTimePickerDialog`, and `RateAppDialog`. Presets keep callbacks and state caller-owned; dismissal never removes the dialog by itself.

### Sheets (`app.simt.ui.components.sheets`)

`SimtSheetSurface` (androidMain) is the full-screen sheet with `TopOverlayHeader`, a `GradientBackground`, an optional blocking loader bound to `isBlocking`, and a `DialogActionButtons` row. Its close button is an arrow that points to the edge it leaves by. Save/cancel labels are plain `String` values; callers resolve their own resources.

`ContentDialog`, `SimtDialog` and `SimtSheetSurface` arrive as `sheetRise` says for their tier and leave the same way backwards: travel and dark layer in `FULL`, opacity only in `REDUCED`, at once in `STATIC` or with `LocalUiMotionEnabled` off. The exit takes 150 ms after one frame in which `LocalSurfaceLeaving` turns `true`, so that content can swap a live native view for a picture. Touches and screen readers do not reach leaving content. The dismiss callback runs once, after the exit; a caller that removes the surface itself gets none. A dialog that its caller keeps after that callback comes back, while a sheet stays gone. `confirmDismiss` returning `false` keeps the surface, for a question first; a sheet's Save does not ask. `SimtDialog`'s action buttons belong to the caller and start no exit.

A sheet can be pulled back to its edge by its header, and by its content once that cannot scroll further that way. It follows the finger, plays one `SimtHaptic.DETENT` past a third of its height, and closes from there or on a clear fling, unless `isBlocking` or `confirmDismiss` says no.

`SettingsBottomSheet` (commonMain) is a Material3 modal sheet for live settings. It paints a theme-derived gradient panel with an optional overline/icon, caller-selected accent, custom drag handle, top-only border and shared scroll edges. The caller owns the title, content, state and dismissal callback; there is no save/cancel transaction. The header and the content scroll together; with `isScrollable = false` the header stays in place and the content gets the height left below it, to scroll by itself (for example `AppTabPages`), while a short content keeps the sheet low. Such a content reaches down to the navigation bar inset and brings its own end spacing. Source previews were not carried over because simt-ui has no preview-tooling dependency.

### Blocking loader (`app.simt.ui.components.loader`, androidMain)

`BlockingLoaderController`, `BlockingLoaderHandle` and `LocalBlockingLoaderState` carry the blocking-operation contract. `withBlockingLoader` runs `block` with a handle, rethrows `CancellationException` and always closes the handle. `blockingLoader` adds the progress tick loop (500 ms cadence bounded by `timeoutMs`), an abort check, and background-processing warnings: a generic warning after `BLOCKING_LOADER_WARNING_THRESHOLD_MS` (10 s) and the long-running guidance after `BACKGROUND_PROCESSING_WARNING_THRESHOLD_MS` (20 s).

### Surfaces, banners, forms, buttons (commonMain)

`CanopyGlass`, `GradientBackground` and `GradientDivider` are the glass/gradient surfaces (in a light theme the canopy-glass panel is solid `surface`); `InformationBanner` is a closable informational row; `DialogActionButtons` is the labeled action row with stable `modal_button_cancel` / `modal_button_save` test tags; `DataField` wraps a labeled input with error text. `DebouncedTextField`, `RadioOptionLine` and `SettingLine` complete the extracted basic form-control kit.

`OverlayIconButton`, `QuickActionButton`, `LockButton`, `FavoriteToggleButton`, `VisibilityToggleButton` and `BetaChip` retain caller-owned state, callbacks and Material3 styling. `InfoChip` only informs: a small label with an optional 18 dp icon, without click, button role or a 48 dp target. It is filled, or an outline with `isMuted` for something off or not available; a screen reader gets its text as one node, with the `stateDescription` that the caller gives through `modifier`. Toggle and lock descriptions are localized, and `LockButton` takes a `contentDescription` that names what it locks; favorite and visibility controls combine tap and long-press tooltip behavior without changing the caller's value directly.

`IconLabelButton` and `PremiumIconLabelButton` render uppercase captions with caller-provided glyphs, colors and callbacks; disabled controls do not publish actions. Both honor compact sizing, including the premium red-mode fallback. `IconLabelButtonRow` uses a centered row while its caller-supplied `IconLabelAction` list fits and switches to a lazy horizontal scroller with edge effects on overflow. It publishes caller-owned selection semantics, keeps measurement-only items out of accessibility and positioning callbacks, defaults null tooltip text to the label, and suppresses the tooltip for explicit blank text. A tooltip long press never invokes the action. `IconLabelActionsToolbar` adds caller-owned prefix/suffix slots, theme-derived edge/divider colors, a caller-selected shape and configurable overflow behavior; red-mode presentation remains an explicit caller choice. Its `height` is the least height: the bar grows with its labels, and scrolls as a whole when the fixed ends leave no room for one whole action.

`RoundMultiButton` expands caller-provided icon actions around a main button and owns only transient disclosure state. Disabling the control or removing every item collapses it; activating an item collapses before invoking its callback. Caller-supplied descriptions label the main and item actions. Expansion follows layout direction and `LocalUiMotionEnabled`; reduced motion adds or removes actions immediately without transition frames.

### Backgrounds

`CosmosBackground` provides the shared background. In a dark theme it is a warm deep-space sky with caller-owned theme colors, optional accent, heading parallax and four density/nebula variants. Only the `Home` and `Gate` skies move: with UI motion enabled in the full tier their nebula drifts, their stars turn and the bright ones twinkle. `Panel` and `Dialog` stand still and ask for no frames. `frozen` holds a moving sky as it is, and it goes on from there afterwards. The reduced tier and disabled UI motion give a still sky with heading parallax; the STATIC tier has no parallax either. A light theme (`ColorScheme.isLight`) has no stars, nebula, accent or parallax: every variant is the flat `background` colour, with one still, faint `primary` haze at the top of `Home` and `Gate`, and none asks for frames.

`AnimatedDialogBackground` (androidMain) applies `CosmosVariant.Gate` and resolves the caller's accent from `AnimatedDialogBackgroundStyle`: `NetworkGrid` uses the secondary color and every other style uses the primary color. `gateHeaderBackground` is the full-size gate renderer for permission and feature header slots. Both forward `frozen`; neither owns host state or visibility. The accent colours the stars, so a light theme does not show it.

### Instruments (`app.simt.ui.components.instruments`)

`RadialScaffold` is a round instrument with cached `RadialTicks` and `RadialLabel`s. Give it a size and a `rotationDegrees` lambda: turning it recomposes and measures nothing, and a slow turn glides between pixels. `radialPosition` places a mark by angle and by a fraction of the radius. Ticks and labels are silent to screen readers, so the caller describes the instrument. Directions are never mirrored in right-to-left layouts.

`RadarScope` is a radar dial: rings, a cross, ticks, one beam and a `RadialScope` for marks. Rings and beam are kept in a draw cache and the beam turns in its own layer. It turns only while `isSweeping`, with full motion, system animations on and the app resumed; otherwise it stands still and asks for no frame.

`SweepArc` draws a solid arc between a start and a signed sweep, both read in the draw phase; NaN draws nothing. `DirectionArrow` is a needle turned in its layer by a lambda; it is decoration for a screen reader unless given words.

`rememberLightBeam` makes the look of a beam of light and `drawLightBeam` draws it between two points of a canvas, which may change on every frame. It gets wider or narrower and brighter or weaker on its way. `flow` moves small lights along it; NaN shows none. `isSoft = false` leaves one solid shape, for astronomy red. Light is never the only sign of anything.

`SimtReadoutTicker` shows a value as one line of tabular digits that shrinks to its width, with a height set by `maxFontSize` alone. With `rolls`, changed digits roll (`numberRoll`); leave it off for a value that changes many times a second. A screen reader gets the final value from the first frame. To centre it, give it a width.

### Switch (`app.simt.ui.components.controls`)

`SimtSwitch` is the size of a Material switch (52 x 32 dp) with a camera shutter for a thumb (`apertureOpen`): off it is closed, on it has opened at the other side and its light fills the track, so the state is told by shape too. With `onCheckedChange` it has the switch role, a 48 dp touch target and a visible press and focus; with `null` it is only a picture for a row that takes the tap. The thumb travels on `smooth` and opens on `aperture`, and a change in mid-flight turns it round. Reduced motion fades the new state in, static or no motion shows it at once, and it plays no haptic. It takes its colors from the `MaterialTheme`, with SIMT gold in the open shutter of a dark theme.

### Segmented control (`app.simt.ui.components.controls`)

`SimtSegmentedButton` shows two to seven `SimtSegment`s (label, optional icon and badge) with a thumb that glides under labels that never move (`thumbGlide`). The control looks about 36 dp high and each option takes touches on at least 48 dp; options that do not fit scroll sideways and the selected one is brought into view. Give `position` to let the thumb follow a pager: it is read while drawing only. Each option is a tab for a screen reader, a tap on another option ticks once, and reduced, static or no motion put the thumb at the new option at once (with a 150 ms fade when reduced). Give a segment a `contentDescription` when its label is too short to be understood alone: a screen reader says it instead of the label.

`AppTabs` is a full-width row of `AppTabItem`s (label, optional badge and tooltip detail) with a line that glides to the selected tab. `AppTabPages` puts it over a pager: a tap on a tab and a swipe over the page do the same, a far tab is shown at once, and `header` stays between the tabs and the pages. It fills the height it is given, so its parent must not scroll: in `SettingsBottomSheet` or `SimtSheetSurface`, pass `isScrollable = false`. Use them for the parts of a screen, and `SimtSegmentedButton` for a choice inside one.

`SimtReorderableColumn` is a short list whose items are held and dragged to another place (`dragLift`). `canLift` keeps headings where they are, `canMove` refuses places, and `onDrop` is the time to save. Always offer the same move as buttons or a menu too.

### Live capsule (`app.simt.ui.components.feedback`)

`SimtLiveCapsule` is a small glass pill with a title and a value for an ongoing task, which opens in place into its detail with up to three `LiveCapsuleAction`s (`capsuleMorph`). A tap on its head, a tap outside or Back closes it; it never opens by itself. The detail is a focusable popup, so nothing behind it moves and a tap outside is not passed on. The state is the caller's (`expanded`) or remembered. `onSizeChange` gives the closed size, and zero when it leaves. It uses no blur.

### Feedback (`app.simt.ui.components.feedback`)

`SimtCompletionMark` plays `successBloom` once when it appears and for each new `playKey`. It plays no haptic: the caller plays `SimtHaptic.CONFIRM`.

### Motion and tier (`app.simt.ui.effects`)

The motion tokens, tiers, springs, haptics, `rememberAngleFollower` and `rememberDetentScale` live in the `app-motion` module, which `app-ui` exposes as part of its own API under the same package. Their contracts are in [its module documentation](../app-motion/Module.md).

`app.simt.ui.transitions` provides the shared screen fade/scale transitions and `Modifier.staggeredEntrance`. The entrance runs once per composition, keeps its delay and offset caller-controlled, and renders immediately at the final position when `LocalUiMotionEnabled` is false or the cosmos tier is `STATIC`.

`CosmosBackground` provides the shared background. In a dark theme it is a warm deep-space sky with caller-owned theme colors, optional accent, heading parallax and four density/nebula variants. Only the `Home` and `Gate` skies move: with UI motion enabled in the full tier their nebula drifts, their stars turn and the bright ones twinkle. `Panel` and `Dialog` stand still and ask for no frames. `frozen` holds a moving sky as it is, and it goes on from there afterwards. The reduced tier and disabled UI motion give a still sky with heading parallax; the STATIC tier has no parallax either. A light theme (`ColorScheme.isLight`) has no stars, nebula, accent or parallax: every variant is the flat `background` colour, with one still, faint `primary` haze at the top of `Home` and `Gate`, and none asks for frames.

`CosmosSpecks` provides a deterministic ambient star field in a dark theme and draws nothing in a light one. `CosmosWaveField`, `CosmosSuccessBurst` and `CosmosErrorBurst` share the same caller-owned motion policy: full tier adds infinite twinkle/glow, reduced tier retains one-shot entrances, and disabled motion or the static tier renders the final visual immediately. The active wave field retains its functional progress indicator when cosmetic motion is disabled.

`GlobalBlockingLoaderHost` (androidMain) renders the `components.loader` contract above everything — including open dialogs — in its own full-screen `Dialog` window: dimmed click-absorbing backdrop, indeterminate or linear progress, optional message chip, an optional interrupt button wired to `controller.requestInterrupt()`, and an optional background-processing warning `InformationBanner`. While visible it keeps the screen on (view flag + window flag, both restored on dispose). The `findActivity` context walk is module-internal; the generic warning copy ships as `simt_ui_blocking_loader_background_processing_warning` in the four locales.

`LockCurrentOrientationEffect` (androidMain) requests a lock of the host Activity's current physical orientation while composed. Overlapping callers share reference-counted ownership, and the exact prior requested orientation is restored when the final caller leaves composition. Android can ignore requested-orientation changes on large displays or in restricted window modes, so physical-device behavior remains host-configuration validation. Applications decide which screens use it; the Activity lookup and coordinator remain module-internal.

`FullScreenExperienceEffect` (androidMain) applies caller-selected keep-screen-on and system-bar policy to the hosting Activity or Compose Dialog window. Overlapping callers share per-window ownership: any active keep-screen-on request holds the screen on, and the latest active hide-bars request selects gesture behavior. Each policy restores the previous view/window flags, behavior and per-bar visibility when its final owner leaves; the final hide-bars owner's `alwaysShowSystemBarsOnDispose` explicitly reveals both bars instead. Disabled options leave host policy untouched. Applications choose screens and gesture behavior; the effect does not establish physical-device immersive-mode behavior.

`DoubleBackToExitHandler` (androidMain) absorbs the first back press and finishes the host Activity when a second press arrives inside the caller-selected window (2 seconds by default). Applications own the optional localized hint and may replace Activity finishing with an `onExit` callback. The internal tracker uses a monotonic clock, has no zero-time sentinel and restarts after confirmation; disabling the handler discards any pending confirmation. `androidx.activity:activity-compose` is implementation-scoped because no Activity types enter the public API.

### Focal hand-over (`app.simt.ui.effects`)

`FocalHandoffHost`, near the root, carries one small element from one place to another above the screen (`apertureMorph`): 300 ms in all, one at a time. `rememberFocalHandoffSource` with `Modifier.focalHandoffSource` takes the picture and the place at the tap; `Modifier.focalHandoffTarget(key)`, or `FocalHandoffTarget(key) { boundsInScreen }` for a mark that is not an element of its own, gives the end place, read every frame. Places are screen coordinates, so the start may be in a dialog; the copy is drawn in the host's window, so it is hidden behind a dialog that stays open. Taps reach the screen below and a screen reader never sees the copy. It fades where it is when no end place comes within 150 ms, on Back and on a change of the window. Nothing flies with reduced, static or no motion.

### Permissions (`app.simt.ui.components.permissions`, androidMain)

`PermissionGate` is the single gate for permission- and hardware-gated features: an animated header (icon medallion over a caller-supplied background), a title with optional experimental tag, a device-compatibility row of `FeatureRequirement` items, and a body that adapts to the situation — requirements unmet (primary action hidden, `requirementsNotMetText` shown), blocked ("Don't ask again" → open-app-settings action), or ready (optional closable `InformationBanner` explanation plus the primary action, which fires a virtual-key haptic before invoking `onGetStarted`).

`FeatureRequirement` is the presentation-level model (`label` / `status` / `description` / `fixActionLabel` / `onFix`); its `RequirementStatus` enum is a mirror of the application's availability model, and applications map their own statuses onto it at the call site. `FeatureRequirementCard` renders the status chip; a card with a description is tappable and opens an info dialog that surfaces a "Fix it" action when `onFix` is provided and the requirement is unmet.

`PermissionPresentation` bundles the icon, tint and copy resources for one runtime permission; the application owns the mapping from its permission model onto this class. `PermissionRequestDialog` wraps `PermissionGate` with the presentation's copy and grant/cancel button labels.

The animated header background is a caller slot (`headerBackground` on the gate and dialog, `background` on `AnimatedDialogBackground`): the library resolves the accent from `AnimatedDialogBackgroundStyle` (`NetworkGrid` → secondary color, all other styles → primary) and renders a flat tinted wash by default; applications with an ambient background use `components.backgrounds.AnimatedDialogBackground` or `gateHeaderBackground` to render the shared Cosmos gate sky.

### Toasts (`app.simt.ui.components.toasts`, androidMain; `ToastSurface` commonMain)

`ToastController` is the application-wide contract for one-shot banners: a `StateFlow` stack of `ToastUiState` (monotonic `id`, `message`, `style`, optional custom icon) plus `showSuccess` / `showError` / `showInfo` / `showUndoable` / `dismiss` / `clear`. Applications own the implementation (a singleton injected into view-models) and provide it through `LocalToastController`.

`GlobalToastHost` renders the stack above every screen — including open dialogs — inside its own `Dialog` window at the top, only as large as the stack and never focused (platform window animations disabled). It lets touches through (`FLAG_NOT_TOUCHABLE`) unless a toast offers an Undo. Each entry animates in (slide + fade), holds for 3 s, then animates out (shrink + fade) before calling back into `controller.dismiss`, so the stack reflows smoothly; a toast the caller dismisses animates out too. A dialog opened after the stack appeared lies over it. `ToastSurface` is the bare canopy-glass banner visual, with an optional text button at its end; the fixed accent colors (success green, error red, info blue) and the 3 s duration are module-internal.

`showUndoable` adds a `ToastStyle.UNDOABLE` toast for a removal or anything else that can be taken back: it takes the theme's `primary`, ends in the library's localized Undo button and calls `onUndo` once. It stays at least `UNDO_MINIMUM_MILLIS`, lengthened by the accessibility settings (`rememberUndoWindowMillis`), or with a `null` duration until the caller dismisses the returned id. An implementation of `ToastController` has to override it; the default throws. The toast window is never focused, so a hardware keyboard does not reach the button.

### Lists (`app.simt.ui.components.layout`, commonMain)

`RecordRow` is one record in an aligned list (C14): leading slot, title of up to two lines, second line, short value, quiet `RecordSign` and end slot. The value sits beside the title while the title keeps half of the row, and moves below otherwise or from a text size of 1.5. The row is one button and one screen reader node, at least 56 dp high, with optional long press and selected state; its words can be replaced, and the end slot stays outside it.

`SwipeActions` shows up to three `RowAction`s behind a row when it is swiped from its end. A swipe never runs an action. Rows of one list share a `SwipeActionsState`, so one is open at a time; `Modifier.closesSwipeActions` on the list closes it on scroll or on a touch outside. A mostly vertical move and a drag toward the end of a closed row are not taken, and it excludes nothing from the system back gesture. The same list is offered to screen readers as custom actions of the `RecordRow` (through `LocalRowActions`) and, for people who do not swipe, by `MoreActionsMenu` (C19). Labels come from the caller.

`TitleActionsRow` is a title with a list of `RowAction`s at its end: up to three buttons, then a `MoreActionsMenu` with the rest. With two actions or more, buttons show only beside the whole title on one line; a longer title keeps the menu alone beside it and wraps, and a single action is always a button. It shares this fitting with `TopOverlayHeader`. `favoriteAction` (in `components.buttons`) is the favorite star as such an action.

`ChoiceCard` is a large button for a start screen where a person picks one of a few things: an icon, a title and one line that says what it means. The whole card is one button and one screen reader node, and the words wrap. Keyboard focus draws a ring outside the card; a press sinks it unless motion is off.

`EmptyState` (with `EmptyStateAction`) is what a place shows when it has nothing (C16). `UndoSnackbar` offers to take back what was just done (A16), drawn as a `ToastSurface` with that action; it never leaves by itself, and the caller keeps it at least `UNDO_MINIMUM_MILLIS` and until the person's next action there.

### Placement

The `dialogs`, `loader` and `permissions` packages, the toast controller and host, and `SimtSheetSurface` live in `androidMain` because they use Android/JVM-only APIs (`java.time` pickers, `LocalConfiguration`, `DialogProperties.decorFitsSystemWindows`, haptics, `DialogWindowProvider` window flags), the `GlobalBlockingLoaderHost` effect is `androidMain` for the same dialog-window reason, `SettingsBottomSheet` is in `commonMain` because its production surface uses only cross-platform Compose APIs, `features.notifications` is `androidMain` because it is pure Android platform work (`NotificationCompat`, channels, vibrator), `features.auth` is `androidMain` because it builds on Android Credential Manager and Google ID, and `features.qr` is `androidMain` because its full-screen presentation builds on the androidMain modal foundation and Android `LocalConfiguration`; `components.forms.TLEField` is `androidMain` because it uses Android clipboard access and `java.time`; the remaining components are in `commonMain`. The consumers of this extraction batch are Android-only (simt-app). `@Preview` functions from the source files were not carried over — simt-ui has no preview-tooling dependency.

## Compatibility evidence and limits

The ordinary Android and CMP examples consume filesystem Maven publications without composite substitution or manual resources. Android host/emulator behavior, default R8 packaging, four locales, unsupported-locale fallback and both Native framework links have been exercised. API 28 remains host-only; iOS launch, bundled-resource runtime rendering, native IME/screen-reader behavior and physical haptics remain known validation limits. No pure Swift/SwiftUI API is promised: Kotlin consumers can embed Compose through their existing framework/controller.

Built-in Kotlin ABI checks compare the reviewed Android and Native baselines. Generated documentation, source artifacts and a deterministic `legal-notices` ZIP accompany all four publications. The ZIP contains root `LICENSE` (Apache-2.0 code), `LICENSE-DOCS` (CC-BY-4.0 Cosmos documents), `NOTICE` and `app-ui/source-provenance.json`, with no Cosmos payload or credentials. Original provenance paths/hashes describe upstream bytes, not the current package layout. Public release requires confirmed code/document/spec rights, strict source/publication audits, stable matching tag, PGP signing, and approval of the protected GitHub release environment.
