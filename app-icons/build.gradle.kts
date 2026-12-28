import org.jetbrains.kotlin.gradle.dsl.JvmTarget
import org.jetbrains.kotlin.gradle.dsl.abi.ExperimentalAbiValidation

plugins {
    alias(libs.plugins.kotlin.multiplatform)
    alias(libs.plugins.android.kmp.library)
    alias(libs.plugins.compose.compiler)
    alias(libs.plugins.dokka)
    `maven-publish`
    signing
}

@OptIn(ExperimentalAbiValidation::class)
kotlin {
    explicitApi()
    abiValidation {
        keepLocallyUnsupportedTargets.set(false)
    }
    jvmToolchain(21)
    android {
        namespace = "app.simt.ui.icons"
        compileSdk = libs.versions.compileSdk.get().toInt()
        minSdk = libs.versions.minSdk.get().toInt()
        androidResources {
            enable = true
            resourcePrefix = "simt_"
        }
        withHostTest { isIncludeAndroidResources = true }
        compilerOptions { jvmTarget = JvmTarget.JVM_11 }
    }
    iosArm64 {
        compilerOptions {
            freeCompilerArgs.add("-Xklib-relative-path-base=${rootDir.absolutePath}")
        }
    }
    iosSimulatorArm64 {
        compilerOptions {
            freeCompilerArgs.add("-Xklib-relative-path-base=${rootDir.absolutePath}")
        }
    }

    sourceSets {
        commonMain.dependencies {
            api(libs.compose.ui)
        }
        named("androidHostTest") {
            dependencies {
                implementation(libs.junit)
                implementation(libs.robolectric)
                implementation(libs.compose.ui.test.junit4)
                implementation(libs.androidx.compose.ui.test.manifest)
            }
        }
    }
}

val checkGeneratedIcons =
    tasks.register<Exec>("checkGeneratedIcons") {
        group = "verification"
        description = "Fail when the Kotlin icons or the drawables differ from simt-icons."
        workingDir(rootDir)
        commandLine("node", "app-icons/scripts/generate.js", "--check")
    }

val testIconGenerator =
    tasks.register<Exec>("testIconGenerator") {
        group = "verification"
        description = "Test the generator of the icons."
        workingDir(rootDir)
        commandLine("node", "--test", "app-icons/scripts/generate.test.js")
    }

tasks.named("check") {
    dependsOn(checkGeneratedIcons, testIconGenerator)
}

dokka {
    dokkaSourceSets.configureEach {
        includes.from("Module.md")
    }
}

extra["pomName"] = "SIMT UI Icons"
description = "The SIMT Icons family as Android and iOS Compose image vectors"
apply(from = rootProject.file("gradle/published-library.gradle.kts"))
