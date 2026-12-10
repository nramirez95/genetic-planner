plugins {
    kotlin("jvm")
    kotlin("plugin.spring")
    kotlin("plugin.jpa")

    id("org.springframework.boot")
}

group = "com.geneticplanner"
version = "0.1.0-SNAPSHOT"

java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(25)
    }
}

repositories {
    mavenCentral()
}

dependencies {
    // Spring Boot dependency versions
    implementation(platform("org.springframework.boot:spring-boot-dependencies:4.1.1"))

    // REST API
    implementation("org.springframework.boot:spring-boot-starter-web")

    // Kotlin support
    implementation("com.fasterxml.jackson.module:jackson-module-kotlin")
    implementation("org.jetbrains.kotlin:kotlin-reflect")

    // Persistence
    implementation("org.springframework.boot:spring-boot-starter-data-jpa")

    // Database migrations
    implementation("org.springframework.boot:spring-boot-flyway")
    implementation("org.flywaydb:flyway-database-postgresql")

    // PostgreSQL
    runtimeOnly("org.postgresql:postgresql")

    // Health / diagnostics
    implementation("org.springframework.boot:spring-boot-starter-actuator")

    implementation("org.springframework.boot:spring-boot-starter-validation")

    // Jenetics
    implementation("io.jenetics:jenetics:9.1.0")

    // Tests
    testImplementation("org.springframework.boot:spring-boot-starter-test")
    testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

kotlin {
    compilerOptions {
        freeCompilerArgs.add("-Xjsr305=strict")
    }
}

tasks.withType<Test> {
    useJUnitPlatform()
}

/*
 * Experimental evaluation.
 *
 * Intentionally excluded from the
 * standard automated regression test suite.
 */
tasks.register<JavaExec>("finalGeneticExperiment") {

    group = "verification"

    description =
        "Runs the Genetic Planner final experimental evaluation."

    dependsOn(tasks.named("testClasses"))

    classpath = sourceSets["test"].runtimeClasspath

    mainClass.set(
        "com.geneticplanner.experiment.FinalGeneticEngineExperiment"
    )

    javaLauncher.set(
        javaToolchains.launcherFor {
            languageVersion.set(
                JavaLanguageVersion.of(25)
            )
        }
    )

    workingDir = rootProject.projectDir

    args(
        providers.gradleProperty("experimentMode")
            .orElse("pilot").get(),

        providers.gradleProperty("experimentSeeds")
            .orElse("5").get(),

        "docs/experiments"
    )
}