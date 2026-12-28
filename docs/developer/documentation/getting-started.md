---
title: "Getting Started"
permalink: /docs/developer/documentation/getting-started/
---

This page describes where you change what in EvoAl core, how to work with IntelliJ, and how to log and debug a run.
The commands are in the file [DEVELOPMENT.md](https://github.com/EvoAlOSS/evoal-core/blob/develop/DEVELOPMENT.md) of the repository: it lists the [requirements](https://github.com/EvoAlOSS/evoal-core/blob/develop/DEVELOPMENT.md#requirements) and describes how to build and test each part, create a local release, and run the regressions and examples.
In the following, `$EVOAL_REPO` is the folder of your checkout.

## What to Change Where
* **Algorithms, other Java code and `.dl` files** are in the folders `src/evoal/core` and `src/evoal/plugins`. Most first changes are here. See [the commands for the core and the plugins](https://github.com/EvoAlOSS/evoal-core/blob/develop/DEVELOPMENT.md#3-change-srcevoalcore-or-srcevoalplugins).
* **The grammars, the checks and the editor support of the languages** are in the folder `src/languages-ts`. They are written in TypeScript with [Langium](https://langium.org/). See [the commands for the languages](https://github.com/EvoAlOSS/evoal-core/blob/develop/DEVELOPMENT.md#2-change-srclanguages-ts). The [README](https://github.com/EvoAlOSS/evoal-core/blob/develop/src/languages-ts/README.md) of the folder describes how to add a check.
* **The EMF models** are in the folder `src/evoal/models`. `de.evoal.languages` contains the models of the languages and `de.evoal.models` those of the runtime, e.g. of the optimisation and its memory. See [the commands for the models](https://github.com/EvoAlOSS/evoal-core/blob/develop/DEVELOPMENT.md#1-change-srcevoalmodels). Generate their Java code only with the command given there, as another version of the generator can write different code.

If you change the behaviour or the outputs of EvoAl, also run the regressions and examples. The pipeline of every merge request into `develop` runs all of them.
The [README of the regressions](https://github.com/EvoAlOSS/evoal-core/blob/develop/src/evoal/core/de.evoal.releng.regressions/README.md) describes their folders. A new regression needs an empty `expected` folder, which the runner fills when it updates the references.

## Working with IntelliJ
We are using IntelliJ to develop EvoAl since it offers good support for Maven-based projects, and they offer their full version (IntelliJ Ultimate) for university members for free.
Simply import the parent project from `$EVOAL_REPO/src/evoal`.

An IDE that runs the unit tests needs the environment variable `EVOAL_LANG_HOME`, as the tests read their DSL files with the command-line tool `evoal-lang`.
Set it in the test settings of the IDE to the absolute path of the folder `evoal-lang` that you create with the commands in DEVELOPMENT.md.

## Linking a Plugin into the Release
If you don't want to create a release every time you change a plugin, replace the folder `$EVOAL_REPO/evoal/plugins/<plugin-name>` of your local release by a symbolic link to `$EVOAL_REPO/src/evoal/plugins/.../target/<plugin-name>`.
Then it is only necessary to execute `mvn package` to update your plugin.
The script `ci/create-release.sh` deletes the folder `evoal`, so add the link again after you create a release.

The VS Code extension for EvoAl 2027.4.0 and later follows such links as a run does. If the plugin's project lies in a folder of the VS Code workspace, the editor reads the rebuilt plugin after `mvn package` on its own, otherwise after *Developer: Reload Window*.

## Logging and Debugging
You can pass the option `--logging <level>` to the launcher `evoal` (see [Running EvoAl](/docs/user/running-evoal/#the-launcher-evoal)), or set the environment variable `EVOAL_LOGGING` for the start scripts, to a logging level (`trace`, `debug`, `info`, `warn`, `error` or `off`, in any case) to turn on logging in EvoAl. The default is `error`, and an unknown level ends EvoAl with exit code 2.

If you want to debug your plugin, pass the option `--jdwp` to `evoal`, e.g. `evoal run search.ol --output output --jdwp`, or set the environment variable `EVOAL_DEBUG` for the start scripts. Java then waits for a debugger on port 1044 of your machine before EvoAl starts. `--jdwp=5005` waits on another port (see [Debugging with `--jdwp`](/docs/user/running-evoal/#debugging-with---jdwp)). You can attach IntelliJ by selecting "Attach to ...". Then you can simply debug the application. In VS Code, a run of EvoAl Workbench waits for the debugger on a free port, which its terminal names (see [Debugging a Run](/docs/user/installation/#debugging-a-run)).
