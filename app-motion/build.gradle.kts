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
        namespace = "app.simt.ui.motion"
        compileSdk = libs.versions.compileSdk.get().toInt()
        minSdk = libs.versions.minSdk.get().toInt()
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
            api(libs.compose.runtime)
            api(libs.compose.ui)
            api(libs.compose.animation.core)
            implementation(libs.kotlinx.coroutines.core)
        }
        named("androidMain") {
            dependencies {
                implementation(libs.androidx.lifecycle.runtime.compose)
            }
        }
        named("androidHostTest") {
            dependencies {
                implementation(libs.junit)
                implementation(libs.robolectric)
                implementation(libs.compose.ui.test.junit4)
                implementation(libs.androidx.compose.ui.test.manifest)
                implementation(libs.kotlinx.coroutines.test)
            }
        }
    }
}

dokka {
    dokkaSourceSets.configureEach {
        includes.from("Module.md")
    }
}

extra["pomName"] = "SIMT UI Motion"
description = "Shared Android and iOS Compose springs, motion levels, angle following and haptics"
apply(from = rootProject.file("gradle/published-library.gradle.kts"))
