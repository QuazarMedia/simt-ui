import org.jetbrains.kotlin.gradle.dsl.JvmTarget
import org.jetbrains.kotlin.gradle.dsl.abi.ExperimentalAbiValidation

plugins {
    alias(libs.plugins.kotlin.multiplatform)
    alias(libs.plugins.android.kmp.library)
    alias(libs.plugins.compose.multiplatform)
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
        namespace = "app.simt.ui"
        compileSdk = libs.versions.compileSdk.get().toInt()
        minSdk = libs.versions.minSdk.get().toInt()
        androidResources { enable = true }
        withHostTest { isIncludeAndroidResources = true }
        withDeviceTest {
            instrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
            execution = "HOST"
        }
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
            api(project(":app-motion"))
            api(libs.compose.runtime)
            api(libs.compose.foundation)
            api(libs.compose.ui)
            api(libs.compose.material3)
            implementation(libs.compose.animation)
            implementation(libs.compose.material.icons.extended)
            implementation(libs.compose.resources)
            implementation(libs.kotlinx.coroutines.core)
        }
        commonTest.dependencies {
            implementation(kotlin("test"))
            implementation(libs.kotlinx.coroutines.test)
        }
        named("androidHostTest") {
            dependencies {
                implementation(libs.junit)
                implementation(libs.robolectric)
                implementation(libs.compose.ui.test.junit4)
                implementation(libs.androidx.test.espresso.core)
                implementation(libs.androidx.compose.ui.test.manifest)
                implementation(libs.androidx.activity.compose)
                implementation(libs.kotlinx.coroutines.test)
            }
        }
        named("androidDeviceTest") {
            dependencies {
                implementation(libs.androidx.test.runner)
                implementation(libs.compose.ui.test.junit4)
                implementation(libs.androidx.test.espresso.core)
                implementation(libs.androidx.compose.ui.test.manifest)
                implementation(libs.androidx.activity.compose)
            }
        }
        named("androidMain") {
            dependencies {
                implementation(libs.androidx.activity.compose)
                // NotificationCompat, ContextCompat and the annotation types used by the
                // notifications kit; part of the public API (NotificationCompat.Action in
                // NotificationSpec / NotificationActionBuilder), hence api scope.
                api(libs.androidx.core.ktx)
                // Play in-app updates backing PlayCoreUpdateChecker; kept out of
                // the public API surface so consumers never see play-core types.
                implementation(libs.play.app.update.ktx)
                implementation(libs.kotlinx.coroutines.play.services)
                // collectAsStateWithLifecycle for the global toast host; internal to the
                // host composable, never part of the public API.
                implementation(libs.androidx.lifecycle.runtime.compose)
                // Credential Manager + Google ID backing the sign-in feature; kept out of
                // the public ABI surface - the launcher exposes only String callbacks.
                implementation(libs.androidx.credentials)
                implementation(libs.androidx.credentials.play.services.auth)
                implementation(libs.googleid)
                // QR rendering backing features.qr; the painter API is Compose-only, so
                // the public surface stays free of qrose types.
                implementation(libs.qrose)
            }
        }
    }
}

compose.resources {
    packageOfResClass = "app.simt.ui.resources"
    publicResClass = false
}

dokka {
    dokkaSourceSets.configureEach {
        includes.from("Module.md")
    }
}

extra["pomName"] = "SIMT UI"
description = "Shared Android and iOS Compose UI primitives"
apply(from = rootProject.file("gradle/published-library.gradle.kts"))
