# Module app-motion

The SIMT Design motion and haptics of `app.simt.ui.effects`, for Android API 28+ and Kotlin consumers targeting `iosArm64` or `iosSimulatorArm64`. It needs no Material theme and brings none, so a watch app can use it. `app-ui` exposes it as part of its own API, so an app that depends on `app-ui` needs nothing more.

## Motion and tier

`SimtMotion` is the central Cosmos motion spec (FAST 150 ms / MEDIUM 300 ms, enter/exit/transform easings, `enterSpec`/`exitSpec`). `CosmosTier` (`FULL` / `REDUCED` / `STATIC`) with `LocalCosmosTier` (default `FULL`) lets shared UI degrade ambient animation on lower-performance devices; app roots should provide the tier from their device performance level.

`SimtMotion` also has SLOW (500 ms) and the standard curve with `standardSpec`. `SimtSprings` holds the seven published springs (`snap`, `smooth`, `lift`, `bouncy`, `gentle`, `crown`, `aperture`); a spring with overshoot never moves text or a value being read.

`rememberSystemCosmosTier()` (Android only) is the lowest tier that the system's signals allow, followed while the lifecycle is started: removed animations give `STATIC`, battery saver `REDUCED`, and heat (Android 10+) `REDUCED` when severe and `STATIC` from critical. It does not measure the device's speed: an app keeps the lower of this tier and its own.

## Policies

`LocalUiMotionEnabled` and `LocalUiHapticsEnabled` default true and are independent. Supply effective app accessibility/lifecycle/visibility policies through `CompositionLocalProvider`; nothing provides them from the system by itself.

## Haptics

`rememberSimtHaptics()` plays a `SimtHaptic` while `LocalUiHapticsEnabled` is true, at most once in 50 ms per haptic, and follows the system setting. A threshold that a sensor can cross back and forth still needs the caller's dead band or a longer pause.

## Angles and pulses

`rememberAngleFollower` follows an angle that arrives in samples, the short way round and on the display's clock. In a steady turn it is at most `maxLagMillis` (50) behind the samples, and at rest it asks for no frames. Read `degrees` in draw or `graphicsLayer`; show and speak `targetDegrees` or the sample itself. It goes to each sample at once with UI motion off or on the STATIC tier; on REDUCED a step of more than 30 degrees lands at once.

`rememberDetentScale(key)` pulses 1 to 1.06 to 1 over 150 ms when `key` changes to a new value that is not null. It stays 1 with UI motion off and on the REDUCED and STATIC tiers, where the caller shows the change with opacity.
