# Changelog

## web-ui Unreleased

### Added

- SIMT Icons: `ghost`, for someone who is not real, such as the imaginary friend of SIMT Space: a ghost drifting to one side, its hem trailing. Selected, it is tinted.

## app-ui Unreleased

### Added

- SIMT Icons: `ghost`, for someone who is not real, such as the imaginary friend of SIMT Space: a ghost drifting to one side, its hem trailing. Selected, it is tinted.

## web-ui 0.6.0 — 2027-01-01

### Added

- SIMT Icons: `dwarf-planet`, for Pluto and its kind: a ball without a ring, its bright plain running into the lower right edge, and its moon up at the side. Selected, the ball is tinted.
- SIMT Icons: `mirror`, for mirroring a picture left to right: a sail and its reflection on either side of a dashed middle line. Selected, both sails are tinted.

### Changed

- `.simt-switch` draws the aperture switch: a 52 by 32 track whose thumb is a six-blade shutter, closed off and open on, with the action colour filling the track. **The markup changed:** replace the empty `<span class="simt-thumb"></span>` of every switch with the one in the README, which holds an inline SVG with two `.simt-shutter` paths. Until then a switch still works, with a plain disc for a thumb. Under Daylight and astronomy red the heart of the open shutter is the action colour. It reads `--spring-aperture`, which a site with its own token values has to define.

## app-ui 0.8.0 — 2027-01-01

Released with `app.simt:app-motion` and `app.simt:app-icons` at the same version.

### Added

- SIMT Icons: `dwarf-planet`, for Pluto and its kind: a ball without a ring, its bright plain running into the lower right edge, and its moon up at the side. Selected, the ball is tinted.
- SIMT Icons: `mirror`, for mirroring a picture left to right: a sail and its reflection on either side of a dashed middle line. Selected, both sails are tinted.
- `SimtSwitch`, a switch the size of a Material switch with a camera shutter for a thumb: closed when off, opened and filling the track with light when on. Without `onCheckedChange` it is a picture for a row that takes the tap.
- `SimtSprings.aperture` in app-motion, the spring the shutter opens on.
- `VerticalControl`, a capsule of one or more `RowAction`s one above the other, each with a touch target of 48 x 48 dp. `VerticalTwinControl` is its form with two actions and looks and behaves as before.
- `RowAction.isSelected`, for an action that stands for a state that is on: its button in a `TitleActionsRow` draws the icon a little larger, as `FavoriteToggleButton` does, and `favoriteAction` sets it. The constructor and `copy` of `RowAction` change, so code compiled against the old ones must be rebuilt.
- `VerticalTwinControlDefaults.Size`, the room a `VerticalTwinControl` takes (48 x 96 dp), for a caller that lays something out around it.
- A guide in `features.onboarding`, in common code: `GuideOverlay` with `GuideStep`, `GuideAnchors` and `Modifier.guideAnchor`. The star of the app icon flies from part to part, the light opens on the part and a card beside it says one thing, with "Skip", "Next" and "Done" in English, Arabic, Spanish and French. It stands still once it has arrived and follows the Cosmos tier, and it fades out before `onEnd` is called.
- An optional action for `ToastSurface`, which is now in common code: `actionLabel` and `onAction` add a text button at its end. The function signature changes, so code compiled against the old one must be rebuilt.
- `ToastStyle.UNDOABLE` with `ToastController.showUndoable`, `ToastUndo` and `ToastUiState.undo`: a toast with a localized Undo button, which stays at least `UNDO_MINIMUM_MILLIS`, lengthened by the accessibility settings, or until the caller dismisses it. An implementation of `ToastController` compiles unchanged but has to override `showUndoable` to offer it; the default throws. A `when` over `ToastStyle` needs the new branch, and the constructor and `copy` of `ToastUiState` change.
- `rememberUndoWindowMillis`, the time an offer to undo stays with the accessibility settings.

### Changed

- `RateAppDialog` has a new look: five stars that light up with the touch or the slide of a finger, a word for each, and a ring round the star of the app icon. There are now five scores, so `onRate` can be given 2. Back closes the dialog, as "Not now" does. For a score of 1 to 4, `onRate` is called as soon as it is sent and the thanks stay 2.5 seconds, longer with the accessibility settings, before `onDismiss`. Its English and French texts no longer show a backslash before an apostrophe.
- `SettingLine` draws `SimtSwitch` instead of the Material switch.
- `FavoriteToggleButton` changes size at once, without animation, while `LocalUiMotionEnabled` is off.
- `VerticalTwinControl` is a slim, neutral capsule with a hairline: `surface` in a light theme, a slightly see-through `surfaceContainerHigh` in a dark one, with `onSurface` icons of 20 dp, and no gradient, divider or shadow. It takes 48 x 96 dp instead of 56 x 105 dp, and the visible capsule is 40 x 88 dp inside that; each half is still a 48 x 48 dp touch target.
- The `overlay` of a `ContentDialog` lies over the whole window, with the status and the navigation bar, instead of between them. Content that must stay clear of them brings its own insets.
- `UndoSnackbar` looks like the app's other notices: a `ToastSurface` with an icon, a trash can unless the new `icon` says otherwise, centered in the width it gets and at most 600 dp wide, instead of the Material snackbar in inverse colors. The function signature changes, so code compiled against the old one must be rebuilt.
- The window of `GlobalToastHost` is only as large as its toasts, and takes touches while one offers an Undo. A toast that the caller dismisses now animates out.

### Removed

- `PermissionGate`: no app uses it any more. Use `PermissionRequestDialog` to explain one runtime permission; for a feature with requirements, lay out `ContentDialog` with `FeatureRequirementCard`s. `PermissionRequestDialog` itself looks and behaves as before.
- `AnimatedDialogBackground` of `components.permissions`, which drew a background the caller passed in. Use `components.backgrounds.AnimatedDialogBackground` or `gateHeaderBackground`; `AnimatedDialogBackgroundStyle` keeps its package.
- The strings "Get started" (`simt_ui_get_started`) and "DEVICE COMPATIBILITY" (`simt_ui_device_compatibility`), which only the gate drew.
- The `accent` parameter of `VerticalTwinControl`. Leave the argument out: the icons take `onSurface` of the theme, and a caller that needs other colors sets them in the `MaterialTheme` around the control.
- `OnboardingOverlay` of `features.onboarding`. Use `GuideOverlay` with one `GuideStep` for each thing to show, and mark the parts with `Modifier.guideAnchor` instead of passing window bounds. A "show tips" preference decides whether the caller composes the guide.
- `IconLabelAction.onPositioned`. To show the row in a guide, give `IconLabelButtonRow` a `Modifier.guideAnchor` in its `modifier`; to read its place, use `Modifier.onGloballyPositioned` there. A single action no longer reports its position.

## simt-font 0.11.0 — 2027-01-02

### Added

- WOFF2 files of every face of the three families, beside the WOFF files, which stay.

### Fixed

- Simt Font 2.303, Simt Display and Simt Text 1.103. Arabic script text tagged as Persian (`fa`) or Urdu (`ur`) joins its letters again and forms lam-alef. The joining features were registered for Arabic alone, while the fonts also named Persian and Urdu, which left those two without them.

### Unchanged

- No character was added or removed, and no glyph changes its outline or width, so nothing has to be migrated.

## simt-font 0.10.2 — 2026-12-31

### Fixed

- Simt Font 2.302, Simt Display and Simt Text 1.102. In the joined forms of the Moroccan gaf `ݣ`, the arm moves on, so the three dots stand clear of it. The joined `ݣ` is wider than before, in every weight of the three families.
- The top of `j` and `ȷ` in Simt Font SemiBold and Bold has the clean cut of `ı`, without the small step it had.

### Unchanged

- No character was added or removed, and no other glyph changes width, so nothing has to be migrated.

## simt-font 0.10.1 — 2026-12-31

### Changed

- Simt Display and Simt Text 1.101. The signs that SIMT Icons also draws now share the icons' design: the arrows `← ↑ → ↓ ↔ ↕ ↖ ↗ ↘ ↙ ⇐ ⇑ ⇒ ⇓ ⇔ ↩ ↪ ↵ ⏎`, the check and check box `✓ ☑`, the cross `✗`, the stars `★ ☆`, the triangles `▲ ▼ ◀ ▶`, the squares `■ □` and `⌃`. `⇧ ⇥ ⎋` follow the same design beside them.
- 34 signs are redrawn in every face.

### Unchanged

- No character, width or other glyph changed, so nothing has to be migrated.
- Simt Font 2.301 is unchanged and still supported.

## simt-font 0.10.0 — 2026-12-31

### Added

- Simt Display and Simt Text 1.100, with 638 encoded characters in every face instead of 434.
- Arrows: `← ↑ → ↓ ↔ ↕`, the diagonals, the double arrows `⇐ ⇑ ⇒ ⇓ ⇔`, the hooked arrows `↩ ↪` and `↵`.
- Mathematics and primes: `± ≤ ≥ ≠ ≈ ≡ ¬ ∞ √ ∑ ∏ ∂ ∫ ∅ ∆ Ω µ π ‰ ‱`, and the primes `′ ″ ‴`, for feet and inches, minutes and seconds.
- Superior and inferior figures with `+` and `−`, the fractions `½ ⅓ ⅔ ¼ ¾ ⅛ ⅜ ⅝ ⅞`, the fraction slash and `№`.
- Currencies `ƒ ₺ ₽ ₿ ₪ ₩ ₦ ₫ ₴ ₱ ₸ ₼ ₾` and the Saudi riyal sign (U+20C1), the text signs `† ‡ ¦ ¤ ℠ ℗`, more hyphens, dashes and spaces, and the soft hyphen.
- Latin letters: the rest of Latin Extended-A, such as `Ō Ŝ Ŧ Ĳ ſ`, and the letters that transliterate Arabic, such as `Ḥ Ṣ Ḍ Ṭ Ẓ ʾ ʿ`.
- Arabic: `ڤ ڨ ڭ` in every form, `﷼ ؋` and the direction controls.
- Shapes and keys: `● ○ ■ □ ▲ ▼ ◀ ▶ ◆ ◇ ★ ☆ ☐ ☑ ✓ ✗ ⌘ ⌥ ⌃ ⇧ ⌫ ⏎ ⇥ ⎋`.

### Unchanged

- Every glyph of Simt Display and Simt Text from 0.9.0 keeps its shape and its advance.
- Simt Font 2.301 is unchanged and still supported.
- Nothing has to be migrated. Replacing the font files is enough, and only those who want the new characters need to.

## simt-font 0.9.0 — 2026-12-30

### Added

- Simt Display and Simt Text 1.000, two Latin and Arabic families made to be set together. Use Simt Display for headings from about 24 px up, in Regular, SemiBold and Bold, and Simt Text for body and interface text, in Regular, Medium, SemiBold and Bold.
- Simt Display cuts its strokes at 30° and opens `o`, `O`, `Q` and the Arabic meem. Simt Text cuts at 9°, keeps them closed, stands on a taller x-height with more open spacing, and has a plain, narrow zero.
- In the Arabic of both families the teeth and dots sit low, the letters that end a word are short, and ح ج خ alone and at the end have a pointed head over an open bowl.
- Each new family comes as TTF, WOFF and UFO sources, and the specimen page shows all three.

### Unchanged

- Simt Font 2.301 is unchanged and still supported.

## app-ui 0.7.0 — 2026-12-30

Released with `app.simt:app-motion` and `app.simt:app-icons` at the same version.

### Added

- `TitleActionsRow`, a title with its actions at the end: up to three buttons and a "more" menu, as many as fit beside the whole title on one line. A longer title gets the menu alone beside it and wraps.
- `favoriteAction`, marking and unmarking a favorite as a `RowAction`, with the name, star and gold of `FavoriteToggleButton`.
- `InfoChip`, a small chip that only informs: a label with an optional icon, no click and no button role. With `isMuted` it is an outline instead of filled, for something that is off or not available.

### Changed

- `RowAction` has `iconTint` and `modifier` before `onClick`, for the color of its icon and for its button or menu item. Its constructor and `copy` change, so code compiled against the old ones must be rebuilt; a call that passes `onClick` last or by name compiles as before.
- The title of a `TopOverlayHeader`, with its icon and subtitle, starts right after the close or back button instead of in the middle of the bar, in a right-to-left layout on the right. The texts align to the start.
- A `TopOverlayHeader` with exactly four tools shows all four without the "More tools" menu where they fit. With five or more it shows at most three and the menu, as before. The title needs a gap on one side only and keeps 4 dp from the tools with any number of buttons, instead of 16 dp with three or more, and one button more needs 8 dp to spare instead of 16, so tools come onto a narrower bar than before: four tools beside a short title fit on a phone 411 dp wide.
- A clickable title of a `TopOverlayHeader` is at least 48 dp wide.

## app-ui 0.6.0 — 2026-12-29

Released with `app.simt:app-motion` and `app.simt:app-icons` at the same version.

### Added

- `LockButton` takes a `contentDescription`, its tooltip and what a screen reader says, so a caller can name what is locked. The default stays "Lock" or "Unlock".
- `SettingsBottomSheet` takes `isScrollable`. With `false` the header stays in place and the content gets the height left below it, so `AppTabPages` or another content that scrolls by itself can be used in the sheet. Such a content reaches down to the navigation bar inset and brings its own end spacing.

### Changed

- The title icon of a `TopOverlayHeader` stays wherever it fits beside the whole title, also where the title has less than 144 dp of room.
- `TopOverlayNavigation` has `CloseDown` and `CloseUp`, which close and say with an arrow which way the surface leaves. An exhaustive `when` over `TopOverlayNavigation` needs the new values.
- The close button of a `SimtSheetSurface` is an arrow down, or up for a top sheet, instead of an X.
- `TopOverlayHeader` shows as many tools as its width allows instead of at most two buttons: up to three tools and the "More tools" menu, beside the whole title. On a narrow bar, or with a large font or a long title, it can also keep the menu alone, with every tool in it. Put the most used tools first. With two tools or more, `icon` must answer intrinsic measurements.

## app-ui 0.5.0 — 2026-12-29

Released with `app.simt:app-motion` and `app.simt:app-icons` at the same version.

### Added

- SIMT Icons: `sort`, for putting a list in an order: lines of falling length, the longest of which turns down into the arrow. It flips in a right-to-left layout.
- SIMT Icons: `places`, for a list of targets: a large pin in front of two small ones. `place` stays the one pin for one target. With the status dot, the dot takes the place of the right small pin.
- SIMT Icons: `heliocentric`, `geocentric`, `view-top` and `view-side`, for switching the view of a solar system: the Sun or the Earth in the middle of an orbit, and two orbits seen from above or from the side. Selected, the middle body or the inner orbit is tinted.

### Changed

- SIMT Icons: `height` has a selected state of its own: two sides close it and it is tinted. Its drawing at rest is unchanged.

### Fixed

- A `SimtSheetSurface` that does not scroll is as tall as what it holds, up to 90 % of the window, instead of always that tall.

## web-ui 0.5.0 — 2026-12-30

### Added

- `renderFooter` takes `englishHref`, the address of the English version of a page. The footer's bottom row then offers "Wrong language? Read this page in English", in English on every page, for a visitor who cannot read the page's language.
- SIMT Icons: `sort`, for putting a list in an order: lines of falling length, the longest of which turns down into the arrow. It flips in a right-to-left layout.
- SIMT Icons: `places`, for a list of targets: a large pin in front of two small ones. `place` stays the one pin for one target. With the status dot, the dot takes the place of the right small pin.
- SIMT Icons: `heliocentric`, `geocentric`, `view-top` and `view-side`, for switching the view of a solar system: the Sun or the Earth in the middle of an orbit, and two orbits seen from above or from the side. Selected, the middle body or the inner orbit is tinted.

### Changed

- SIMT Icons: `height` has a selected state of its own: two sides close it and it is tinted. Its drawing at rest is unchanged.

## Repository Unreleased

### Added

- Root [security policy](SECURITY.md) and [contribution guide](CONTRIBUTING.md), linked from the README with private reporting, release ownership and repository-hardening requirements.
- Static publishing-workflow tests for immutable Action pins, exact package/version guards, pre-publication changelog validation, OIDC-only npm publication, step-scoped Maven credentials and retry behavior.

- Font CDN on the design site: every package in `design-site/fonts.json` is published under `/font/<id>/` with a `font.css`, a `font.json` manifest, content-hashed immutable files, release-name aliases and its license, plus `/font/index.json`; family, weights, styles, variable axes and version are read from the font files themselves. `/font/*` answers with `Access-Control-Allow-Origin: *` so any origin can load the fonts. Simt Font is the first entry.
- SIMT Icons in `simt-icons/`: one family of light line icons drawn for SIMT, one line that comes round without closing and turns inward to become a part of the icon, held as plain SVG path data for the rest, selected and status states.
- Icons tab on the design site, before Lab: every icon in one list with its SVG and path data, `/icons/icons.json` readable from any origin, and a ZIP of the whole set.

### Changed

- The `google-fonts` workflow runs Fontspector on every pull request that touches `simt-font`, not only by hand. It downloads the pinned release without a token; the earlier step called `gh` with none, which GitHub Actions refuses.
- Design site: the gallery and the package share one set of component styles, and the theme and version pickers in the header use the package's select. The runtime budget for the published package source rises from 48 to 256 KiB. The budget for `app-ui`'s published source, ABI and captures rises from 1 to 1.5 MiB.
- SIMT Design 2.5.0: SIMT Icons is the one icon family on every platform, in place of Lucide or the native library (C25).
- SIMT Design 2.5.0: the select and multi-select components, and when to use them rather than a segmented control or chips (C13).
- SIMT Design 2.5.0: `profileShift` is the default theme change on every surface with a profile control (C06).
- SIMT Design 2.5.0: the primary action keeps its dawn, now with a deep-brown label, in Deep Space, and a deeper ember with a white label in Daylight. The icon action is redrawn, and the toast action and command-palette rows are 44px.
- The publication audit accepts five owner-approved Android dependencies by exact name (Play app-update, coroutines Play Services, Credential Manager Play Services, Google ID and qrose); every other dependency outside the public Kotlin, Compose and AndroidX groups is still rejected.
- The `app-ui` release job installs the pinned font tooling, which the script tests behind `releaseCheck` import.
- Extended the namespaced tag workflow to publish both `app.simt:app-ui` and `@simt-dev/web-ui`, with exact registry/version checks and retry-safe GitHub Release creation or updates.
- Registered `simt-font` as a third namespaced release library. `simt-font/scripts/check_release.py` owns the version rule (tag against the project release in `simt-font/NOTICE`, that release against `VERSION` in `simt-font/sources/build.py`) and compares the released TTF and WOFF files with a fresh rebuild across glyph order, advances, cmap, names, `OS/2`, `hhea`, `GDEF` class definitions and the full `GSUB`/`GPOS` lookup content. A rerun also publishes a release that a tag move turned into a draft. The job also verifies `checksums.sha256`, checks both builds against the same editable sources, runs the design checks, and the GitHub Release carries the TTF and WOFF files.
- Corrected public installation instructions, artifact names, module boundaries and actual `0.1.0` publication status in the README and app-ui module documentation.
- Regenerated the SIMT agent hook without a machine-specific fallback path.

### Security

- Pinned every publishing Action to a full commit SHA, kept workflow permissions least-privilege, removed the broad release-secret preflight and scoped Central credentials/signing material to the Maven publish step.
- Added npm trusted publishing through GitHub OIDC with provenance, a pinned supported npm CLI and no long-lived npm token; documented the required npm-side publisher configuration and token retirement.
- Kept source/history auditing fail-closed while narrowly exempting one reviewed historical generated hook blob from only the personal-path category by its exact SHA-256 digest. No credential, private-key or forbidden-file category is exempt.
- Documented the remaining release blockers: protect the existing `release` environment, move repository-scoped Central/signing secrets into it, and enable the missing GitHub repository security controls.

## app-ui 0.4.0 — 2026-12-28

Released with `app.simt:app-motion` and `app.simt:app-icons`, both published for the first time, at the same version.

### Added

- SIMT Icons as a Compose library, `app.simt:app-icons`, part of the API of `app-ui`: 290 icons as `SimtIcons.X`, their selected drawings as `SimtIcons.Selected.X`, drawings with room for a status dot (`SimtIcons.Status`, `SimtIcons.StatusSelected`) with `Modifier.simtStatusDot`, the heavier line below 20 dp through `ImageVector.forIconSize`, and Android drawables `R.drawable.simt_*` for the places that take only a resource. It depends on Compose UI alone, so a watch app can use it.
- `SimtIcon`: draws an icon at a size with the line that size needs.
- `ChoiceCard`: a large button for a start screen where a person picks one of a few things, with an icon, a title and one line that says what it means.
- `RadarScope` in `components/instruments`: a radar dial with one sweeping beam that composes, measures and redraws nothing while it turns, and stands still without a search, in the reduced and static tiers, with animations removed and while the app is paused.
- `app.simt:app-motion`, a module without Material for the SIMT Design springs, motion tiers, haptics, `rememberAngleFollower` and `rememberDetentScale`, so a watch app can use them. They moved from `app-ui`, which now exposes `app-motion` as part of its API: packages, names and behaviour are unchanged. Both are published together at the same version.
- `rememberSystemCosmosTier()` (Android) in `app-motion`: the lowest motion tier that removed animations, battery saver and heat allow, followed while the lifecycle is started.
- `TopOverlayToolAction`: a tool of `TopOverlayHeader` that is an action and no switch. `TopOverlayToolToggle` has a new `isAction` for it.
- `SimtIconButton`: an icon button with one `label`, read by a screen reader and shown on a long press.
- `AppMultiChoiceOption`, and so `AppSingleChoiceOption`, takes a `selectedIcon`, drawn while the option is chosen.

### Changed

- **Breaking:** the Material icons no longer arrive through `app-ui`. An app that imports `androidx.compose.material.icons` declares that dependency itself, or takes the icons from `SimtIcons`.
- **Breaking:** every component draws SIMT Icons, so screens look different and screenshot tests need new references. The default values of icon parameters are now SIMT icons.
- **Recompile:** `TopOverlayToolToggle` (its new `isAction`), `ActionListDialog` (its new `header`) and `AppMultiChoiceOption` (its new `selectedIcon`) keep their source calls but not their binary signatures. A library built against 0.3.0 that calls them has to be rebuilt.
- `ActionListDialog` takes a `header` that stands above its list, scrolls when it does not fit, and its rows are buttons of at least 48 dp.
- The arrow of `ScrollEdgeEffect`, and so of `WindowedList` and every other list that uses it, moves out and back once when it appears and then stands still. It used to swing for as long as it was shown, which kept a page drawing while nobody touched it.
- `CosmosBackground` moves only for `CosmosVariant.Home` and `CosmosVariant.Gate`. `Panel` and `Dialog` show a still sky and ask for no frames.
- `frozen` now holds a moving sky exactly as it is, and the sky goes on from there. It used to jump to the still picture.
- A light theme carries no stars. `CosmosBackground` shows the flat `background` colour, with a still, faint haze at the top of `Home` and `Gate`, and asks for no frames; `CosmosSpecks`, and so the wave field and the bursts, draws no specks. The new `ColorScheme.isLight` is the test for a light scheme. Dark themes look as before.
- In a light theme `DoubleLabelSwitch` has a solid `primary` thumb and a readable inactive label, and `VerticalTwinControl` is a neutral surface with a hairline instead of a lilac gradient.
- In a light theme `Modifier.canopyGlass`, and so every dialog, sheet, toast and panel that uses it, and the `AppSelectField` menu are solid `surface`: what lies behind no longer shows through. The limits of `NumberStepperField` are readable there (at least 4.5:1). Dark themes look as before.
- The icon buttons of dialogs, headers, banners, fields and cards show their name on a long press.
- `UpdateCheckResult` has a third result, `NoUpdate`, for a store that answered with nothing to install, including a newer version that is not allowed as an immediate update. `Unavailable` now means only that the check could not establish an answer. An exhaustive `when` over the results needs the new branch.
- `TopOverlayHeader` shows at most two buttons at its end. With three tools or more, the first one stays and a "More tools" menu lists the others with their icon, name and state.

### Fixed

- A screen reader no longer reads an action of `TopOverlayHeader`, its "more tools" button among them, as a switch that is not selected.
- The stars of `CosmosBackground` no longer spring back a quarter turn every 96 seconds.
- In a red theme every star of `CosmosBackground` is red, whatever `accentColor` says, so a night mode keeps dark adaptation. They used to be white and amber.
- `PromptDialog` keeps a half-typed text and a closed hint when the activity is rebuilt, as after a turn of the phone.
- `rememberGoogleSignInLauncher` holds the orientation while a sign-in runs, so a turn of the phone no longer ends it.
- `EditableItemCard`: a long press on Edit, Delete or the view button shows its name. The button inside took the press before.

## web-ui 0.4.0 — 2026-12-28

### Added

- SIMT Icons: `@simt-dev/web-ui/icons` with one export for each of the 290 icons, `iconSvg` and `iconElement`; `@simt-dev/web-ui/icons/status` with the drawings that carry a status dot; `@simt-dev/web-ui/icons/react` with `SimtIcon` (React 19, an optional peer dependency); and `@simt-dev/web-ui/icons.css`, which flips arrows under `dir="rtl"`, colours the dot and swaps the selected drawing. All entries have TypeScript declarations. Each drawing is a module of its own, so a bundle holds only the icons it imports, and an app split by route holds each icon only in the route that draws it.
- An icon drawn without `size` is sized by your stylesheet, and `icons.css` gives it the line in `--simt-icon-stroke`: set it to `var(--simt-icon-line-small)` for icons below 20px.

### Changed

- **Breaking:** the select, the scroll-to-top button, the dialogs, the toasts and the readings draw SIMT Icons, so their glyphs look different and their lines are thinner.
- **Breaking:** the sheets paint a glyph only if it has no `stroke` attribute (`svg:not([stroke])`), so a SIMT icon keeps its own paint. An SVG of your own with a `stroke` attribute no longer gets the sheet's `fill`, `stroke-width` or line caps, and the selects no longer paint any `svg` inside them.
- `components.css` now brings `icons.css`. A page that imports single component sheets and draws icons imports `icons.css` too.
- A SIMT icon marked for mirroring, also the arrow of `.button .icon--flip`, follows the nearest `dir="ltr"` or `dir="rtl"` attribute.

## web-ui 0.3.0 — 2026-12-25

### Added

- One stylesheet per component, under `@simt-dev/web-ui/components/`, so a page can import only the ones it draws: `layers.css` first, `preferences.css` last. `components.css` still brings every component with the same rules.

## web-ui 0.2.0 — 2026-12-25

### Added

- A select and a multi-select, `initSelect` with `select.css`, drawn over a native `<select>` or `<select multiple>`. A single select leads with its choice's own star and closes on a choice. A multi-select has chips, limits, an always-open form, and a sigil that joins the chosen options into a constellation and turns to open the list. Both filter, group and describe their options. `syncSelect` redraws one after its value is set from code.
- The web components of SIMT Design 2.5.0, in `components.css` and wired by one call, `initComponents`: actions with pending, confirmed and failed states, chips, segmented control, switch, field, records and reorderable records, tabs, disclosure, command palette, cards, glass, live capsule, dock, dialog, sheet, toast, banner, empty state, badge, readout and completion mark. The context spine, horizon ribbon and bearing dial, until now only drawings in the gallery, are built for the first time.
- `tokens.css`, defaults for the variables the components read, for a site without the SIMT Design tokens. The design site's build writes it from the specification.

### Changed

- Every control keeps the 44px target (`--target-min`). `.icon-button`, `.button--small`, the header links and the locale control were 40px. `.icon-button` is redrawn with light from above, an ember warmth on hover, a focus ring, and selected (`aria-pressed`) and disabled looks. `.button--primary` is the SIMT Design dawn with a deep-brown label by default, takes `--gradient-action` where a page defines it, and takes its sheen from `--gradient-sheen` where a page defines it.
- `initTheme` changes theme in a circle that grows from its button, through the new `shiftProfile` export that any theme control can use. The design site uses the same module.

### Fixed

- Hovering the `.marquee` pauses it, and the ring of a full-width `.button--halo` no longer widens a phone page.

## web-ui 0.1.4 — 2026-12-19

### Changed

- **Scroll-to-top zoom transition:** the shared control now zooms in and
  out instead of snapping, animating scale and visibility over 200 ms so
  it fades while shrinking and leaves the render and accessibility tree
  only when the transition completes.

## web-ui 0.1.3 — 2026-11-30

### Added

- **Static-site footer component:** framework-agnostic `renderFooter()` markup, localized link groups,
  isolated company names, optional credit and notes, and responsive RTL-safe styles consumed by the
  Social and ECHO landings.
- **Shared scroll-to-top control:** `renderScrollToTop()` and `initScrollToTop()` provide hidden-by-default
  semantic markup, configurable visibility thresholds, motion-aware scrolling, focus return, cleanup and
  a separately importable responsive RTL-safe stylesheet.
- **Standalone card variants:** semantic-neutral `.card--rim`, `.card--accent-top`, and `.card--outline`
  styles with configurable colors, geometry, surfaces and accessible forced-color/lite-mode degradation.

## simt-font 0.8.1 — 2026-12-25

### Added

- Font software version `2.301` (project release `0.8.1`). SemiBold (600), so the family has five weights, each as TTF, WOFF and a UFO source, for Latin and Arabic. The font CDN, the font page, the release workflow and the Google Fonts package include it. The drawings, widths and kerning of the other four weights are unchanged.

## simt-font 0.8.0 — 2026-12-25

### Added

- Font software version `2.300` (project release `0.8.0`). Light (300) and Medium (500), so the family has four weights, each as TTF, WOFF and a UFO source, for Latin and Arabic. The font CDN, the font page, the release workflow and the Google Fonts package include them.
- A check that every dot of punctuation stands on a level foot under a cut top, which fails on 2.200.

### Changed

- Every dot of punctuation, Latin and Arabic, stands on a level foot under a slanted top in every weight, in place of fully slanted dots that looked unsettled in Bold headings. The comma accents, as in ţ and ď, follow the comma. No advance changes.

## simt-font 0.7.0 — 2026-12-22

### Added

- Font software version `2.200` (project release `0.7.0`). The 36 characters of GF Arabic Core the font lacked: the Urdu letters ٹ ڈ ڑ ں ھ ہ ے, alef wasla and its lam-alef, the dotless ٮ ٯ ڡ, ݣ, the Persian and Urdu digits ۰–۹, the signs ٪ ؉ ٫ ٬ ؍ ٭ ۔, the ornate parentheses, four marks and the dotted circle. The Latin gains the rupee sign. Each font has 574 glyphs, from 507.
- Checks that fail on 2.103: ripples in a curve, the heads of small hamzas, the counters of a joined ain, the small tah and the wasla, and the kerning of accented letters.

### Changed

- Outlines: curves that overshot their turning point no longer ripple, ß, ẞ and ع are each one continuous stroke, the tails of reh and waw share one drawing, and the bars of the Bold yen stand apart. Waw is 4 units narrower in Regular and 7 in Bold.
- Kerning: accented letters join their base letter's class, and a pair whose accent would come closer than 30 units to its neighbour takes the kern that stops there.
- The copyright line is `Copyright 2026 The Simt Font Project Authors (https://github.com/QuazarMedia/simt-ui)`, the exact form Google Fonts asks for. The author stays credited in the designer and manufacturer names and in `AUTHORS.txt`.
- The fonts carry the `prep` table of an unhinted font, and their Unicode ranges and code pages are computed from the character map.
- Google Fonts package: `METADATA.pb` lists each file's source, and the article is rewritten, with an image.

### Fixed

- The final ain's head stood open at its foot, small hamzas filled at text sizes, and in Bold Yä touched.
- The Google Fonts article linked to a page that does not exist. The `google-fonts` workflow now passes the article to Fontspector, which reports such links.

## simt-font 0.6.3 — 2026-12-20

### Changed

- Font software version `2.103` (project release `0.6.3`). f, j, ȷ, đ and ħ are spaced by their bodies instead of the tip of the stroke that reaches past them, which left a hole beside each (f 116 units after its crossbar against the t's 65 in Regular). f's crossbar now ends as far from the advance as the t's, j's tail tucks under the letter before it, and the bars of đ and ħ hang over their neighbours above the x-height.

### Added

- Clearance kerning, measured at build time on each weight's outlines (`simt-font/sources/clearance.py`): a pair in which one of these strokes would come closer than the round bearing to its neighbour opens just enough to clear it.
- Design checks in `simt-font/scripts/check_design.py`: these letters are spaced as t, d, i, ı and h are, only these strokes cross their advance and on their own side, and as shaped with the kerning they clear every neighbour.

## simt-font 0.6.2 — 2026-12-20

### Changed

- Font software version `2.102` (project release `0.6.2`). The Arabic-Indic digits ٠–٩ are redrawn: ٢ and ٣ carry one and two real teeth, ١ loses the dent at its head, ٤ is two bowls joined by a tongue with no nick at the waist, ٥ is a drop that no longer reads as a Latin o, ٦ hooks into its upright with no step, and ٩'s loop stays open in Bold.
- The Arabic-Indic digits set on their own tabular advance, 520 units in Regular and 556 in Bold (580 and 621 before), centred, so numbers such as ٢٠٢٦ hold together.

### Added

- Design checks in `simt-font/scripts/check_design.py`: the Arabic-Indic digits share one advance, sit centred with 24 units each side, ٢ and ٣ widen by a full cup per tooth, and ٥ and ٩ keep their counters.

## simt-font 0.6.1 — 2026-12-20

### Changed

- Font software version `2.101` (project release `0.6.1`). M's vee and W's inner strokes thin to a needle point; T's bar is cut on the 22° bearing at both ends over 520 units (560 before); W narrows from 1051 to 941 units in Regular and from 1164 to 1045 in Bold. G loses its spur: the bowl stops where the bar sits and the bar runs straight in.
- Slanted strokes meet their stem or bar flush, with no step: K, k, Z, z, y, 1, 4 and 7, and their accented forms. The 5's upright is one straight line.
- Bold accents keep their counters and notches, the tilde is a smooth wave as wide as the circumflex, and in Bold «, », %, ° and the asterisk open up.
- Arabic hamza and madda stand about 80 units or more from their letter, where some stood as close as 28 and ئ touched its tooth. Alef and lam stand as high as the Latin l (756), except an alef under a hamza or madda, which keeps the capital height. The final alef, the medial teeth and the lam-alef base stand on a flat foot with no notch at the join. Final hah, jeem, khah and tcheh rise round from the join; their joined head is lower, and medial ain and ghain are smaller. Bold tanwin strokes stand apart, and ؛ is the Latin semicolon turned.
- Latin accents are GDEF marks, so marks stack over accented letters and each other; i, j and į drop their dot under a mark (with a new dotless į); the lam-alef ligatures carry a caret. A STAT table, the WWS bit, `uni00A0` and empty U+2028 and U+2029 meet the Google Fonts profile.

### Added

- Design checks in `simt-font/scripts/check_design.py`: hamza and madda clear their letter by 75 units, and alef and lam stand at l's height (the capital height under a mark).

## simt-font 0.6.0 — 2026-12-18

### Changed

- Font software version `2.100` (project release `0.6.0`). Arabic is set larger against the Latin: teeth stand at 580 units, 0.83 of alef, every short letter rises near them, and a line of Arabic runs at 1.02 of the Latin's width in Regular and 1.10 in Bold (El Messiri 1.05 and 1.06).
- Meem, feh, qaf and waw share one round head on the baseline; medial meem no longer hangs below the line. Tah and zah take a taller loop under a shorter upright.
- Final and isolated yeh, alef maksura and Farsi yeh drop into a round bowl whose left side rises to half the teeth; the dots of final and isolated teh and theh stand higher over the boat; initial dots and hamzas keep off the alef madda, which is narrower.
- Capitals: M's vee stops short of the baseline, W's middle peak short of the cap height, and Æ is drawn as one letter instead of A and E set side by side.

### Added

- A shaping proof word for yeh with hamza after alef madda in `simt-font/scripts/check_shaping.py`.

## simt-font 0.5.0 — 2026-12-12

### Changed

- Font software version `2.000` (project release `0.5.0`), a full redraw answering the Google Fonts review of `1.100` on outline quality and consistent proportions. Strokes are cubic offsets of one oval nib, merged into one outline per glyph with skia-pathops, with points at the extremes and heights snapped to the zones; the UFO masters hold the cubics and the TTFs derive by cu2qu (Regular master 67,346 points -> about 10,500).
- Latin redrawn on one nib, one set of heights and one spacing table per weight: x-height 500 -> 520, ascender 730 -> 750; the bearing notches are removed and arches thin as they leave a stem instead.
- Arabic redrawn on the same nib: teeth at 360 units (two-thirds of the x-height), flush joins, a Naskh head for joined hah, jeem, khah and tcheh that sets them apart from the round initial and medial ain, wider isolated and final bowls that hold their dots, and three-dot letters whose dots no longer touch.
- The specimen page, README and Google Fonts article describe the 2.000 drawing.

### Added

- `simt-font/scripts/check_outlines.py` (merged contours, extremes, zones, steps where strokes meet) and `simt-font/scripts/check_shaping.py` (HarfBuzz joining forms and collisions), run by `build.sh` and by the release and Google Fonts workflows.
- `simt-font/scripts/preview_sheets.py`, which draws the character-set overviews, the matched Latin and Arabic hero and the Arabic joining-forms sheet from the built fonts.

### Removed

- The ten 1.100 decision sheets in `simt-font/documentation/previews/` (bracket air and advance, punctuation centring, `§` in running text, narrow marks, hah and kaf options, and others), which measured the replaced drawing.

## simt-font 0.4.0 — 2026-12-07

### Changed

- Font software version `1.100` (project release `0.4.0`): the square brackets take a nine-unit inside hug in both weights (`49/40` and `44/35`), and both guillemet pairs are centred in their advances (`« »` at `31/31` and `17/17`, `‹ ›` at `37/37` and `24/24`), so each mark follows one air rule across Regular and Bold instead of hugging from opposite sides.
- Combining accents redrawn as `.wide` copies that keep the advance of the glyph they attach to, so composites no longer grow their width; the ellipsis centred at `712/789` with its three dots checked to step evenly; `<` and `>` centred in one advance for the operator block (`+ − = × ÷ < >`, `560/599`).

### Added

- `simt-font/scripts/report_punctuation.py` and four generated specimen sheets in `simt-font/documentation/previews/`: punctuation against advance, `§` in running text, the angle-bracket advance decision and the bracket/guillemet before-and-after (`bracket_air_sheet.py`, `bracket_advance_sheet.py`).
- Design regression checks for accent advances, ellipsis dot spacing, operator advances, the bracket hug and guillemet centring — 309 in total.

## simt-font Unreleased

### Added

- Google Fonts contribution workflow with a clean source build, exact `ofl/simtfont` packaging, pinned Fontspector QA reports, and opt-in pull-request submission through a protected environment.
- Google Fonts metadata and article templates, a pinned fontTools requirement, and packaging/workflow regression tests.
- Google Fonts upstream project structure with `sources/`, author/contributor records, documentation, ignore rules, and a one-command build script.

### Changed

- Prepared project release `0.3.0` with font software version `1.000`, credited Said Elimam as designer and manufacturer, added the public author URLs, and regenerated the committed TTF/WOFF binaries.
- Made the one-command build write to the released `fonts/ttf/` and `fonts/webfonts/` directories.

### Fixed

- Corrected the FontTools license name-table keys and canonical Google Fonts copyright/OFL declarations so the parametric source build and integrity checks pass.

## app-ui 0.3.0 — 2026-12-25

### Added

- `LongPressTooltip`: names a button on a long press, without clicking it or adding a node for a screen reader. `VerticalTwinControl`, `LockButton` and `MoreActionsMenu` use it.
- `LocalSurfaceLeaving`: `true` for the content of a dialog or a sheet that is on its way out.
- `ContentDialog`, `SimtDialog` and `SimtSheetSurface` take `confirmDismiss`, asked before the surface closes.
- `SimtSheetSurface` can be pulled back to its edge to close it.
- `SimtReadoutTicker`, the published `readoutTicker`: a large one-line number with tabular digits, an optional unit and label, that shrinks to its width and keeps its height. `rolls` turns on the `numberRoll` motif for the digits that changed.
- `SweepArc`: a solid arc between two angles of an instrument, read in the draw phase.
- `DirectionArrow`: a small needle turned in its layer by a lambda.
- `rememberLightBeam` and `drawLightBeam`: a tapered beam of light between two points of a canvas, with small lights that can travel along it. It makes nothing per frame.
- `SimtCompletionMark`, the published `completionMark` with `successBloom`, with sparks within the form factor's particle budget.
- `SimtMotion.SLOW` (500 ms), `StandardEasing` and `standardSpec`.
- `SimtSprings`: the six published springs of SIMT Design.
- `rememberSimtHaptics`: the seven published haptics, at most once in 50 ms each, following `LocalUiHapticsEnabled` and the system setting.
- `rememberAngleFollower`: follows an angle that arrives in samples, the short way round and on the display's clock, with a stated largest delay. It asks for no frames at rest.
- `rememberDetentScale`: the single pulse of the `instrumentDetent` motif for a reticle, badge or thumb.
- `RadialScaffold` in `app.simt.ui.components.instruments`: a round instrument whose ticks and labels are drawn once and only turned, with `radialPosition` to place marks by angle and distance.
- `Modifier.steadyVerticalScroll`: a vertical scroll that keeps a stepped `NumberStepperField` under the finger when something above it grows, shrinks or goes.
- `Reveal` and `Modifier.gradualSize` in `app.simt.ui.effects`: parts of a form open, close and change size gradually, or at once with reduced motion.
- `RecordRow` (with `RecordSign`): an aligned list row whose value moves below the title when it would take more than half of the row.
- `SwipeActions`, `SwipeActionsState`, `Modifier.closesSwipeActions`, `RowAction`, `LocalRowActions` and `MoreActionsMenu`: one list of actions behind a swipe, a "more" button and the screen reader.
- `EmptyState` (with `EmptyStateAction`) and `UndoSnackbar` (with `UNDO_MINIMUM_MILLIS`).
- `SimtSegmentedButton` (with `SimtSegment`), the published `segmentedControl` with `thumbGlide`: two to seven options, a thumb that can follow a pager.
- `SimtLiveCapsule` (with `LiveCapsuleAction`), the published `liveCapsule` with `capsuleMorph`: a glass pill that opens in place into its detail.
- `FocalHandoffHost`, `FocalHandoffState`, `FocalHandoffTarget`, `Modifier.focalHandoffTarget` and `Modifier.focalHandoffSource` in `app.simt.ui.effects`: one element carried from one place to another (`apertureMorph`).
- `SimtSpacing` in `app.simt.ui.theme`: the published spacing scale, 4 to 128 dp, for every gap and padding.
- `SlideUp` in `app.simt.ui.effects`: a bottom panel that slides in and out, keeps its content while it leaves, and tells once of the height it ends at.
- `TopOverlayHeader` takes `colors` (`TopOverlayHeaderColors`, with `TopOverlayHeaderDefaults.colors` and `darkColors`), `navigation` (close or back), a title that can be tapped (`onTitleAreaClick`, `titleClickLabel`, `titleTrailingIcon`, `titleModifier`), `outerPadding` and `maxWidth`.
- `ConfirmDialog` takes `moreActions` (`ConfirmDialogAction`) for a question with more than one answer.
- `AppTabs` and `AppTabPages` (with `AppTabItem`): a full-width row of tabs with badges and tooltips, alone or over pages that slide by tap and by swipe.
- `MapToolbox`: the column of buttons over a map, in the colours of the theme. `MapControlButton` also takes its own content, such as a needle that turns.
- `MapScale`: the scale of a map, a length over a line, without a surface or a border.
- `SimtReorderableColumn`, the published `reorderableRow` with `dragLift`: hold an item and drag it to another place, also past headings, while what is around it scrolls along.

### Changed

- **Breaking:** `TopOverlayHeader` has close or back at the start, the title with its icon and subtitle in the middle, and the tools at the end. It brings its own outer padding and stops at 480 dp on a wide screen, so callers add neither. `containerColor` and `contentColor` are now part of `colors`, and `TopOverlayToolToggle` has no `containerBrush`.
- `ConfirmDialog` with `moreActions` stacks its answers: the main one filled, the others tinted, and cancel as plain text at the end. `confirmIcon`, `cancelIcon` and `onConfirm` may be null.
- `MapControlPanel` is a `MapToolbox` and takes its corners. `MapControlButton` takes the content colour around it, no longer always white.
- `ContentDialog` and `SimtDialog` play their exit before the dismiss callback, and the dark layer of the three surfaces fades with them. Entrances and exits follow `sheetRise` and the motion tiers.
- `IconLabelActionsToolbar`: `height` is now the least height. The bar grows with its labels at large text sizes, and scrolls as a whole when its fixed ends leave no room for an action.
- `IconLabelButton` and `PremiumIconLabelButton`: a label that does not fit wraps instead of being cut.
- Every component takes its paddings and gaps from `SimtSpacing`. Values between two steps moved to a step, so some components are 1 to 6 dp larger or smaller. `checkSpacing`, a part of `check`, stops new ones.
- `SimtSheetSurface`, `SettingsBottomSheet`, `ContentDialog` and `AppScreen` scroll with `steadyVerticalScroll`. Single-line `ClearableTextField`, `NumberStepperField` and `SettingLine` make room for their messages gradually.

### Fixed

- `TopOverlayHeader`: a screen reader says `titleClickLabel` once. `titleTrailingIcon` said it again.
- `SimtSheetSurface` stops at the status bar while the keyboard is open. The header of a tall sheet went under it.
- `NumberStepperField` buttons say what they do to which value, such as "Interval: increase", instead of "Add" and "Delete" (English, French, Spanish, Arabic).

## app-ui 0.2.0 — 2026-12-24

### Added

- `app.simt.ui.features.update`: the in-app update feature as a self-contained package — `UpdateAvailableDialog` (animated header banner, dynamic `appName` input, cancel/update actions, English/French/Spanish/Arabic strings) plus the `UpdateChecker` / `UpdateCheckResult` contract and `PlayCoreUpdateChecker`, the Google Play in-app updates implementation that owns all play-core wiring.
- Button set in `app.simt.ui.components.buttons` (commonMain) — `IconLabelButton`, `PremiumIconLabelButton`, `QuickActionButton`, `IconLabelActionsToolbar`, `RoundMultiButton`, `OverlayIconButton` and the favorite, lock, visibility, save, cancel and close buttons — plus `BetaChip` in `components.chips`.
- Cosmos rendering in commonMain — `CosmosBackground` and `CosmosSpecks` in `components.backgrounds`, and `CosmosWaveField`, `CosmosSuccessBurst` and `CosmosErrorBurst` in `components`.
- `appScreenTransition` with its enter and exit transitions in `app.simt.ui.transitions`, and staggered entrance motion (commonMain).
- `NumberStepperField` in `app.simt.ui.components.forms` (commonMain), with optional one-sided or absent bounds and tap-to-edit on by default (`disableTapToEdit` turns it off).
- Modal foundation extracted from simt-app `core:ui` — `SimtDialog` (Layer-1 centered glass dialog with `wrapInDialog` window hosting, suppressed window animations, tier-aware entrance, Alert/Glass panels) plus the Layer-2 presets `ConfirmDialog`, `PromptDialog`, `InfoDialog`, `ActionListDialog`, `DateTimePickerDialog` and `RateAppDialog`, and `ContentDialog` / `ModalDefaults`, in `app.simt.ui.components.dialogs` (androidMain).
- `SimtSheetSurface` / `SheetEdge` in `app.simt.ui.components.sheets` (androidMain).
- `SettingsBottomSheet` in `app.simt.ui.components.sheets` (commonMain), a Material3 live-settings modal with caller-owned title/content/dismissal, optional overline/icon, theme-derived chrome, a custom drag handle, top-only accent border and shared scroll edges.
- Robolectric host coverage for settings-sheet header/content rendering, long-content scrolling and back dismissal (`SettingsBottomSheetTest`).
- `BlockingLoaderController` / `BlockingLoaderHandle` / `LocalBlockingLoaderState` with the `withBlockingLoader` / `blockingLoader` progress and background-warning helpers in `app.simt.ui.components.loader` (androidMain).
- `CanopyGlass`, `GradientDivider`, `GradientBackground`, `InformationBanner`, `DialogActionButtons` (stable `modal_button_cancel` / `modal_button_save` test tags) and `DataField` in commonMain component packages.
- `SimtMotion` Cosmos motion spec and `CosmosTier` / `LocalCosmosTier` ambient tier in `app.simt.ui.effects`.
- `simt_ui_`-prefixed strings for the moved components in English, French, Spanish and Arabic.
- Robolectric host smoke tests for the modal foundation (`ModalFoundationTest`: confirm/cancel callback routing, Glass-panel close button, stable action-button tags).
- Permissions kit extracted from simt-app `core:ui` in `app.simt.ui.components.permissions` (androidMain) — `PermissionGate` (unified runtime-permission / hardware-requirements gate), `FeatureRequirement` / `FeatureRequirementCard` with the presentation-level `RequirementStatus` enum, `PermissionPresentation` and `PermissionRequestDialog`, and the `AnimatedDialogBackground` style enum with a caller-supplied background slot.
- `simt_ui_`-prefixed permission strings (requirement status labels, device compatibility, get started, grant permission, blocked hint, open app settings) in English, French, Spanish and Arabic.
- Robolectric host smoke tests for the permissions kit (`PermissionGateTest`: requirements-unmet gating, get-started/grant callbacks, requirement-card fix dialog).
- Toast system extracted from simt-app `core:ui` in `app.simt.ui.components.toasts` (androidMain) — `GlobalToastHost` (click-through full-screen dialog window that stacks toasts above every screen and dialog), `ToastSurface` (canopy-glass banner) and the `ToastController` / `ToastUiState` / `ToastStyle` contract with `LocalToastController`.
- Robolectric host smoke tests for the toast kit (`ToastHostTest`: surface rendering, stacked rendering, auto-dismiss).
- `GlobalBlockingLoaderHost` extracted from simt-app `core:ui` in `app.simt.ui.effects` (androidMain) — the full-screen dialog-window renderer for the `components.loader` contract, with keep-screen-on, interrupt button and background-processing warning banner; `simt_ui_blocking_loader_*` strings in four locales.
- Robolectric host smoke tests for the loader host (`GlobalBlockingLoaderHostTest`: hidden/visible/clear, interrupt forwarding, warning banner dismissal).
- Onboarding spotlight extracted from simt-app `core:ui` in `app.simt.ui.features.onboarding` (androidMain) — `OnboardingOverlay` highlights a window-coordinate region under a punched scrim with an animated arrow, title and description; the app's "show tips" setting no longer leaks in and is passed as the `enabled` parameter instead.
- Robolectric host smoke tests for the onboarding spotlight (`OnboardingOverlayTest`: text-placement rule ported from simt-app, `enabled` gate, dismiss callback).
- Notifications kit extracted from simt-app `core:ui` in `app.simt.ui.features.notifications` (androidMain) — the `NotificationService` contract, `SystemNotificationService` (platform `NotificationManager` / `NotificationCompat` implementation, Hilt-free constructor), the declarative `NotificationSpec` and the `NotificationActionBuilder` service/broadcast action factories. `androidx.core:core-ktx` is now an `api`-scoped androidMain dependency because `NotificationCompat.Action` is part of the public surface.
- Robolectric host smoke tests for the notifications kit (`NotificationKitTest`: channel creation attributes, spec-to-notification mapping, post/cancel, both action builders).
- Google sign-in extracted from simt-app `core:ui` in `app.simt.ui.features.auth` (androidMain) — the `GoogleSignInLauncher` Credential Manager controller plus the `rememberGoogleSignInLauncher` composable. The OAuth web client id is now an explicit `webClientId` parameter (the application resolves the google-services-injected `default_web_client_id` itself), and the two sign-in error strings moved into the `simt_ui_`-prefixed resources in English, French, Spanish and Arabic.
- `androidx.credentials:credentials`, `androidx.credentials:credentials-play-services-auth` and `com.google.android.libraries.identity.googleid:googleid` as `implementation`-scoped androidMain dependencies, kept out of the public ABI surface.
- Robolectric host smoke tests for the sign-in launcher (`GoogleSignInLauncherTest`: placeholder/blank client-id gate, failed attempt error path with state reset, in-flight no-op).
- QR feature extracted from simt-app `core:ui` in `app.simt.ui.features.qr` (androidMain) — `QrCodeFullscreenOverlay` (the full-screen QR presentation with optional download/share actions) and `QRScannerOverlay` (the animated scan mask with corner brackets, scan line and prompt). The `qr_scanner_prompt` string moved into the `simt_ui_`-prefixed resources in English, French, Spanish and Arabic.
- `io.github.alexzhirkevich:qrose` 1.3.1 as an `implementation`-scoped androidMain dependency; the painter API is Compose-only, so the public surface stays free of qrose types.
- Host tests for the QR width rule (`QrCodeFullscreenOverlayTest`, ported from simt-app).
- Basic form controls extracted from simt-app `core:ui` in commonMain — `DebouncedTextField` (trailing-edge debounce with the latest callback), `RadioOptionLine` (caller-owned selection with animated content) and `SettingLine` (switch or permission action, with a 48 dp minimum permission-button target).
- Robolectric host behavior tests for the basic form controls (`BasicFormsTest`: debounce timing and callback replacement, radio row/button selection, permission-to-switch transition, touch-target size and disabled state).
- Choice and select controls extracted from simt-app `core:ui` in commonMain — `AppMultiChoice` / `AppSingleChoice` with remembered selection state, wrapping/scrolling layouts, icons and tooltips, plus `AppSelectField` with a height-capped dropdown and localized selected description.
- Robolectric host behavior tests for the choice controls (`ChoiceControlsTest`: minimum and optional selection, disabled controls, long-press suppression, and select-field choice propagation).
- Simple form controls extracted from simt-app `core:ui` — `DoubleLabelSwitch` in commonMain with caller-owned state and active supporting text, plus Android-only `TimePickerField` with the shared dialog, 24-hour selection, save/cancel and clear behavior.
- Robolectric host behavior tests for the simple form controls (`BasicFormsTest`: switch toggling and disabled state, active supporting text, time-picker open/save/cancel and clear propagation).
- Icon and color form controls extracted from simt-app `core:ui` — generic `IconPickerChip`, `IconPickerPalette` and `IconColorNameRow<T>` in commonMain, with caller-supplied glyphs, colors and dark-theme policy.
- Android-only `TLEField` with clipboard paste/clear, blur sanitization, checksum validation, epoch freshness and a resource-independent `TleValidationError`; `simt_ui_tle_*` and `simt_ui_cd_paste` strings ship in English, French, Spanish and Arabic.
- Robolectric host behavior tests for palette auto-scroll, icon/color/name selection and name capping, plus TLE sanitization, validation errors, freshness boundaries, invalid epochs and clipboard actions.
- Reusable `InfoRow`, `MetricBadge` and `CustomToolbar` layout primitives in `app.simt.ui.components.layout` (commonMain), with caller-owned content, theme, modifiers and callbacks.
- `AccordionGroup` in `app.simt.ui.components.layout` (commonMain), with caller-owned expansion, labels, optional subtitle/count, tri-state and long-press actions, 48 dp action targets and reduced-motion-aware transitions.
- `EditableItemCard` and `EditableItemViewAction` in `app.simt.ui.components.layout` (commonMain), with caller-owned icons, accessibility labels, warning content, title/view/edit/delete actions, replacement edit content and 48 dp disabled-safe action targets.
- `AppScreen` in `app.simt.ui.components.layout` (commonMain), a string-based full-screen layout with caller-owned background, header, action and content slots, horizontal/bottom safe-drawing insets, optional scrolling and shared dialog-action defaults.
- Robolectric host behavior tests for layout rows, metric labels, callback replacement, horizontally scrolling toolbar actions, accordion disclosure, tri-state isolation, long press, touch targets, motion policy, editable-item action isolation, disabled semantics and edit save/cancel forwarding, plus AppScreen composition, single root-modifier application, action routing, disabled save and fixed/scrollable content (`LayoutPrimitivesTest`, `AccordionGroupTest`, `EditableItemCardTest`, `AppScreenTest`).
- `VerticalTwinControl`, `MapControlPanel`, `MapControlButton` and `MapControlLabel` in `app.simt.ui.components.controls` (commonMain), with caller-owned icons, labels, tints, enabled state, callbacks and additional content.
- Robolectric host behavior tests for independent twin actions, disabled map actions and tooltip suppression, panel slot ordering, 48 dp touch targets and large-font zoom labels (`VerticalTwinControlTest`, `MapControlPanelTest`, `LongPressTooltipEffectTest`).
- `AnimatedDialogBackground` and `gateHeaderBackground` in `app.simt.ui.components.backgrounds` (androidMain), rendering `CosmosVariant.Gate` with caller-owned style colors, accent and frozen state.
- Robolectric host behavior tests for style accent resolution, parent bounds and frozen gate backgrounds (`AnimatedDialogBackgroundTest`).
- `LockCurrentOrientationEffect` in `app.simt.ui.effects` (androidMain), with reference-counted Activity ownership and exact restoration of the prior requested orientation when the final caller leaves composition. Android may ignore requested-orientation changes on large displays or in restricted window modes; physical-device behavior remains host-configuration validation.
- Coordinator and Robolectric Activity-composition tests for orientation restoration, overlapping owners, independent Activities, ignored extra releases and nested `ContextWrapper` lookup (`OrientationLockCoordinatorTest`, `LockCurrentOrientationEffectHostTest`).
- `FullScreenExperienceEffect` in `app.simt.ui.effects` (androidMain), with caller-owned keep-screen-on and system-bar policy for Activity or Dialog windows, reference-counted overlapping ownership, exact restoration of prior flags/behavior and independent status/navigation-bar visibility, plus the explicit `alwaysShowSystemBarsOnDispose` override.
- Robolectric host tests for fullscreen keep-screen-on restoration, per-bar visibility, system-bar behavior, disabled options, overlapping owners, the always-show override and Dialog-window isolation (`FullScreenExperienceEffectHostTest`).
- `DoubleBackToExitHandler` in `app.simt.ui.effects` (androidMain), with caller-owned hint text and exit callback, a configurable confirmation window, monotonic timing and fresh confirmation state when disabled or re-enabled. `androidx.activity:activity-compose` remains implementation-scoped and absent from the public ABI.
- Tracker unit tests and Robolectric host coverage for first-press hints, silent operation, custom/default exit, disabled-handler fallback and re-enable reset (`DoubleBackToExitTrackerTest`, `DoubleBackToExitHandlerHostTest`).

### Changed

- `FullScreenExperienceEffect` now coordinates overlapping callers per window and restores status and navigation bars independently. An early owner no longer releases another owner's active policy, combined visibility no longer leaves a previously visible bar hidden, and the latest remaining hide-bars owner selects gesture behavior until the final relevant owner restores the host.

- `LongPressTooltipEffect` accepts caller-owned `enabled` state and an optional semantic `role`; disabled anchors suppress click, long-click and tooltip input. Source calls are unaffected, but the binary signature changed: recompile libraries built against `0.1.0`.

### Dependencies

- The Android artifact now brings in `com.google.android.play:app-update-ktx`, `kotlinx-coroutines-play-services`, `androidx.credentials` with its Play Services provider, `googleid` and `qrose` at run time, plus `androidx.core:core-ktx` as part of its API.

### Notes

- The `dialogs`, `loader`, `permissions` and `toasts` packages and `SimtSheetSurface` are androidMain because they depend on Android/JVM-only APIs (`java.time`, `LocalConfiguration`, `decorFitsSystemWindows`, haptics, `DialogWindowProvider` window flags); `SettingsBottomSheet` is commonMain because its production surface uses only cross-platform Compose APIs, the `GlobalBlockingLoaderHost` effect is androidMain for the same dialog-window reason, `features.onboarding` is androidMain because its scrim cutout composites through the native canvas layer (`saveLayer` / `BlendMode.Clear`), `features.notifications` is androidMain because it is pure Android platform work (`NotificationCompat`, channels, vibrator), `features.auth` is androidMain because it builds on Android Credential Manager and Google ID, and `features.qr` is androidMain because its full-screen presentation builds on the androidMain modal foundation (`ModalDefaults.FullScreenDialogProperties`) and Android's `LocalConfiguration`; the extraction batch's consumers are Android-only. `GlobalToastHost` collects its state with `collectAsStateWithLifecycle`; the `lifecycle-runtime-compose` artifact is an implementation-scoped dependency, never part of the public API. Source `@Preview` functions were dropped (no preview-tooling dependency in simt-ui). The permissions kit's animated header background is a caller slot: the library resolves the accent color and renders a flat tinted wash by default; applications with an ambient background can use the shared `components.backgrounds.AnimatedDialogBackground` or `gateHeaderBackground` Cosmos gate renderer.

- `SettingsBottomSheet` is now consumed by simt-app's game, GNSS and track settings surfaces; the duplicate app implementation and unused `FeatureSelector` were removed. `CurrentLocationCard`, `SnapTargetLocationCard` and `TravelTag` remain app-owned because they encode target-domain behavior.

- `app.simt.ui.features.onboarding`: the onboarding spotlight as a self-contained feature — `OnboardingOverlay` takes the highlighted region, copy and callbacks; the `enabled` flag replaces the app's settings-local gate so no host types leak into the library.
- `app.simt.ui.features.notifications`: the notifications kit as a self-contained feature — applications keep the DI binding (`SystemNotificationService` is a plain-constructor singleton) and the channel/icon constants; the library ships the contract, the platform implementation and the action factories.
- `app.simt.ui.features.auth`: the Google sign-in feature as a self-contained package — `rememberGoogleSignInLauncher(webClientId, onIdToken, onError, onStart)` runs the full Credential Manager flow (saved-account request with web sign-in fallback, ID-token extraction) and reports ready-to-display error messages; the application supplies the `default_web_client_id` resolved from its own build-time resources.

## app-ui 0.1.0 — 2026-11-17

### Added

- Kotlin Multiplatform `app.simt:app-ui` artifacts for Android API 28+, iOS arm64, and iOS simulator arm64.
- Shared form, list, scroll-edge, tooltip, overlay-header, countdown, and fullscreen-inset primitives under `app.simt.ui`.
- Debug-only Android Studio preview samples covering every shared primitive and header tool.
- Licensed, byte-pinned Cosmos 2.3.0 specification snapshot with strict offline schema and integrity validation.
- ABI, documentation, source/history, publication, private-staging, and owner-gated release checks.

### Changed

- Aligned the producer with AGP 9.5.1 and Gradle 9.9.1 for sibling composite compatibility.
- Adopted the shared library on validated local simt-app and ECHO consumer branches while retaining host-owned behavior.

### Security

- Excluded application configuration, credentials, permissions, network clients, analytics, persistence, and private host data from the library boundary.
- Added bounded source/history and nested publication audits; tagged publication additionally requires confirmed redistribution rights, strict Cosmos validation, protected-environment approval, and PGP signing.

### Notes

- Maven Central publication and the GitHub Release completed on 2026-11-18. Later additions are tracked under `app-ui Unreleased` and are not part of the published `0.1.0` bytes.

## web-ui 0.1.2 — 2026-11-29

### Added

- Reusable landing header styles for fixed glass chrome, brand lockups, section navigation, native language selectors, responsive tool layouts and no-JavaScript locale links.
- Shared native locale-select navigation with an injectable location boundary and cleanup behavior.
- Package `README.md` with installation, quick-start wiring, the full runtime state contract, per-function API reference and stylesheet/degradation documentation; published with the npm package.

### Fixed

- Corrected the package name in `preview.manifest.js` usage examples from `@simt/web-ui` to the published `@simt-dev/web-ui`.

## web-ui 0.1.1 — 2026-11-27

### Added

- Reusable marquee and finale sections with full-width tracks, responsive layouts, motion-tier gating and native reduced-motion fallbacks.
- Reusable native FAQ accordions with sticky desktop headings, rounded disclosure cards, animated plus icons, `::details-content` height transitions, forced-colors support and no-JavaScript fallbacks.
- Live component previews and CSS contract tests for both section families.

### Notes

- Accordion animation runs only with full motion outside lite performance mode; native `<details>` disclosure remains available in every other context.

## web-ui 0.1.0 — 2026-11-27

### Added

- Published `@simt-dev/web-ui` to npm as dependency-free ESM and CSS for static sites.
- Reveal/stagger motion, ambient pausing, header/section observers, performance tiering, pointer spotlight/tilt, theme/motion controls, buttons and marquees.
- Optional prepaint bootstrap and a separate opt-in preference-storage module.
- Node-based behavior tests and package exports for runtime helpers, styles, bootstrap, storage and package metadata.

### Security

- Kept runtime code free of third-party package dependencies and made persistence an explicit opt-in boundary for privacy-only consumers.
- Published the package under Apache-2.0 with public repository metadata.
