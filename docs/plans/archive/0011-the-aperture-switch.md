# Plan 0011 — The aperture switch

Status: **closed** — 5 row(s): 5 Complete · 2026-12-31

## 1. Scope

- **Goal.** One switch with a camera shutter for a thumb replaces the Material switch in the SIMT Space phone app and in SIMT UI, on the web too, and SIMT Design specifies it.
- **Surface.** `design-spec`, `design-site`, `web-ui`, `app-motion` and `app-ui` here, and the features of simt-app that draw a switch. `APP/` stands for the simt-app checkout.
- **Out of scope.** The watch, which keeps the platform's `SwitchButton`. The switches that SIMT Echo and SIMT Social draw themselves. `DoubleLabelSwitch`, a choice between two names. Any release, push or deployment.

## 2. Decision basis

The switch is 52 x 32 dp, as the Material one, so no layout moves. All geometry below is in dp in that box; right-to-left mirrors the travel.

- **Track.** A capsule with a 1.5 dp line inside its edge. Off: `surfaceContainerHighest` with the line in `outline`. On: `primary`, line included.
- **Thumb.** A disc of radius 12 whose centre goes from x = 16 to x = 36. Six seams, 1 dp wide, leave a regular hexagon in its middle; each seam follows one side of the hexagon on from its corner to the rim.
- **Opening.** With `open` from 0 to 1, the hexagon's corner radius is 1.2 + 6.6 x open and the hexagon is turned by 90 degrees - 100 degrees x (1 - open), so it rests with a corner up. `open` may pass 1 by the spring's overshoot, at most to 1.2.
- **Light.** A disc in `primary` behind the thumb, centred on it, grows with `open` (held to 0..1) to radius 44 and fills the track.
- **Colours of the thumb.** Off: blades in `outline`, seams and hexagon in the track's colour. On: blades in `onPrimary`, seams in `primary`, hexagon in SIMT gold `#FFC766` in a dark theme and in `primary` in a light one. Red mode has no white and no gold: blades in `background`, hexagon in `primary`, and `primary` in place of `outline`, which is under 3:1 there. Disabled is the whole switch at 38%.
- **Red mode on the web** keeps the roles of the other web themes, `--boundary` off and `--on-action` on, with the hexagon in `--ember`: `--ember` is darker there than `primary` is in Compose, and blades drawn as above would stay under 3:1.
- **Shape tells the state** without colour: the thumb's side, and a closed or an open shutter.
- **Springs.** Travel and closing take the published `smooth`. Opening takes one new published spring, `aperture`: response 0.5, damping ratio 0.7, stiffness 157.91. It stands in for the context duration and settles inside twice that.
- **Motif.** `apertureOpen` replaces `thumbGlide` on the switch. Reduced: nothing travels or turns, the new state resolves in opacity in 150 ms. Static, or motion off: the new state at once.
- **No haptic.** Most switches sit in a row that takes the tap, so a tick from the switch alone would be felt on some rows and not on others.
- **The spec changes in edition 2.5.0**, as its other additions since 11 December did.

## 3. Waves

| Wave | Slices |
| --- | --- |
| **0: the design and the component** | AS01, AS02 |
| **1: where it is used** | AS03, AS04 |
| **2: exit** | AS05 |

- AS02 does not wait for AS01: the numbers both need are in section 2.
- AS03 follows AS01, whose build writes the spring's CSS variable. AS04 follows AS02, because the app compiles the simt-ui folder beside it.
- AS02 and AS03 both add to `CHANGELOG.md`, so AS03 waits for AS02 as well.

## 4. Tracker

| ID | Slice | Lane | Tier | Files | Depends on | State | SHA / evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| AS01 | SIMT Design publishes the aperture switch | spec | M | `design-spec/`, `design-site/styles/tokens.less`, `design-site/scripts/living.test.js`, `design-site/src/site/product.js`, `design-site/src/site/living.js`, `web-ui/src/tokens.css` | — | Complete | 5a394dbce8b0a1b96ad2c34bf9fbef5ac02ba573 |
| AS02 | `SimtSwitch` in app-ui, and the settings row uses it | compose | L | `app-motion/`, `app-ui/src/commonMain/kotlin/app/simt/ui/components/controls/SimtSwitch.kt`, `app-ui/src/commonMain/kotlin/app/simt/ui/components/forms/SettingLine.kt`, `app-ui/src/androidHostTest/kotlin/app/simt/ui/components/controls/SimtSwitchTest.kt`, `app-ui/api/`, `app-ui/Module.md`, `app-ui/previews/`, `app-ui/preview.manifest.js`, `examples/android-consumer/src/debug/kotlin/app/simt/ui/preview/SharedUiPreviews.kt`, `CHANGELOG.md` | — | Complete | 1158439f68a2cfd4b4d5932b593a010a5ff0e336 |
| AS03 | The web switch and the design site show the aperture | web | M | `web-ui/src/components/`, `web-ui/src/tokens.css`, `web-ui/preview.manifest.js`, `web-ui/README.md`, `web-ui/test/`, `design-site/src/design/`, `design-site/styles/type.less`, `design-site/scripts/gallery.test.js`, `CHANGELOG.md` | AS01, AS02 | Complete | 1e65cd665ea02c1cb4424b2a9113180c4f3470a6 |
| AS04 | The phone app uses `SimtSwitch` everywhere | simt-app | S | `APP/feature/target/src/main/java/app/simt/feature/target/images/share/PhotoShareDialog.kt`, `APP/feature/automate/src/main/java/app/simt/feature/automate/ui/ConditionFields.kt`, `APP/feature/automate/src/main/java/app/simt/feature/automate/ui/ActivityTriggerFields.kt`, `APP/feature/automate/src/main/java/app/simt/feature/automate/ui/AskForPhotoField.kt`, `APP/feature/automate/src/main/java/app/simt/feature/automate/ui/card/AutomationCard.kt`, `APP/feature/menu/src/main/java/app/simt/feature/menu/settings/SettingsDrawer.kt`, `APP/feature/data/src/main/java/app/simt/feature/data/DataScreen.kt`, `APP/feature/billing/src/main/java/app/simt/feature/billing/BillingScreen.kt`, `APP/docs/design/android-guide.md` | AS02 | Complete | de3b1aa13 · simt-app |
| AS05 | The finished switch checked on an emulator and on the site | exit | S | `docs/plans/archive/0011-the-aperture-switch.md` | AS01, AS02, AS03, AS04 | Complete | 7e7cb70c · emulator: dark, light, red, Arabic, motion; gallery served locally |

### AS01 — SIMT Design publishes the aperture switch

**Accept.**

- `springs` has `aperture`, and every text, test and generated file that counts or lists the springs agrees.
- `motion.js` has `apertureOpen` with its three tiers, properties, platforms and resting state, and `switchControl` names it in its motion and its craft. `thumbGlide` no longer speaks of a switch.
- The component entry or rule text describes the switch of section 2: closed and open shutter, light that fills the track, state told by shape. C27 (light is never the only sign of a state) still holds and is not weakened.
- The 2.5.0 release notes say what was added. Editions 2.3.0 and 2.4.0 do not change.

**Files.** `design-spec/`, `design-site/styles/tokens.less`, `design-site/scripts/living.test.js`, `design-site/src/site/product.js`, `design-site/src/site/living.js`, `web-ui/src/tokens.css`.

**Verify.** `cd design-spec && npm run check`, `cd design-site && npm run build && npm run check`, `cd web-ui && npm run check`.

### AS02 — `SimtSwitch` in app-ui, and the settings row uses it

**Accept.**

- `SimtSwitch(checked, onCheckedChange, modifier, enabled)` is public in `components.controls`. A null `onCheckedChange` makes it a picture for a row that takes the tap, without a role or a 48 dp minimum, as with Material.
- With a callback it has the switch role, its state, a 48 dp target and a visible focus and press.
- It looks as section 2 says in the dark, the light and the red theme and right to left. Animation values are read while drawing only. A switch at rest asks for no frames, and a tap in mid-flight turns it round from where it is.
- Tests cover the semantics, the disabled state, the null callback, the three tiers, right to left, and 3:1 between blades and track, off and on, in the three schemes.
- `SettingLine` draws it. `SimtSprings.aperture` is held to the published fixture. API files, Module.md, a preview and the changelog are up to date.

**Files.** `app-motion/`, `app-ui/src/commonMain/kotlin/app/simt/ui/components/controls/SimtSwitch.kt`, `app-ui/src/commonMain/kotlin/app/simt/ui/components/forms/SettingLine.kt`, `app-ui/src/androidHostTest/kotlin/app/simt/ui/components/controls/SimtSwitchTest.kt`, `app-ui/api/`, `app-ui/Module.md`, `app-ui/previews/`, `app-ui/preview.manifest.js`, `examples/android-consumer/src/debug/kotlin/app/simt/ui/preview/SharedUiPreviews.kt`, `CHANGELOG.md`.

**Verify.** `./gradlew spotlessCheck :app-motion:check :app-ui:check`.

### AS03 — The web switch and the design site show the aperture

**Accept.**

- `.simt-switch` draws the shutter of section 2 with a native checkbox and no script. It animates only transform and opacity, on `--spring-smooth` and `--spring-aperture`.
- Hover, press, focus, disabled, right to left, forced colours, Daylight and astronomy red all work, and reduced motion resolves in opacity.
- The gallery and the preview show it in every state. README and changelog give the new markup, which existing users have to adopt.

**Files.** `web-ui/src/components/`, `web-ui/src/tokens.css`, `web-ui/preview.manifest.js`, `web-ui/README.md`, `web-ui/test/`, `design-site/src/design/`, `design-site/styles/type.less`, `design-site/scripts/gallery.test.js`, `CHANGELOG.md`.

**Verify.** `cd web-ui && npm run check`, `cd design-site && npm run build && npm run check`.

### AS04 — The phone app uses `SimtSwitch` everywhere

**Accept.**

- No Kotlin file of the phone app uses `androidx.compose.material3.Switch`. The watch does not change.
- Every switch keeps its behaviour, its test tag, its description and its row.
- The Android guide names `SimtSwitch` as the one switch.

**Files.** `APP/feature/target/src/main/java/app/simt/feature/target/images/share/PhotoShareDialog.kt`, `APP/feature/automate/src/main/java/app/simt/feature/automate/ui/ConditionFields.kt`, `APP/feature/automate/src/main/java/app/simt/feature/automate/ui/ActivityTriggerFields.kt`, `APP/feature/automate/src/main/java/app/simt/feature/automate/ui/AskForPhotoField.kt`, `APP/feature/automate/src/main/java/app/simt/feature/automate/ui/card/AutomationCard.kt`, `APP/feature/menu/src/main/java/app/simt/feature/menu/settings/SettingsDrawer.kt`, `APP/feature/data/src/main/java/app/simt/feature/data/DataScreen.kt`, `APP/feature/billing/src/main/java/app/simt/feature/billing/BillingScreen.kt`, `APP/docs/design/android-guide.md`.

**Verify.** `cd APP && ./gradlew spotlessCheck :feature:target:testDebugUnitTest :feature:automate:testDebugUnitTest :feature:menu:testDebugUnitTest :feature:data:testDebugUnitTest :feature:billing:testDebugUnitTest`, `cd APP && ./gradlew :app:assembleDebug`.

### AS05 — The finished switch checked on an emulator and on the site

**Accept.**

- The settings of the running app show the switch off, in motion and on, in the dark, the light and the red theme.
- The design site, run locally, shows the switch in the gallery.

**Files.** `docs/plans/archive/0011-the-aperture-switch.md`.

**Verify.** `simt plan lint`.
