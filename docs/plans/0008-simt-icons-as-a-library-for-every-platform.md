# Plan 0008 — SIMT Icons as a library for every platform

Status: **in progress**. Opened 2026-12-28 at the owner's direction: "update all apps echo and simt space/work/social to use that library cleanly in a generic way. make sure the library is usable everywhere and generic enough and performant."

## 1. Scope

- **Goal.** An app takes a SIMT icon the way it takes any other icon on its platform, pays only for the icons it uses, and never copies a path by hand. `app-ui` and `web-ui` draw their own icons from the set.
- **Surface.** A new Compose module `app-icons` (`app.simt:app-icons`), a new entry `@simt-dev/web-ui/icons`, and the release of `app-ui` 0.4.0 (with `app-motion` and `app-icons`) and `web-ui` 0.4.0.
- **Out of scope.** The apps themselves: Echo, Simt Space, Simt Social and Simt Work each have a plan in their own repository. Launcher icons, notification icons, brand marks and illustrations stay as they are.

## 2. Decision basis

### Owner decisions

- **Releases (2026-12-28).** Publish `app-ui` 0.4.0 with `app-motion` and `app-icons`, and `@simt-dev/web-ui` 0.4.0, once every check passes.
- **One list, a status dot only for unread, live or online, and original drawings only** (plan 0007) hold here too: no groups in the API, and a missing icon is drawn in `simt-icons`, never borrowed.

### Constraints

- **C25** names SIMT Icons as the one icon family, a 1.25 unit line, and 1.65 below 20 px.
- **One source.** `simt-icons` is the only place an icon is drawn. The Kotlin and web files are generated from it, committed, and a test fails when they drift, so a consumer needs no Node and no generator.
- **No new npm package.** npm's trusted publishing cannot make the first release of a new package, and `@simt-dev/web-ui` is already released that way and installed by every landing page. The icons are an entry of it, which a bundler loads only when it is imported.
- **`app-icons` depends on `compose-ui` alone,** like `app-motion` without Material, so a watch app can use it. `app-ui` exposes it as part of its API.

### The API

Compose, package `app.simt.ui.icons`:

- `SimtIcons.ArrowLeft: ImageVector` is the icon at rest. It fits every API that takes an `ImageVector`. `SimtIcons.Selected.Star` is the selected drawing: closed, with its tint.
- `SimtIcons.Status.Bell` and `SimtIcons.StatusSelected.Bell` leave room for the dot, and `Modifier.simtStatusDot(color)` draws it, because an icon has one tint and the dot has its own colour.
- `ImageVector.forIconSize(size: Dp)` gives a SIMT icon the heavier line below 20 dp and returns every other vector unchanged.
- An icon that points somewhere has `autoMirror`.
- On Android, `app.simt.ui.icons.R.drawable.simt_sun` is the icon at rest for the places that take only a resource: a tile, a complication, a widget, a notification, a shortcut. Resource shrinking removes the unused ones.
- Each vector is built when it is first read and then kept. No vector is built at class load, so an unused icon costs nothing at run time and R8 removes it.

Web, `@simt-dev/web-ui/icons`:

- `import { trash } from '@simt-dev/web-ui/icons'` is plain data, one export for each icon, that a bundler can drop. The same names in `@simt-dev/web-ui/icons/status` are the drawings with room for the dot, and carry the dot.
- `iconSvg(trash, options)` returns the markup, for static pages. `iconElement(document, trash, options)` returns the element, for pages without a framework.
- `<SimtIcon icon={trash} size={16} selected />` from `@simt-dev/web-ui/icons/react`. React is an optional peer dependency and no other entry loads it.
- `@simt-dev/web-ui/icons.css` mirrors the icons that point somewhere in a right-to-left page and colours the dot.
- Every entry has TypeScript declarations.

## 3. Waves

| Wave | Slices |
| --- | --- |
| **0: libraries** | LI01, LI02 |
| **1: first consumers** | LI03, LI04 |
| **2: missing icons** | LI06 |
| **3: release** | LI05 |
| **4: last icons** | LI07 |
| **5: an arrow to turn** | LI08 |
| **6: only what a page draws** | LI09 |
| **7: two gaps the apps found** | LI10, LI11 |

LI03 needs the module of LI01, LI04 the entry of LI02, and LI06 both generators. LI06 follows LI04 because both change the web generator's output and the gallery's glyphs. LI05 names the versions and documents what the others built. LI07 follows it because both change the numbers in the documentation; the release tags wait for LI07, LI08 and LI09, which follow each other because each changes the generated files.

## 4. Tracker

| ID | Slice | Lane | Tier | Files | Depends on | State | SHA / evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| LI01 | The Compose module `app-icons`, generated from `simt-icons` | compose | L | `app-icons/`, `settings.gradle.kts`, `build.gradle.kts`, `gradle/libs.versions.toml`, `scripts/`, `.github/workflows/publish.yml`, `simt.json` | — | Complete | 8e6e5454b223d4cf02eaff42237834b187cf73c7 |
| LI02 | The web entry `@simt-dev/web-ui/icons`, generated from `simt-icons` | web | L | `simt-icons/src/`, `simt-icons/tests/`, `web-ui/src/icons/`, `web-ui/scripts/`, `web-ui/test/icons.test.mjs`, `web-ui/package.json`, `design-site/` | — | Complete | e36883f87972398b692829604b3ead155765eb3b |
| LI03 | `app-ui` draws SIMT Icons and drops the Material icons | compose | L | `app-ui/`, `examples/`, `gradle/libs.versions.toml` | LI01 | Complete | 788bde10724f27d522d16cc0da9e91cb3d7c7454 |
| LI04 | `web-ui` and the design site draw their glyphs from SIMT Icons | web | M | `web-ui/src/select.mjs`, `web-ui/src/scroll-to-top.mjs`, `web-ui/src/components/`, `web-ui/test/`, `design-site/` | LI02 | Complete | fdaa39851b17535c814e88f33b653d211731dfd7 |
| LI05 | Version 0.4.0, the documentation and how to use the icons | release | M | `web-ui/src/icons/icon.mjs`, `web-ui/src/icons/icons.css`, `web-ui/test/icons.test.mjs`, `gradle.properties`, `web-ui/package.json`, `CHANGELOG.md`, `README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `app-icons/Module.md`, `app-ui/Module.md`, `web-ui/README.md`, `simt-icons/README.md`, `design-site/src/site/icons-page.js`, `design-site/scripts/icons-page.test.js`, `examples/` | LI03, LI04, LI06 | Complete | ee89fe3a30ed12592568dec3214197d08a15a39a |
| LI06 | The icons the apps still lack, and Android drawables | set | M | `simt-icons/names.json`, `simt-icons/src/drawings/`, `app-icons/`, `web-ui/src/icons/`, `web-ui/preview.manifest.js`, `design-site/src/design/gallery-live.js`, `scripts/` | LI01, LI02, LI04 | Complete | b75ae1dfe60131d2a831eeeeef497b3857ffca16 |
| LI07 | Partly cloudy and fog | weather | S | `simt-icons/names.json`, `simt-icons/src/drawings/`, `app-icons/`, `web-ui/src/icons/`, `CHANGELOG.md` | LI05, LI06 | Complete | 91c2f15d800fa806e76237e42a14a83f445ee828 |
| LI08 | An arrow that points up, for a bearing to turn | heading | S | `simt-icons/names.json`, `simt-icons/src/drawings/`, `app-icons/`, `web-ui/src/icons/`, `CHANGELOG.md` | LI07 | Complete | a8a1b7ed6bc0227663e0f4f7c47d78fdc59d6765 |
| LI09 | One web module per icon, and a line for icons sized by CSS | web | M | `web-ui/scripts/`, `web-ui/src/icons/`, `web-ui/test/icons.test.mjs`, `web-ui/package.json`, `web-ui/README.md`, `design-site/`, `CHANGELOG.md` | LI08 | Complete | 7972fccf63cdd13a65d679100243df020d70f706 |
| LI10 | An icon for what repeats | repeat | S | `simt-icons/names.json`, `simt-icons/src/drawings/`, `simt-icons/README.md`, `app-icons/`, `web-ui/src/icons/`, `web-ui/README.md`, `CHANGELOG.md` | LI09 | Complete | 79133363e6b436174de0921cfb75af178cc7022b |
| LI11 | A chosen option draws its selected icon | choice | S | `app-ui/src/`, `app-ui/api/` | LI03 | Complete | 29f7cd0bf216a5bfaa22e307c32c4bff5968ff7b |

### LI01 — The Compose module `app-icons`, generated from `simt-icons`

**Accept.** The Compose API of section 2 exists for all 283 icons, for Android, `iosArm64` and `iosSimulatorArm64`, and depends on `compose-ui` alone. `node app-icons/scripts/generate.js` writes the Kotlin files from `simt-icons`, `--check` fails on drift, and `:app-icons:check` runs it. Tests prove that a name in `simt-icons` is a property, that each vector has the paths, line, tint and mirror of its drawing, that a vector is the same instance when read twice, that loading the object builds none, and that `forIconSize` changes only the line and only of a SIMT icon. The publication audit, its tests and the release workflow treat `app-icons` as a third library released with `app-ui`.

**Files.** `app-icons/`, `settings.gradle.kts`, `build.gradle.kts`, `gradle/libs.versions.toml`, `scripts/`, `.github/workflows/publish.yml`, `simt.json`

**Verify.** `./gradlew :app-icons:check spotlessCheck auditTests sourceAudit`, `./gradlew publicationAudit`

### LI02 — The web entry `@simt-dev/web-ui/icons`, generated from `simt-icons`

**Accept.** The web API of section 2 exists for all 283 icons. `node web-ui/scripts/generate-icons.mjs` writes the data and its declarations from `simt-icons`, `--check` fails on drift, and `npm --prefix web-ui run check` runs it. A bundle that imports one icon and `iconSvg` holds that icon and no other, and stays under 3 KB minified; a bundle of `@simt-dev/web-ui` alone holds no icon. `iconSvg`, `iconElement` and `SimtIcon` draw the same shapes, the heavier line below 20 px, and are hidden from assistive technology unless they are given a title. `simt-icons` and the web entry share one drawing function. The design site publishes the sources of `web-ui` within its budget without the generated data.

**Files.** `simt-icons/src/`, `simt-icons/tests/`, `web-ui/src/icons/`, `web-ui/scripts/`, `web-ui/test/icons.test.mjs`, `web-ui/package.json`, `design-site/`

**Verify.** `npm --prefix web-ui run check`, `npm --prefix simt-icons run check`, `npm --prefix design-site run build`, `npm --prefix design-site run check`

### LI03 — `app-ui` draws SIMT Icons and drops the Material icons

**Accept.** No file of `app-ui` or `examples` imports `androidx.compose.material.icons`, and the dependency is gone from the build and the version catalog. `app-ui` exposes `app-icons` in its API. A control that is on shows the selected drawing (the favourite star). `SimtIcon(icon, contentDescription, modifier, size, tint)` is the Compose twin of the web's `SimtIcon`: it draws an icon at a size with the line that size needs, and every component of `app-ui` that sizes an icon uses it. The public API is otherwise unchanged, and the host captures are taken again.

**Files.** `app-ui/`, `examples/`, `gradle/libs.versions.toml`

**Verify.** `./gradlew :app-ui:check spotlessCheck checkSpacing`

### LI04 — `web-ui` and the design site draw their glyphs from SIMT Icons

**Accept.** The select, the scroll-to-top button, the overlays and the readings of `web-ui`, and the glyphs of the design site, are icons of the set, with no path written by hand where an icon exists. Marks that are not icons (the bearing dial, the logo) stay.

**Files.** `web-ui/src/select.mjs`, `web-ui/src/scroll-to-top.mjs`, `web-ui/src/components/`, `web-ui/test/`, `design-site/`

**Verify.** `npm --prefix web-ui run check`, `npm --prefix design-site run build`, `npm --prefix design-site run check`

### LI05 — Version 0.4.0, the documentation and how to use the icons

**Accept.** `app-ui` and `web-ui` are 0.4.0, each with a dated changelog section. `iconSvg`, `iconElement` and `SimtIcon` given no icon, as a misspelt name gives, fail with a message that says so. Arrows mirror by the nearest `dir` attribute, because older browsers lack `:dir()` and CSS minifiers rewrite it into a list of languages. The READMEs, `Module.md` files and the Icons page say how to take an icon in Compose, React, a static page and a page without a framework, and how to add one. The examples build against 0.4.0.

**Files.** `web-ui/src/icons/icon.mjs`, `web-ui/src/icons/icons.css`, `web-ui/test/icons.test.mjs`, `gradle.properties`, `web-ui/package.json`, `CHANGELOG.md`, `README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `app-icons/Module.md`, `app-ui/Module.md`, `web-ui/README.md`, `simt-icons/README.md`, `design-site/src/site/icons-page.js`, `design-site/scripts/icons-page.test.js`, `examples/`

**Verify.** `./gradlew localQuality`

### LI06 — The icons the apps still lack, and Android drawables

**Accept.** Every icon that Echo, Space, Social, Work and the libraries' own controls use has a name in the set, the drag handle of a reorderable row included. The new icons follow the drawing rules of plan 0007 and stay under its limit of 0.85 against Lucide and Material. `app-icons` carries one Android drawable for each icon, generated and held to its source like the Kotlin files, and an app that shrinks its resources ships only the ones it uses.

**Files.** `simt-icons/names.json`, `simt-icons/src/drawings/`, `app-icons/`, `web-ui/src/icons/`, `web-ui/preview.manifest.js`, `design-site/src/design/gallery-live.js`, `scripts/`

**Verify.** `npm --prefix simt-icons run check`, `npm --prefix web-ui run check`, `./gradlew :app-icons:check publicationAudit`

### LI07 — Partly cloudy and fog

**Accept.** The set has `cloud-sun` and `fog`, because Space's weather needs a partly cloudy sky and fog to differ from an overcast one by their drawing and not only by colour. Both follow the drawing rules of plan 0007 and stay under its limit of 0.85 against Lucide and Material, and read at 16 dp. The libraries and the numbers in the documentation follow.

**Files.** `simt-icons/names.json`, `simt-icons/src/drawings/`, `app-icons/`, `web-ui/src/icons/`, `CHANGELOG.md`

**Verify.** `npm --prefix simt-icons run check`, `npm --prefix web-ui run check`, `npm --prefix design-site run check`, `./gradlew :app-icons:check`

### LI08 — An arrow that points up, for a bearing to turn

**Accept.** The set has `heading`, the blade of `navigation` pointing straight up, because a compass, a radar and a guidance bar turn their arrow by a bearing and `navigation` points to the upper right. It turns about the middle of the grid without wobbling: its tip is on the vertical centre line. The documentation says which of the two to turn. The drawing follows the rules of plan 0007, and the libraries and the numbers in the documentation follow.

**Files.** `simt-icons/names.json`, `simt-icons/src/drawings/`, `app-icons/`, `web-ui/src/icons/`, `CHANGELOG.md`

**Verify.** `npm --prefix simt-icons run check`, `npm --prefix web-ui run check`, `npm --prefix design-site run check`, `./gradlew :app-icons:check`

### LI09 — One web module per icon, and a line for icons sized by CSS

A bundler that splits an app by route puts a whole module in one chunk. With every drawing in one module, the first page of Simt Social loaded all 178 icons the site uses (+7.5 kB gzip on sign-in); with one module per icon it was +0.1 kB.

**Accept.** Each drawing of `@simt-dev/web-ui/icons` and `@simt-dev/web-ui/icons/status` is its own module, and the two entries only name them: imports, types and exports stay as they are. A test bundles two routes that use different icons and finds each icon only in its own route. An icon drawn without a `size` is sized by a stylesheet, which chooses its line with one inherited custom property, `--simt-icon-stroke`; an icon with a `size` keeps the line of that size. The package's generated folders are replaced as a whole, so a removed icon leaves no file.

**Files.** `web-ui/scripts/`, `web-ui/src/icons/`, `web-ui/test/icons.test.mjs`, `web-ui/package.json`, `web-ui/README.md`, `design-site/`, `CHANGELOG.md`

**Verify.** `npm --prefix web-ui run check`, `npm --prefix simt-icons run check`, `npm --prefix design-site run build`, `npm --prefix design-site run check`, `./gradlew :app-icons:check checkIcons spotlessCheck`

### LI10 — An icon for what repeats

Space's satellite screen has a switch that keeps updating beside a button that refreshes once. Both had `refresh`, and nothing in the set says "this repeats", which schedules, recurring activities and playback need too.

**Accept.** The set has `repeat`: one line that runs round and comes back to where it started, told from `refresh`, `replay`, `rotate`, `swap` and `loader` at 16 dp. It follows the drawing rules of plan 0007 and stays under its limit of 0.85 against Lucide and Material. The aliases are the names other sets use for it. The changelog has the new count and the choice of LI11, and the libraries and the numbers in the documentation follow.

**Files.** `simt-icons/names.json`, `simt-icons/src/drawings/`, `simt-icons/README.md`, `app-icons/`, `web-ui/src/icons/`, `web-ui/README.md`, `CHANGELOG.md`

**Verify.** `npm --prefix simt-icons run check`, `npm --prefix web-ui run check`, `npm --prefix design-site run build`, `npm --prefix design-site run check`, `./gradlew :app-icons:check checkIcons spotlessCheck auditTests`

### LI11 — A chosen option draws its selected icon

`TopOverlayToolToggle`, the navigation bar and the cards show the selected drawing of what is on. The options of `AppSingleChoice` and `AppMultiChoice` have one icon only, so a chosen one keeps its resting drawing.

**Accept.** `AppMultiChoiceOption`, and so `AppSingleChoiceOption`, takes an optional `selectedIcon`, drawn while the option is chosen in both icon displays. Without it the option draws `icon`, as before, and existing source calls compile unchanged. LI10 writes the changelog line, because both slices would change the same file.

**Files.** `app-ui/src/`, `app-ui/api/`

**Verify.** `./gradlew :app-ui:check spotlessCheck`
