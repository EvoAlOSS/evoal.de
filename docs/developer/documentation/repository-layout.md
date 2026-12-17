---
title: "Repository Layout"
permalink: /docs/developer/documentation/repository-layout/
---

The EvoAl repository contains different locations where stuff is stored.
This documentation gives a short introduction to the structure and stuff contained.

## ci
Scripts and files used during GitLab's CI run.
* `settings.xml`: Configuration file for Maven to download and upload artifacts from EvoAl's package registry.
* `create-release.sh`: Shell script for assembling a release in the folder `evoal`. This script requires that the code has been packaged (`mvn package`) and can be used for creating a local release for testing purposes. With `--with-language-server`, as in the release job of the CI, it also copies the bundled language server, the command-line tool `evoal-lang` and their SBOM into the release as `language-server/` and the licence and the SBOM of Node.js as `node/`, and fails if they are missing (run `npm run bundle` in `src/languages-ts` and `ci/download-node.sh node-downloads` first). A run reads its configuration through `evoal-lang`, so a release without the option runs no configuration. `--with-node` implies `--with-language-server` and also adds the executable of Node.js of the platform that the script runs on as `node/bin/node`, so that the release runs on this machine, as the regressions need.
* `create-and-upload-release.sh`: Creates the package of EvoAl for one platform from the assembled release, with the executable of Node.js of the platform in `node/bin/`, and uploads it to the package registry.
* `upload-evoal-lang.sh`: Builds `evoal-lang.zip` with the bundled language server and `evoal-lang` in `language-server/`, `LICENSE.md` and `evoal-develop.txt` (commit, version and pipeline). On `develop` the release job uploads it right after the Maven deploy to the package registry as `evoal-develop/develop/evoal-lang.zip`, where `evoal-benchmark-suites` takes the `evoal-lang` of the snapshot it tests. The suites depend on this path.
* `download-node.sh <folder> [<platform>...]`: Downloads the Node.js of the release packages from nodejs.org, checks the archives against `node/SHASUMS256.txt` and keeps the executable and the licence of each platform and an SBOM of Node.js for the credits. Without platforms it downloads all five, otherwise only the given ones, e.g. `macosx-arm64`.
* `node/`: `SHASUMS256.txt` pins the version of Node.js in the release packages with the checksums of the five archives, and its `README.md` describes how to update it before a release tag.
* `publish-github-release.sh`: Publishes the release of a tag on the GitHub mirror with the release notes and the five packages (releases before 2027.4.0 without `linux-arm64`). It also publishes an older release by hand (usage in its header).
* `push-lfs-to-github.sh`: Pushes the Git LFS objects to the GitHub mirror, which the push mirror does not carry. `push-lfs-to-github-test.sh` tests it with a stub `git`.
* `change-version-number.sh`: Writes the version of a release tag into the manifests and features of the languages.
* `auto-merge-branches.sh`: Merges `develop` into `release` through a merge request that GitLab merges when its pipeline succeeds (nightly schedule).
* `create-pages.py`: Python script for generating the update sites that are hosted with GitLab Pages.
* `create-sbom-reports.sh`: Turns the SBOMs of the shipped modules and the SBOM of the npm packages of the language server into reports for GitLab's dependency scanning.
* `export-test-models.sh`: Exports the models of the DSL files of the Java tests again with `evoal-lang` in Docker into the checked-in folders `src/test/resources/**/exported/`, which the unit tests read instead of running Node.js. `export-test-models.md` describes the folders and when to export them again.
* `regressions-in-docker.sh`: Builds EvoAl and runs the regressions in the build image of the CI, i.e., in the same environment as the pipeline.
* `clean-pipelines.py` and `clean-registry.py`: Delete old pipelines and old packages of deleted branches.

## .github
The issue forms of the [GitHub mirror](https://github.com/EvoAlOSS/evoal-core) (`ISSUE_TEMPLATE`): bug report, feature request and question. `CONTRIBUTING.md` tells external contributors how issues and pull requests are handled.

## src/languages
The languages folder contains all Maven projects related to EvoAl's DSLs. Since they are built using Tycho, they create proper Eclipse plugins and an Eclipse Update Site.

## src/languages-ts
The Langium packages of EvoAl's languages, an npm workspace with three packages. `models` (`@evoal/models`) holds the classes of the languages' metamodels, generated from the same `.ecore` files as the Java classes. `language` (`@evoal/language`) holds the grammars of the same languages as the Xtext grammars in `src/languages`, the linking of their names, the checks, the completion and the export of the models of a configuration as XMI. `language-node` (`@evoal/language-node`) holds the search path in folders and jars, the language server and the command-line tool `evoal-lang`, which checks a configuration with the files that it imports and exports their models. `npm run bundle` bundles the two as `out/language-server/main.cjs` and `out/language-server/evoal-lang.cjs` for the release, whose Node.js runs them (`bin/evoal-lang.sh` starts `evoal-lang`). A run of EvoAl reads its configuration through `evoal-lang` as well. The build needs Node 26. A grammar change is made in the Xtext grammar and in the Langium grammar in the same merge request. Each npm package that the language server or `evoal-lang` bundles needs one SPDX licence identifier for which EvoAl has a licence text, otherwise the bundle fails. So EvoAl chooses the licence of each package explicitly, as it does for the Java libraries. CI publishes the three packages to the npm registry of EvoAl's GitLab project, each change on `develop` as `<version>-dev.<n>` with the dist-tag `develop` and each release with its version as `latest`. The folder `scripts/` holds the publishing and the check of the packed packages. The `README.md` in the folder describes the build, the tests, the checks, the export, the language server, `evoal-lang` and the publishing.

## src/evoal
The EvoAl implementation. You will find the core implementation (`core`) and all default plugins (`plugins`) here; their modules are described in the [Architecture](/docs/developer/documentation/architecture/).

## src/docker
The Docker images. `evoal` is the runtime image of a release for amd64 and arm64 (EvoAl with its Node.js on a Java runtime). Its `build-arm64-image.sh` builds the arm64 image and combines it with the amd64 image into one image for both platforms. The CI builds with `maven-with-bash` (Maven, Java and the native libraries EvoAl needs) and `eclipse-mirror` (Maven with a mirror of the Eclipse update site, since dependency resolution for Tycho projects is slow otherwise). `alpine-with-jq` writes the release notes, runs the automatic merge and publishes the release on GitHub.

## src/xtext
Currently, Xtext does not fully support Java's module concept. The modules `org.eclipse.xtext` and `org.eclipse.xtext.util` contain classes of the same package, which the module system forbids. Therefore, EvoAl uses its own merged jar: `org.eclipse.xtext` with the classes of `org.eclipse.xtext.util` added. The scripts `merge.sh` and `upload.sh` build and upload it; the `README.md` in the folder describes the steps and the version scheme.
