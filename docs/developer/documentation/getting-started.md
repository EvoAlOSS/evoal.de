---
title: "Getting Started"
permalink: /docs/developer/documentation/getting-started/
---

This document describes how the typical development lifecycle looks like for EvoAl core development.

## Prerequisites
EvoAl is built with Maven and needs a JDK 25.
Furthermore, you have to check out EvoAl to your computer. In the following, `$EVOAL_REPO` is the folder of your checkout.
For changes of the languages, you also need Docker or Node.js 26.

We are using IntelliJ to develop EvoAl since it offers good support for Maven-based projects, and they offer their full version (IntelliJ Ultimate) for university members for free.

### Setting Up evoal-lang for the Unit Tests
The unit tests read their DSL files with the command-line tool `evoal-lang`, as a run does.
They find it and its Node.js in the folder that the environment variable `EVOAL_LANG_HOME` names. Without the variable, every test that loads a DSL file fails.
The script `ci/setup-evoal-lang.sh` fills such a folder. It needs `curl` and `unzip` and installs nothing on your computer:

```bash
cd $EVOAL_REPO
export EVOAL_LANG_HOME=$(ci/setup-evoal-lang.sh evoal-lang)
```

The script downloads Node.js from nodejs.org and the `evoal-lang` of the branch `develop` from EvoAl's package registry. Git ignores the folder `evoal-lang`.
After a change of the languages, use `--build` to [build `evoal-lang` from your checkout](#testing-changed-languages).
An IDE that runs the tests needs the variable as well.

## Modifying Models and Languages
The languages consist of two parts:
* The grammars, the checks and the editor support are in the `src/languages-ts` folder. They are written in TypeScript with [Langium](https://langium.org/).
* The EMF models are in the `src/evoal/models` folder. `de.evoal.languages` contains the models of the languages and `de.evoal.models` those of the runtime, e.g. of the optimisation and its memory.

### Changing the Languages
The grammars are in `src/languages-ts/language/src/grammars`.
The [README](https://github.com/EvoAlOSS/evoal-core/blob/develop/src/languages-ts/README.md) of `src/languages-ts` describes the build, the tests and how to add a check.

### Changing the Models
The Maven build compiles the generated code of the models (`src-gen`) as it is committed. Do not change this code by hand.
After changing a metamodel (`.ecore`) or a generator model (`.genmodel`) in one of the `model` folders, regenerate the code of all models on the command line:

```bash
cd $EVOAL_REPO
mvn -f src/evoal/pom.xml -pl models/de.evoal.models.codegen -P regenerate process-classes
```

Commit the regenerated code together with the metamodel.
A test of the build generates the code again and fails if it differs from the committed code.
Therefore, do not generate the code with another tool, such as the EMF tools of Eclipse: another version of the generator can write different code.

The build of `src/languages-ts` generates its classes from the metamodels of the languages, so test the languages as well if you change one of them.

### Testing Changed Languages
After a change in `src/languages-ts` or of a metamodel of the languages, the unit tests and a local release need the new `evoal-lang`.
The following command builds it in Docker:

```bash
cd $EVOAL_REPO
export EVOAL_LANG_HOME=$(ci/setup-evoal-lang.sh --build evoal-lang)
```

## Changing EvoAl Execution Environment
You can find the source code of the EvoAl execution runtime in the `$EVOAL_REPO/src/evoal` folder in the repository.
There you will do all your local changes.
When testing your changes, you have to create a local release, which you can create automatically and can be found in `$EVOAL_REPO/evoal`.

### Setting up IntelliJ
Simply import the parent project from `$EVOAL_REPO/src/evoal`.

### Changing the Code
Simply use IntelliJ to change the code.

### Creating a Local Execution Environment
To create an execution environment that include your changes you first have to execute `mvn package` in the `$EVOAL_REPO/src/evoal` folder.
The build includes the models and runs the unit tests, so it needs [`EVOAL_LANG_HOME`](#setting-up-evoal-lang-for-the-unit-tests).
This step will create a plugin folder in the `target` folder of every Maven plugin.
Then, you execute the script `$EVOAL_REPO/ci/create-release.sh` in the root folder of your repository.
This script will create a local release in the folder `$EVOAL_REPO/evoal`.
A run reads its configuration with the command-line tool `evoal-lang` and the Node.js of the release, so a release that runs configurations needs both.
Build the tool with `ci/setup-evoal-lang.sh --build evoal-lang` in Docker or with a Node.js 26 of your own (`npm ci`, `npm run build` and `npm run bundle` in `$EVOAL_REPO/src/languages-ts`, see its `README.md`), download Node.js with `ci/download-node.sh node-downloads` and call `ci/create-release.sh --with-node` instead.
Without them, every run ends with exit code 1.

***Note:*** If you don't want to create a release every time you are doing a change, you
can simply add a symbolic link from `$EVOAL_REPO/src/evoal/plugins/.../target/<plugin-name>` to `$EVOAL_REPO/evoal/plugins/<plugin-name>`. Then it is only necessary to execute `mvn package` to update your plugin.
The VS Code extension for EvoAl 2027.4.0 and later follows such links as a run does. If the plugin's project lies in a folder of the VS Code workspace, the editor reads the rebuilt plugin after `mvn package` on its own, otherwise after *Developer: Reload Window*.

### Running the Regressions and Examples
Every plugin has regressions in `src/test/regressions` and examples in `src/main/examples`, each with the reference output in `expected`. The module `releng.regressions` runs them against a local release and compares their output with the references. The profile creates the release itself with `ci/create-release.sh --with-node`, so it needs the bundle of `evoal-lang` and the downloaded Node.js as above, and `EVOAL_LANG_HOME` for the unit tests:

```bash
cd $EVOAL_REPO/src/evoal
mvn -Pregressions verify                                    # the regressions
mvn -Pregressions -Devoal.regressions.examples=true verify  # the regressions and the examples
```

With `-Devoal.regressions.update=true`, the runner rewrites the references in place instead of comparing them; a new regression needs an empty `expected` folder. Check with `git status` that only the references you expect changed. The pipeline of every merge request into `develop` runs all regressions and examples.

### Logging and Debugging of EvoAl Exution Environment
You can set the environment variable `EVOAL_LOGGING` in your execution shell to a logging level (`trace`, `debug`, `info`, `warn`, `error` or `off`, in any case) to turn on logging in EvoAl. The default is `error`, and an unknown level ends EvoAl with exit code 2. If you want to debug your plugin, you can set the environment variable to `EVOAL_DEBUG` to `true` to start the execution environment in the debug mode. Using any EvoAl script will result in starting the execution environment and make it wait for a debugger. You can attach your IntelliJ by selecting "Attach to ...". Then you can simply debug the application.
