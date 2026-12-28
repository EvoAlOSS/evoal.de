---
title: "Installation"
permalink: /docs/user/installation/
---

There are different usage scenarios and installation variants which we will describe in the
following. The editor for EvoAl 2027.4.0 and later are our
[Visual Studio Code extensions](#working-in-visual-studio-code), which are in the Visual Studio
Marketplace. EvoAl 2026.4.0 needs an [older version](#older-versions-of-evoal) of the extension,
whose download needs a GitLab login. From EvoAl 2027.4.0 on, you can also
[check your files on the command line](#checking-files-on-the-command-line) without an editor.
[EvoAl Installation](#evoal-installation) describes how to install EvoAl itself.
Lastly, we are experimenting with a [GitLab Workspaces](#setting-up-gitlab-workspace) version,
which is internal to the University of Bremen.


## Working in Visual Studio Code

EvoAl has two extensions for Visual Studio Code (VS Code), both in the Visual Studio Marketplace:

- [EvoAl Languages](https://marketplace.visualstudio.com/items?itemName=evoal.evoal-languages) is the editor for the
  languages of EvoAl (`.dl`, `.ddl`, `.ol`, `.mll` and `.generator`) with checks, completion and go
  to definition. It reports the same errors and warnings as EvoAl's own checks.
- [EvoAl Workbench](https://marketplace.visualstudio.com/items?itemName=evoal.evoal-workbench) has the commands that
  run these files. It needs EvoAl Languages and installs it along.

Install EvoAl Workbench to edit and run your files, or only EvoAl Languages to edit them. The source
code of both is on [GitHub](https://github.com/EvoAlOSS/evoal-ide-extensions).

**The extensions need EvoAl 2027.4.0 or later** and VS Code 1.116 or later. They check files with
the languages of EvoAl 2027.4.0, so they report errors in files for older versions. For EvoAl
2026.4.0, see [Older Versions of EvoAl](#older-versions-of-evoal).

### Installing the Extensions

**If you have an older version of the extension**, uninstall it first. Until December 2026, it was
called `evoal-dsl`, and VS Code regards it as another extension.

In VS Code, go to `File > Preferences > Extensions`.

![](/docs/user/installation/screenshot-21.png)

Search for `EvoAl` and install the extension "EvoAl Workbench" of the publisher "EvoAl Project",
which brings "EvoAl Languages" along, or only "EvoAl Languages". VS Code asks whether you trust the
publisher: choose "Trust Publisher & Install". Until EvoAl 2027.4.0 is released, it then says that
it can't install a release version: choose "Install Pre-Release".

You can also install the extensions on the command line:

```bash
code --install-extension evoal.evoal-languages --pre-release
code --install-extension evoal.evoal-workbench --pre-release
```

The extensions have version numbers of their own, always the same for both. Until EvoAl 2027.4.0 is
released, all versions are pre-releases with the number `0.9.<n>`. From then on, the first number
names the EvoAl release that the extension fits, e.g. `202704.0.0` for EvoAl 2027.4.0, and a fix
raises the last number (`202704.0.1`).

Once the extensions are installed, choose the EvoAl installation that they use. Locate "EvoAl
Languages" in the list of installed extensions, click its settings icon and choose `Settings`.

- **An installation in a folder:** set `evoal.home` to the folder of your
  [EvoAl installation](#evoal-installation), as an absolute path or one that starts with `~`, your
  home folder. The default is `~/bin/evoal`. The runs need Java 25 on your computer.
- **The Docker image of EvoAl:** set `evoal.installation` to `docker` and `evoal.docker.tag` to
  `nightly`. The editor and the runs then use [the image](#the-evoal-image-as-the-installation),
  and you need neither Java nor EvoAl on your computer, only Docker. Until EvoAl 2027.4.0 is
  released, the tag `latest` is too old.

The editor uses the language server of the installation, so that it checks files as the runs do.
If the installation has no language server, or its Node.js does not run on your system, the editor
uses its own one and says why.

![](/docs/user/installation/screenshot-24.png)

After configuration, open any language file such as `.ol`, `.mll`, `.ddl`, `.dl` or `.generator`
and you should be able to see language support enabled.

![](/docs/user/installation/screenshot-25.png)

### Settings

| Setting | Default | Meaning |
|---|---|---|
| `evoal.installation` | `folder` | The installation: `folder`, the one in `evoal.home`, or `docker`, the image of `evoal.docker.image` with the tag `evoal.docker.tag`. |
| `evoal.home` | `~/bin/evoal` | The folder of the EvoAl installation. The jars in it hold EvoAl's modules, and the editor uses its language server. |
| `evoal.docker.image` | `ghcr.io/evoaloss/evoal` | The EvoAl image without its tag, the public one or one built on your computer. |
| `evoal.docker.tag` | `latest` | The tag of the image: `latest`, `nightly` or a release such as `2027.4.0`. |
| `evoal.docker.command` | `docker` | The Docker command, a name or a path. |
| `evoal.search-path.folders` | none | More folders in which imported files are searched. A relative folder belongs to the workspace folder, and a leading `~` is your home folder. |
| `evoal.search-path.ignore-root` | off | The workspace folder is not searched. |
| `evoal.search-path.main-file-directory` | off | The folder of the importing file is searched first, and a run starts in it. |
| `evoal.logging` | `ERROR` | The logging level of a run of "Run" and "Run Evaluations". |
| `evoal.debug` | off | A run of "Run" and "Run Evaluations" waits for a Java debugger on a free port, which the terminal of the run names. |
| `evoal.evaluations` | 10 | How often "Run Evaluations" repeats a search, from 1 on. |

EvoAl Languages has the settings of the installation and the `evoal.search-path` settings, EvoAl
Workbench the settings of runs: `evoal.logging`, `evoal.debug` and `evoal.evaluations`. The settings
of runs apply only to the commands "Run" and "Run Evaluations", not to a
[task in `tasks.json`](#keeping-a-run-as-a-task). The settings of the installation hold for the
whole window, in the settings of the user or of the workspace.

An imported file is searched in these folders, in this order: the folder of the importing file
(only with `main-file-directory`), the workspace folder that contains it (not with `ignore-root`),
the `folders`, and then the jars of the installation, in `evoal.home` or in the image. Each folder
of a workspace can have its own `evoal.search-path` settings.

**Configurations in subfolders:** if a configuration and the files that it imports are together in
a subfolder of the workspace, as in EvoAl's examples, turn on
`evoal.search-path.main-file-directory`. Otherwise the editor does not find these files.

**The old setting `evoal.search-path`:** it is no longer used. If it is in a `settings.json`,
replace it by hand, since VS Code ignores the new settings next to it:

```json
"evoal.search-path": ["shared"]
```

becomes

```json
"evoal.search-path.folders": ["shared"]
```

### The EvoAl Image as the Installation

With `evoal.installation` set to `docker`, the image `evoal.docker.image` with the tag
`evoal.docker.tag` is the installation: the language server and the runs work in containers of the
image, and VS Code stays on your computer. The first use downloads the image. The tag `latest` is
the newest release, `nightly` the [nightly build](#development-builds) of the next release, and a
release such as `2027.4.0` stays as it is. The command "EvoAl: Choose Docker Image Tag" lists the
tags of the image. For `latest` and `nightly`, the editor asks when a window opens, at most once a
day, whether to update the image, and "EvoAl: Update Docker Image" updates it at once. The editor
and the runs need EvoAl 2027.4.0 or later.

The workspace folders and the folders of `evoal.search-path.folders` are mounted at their own
paths, so the paths in your files and in the messages are the same in the container and on your
computer. Each run has a container of its own, which Docker removes at its end. The containers run
as your user, so the files of a run belong to you.

The image cannot be the installation in VS Code on Windows itself: open the folder in WSL with "WSL:
Open Folder in WSL". Docker Desktop, Colima and Rancher Desktop mount only the folders in their file
sharing. Java gets the memory that Docker gives the container, so give the virtual machine of Docker
Desktop or Colima more memory for large runs. The
[README of EvoAl Languages](https://marketplace.visualstudio.com/items?itemName=evoal.evoal-languages)
lists the other limits.

### Running EvoAl from VS Code

EvoAl Workbench runs the file of the active editor. Click the run button ▷ in the editor title of
an `.ol`, `.mll` or `.generator` file. For an `.ol` file, the arrow next to the button offers "Run"
and "Run Evaluations". The command palette has both under "EvoAl". The extension of the file
decides what runs, not the language mode of the editor:

| Command | Files | Runs |
|---|---|---|
| "Run" | `.ol` | a search, with the results in the folder `output` |
| "Run" | `.mll` | the training of a surrogate |
| "Run" | `.generator` | a data generation |
| "Run Evaluations" | `.ol` | the search `evoal.evaluations` times, with the results in `output` |

Each run is a VS Code task that starts the [launcher `evoal run`](/docs/user/running-evoal/#the-launcher-evoal)
of the installation in a terminal of its own. The terminal shows the call of the launcher, the
installation, the output while EvoAl works and the exit code. Stop a run with the trash can of its
terminal, with `Terminal > Terminate Task` or with Ctrl+C in the terminal. A run in a container
stops its container as well. If you click ▷ again while the file still runs, VS Code asks whether
to terminate the run or to restart it.

A run uses the installation and the search path of the editor. It starts in the workspace folder,
or in the folder of the file if `evoal.search-path.main-file-directory` is on. Relative paths in the
configuration, e.g. of CSV files, and the output folder belong to the folder in which the run
starts, and a missing output folder is created. A file that no workspace folder contains does not
run: a message asks you to open its folder. The runs need `bash`, and Java for an installation in a
folder, so they do not work in VS Code on Windows itself. In WSL, they work.

Before a run, the Workbench saves the changed files of EvoAl's languages. The run does not start if
a file cannot be saved, if `evoal.home` is no EvoAl installation with the launcher `bin/evoal`, which
EvoAl 2027.4.0 and later have, if the image cannot be used, e.g. because Docker does not run, or if
the launcher of the installation does not fit the version of the extension. The terminal and a
message say why. A file that a command does not run gets a message that says which files it runs.

#### Keeping a Run as a Task

A task in `.vscode/tasks.json` keeps a run with its options, e.g. 30 runs of a search with a fixed
seed:

```json
{
    "version": "2.0.0",
    "tasks": [
        {
            "type": "evoal",
            "label": "coffee, 30 runs",
            "file": "coffee.ol",
            "output": "output",
            "runs": 30,
            "seed": 42,
            "threads": 4
        }
    ]
}
```

`Terminal > Run Task` starts it, and it also offers "Run" and "Run Evaluations" for the file of the
active editor. `Terminal > Configure Tasks` copies one of these into `tasks.json` with only its file,
its output folder and its number of runs. The properties of a task are the options of the
[launcher](/docs/user/running-evoal/#the-launcher-evoal):

| Property | Option of the launcher | Value |
|---|---|---|
| `file` | the file | The `.ol`, `.mll` or `.generator` file, relative to the workspace folder of the task. Required. |
| `output` | `--output` | The output folder of a search or an evaluation, which `.ol` files need. |
| `runs` | `--runs` | Repeats the search as an evaluation, from 1 on. |
| `targetPoints` | `--target-points` | A data file with one target per row, for which an evaluation runs the search. |
| `trainingData` | `--training-data` | The training data of a `'training-population'` without `'training-file'`. |
| `seed` | `--seed` | The seed of all random numbers. Write a seed above 9007199254740991 in quotes, e.g. `"seed": "8964123456789012345"`, since JSON rounds such a number. |
| `threads` | `--threads` | The number of threads, from 1 on. |
| `logging` | `--logging` | `TRACE`, `DEBUG`, `INFO`, `WARN`, `ERROR` or `OFF`. |
| `jvm` | `--jvm` | A list of options of the Java virtual machine, e.g. `["-Xmx8g"]`. |
| `debug` | `--jdwp` | `true` waits for a Java debugger, see [Debugging a Run](#debugging-a-run). |
| `arguments` | after `--` | A list of `-B` arguments, which go to EvoAl unchanged. |

`output`, `targetPoints` and `trainingData` are relative to the folder in which the run starts.
Variables such as `${workspaceFolder}` work in every property. A task takes only the options that
it sets, so it runs with the same options on every computer. The launcher reads no `EVOAL_VM`: give
the options of Java with `jvm`. With the image, the paths in `jvm` and in `arguments` are not
mounted in the container.

#### Debugging a Run

With `"debug": true` in a task, or with `evoal.debug` for the commands, a run waits for a Java
debugger before EvoAl starts. Each run listens on a free port, and the terminal names its address on
`127.0.0.1`, which only your computer reaches, also with the image. Attach a Java debugger to this
address, e.g. that of the Extension Pack for Java with a launch configuration of the type `java` and
the request `attach`. Since `debug` makes every run wait, leave it out of a `tasks.json` that others
use.

### Building the Extensions

To build the extensions yourself, you need Node.js 24 and VS Code 1.116 or later. The
[README](https://github.com/EvoAlOSS/evoal-ide-extensions/blob/develop/README.md) of the repository
describes the build and the tests.

### Checking Files on the Command Line

The command-line tool `evoal-lang` runs the same checks without VS Code, e.g. in a script. From
EvoAl 2027.4.0 on, it is part of the release, and `bin/evoal-lang.sh` starts it with the Node.js of
the release, so it needs no Node.js or npm of your own:

```bash
bash <release>/bin/evoal-lang.sh check search.ol
```

[Running EvoAl](/docs/user/running-evoal/#checking-files-without-a-run) describes its commands and
exit codes. The tool is also in the npm package `@evoal/language-node`, for a Node.js and npm of your
own, and the package is built and tested with Node.js 26. Its
[README](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/languages-ts/language-node)
describes how to install and start it.

### Older Versions of EvoAl

The extension for EvoAl 2026.4.0 is the tag
[2026.4.1](https://gitlab.informatik.uni-bremen.de/evoal/source/evoal-ide-extensions/-/tags/2026.4.1)
of evoal-ide-extensions, whose download needs a GitLab login with access to this project. Uninstall
the extension from the Marketplace if you have it. Download `artifacts.zip` of the job `package-vsix`
from the pipeline of this tag and extract the `.vsix` file. Click the menu button (three dots) in the
top-right corner of the Extensions view, click on `Install from VSIX...` and choose this file.

![](/docs/user/installation/screenshot-22.png)

This version uses the setting `evoal.search-path` instead of the `evoal.search-path.*` settings.


## Setting up GitLab Workspace

**Internal:** this setup needs a GitLab account of the University of Bremen and access to the
EvoAl projects there; it is not available to external users.
{: .notice--warning}

To work with EvoAl in a GitLab workspace, you'll need to login with your GitLab account of University of Bremen. Begin by navigating to the GitLab homepage and selecting ``Workspaces`` from the menu. Click on ``New workspace`` to create a new workspace.

![](/docs/user/installation/screenshot-1.png)

![](/docs/user/installation/screenshot-2.png)

In the project selection screen, choose project ``evoal / source / evoal-workspaces-studie``.
![](/docs/user/installation/screenshot-3.png)

Ensure the correct cluster agent ``evoal / source / evoal-kubernetes-cluster / evoal-workspaces-agent`` is selected and confirm that ``devfile.yaml`` is selected. Click ``Create workspace``. Once the workspace has started, select ``Open workspace`` to access it.
![](/docs/user/installation/screenshot-4.png)

![](/docs/user/installation/screenshot-5.png)

Once a new browser tab opens, authorize OAuth request to grant access to your GitLab account. You should be able to see a Vistual Studio Code interface. The workspace has been successfully initialized when you the file``startup-script.sh`` has appeared in the file system.

![](/docs/user/installation/screenshot-6.png)

Open a terminal and run ``./startup-script.sh``. This script installs the required Evoal extension for Visual Studio Code.

![](/docs/user/installation/screenshot-7.png)

![](/docs/user/installation/screenshot-8.png)

You can now create and work on your language files directly in the workspace. Commit and synchronize your files as you would on a local system.
![](/docs/user/installation/screenshot-9.png)

If you change any of the VS Code settings, make sure to do so in the ``Workspace`` section for them to be available after stopping the container. Changes will be lost otherwise.

![](/docs/user/installation/screenshot-10.png)


To pause your work, click on ``Stop`` in the workspace menu. When you reopen the workspace later, remember to run ``./startup-script.sh``  again to initialize the environment.

To end your session permanently, you can click ``Terminate``. But note that all progress that is not synchronized will be lost after terminating your workspace.
![](/docs/user/installation/screenshot-11.png)


## EvoAl Installation

To install EvoAl, start by visiting `Deploy > Releases` to find the latest release.
![](/docs/user/installation/screenshot-12.png)

You'll see multiple release versions listed. Download the one that matches your operating system and processor.


![](/docs/user/installation/screenshot-13.png)

After downloading, extract the archive to your preferred location and remember the folder path - you'll need it for any following setup. EvoAl needs Java 25 on the `PATH`. [Running EvoAl](/docs/user/running-evoal/) describes the launcher `evoal`, the start scripts, the examples and the settings of a run.

From EvoAl 2027.4.0 on, and in the nightly packages, each package is a zip archive of about 250 MB and also contains Node.js 26 of its platform, which reads the configuration files of a run and runs the language server and the command-line tool `evoal-lang`. On Linux, this Node.js needs the library `libatomic1` (`apt-get install libatomic1` on Debian and Ubuntu), which minimal systems and container images may lack. Linux on arm64 has a package of its own, `linux-arm64`.

### Development Builds

The nightly packages contain the newest state of EvoAl. They are development builds of the branch
`release` and not a release. Each new build replaces them, usually once a night.

| Platform | Package |
|---|---|
| Linux, x86-64 | [evoal-nightly-linux-x86_64.zip](https://gitlab.informatik.uni-bremen.de/api/v4/projects/30380/packages/generic/evoal-nightly/nightly/evoal-nightly-linux-x86_64.zip) |
| Linux, arm64 | [evoal-nightly-linux-arm64.zip](https://gitlab.informatik.uni-bremen.de/api/v4/projects/30380/packages/generic/evoal-nightly/nightly/evoal-nightly-linux-arm64.zip) |
| macOS, Apple silicon | [evoal-nightly-macosx-arm64.zip](https://gitlab.informatik.uni-bremen.de/api/v4/projects/30380/packages/generic/evoal-nightly/nightly/evoal-nightly-macosx-arm64.zip) |
| macOS, Intel | [evoal-nightly-macosx-x86_64.zip](https://gitlab.informatik.uni-bremen.de/api/v4/projects/30380/packages/generic/evoal-nightly/nightly/evoal-nightly-macosx-x86_64.zip) |
| Windows, x86-64 | [evoal-nightly-windows-x86_64.zip](https://gitlab.informatik.uni-bremen.de/api/v4/projects/30380/packages/generic/evoal-nightly/nightly/evoal-nightly-windows-x86_64.zip) |

Install them like a release. The Docker image with the tag `nightly` is built from the Linux package, see
[Running EvoAl](/docs/user/running-evoal/#requirements).
