---
title: "Installation"
permalink: /docs/user/installation/
---

There are different usage scenarios and installation variants which we will describe in the
following. The editor for EvoAl 2027.4.0 and later is our
[Visual Studio Code extension](#working-in-visual-studio-code), which is in the Visual Studio
Marketplace. For EvoAl 2026.4.0, external users can use the
[Eclipse plugins](#eclipse-installation). Later versions have no Eclipse plugins, and without an
editor you can [check your files on the command line](#checking-files-on-the-command-line).
[EvoAl Installation](#evoal-installation) describes how to install EvoAl itself.
Lastly, we are experimenting with a [GitLab Workspaces](#setting-up-gitlab-workspace) version,
which is internal to the University of Bremen.


## Eclipse Installation
Here, you find the installation guidelines for the Eclipse plugins.

**The Eclipse plugins are for EvoAl 2026.4.0 and earlier.** Releases from EvoAl 2027.4.0 on do not
contain them. Use the [Visual Studio Code extension](#working-in-visual-studio-code) there.

### Step 1: Install Eclipse

To install Eclipse, you first have to download the Eclipse installer. Head over
to the Eclipse download page.

![](/docs/user/installation/screenshot-26.png)

There, you have to hit the Download button and-depending on your operating
system-choose a matching package. The Eclipse page will forward you to a
mirror selection page since the Eclipse installer is hosted on many servers
over the world, it will ask you to select a server nearby.

![](/docs/user/installation/screenshot-27.png)


Click the Download button and wait until your browser has downloaded the
installer successfully. Then, start the Installer from your `Downloads` folder.

![](/docs/user/installation/screenshot-28.png)


Select the Eclipse Modeling Tools installation package on the first page. Then, you can change the installation folder so it fits your needs. Otherwise, please remember the default location
so you can find your Eclipse installation. (While the other)

![](/docs/user/installation/screenshot-29.png)


Click the `Install` button and wait for the installation process to finish. The installation process might ask you whether you trust the installed packages. In this case, you have to check the corresponding checkbox and then press the Trust Selected button.

After the installation process, a final window shows up that allows you to start Eclipse directly. Simply click on the `Launch` button.

![](/docs/user/installation/screenshot-30.png)


Eclipse will start up and ask you to select a workspace location. The workspace is the location where Eclipse stores the files you are creating and editing, for instance, the DSL files. Select a folder that fits your needs, for instance, in your Documents folder and select Launch.

![](/docs/user/installation/screenshot-31.png)


Please see the next section for more details on the EvoAl plugin installation process.

### Step 2: Install EvoAl Plugins

After the first start, you will find yourself in the Eclipse workspace
and have to install the EvoAl plugins. Therefore, go to `Help > Install New Software`.

![](/docs/user/installation/screenshot-32.png)


A window will show up that allows you to install new plugins for Eclipse.

![](/docs/user/installation/screenshot-33.png)


The plugins come with the release 2026.4.0 of EvoAl as `eclipse-update-site.zip`. Download the
package of this release for your platform from the
[releases page](https://github.com/EvoAlOSS/evoal-core/releases)
and extract it. The file is in its top folder. Click the `Add ...` button. In the appearing
Add Repository dialog use `EvoAl` as Name, click `Archive...` and select
`eclipse-update-site.zip` as Location.

![](/docs/user/installation/screenshot-34.png)


Click the Add button to add the repository to Eclipse. Eclipse will
use this repository to fetch new plugins.
Now, check the checkbox
next to `EvoAl's DSLs` in the Install dialog and press `Next >`.

![](/docs/user/installation/screenshot-35.png)

Eclipse will now calculate the plugins to install, and the result should
look like the following:

![](/docs/user/installation/screenshot-36.png)


Confirm the dialog either by clicking `Finish or Next >`. If you have
to click next, you have to review the licenses of the installed plugins
and accept them.

![](/docs/user/installation/screenshot-37.png)


You have to trust the authorities once more by checking the
checkbox next to the EvoAl Update Site.

![](/docs/user/installation/screenshot-38.png)

Finally, you have to trust the required artifacts by checking the same checkbox

![](/docs/user/installation/screenshot-39.png)


After the installation has finished, Eclipse asks you to restart Eclipse
to properly load the plugins. Please restart Eclipse here.

![](/docs/user/installation/screenshot-40.png)


### Writing your first DDL file

After starting Eclipse, you now can create a new project for writing
EvoAl configurations. To do so, please close the Welcome tab and
expand the Model Explorer (the small icon on the left-hand side of
Eclipse). Now, right-click on the Model Explorer and select `New > Project ...`.

`Select General` > `Project in the dialog`.

Now, choose a project name for the new file you want to create:

Select `Finish`. After the dialogue has closed, right-click on your newly
created project and select `New > File ...`

Select `example.ddl` as the file name and select `Finish`. In the following dialog that asks if you want to convert the project to an Xtext project click `Yes`.

Now, write your data description, for instance:
```
module weather {
  data:
    /**
      * Average air temperature for the weather data
      *   set, measured in °C.
      */
    cardinal real data temperature;

    /**
     * Month of the year, coded by the ordinal number of
     *   the month. January is represented by 1 and
     *   December is represented by 12, respectively.
     */
    ordinal integer data month;

    /**
     * City of the measure temperature, represented by
     *   the license plate city code, e.g. Bremen .
     */
    nominal string data city;
}
```

Your Eclipse should look like the following, and you can start
testing with describing your domain data.

If you want to use some predefined EvoAl constraints for your
data, you have to link the EvoAl specifications. Right-click
your project and select `New > Folder`. Choose definitions
as the folders name and click on Advanced >>. Select the
`Link to alternate location (Linked Folder)` radio button.
Click on `Browse ...` and go to your EvoAl installation (the
path from the EvoAl Installation) and
select the `definitions` folder there.

Click `Open` and then `Finish`. Afterwards, you can add the
```
import "definitions" from 'de.evoal.core.constraints';
```
to your .ddl file and restrict the values of your data, for instance:
```
@LowerBoundary { boundary := 1; }
@UpperBoundary { boundary := 12; }
ordinal integer data month;
```


![](/docs/user/installation/screenshot-41.png)

## Working in Visual Studio Code

The EvoAl extension for Visual Studio Code (VS Code) is an editor for the languages of EvoAl
(`.dl`, `.ddl`, `.ol`, `.mll` and `.generator`) with checks, completion and go to definition, and
with commands that run these files. It reports the same errors and warnings as EvoAl's own checks.
It is in the [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=evoal.evoal-languages),
and its source code is on [GitHub](https://github.com/EvoAlOSS/evoal-ide-extensions).

**The extension needs EvoAl 2027.4.0 or later** and VS Code 1.116 or later. It checks files with the
languages of EvoAl 2027.4.0, so it reports errors in files for older versions. For EvoAl 2026.4.0,
see [Older Versions of EvoAl](#older-versions-of-evoal).

### Installing the Extension

**If you have an older version of the extension**, uninstall it first. Until December 2026, it was
called `evoal-dsl`, and VS Code regards it as another extension.

In VS Code, go to `File > Preferences > Extensions`.

![](/docs/user/installation/screenshot-21.png)

Search for `EvoAl` and install the extension "EvoAl" of the publisher "EvoAl Project". VS Code asks
whether you trust the publisher: choose "Trust Publisher & Install". Until EvoAl 2027.4.0 is
released, it then says that it can't install a release version: choose "Install Pre-Release".

You can also install the extension on the command line:

```bash
code --install-extension evoal.evoal-languages --pre-release
```

The extension has version numbers of its own. Until EvoAl 2027.4.0 is released, all versions are
pre-releases with the number `0.9.<n>`. From then on, the first number names the EvoAl release that
the extension fits, e.g. `202704.0.0` for EvoAl 2027.4.0, and a fix raises the last number
(`202704.0.1`).

Once the extension is installed, locate "EvoAl" in the list of installed extensions, click its
settings icon and choose `Settings`.

In the settings, set `evoal.home` to the folder of your EvoAl installation, as an absolute path or
one that starts with `~`, your home folder. The default is `~/bin/evoal`.

![](/docs/user/installation/screenshot-24.png)

After configuration, open any language file such as `.ol`, `.mll`, `.ddl`, `.dl` or `.generator`
and you should be able to see language support enabled.

![](/docs/user/installation/screenshot-25.png)

### Settings

| Setting | Default | Meaning |
|---|---|---|
| `evoal.home` | `~/bin/evoal` | The folder of the EvoAl installation. The jars in it hold EvoAl's modules. |
| `evoal.search-path.folders` | none | More folders in which imported files are searched. A relative folder belongs to the workspace folder, and a leading `~` is your home folder. |
| `evoal.search-path.ignore-root` | off | The workspace folder is not searched. |
| `evoal.search-path.main-file-directory` | off | The folder of the importing file is searched first, and a run starts in it. |
| `evoal.logging` | `ERROR` | The logging level of a run. |
| `evoal.debug` | off | A run waits for a Java debugger on port 1044. |
| `evoal.evaluations` | 10 | How often "Run Evaluations" repeats a search. |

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

The command palette has the commands "Run", "Run Evaluations", "Set Surrogate Folder" and "Run With
Surrogate" for the file of the active editor. They are also in the context menu of a file in the
explorer, and "Run" is in the status bar. A run uses the search path of the editor and starts in the
workspace folder, or in the folder of the file if `evoal.search-path.main-file-directory` is on or
if no workspace folder contains the file. The output channel "EvoAl Output" shows the command, the
output while EvoAl works, and the exit code at the end. The runs need `bash` and Java, so they do
not work in VS Code on Windows itself.

### Building the Extension

To build the extension yourself, you need Node.js 24 and VS Code 1.116 or later. The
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

After downloading, extract the archive to your preferred location and remember the folder path - you'll need it for any following setup. EvoAl needs Java 25 on the `PATH`. [Running EvoAl](/docs/user/running-evoal/) describes the start scripts, the examples and the settings of a run.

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
