plugins {
    base
    alias(libs.plugins.kotlin.multiplatform) apply false
    alias(libs.plugins.android.kmp.library) apply false
    alias(libs.plugins.compose.multiplatform) apply false
    alias(libs.plugins.compose.compiler) apply false
    alias(libs.plugins.spotless)
    alias(libs.plugins.dokka) apply false
}

allprojects {
    group = "app.simt"
    version = providers.gradleProperty("VERSION_NAME").get()
}

// Published together to Maven Central by the `app-ui-v*` tag; scripts/check_publication.py audits the same list.
val publishedLibraries = listOf("app-motion", "app-icons", "app-ui")

spotless {
    kotlin {
        target(*(publishedLibraries.map { "$it/src/**/*.kt" } + "examples/**/*.kt").toTypedArray())
        // Generated files are held to their generator, which `spotlessApply` must not fight.
        targetExclude("**/build/**", "**/generated/**")
        ktlint(libs.versions.ktlint.get())
        trimTrailingWhitespace()
        endWithNewline()
    }
    kotlinGradle {
        val modules = publishedLibraries + listOf("design-spec", "design-site", "gradle", "web-ui")
        target(*(modules.map { "$it/*.gradle.kts" } + listOf("*.gradle.kts", "examples/**/*.gradle.kts")).toTypedArray())
        targetExclude("**/build/**")
        ktlint(libs.versions.ktlint.get())
        trimTrailingWhitespace()
        endWithNewline()
    }
    format("config") {
        target(".gitignore", ".editorconfig", "gradle.properties", "gradle/*.toml")
        trimTrailingWhitespace()
        endWithNewline()
    }
}

val auditTests =
    tasks.register<Exec>("auditTests") {
        group = "verification"
        workingDir(rootDir)
        commandLine("python3", "-B", "-m", "unittest", "discover", "-s", "scripts", "-p", "test_*.py")
    }

val sourceAudit =
    tasks.register<Exec>("sourceAudit") {
        group = "verification"
        workingDir(rootDir)
        commandLine("python3", "-B", "scripts/check_publication.py", "source", "--root", rootDir.absolutePath)
    }

val publicationAudit =
    tasks.register<Exec>("publicationAudit") {
        group = "verification"
        dependsOn(publishedLibraries.map { ":$it:publishAllPublicationsToLocalValidationRepository" })
        workingDir(rootDir)
        commandLine(
            "python3",
            "-B",
            "scripts/check_publication.py",
            "publication",
            "--repo",
            layout.buildDirectory.dir("maven-repository").get().asFile.absolutePath,
            "--version",
            project.version.toString(),
        )
    }

tasks.register("checkSpacing") {
    group = "verification"
    description = "Fails on a padding or gap written as a number instead of a step of `SimtSpacing`."

    val root = project.rootDir

    doLast {
        val call = Regex("""(?<!\w)(padding|spacedBy|PaddingValues|Spacer)\(""")
        val named = Regex("""\b\w*([pP]adding|[sS]pacing)(: Dp)? = [1-9]\d*\.dp\b(?!\.toPx)""")
        val number = Regex("""(?<![\w.])(?!0\.dp)\d+(\.\d+)?\.dp\b""")

        fun arguments(
            text: String,
            from: Int,
        ): String {
            var depth = 1
            var at = from
            while (at < text.length && depth > 0) {
                if (text[at] == '(') {
                    depth++
                } else if (text[at] == ')') {
                    depth--
                }
                at++
            }
            return text.substring(from, at)
        }

        val violations =
            publishedLibraries
                .map { root.resolve("$it/src") }
                .asSequence()
                .flatMap { it.walkTopDown() }
                .filter { it.isFile && it.extension == "kt" }
                .map { it.relativeTo(root).invariantSeparatorsPath to it }
                .filter { (path, _) -> "/commonMain/" in path || "/androidMain/" in path || "/iosMain/" in path }
                .flatMap { (path, file) ->
                    val text = file.readText()
                    val inCalls =
                        call.findAll(text).filter { match ->
                            val arguments = arguments(text, match.range.last + 1)
                            // A spacer that is painted is a line, a dot or a drawing, and its number a size.
                            val isPainted = match.groupValues[1] == "Spacer" && ("background(" in arguments || "draw" in arguments)
                            number.containsMatchIn(arguments) && !isPainted
                        }
                    (inCalls + named.findAll(text)).map { match -> "$path:${text.substring(0, match.range.first).count { it == '\n' } + 1}" }
                }.toSortedSet()

        if (violations.isNotEmpty()) {
            error(
                buildString {
                    appendLine("Use a step of `SimtSpacing` (app.simt.ui.theme) for every padding and gap, not a number of its own.")
                    violations.forEach { appendLine(" - $it") }
                },
            )
        }
    }
}

tasks.register("checkIcons") {
    group = "verification"
    description = "Fails on an import of the Material icons: the libraries and the examples draw SIMT Icons."

    val root = project.rootDir

    doLast {
        val violations =
            (publishedLibraries.map { "$it/src" } + "examples")
                .asSequence()
                .flatMap { root.resolve(it).walkTopDown().onEnter { directory -> directory.name != "build" } }
                .filter { it.isFile && it.extension == "kt" }
                .filter { "androidx.compose.material.icons" in it.readText() }
                .map { it.relativeTo(root).invariantSeparatorsPath }
                .toSortedSet()

        if (violations.isNotEmpty()) {
            error("Use `SimtIcons` (app.simt.ui.icons), not the Material icons:\n" + violations.joinToString("\n") { " - $it" })
        }
    }
}

tasks.named("assemble") {
    dependsOn(":design-site:assemble")
}

tasks.named("check") {
    dependsOn(publishedLibraries.map { ":$it:check" })
    dependsOn(":design-spec:check", ":design-site:check", ":web-ui:check", "checkSpacing", "checkIcons", auditTests, sourceAudit)
}

tasks.named("clean") {
    dependsOn(":design-site:clean")
}

tasks.register("localQuality") {
    group = "verification"
    dependsOn("check", "spotlessCheck", publicationAudit)
}

val publicationRepository = layout.buildDirectory.dir("maven-repository").get().asFile.absolutePath
val publicationVersion = project.version.toString()
val releaseLibrary = "app-ui"

tasks.register<Exec>("stageIntegration") {
    group = "verification"
    dependsOn("localQuality")
    workingDir(rootDir)
    commandLine(
        "python3",
        "-B",
        "scripts/check_publication.py",
        "stage-integration",
        "--root",
        rootDir.absolutePath,
        "--repo",
        publicationRepository,
        "--version",
        publicationVersion,
        "--output",
        layout.buildDirectory.file("simt-ui-$publicationVersion-private-integration.zip").get().asFile.absolutePath,
    )
}

listOf("releaseCheck" to "release", "stageRelease" to "stage").forEach { (taskName, mode) ->
    tasks.register<Exec>(taskName) {
        group = "verification"
        dependsOn(if (mode == "stage") "releaseCheck" else "localQuality")
        workingDir(rootDir)
        doFirst {
            val arguments =
                mutableListOf(
                    "python3",
                    "-B",
                    "scripts/check_publication.py",
                    mode,
                    "--root",
                    rootDir.absolutePath,
                    "--repo",
                    publicationRepository,
                    "--version",
                    publicationVersion,
                    "--library",
                    releaseLibrary,
                )
            if (mode == "stage") {
                arguments.addAll(listOf("--output", layout.buildDirectory.file("simt-ui-$publicationVersion-unsigned.zip").get().asFile.absolutePath))
            }
            commandLine(arguments)
        }
    }
}
