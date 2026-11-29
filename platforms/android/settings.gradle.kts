pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "tactile-android"
include(":tactile")

// The catalog app lives with the other apps at the repo root.
include(":catalog")
project(":catalog").projectDir = file("../../apps/android-catalog")
