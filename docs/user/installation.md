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

Once the extensions are installed, locate "EvoAl Languages" in the list of installed extensions,
click its settings icon and choose `Settings`.

In the settings, set `evoal.home` to the folder of your EvoAl installation, as an absolute path or
one that starts with `~`, your home folder. The default is `~/bin/evoal`. The editor then uses the
language server of this installation, so that it checks files as the runs do. If the installation
has no language server, or its Node.js does not run on your system, the editor uses its own one and
says why once.

![](/docs/user/installation/screenshot-24.png)

After configuration, open any language file such as `.ol`, `.mll`, `.ddl`, `.dl` or `.generator`
and you should be able to see language support enabled.

![](/docs/user/installation/screenshot-25.png)

### Settings

| Setting | Default | Meaning |
|---|---|---|
| `evoal.home` | `~/bin/evoal` | The folder of the EvoAl installation. The jars in it hold EvoAl's modules, and the editor uses its language server. |
| `evoal.search-path.folders` | none | More folders in which imported files are searched. A relative folder belongs to the workspace folder, and a leading `~` is your home folder. |
| `evoal.search-path.ignore-root` | off | The workspace folder is not searched. |
| `evoal.search-path.main-file-directory` | off | The folder of the importing file is searched first, and a run starts in it. |
| `evoal.logging` | `ERROR` | The logging level of a run. |
| `evoal.debug` | off | A run waits for a Java debugger on port 1044. |
| `evoal.evaluations` | 10 | How often "Run Evaluations" repeats a search. |

EvoAl Languages has `evoal.home` and the `evoal.search-path` settings, EvoAl Workbench the settings
of runs: `evoal.logging`, `evoal.debug` and `evoal.evaluations`.

An imported file is searched in these folders, in this order: the folder of the importing file
(only with `main-file-directory`), the workspace folder that contains it (not with `ignore-root`),
the `folders`, and then the jars of `evoal.home`. Each folder of a workspace can have its own
`evoal.search-path` settings.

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

### Running EvoAl from VS Code

EvoAl Workbench runs the files. The command palette has "Run" and "Run Evaluations" for the file of
the active editor, if it is a file on the disk that they run. "Run" runs `.ol`, `.mll` and
`.generator` files, "Run Evaluations" only `.ol` files. The extension of the file decides, not the
language mode of the editor. "Set Surrogate Folder" is always in the palette. It asks for a folder
and for the file with the training data in it, which runs of `.ol` files pass to EvoAl, and it
offers only the files of the folder, not its subfolders and hidden files. The commands are also in
the context menu of a file in the explorer, and "Run" is in the status bar. A run uses the search
path of the editor and starts in the workspace folder, or in the folder of the file if
`evoal.search-path.main-file-directory` is on or if no workspace folder contains the file. The
output channel "EvoAl Output" shows the command, the output while EvoAl works, and the exit code at
the end. The runs need `bash` and Java, so they do not work in VS Code on Windows itself.

Before a run, the Workbench saves the changed files of EvoAl's languages and checks that
`evoal.home` is a folder with a readable `bin/paths.env`. If it is not, the run does not start, and
the message names the folder and the setting. A file that a command does not run gets a message that
says which files it runs.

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
