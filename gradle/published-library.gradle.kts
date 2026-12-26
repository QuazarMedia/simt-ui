// What every library on Maven Central shares. The project sets `description` and `extra["pomName"]`,
// and applies `maven-publish`, `signing` and Dokka, before it applies this script.
import java.time.LocalDateTime
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

val pomName = extra["pomName"] as String
val pomDescription = requireNotNull(description)

tasks.withType<Test>().configureEach {
    jvmArgs("--add-exports=java.base/jdk.internal.access=ALL-UNNAMED")
}

// KGP registers this diagnostic (partially resolved dependency report, KT-69790)
// with no declared outputs, so it re-runs on every build and serializes
// configuration resolution (MP-7915). Its type is internal and unreachable via
// withType, so configure it by name; matching() keeps this inert if KGP ever
// renames or removes the task.
tasks.matching { it.name == "kmpPartiallyResolvedDependenciesChecker" }.configureEach {
    enabled = false
}

val legalNoticeEntries = listOf("LICENSE", "LICENSE-DOCS", "NOTICE", "app-ui/source-provenance.json").sorted()

configure<PublishingExtension> {
    repositories {
        maven {
            name = "LocalValidation"
            url = rootProject.layout.buildDirectory.dir("maven-repository").get().asFile.toURI()
        }
    }
    publications.withType<MavenPublication>().configureEach {
        // The signing plugin writes each .asc beside the file it signs, so a
        // shared javadoc jar or legal-notices archive makes every publication's
        // Sign task claim the same output paths.
        val artifactsDirectory = layout.buildDirectory.dir("publication-artifacts/$name")
        val apiDocumentationJar =
            tasks.register<Jar>("${name}ApiDocumentationJar") {
                dependsOn("dokkaGeneratePublicationHtml")
                from(layout.buildDirectory.dir("dokka/html"))
                archiveClassifier.set("javadoc")
                destinationDirectory.set(artifactsDirectory)
                isPreserveFileTimestamps = false
                isReproducibleFileOrder = true
            }
        val legalNoticesArchive = artifactsDirectory.map { it.file("legal-notices.zip") }
        val legalNoticesZip =
            tasks.register("${name}LegalNoticesZip") {
                inputs.files(legalNoticeEntries.map { rootProject.file(it) })
                    .withPathSensitivity(PathSensitivity.RELATIVE)
                outputs.file(legalNoticesArchive)
                doLast {
                    val output = legalNoticesArchive.get().asFile
                    output.parentFile.mkdirs()
                    ZipOutputStream(output.outputStream()).use { archive ->
                        legalNoticeEntries.forEach { relative ->
                            val entry = ZipEntry(relative)
                            entry.setTimeLocal(LocalDateTime.of(1980, 1, 1, 0, 0))
                            archive.putNextEntry(entry)
                            rootProject.file(relative).inputStream().use { it.copyTo(archive) }
                            archive.closeEntry()
                        }
                    }
                }
            }

        artifact(apiDocumentationJar)
        artifact(legalNoticesArchive) {
            builtBy(legalNoticesZip)
            classifier = "legal-notices"
            extension = "zip"
        }
        pom {
            name = pomName
            description = pomDescription
            url = "https://github.com/QuazarMedia/simt-ui"
            licenses {
                license {
                    name = "Apache License, Version 2.0"
                    url = "https://www.apache.org/licenses/LICENSE-2.0.txt"
                    distribution = "repo"
                }
            }
            developers {
                developer {
                    id = "saidelimam"
                    name = "Said Elimam"
                    email = "contact@simt.app"
                }
            }
            scm {
                connection = "scm:git:git://github.com/QuazarMedia/simt-ui.git"
                developerConnection = "scm:git:ssh://github.com:QuazarMedia/simt-ui.git"
                url = "https://github.com/QuazarMedia/simt-ui/tree/main"
            }
        }
    }
}

configure<SigningExtension> {
    val signingKey = providers.gradleProperty("signingKey").orNull
    val signingPassword = providers.gradleProperty("signingPassword").orNull
    if (signingKey != null && signingPassword != null) {
        useInMemoryPgpKeys(signingKey, signingPassword)
        sign(the<PublishingExtension>().publications)
    }
}
