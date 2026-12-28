---
title: "Running EvoAl"
permalink: /docs/user/running-evoal/
---

This page describes how to run EvoAl from the command line: what a release contains, the launcher
`evoal` and the older start scripts, the settings of a run and where the results go.

## Requirements

* **Java 25.** The launcher `bin/evoal` and the start scripts call `java`, so a Java 25 runtime
  has to be on the `PATH`.
* **A bash shell.** The launcher and the start scripts are bash scripts. The bash 3.2 of macOS
  is enough.
* **A release of EvoAl** for your platform (`linux-x86_64`, `linux-arm64`, `macosx-arm64`,
  `macosx-x86_64` or `windows-x86_64`, which differ in their native libraries and their
  Node.js), see the [Installation](/docs/user/installation/#evoal-installation). Extract it to a
  folder of your choice, also one with a space in its path. The launcher and the scripts find the
  release by their own location, or by the environment variable `EVOAL_HOME` if it is set.
* **On Linux, the library `libatomic1`** from EvoAl 2027.4.0 on (`apt-get install libatomic1` on
  Debian and Ubuntu), which minimal systems and container images may lack. A run reads its
  configuration files with the Node.js of the release, which needs it. You need no Node.js of your
  own.

Instead of a local installation, you can use the Docker image of EvoAl, which contains Java and
the Linux package of its platform with its Node.js (in `/opt/evoal`, with `bin/` on the `PATH`):

```bash
docker run --rm -it ghcr.io/evoaloss/evoal:nightly
cp -r "$EVOAL_HOME/examples/random-search" . && cd random-search
bash 01-run-search.sh
evoal run search.ol --output output --seed 42
```

The script of the example and [the launcher `evoal`](#the-launcher-evoal) both run its search.

The tag `nightly` is the newest build of the branch `release`, `latest` the newest release, and a
version such as `2026.4.0` a particular release (from 2025.4.0 on). From 2027.4.0 on, the tag of a
release normally holds one image for `linux/amd64` and one for `linux/arm64`, and Docker takes the
one of your machine, so EvoAl runs natively on Macs with Apple silicon. `2026.4.0` and `latest`
hold both as well. `nightly` has an arm64 image only on some nights, and the older releases have
none. If a tag holds only `linux/amd64`, Docker runs it with emulation on arm64. The results of numerical examples can differ in the last digits
between the platforms. The example scripts of releases before 2027.4.0 do not run from a copy. The
[README of the image](https://github.com/EvoAlOSS/evoal-core/blob/develop/src/docker/evoal/README.md#releases-before-202740)
shows how to run them.

## Contents of a release

| Folder or file | Content |
| -------------- | ------- |
| `bin/` | the launcher `evoal` and the start scripts |
| `examples/` | the examples, one folder each with a README and a script `01-run-*.sh` |
| `plugins/`, `modules/` | the plugins and the core of EvoAl with their libraries |
| `definitions/` | the DL files of all plugins, e.g. for an editor. EvoAl itself reads them from the plugins |
| `language-server/` | the language server of EvoAl's languages for editors (`main.cjs`) and the command-line tool `evoal-lang` (`evoal-lang.cjs`), two files that run in Node 26 or later, with the licences (`licenses/`) and the bill of materials (`sbom.json`) of the npm packages that they bundle |
| `node/` | Node.js 26 of the platform of the package, which runs the language server and `evoal-lang`: `bin/node` (`bin/node.exe` on Windows) with its licence (`LICENSE`) and its bill of materials (`sbom.json`). You need no Node.js of your own. The Docker image contains it in `/opt/evoal/node/` |
| `licenses/`, `LICENSE.md`, `NOTICE`, `sbom.json`, `CITATION.cff` | licences, the bill of materials and how to cite EvoAl, see [Credits and Licences](/docs/user/credits-and-licences/) |

## Running an example

Every example runs with its script, from a copy of its folder:

```bash
cp -r <release>/examples/random-search . && cd random-search
bash 01-run-search.sh
```

The README of an example explains what it shows, what to look at in its `output` folder and what
to try next. The [Use Cases](/docs/user/use-cases/) page lists the examples.

## The launcher `evoal`

From EvoAl 2027.4.0 on, the launcher `bin/evoal` starts every kind of run. `evoal run` selects
the application by the extension of the file:

```bash
evoal run search.ol --output output --seed 42
evoal run search.ol --output output --runs 10 --target-points targets.json
evoal run training.mll --folder experiments/surrogate --logging INFO --jvm -Xmx4g
evoal run data.generator --threads 4
evoal arff-to-ddl input.arff output.ddl
evoal convert-arff input.arff specification.ddl output.json
```

The examples assume that `bin/` of the release is on the `PATH`, as in the Docker image. Otherwise
call the launcher as `"$EVOAL_HOME/bin/evoal"`.

| Command | Runs |
| ------- | ---- |
| `evoal run <file.ol> --output <folder>` | a search (`heuristic-search`) |
| `evoal run <file.ol> --output <folder> --runs <n>` | repeated runs of one search, e.g. to compare algorithms (`heuristic-search-evaluation`) |
| `evoal run <file.mll>` | the training of a surrogate ([Machine Learning Language](/docs/user/dsl/machine-learning-language/)) |
| `evoal run <file.generator>` | a data pipeline ([Generator Language](/docs/user/dsl/generator-language/)) |
| `evoal arff-to-ddl <input.arff> <output.ddl>` | derives a DDL file from an ARFF file ([ARFF](/docs/user/arff/)) |
| `evoal convert-arff <input.arff> <specification.ddl> <output.json\|.csv\|.arff>` | converts an ARFF file to JSON, CSV or ARFF |
| `evoal <command> --help` | prints the usage and the options of the command |
| `evoal --help` | prints the help of all commands and then all parameters of EvoAl, as `evoal` without arguments does |
| `evoal --version` | prints the version of EvoAl, e.g. `EvoAl 2027.4.0` |
| `evoal run --describe` | prints the commands and options as JSON, see [The description of the options](#the-description-of-the-options) |

The options:

| Option | Valid for | Effect |
| ------ | --------- | ------ |
| `--output <folder>` | a search and an evaluation, required there | the output folder. The results go to `<folder>/<name of the OL file>`, see [Results](#results) |
| `--runs <n>` | an OL file | runs the search n times as an evaluation, for every target point if `--target-points` is given. n is a positive integer |
| `--target-points <file>` | an evaluation | a data file, e.g. JSON or CSV, with one target per row: values of the search and optimisation features. The evaluation runs the search for every target |
| `--training-data <file>` | a search and an evaluation | the training data of a [training population](/docs/user/optimisers/#training-population-deevoalsurrogateoptimisation) without `'training-file'` in a search with a surrogate |
| `--search-path <folder>` | every run, repeatable | a folder in which the run looks for imported files, after the folder of the run and before the plugins, see [Search Path](/docs/user/search-path/). The folders are searched in the order of the options |
| `--seed <n>` | every run | the seed of the random numbers, a whole number (Java `long`). The same seed gives the same results, see [Random numbers](#random-numbers) |
| `--threads <n>` | every run | the number of threads that evaluate candidates in parallel or run other parallel work, such as the split `'kennard-stone-split'` of a generator, a positive integer. The default is the number of processors, and the results do not depend on it, see [Running a Search in Parallel](/docs/user/optimisers/#running-a-search-in-parallel) |
| `--logging <level>` | every run | the logging level `TRACE`, `DEBUG`, `INFO`, `WARN` (also `WARNING`), `ERROR` or `OFF`, in any case. The default is `ERROR` |
| `--jvm <option>` | every run, repeatable | one option of the Java virtual machine, e.g. `--jvm -Xmx4g`. It may contain spaces, e.g. `--jvm "-Dmy.file=/my data/file.txt"` |
| `--jdwp[=<[host:]port>]` | every run | waits for a Java debugger, see [Debugging with `--jdwp`](#debugging-with---jdwp) |
| `--folder <folder>` | every run | runs in the folder instead of the current folder |

* An option is `--name <value>` or `--name=<value>`, before or after the arguments of the command.
  The optional value of `--jdwp` needs `=`. Only `--jvm`, `--jdwp` and `--folder` may also come
  before the command.
* Relative paths of the file, of the options and of the EvoAl parameters are relative to the
  folder of the run: the folder of `--folder`, otherwise the current folder.
* After `--`, EvoAl parameters of the form `-B<name>=<value>` go to the application unchanged, e.g.
  [`core:override`](#overrides-of-the-configuration-file). Such a parameter must not set a name that
  an option or an argument of the command sets already, e.g. `--seed 1 -- -Bcore:seed=2`, else
  `evoal` ends with exit code 2. `core:override` can always be given.
* The launcher prints no command, and a run is one process that ends with the exit code of Java.
  The installation, the folder of the run and the files may have spaces in their paths.

A search with a trained surrogate runs with `evoal run` as well. Its OL file names the model file
(see [Surrogate](/docs/user/dsl/optimisation-language/#surrogate)). Before EvoAl 2027.4.0, there was the
script `evoal-search-with-surrogate.sh`. Use `evoal run <file.ol>` with `--training-data <file>`
instead, which only a
[training population](/docs/user/optimisers/#training-population-deevoalsurrogateoptimisation) without
`'training-file'` needs.

### Debugging with `--jdwp`

`--jdwp` makes Java wait for a Java debugger, e.g. that of an IDE, before EvoAl starts, so also
before EvoAl checks the other arguments. Without a value it waits on port 1044. The
value is `<port>` or `<host>:<port>` with a port from 1 to 65535, and an IPv6 host goes in brackets,
e.g. `--jdwp=5005` or `--jdwp='[::1]:5005'`. Any other value ends `evoal` with exit code 2 before
Java starts. Without a host, only this machine can connect.

**The host `*` (also `0.0.0.0`, `[::]` and `::`) opens the port on all network interfaces, and
anyone who reaches it can run code in EvoAl.** `evoal` prints a warning then. Quote `*` in the
shell, e.g. `--jdwp='*:5005'`. A debugger outside a Docker container can only connect to such a
port, so publish it only to your own machine:

```bash
docker run --rm -it -p 127.0.0.1:5005:5005 ghcr.io/evoaloss/evoal:nightly
evoal run search.ol --output output --jdwp='*:5005'
```

### The description of the options

`evoal run --describe` prints the commands, their applications and the options as JSON, for tools
that start EvoAl, such as the EvoAl Workbench. Its field `contract` is the version of the
description, `major.minor`, now `1.1`. Each option names the `kind` of its value (`integer`,
`long`, `file`, `folder` or `text`), the `values` that a tool offers (the logging levels of
`--logging`) and its `minimum` (1 for `--runs` and `--threads`), so a form needs no list of its own.
A renamed or removed option, another kind, fewer values or a higher minimum raise the major version.
A new option, a new kind, more values or a lower minimum raise the minor version. The
[README of core.main](https://github.com/EvoAlOSS/evoal-core/blob/develop/src/evoal/core/de.evoal.core.main/README.md#the-description-of-the-options)
describes the fields.

### The `-B` form

`evoal` also takes the EvoAl parameters of an application directly, with `--jvm`, `--jdwp` and
`--folder`:

```bash
evoal --folder run1 -Bcore:main=heuristic-search \
    -Boptimisation:optimisation-configuration-file=search.ol \
    -Boptimisation:evaluation-output-folder=output
```

`-Bcore:main` names the application. An application of a plugin that has no command of `evoal`,
e.g. of your own [custom main](/docs/developer/extending-evoal/custom-main/), starts this way, and so
does the repetition of a run from its [record](/docs/user/provenance-of-a-run/#repeating-a-run). `evoal --help` lists all applications and
their parameters.

## Start scripts

The start scripts are the older way to run EvoAl and still work. From EvoAl 2027.4.0 on, they are
wrappers of `evoal`. Every script takes the folder to run in (the *execution folder*) as its first
argument. The other paths are relative to it.

| Script | Arguments | Runs |
| ------ | --------- | ---- |
| `evoal-search.sh` | `<execution-folder> <ol-file> <output-folder> [EvoAl parameters]` | `evoal run <ol-file> --folder <execution-folder> --output <output-folder>` |
| `evoal-evaluate-search.sh` | `<execution-folder> <ol-file> <output-folder> <number-of-runs> [EvoAl parameters]` | the same with `--runs <number-of-runs>` |
| `evoal-training.sh` | `<execution-folder> <mll-file> [EvoAl parameters]` | `evoal run <mll-file> --folder <execution-folder>` |
| `evoal-pipeline.sh` | `<execution-folder> <pipeline-file> [EvoAl parameters]` | `evoal run <pipeline-file> --folder <execution-folder>` |
| `evoal-arff-to-ddl.sh` | `<execution-folder> <input.arff> <output.ddl> [EvoAl parameters]` | `evoal arff-to-ddl <input.arff> <output.ddl> --folder <execution-folder>` |
| `evoal-convert-arff.sh` | `<execution-folder> <input.arff> <specification.ddl> <output.json\|.csv\|.arff> [EvoAl parameters]` | `evoal convert-arff <input.arff> <specification.ddl> <output> --folder <execution-folder>` |
| `evoal-print-help.sh` | – | `evoal --help` |
| `evoal-credits.sh` | see [Credits and Licences](/docs/user/credits-and-licences/) | lists the libraries and the literature |
| `evoal-lang.sh` | see [Checking files without a run](#checking-files-without-a-run) | checks a configuration with the files that it imports, or exports their models |

A script passes its EvoAl parameters after `--`, and the [environment
variables](#settings-of-a-run) as options. `evoal-credits.sh` and `evoal-lang.sh` are no wrappers.

### Checking files without a run

From EvoAl 2027.4.0 on, `evoal-lang.sh` checks a configuration with every file that it imports, or
exports their models, without Java. It starts the command-line tool `evoal-lang` with the Node.js of
the release (`node/`) and the release as `--home`, so imported files are searched in the current
folder, in the folders of `--search-path <folder>` and in the jars of the release:

```bash
bash "$EVOAL_HOME/bin/evoal-lang.sh" check search.ol
bash "$EVOAL_HOME/bin/evoal-lang.sh" export search.ol --output exported
```

`check` prints the errors and warnings of the files, `export` writes their models into a new or
empty folder, and `--help` prints how the tool is called. `--override <text>` checks or exports the
configuration with a changed value, as [`core:override`](#overrides-of-the-configuration-file) of a
run does, and leaves the file as it is. It can be given several times. `--override-file <file>`
reads more overrides from a JSON array of strings, e.g. `["/algorithm/'size-of-population' := 40"]`,
and applies them after those of `--override`, so no override needs quoting for the shell:

```bash
bash "$EVOAL_HOME/bin/evoal-lang.sh" check search.ol --override "/algorithm/'size-of-population' := 40"
```

The exit code is 0 without errors, 1 with errors in the files or the overrides and 2 for wrong
arguments or a failure. An override file that cannot be read or holds no JSON array of strings is a
wrong argument, and `--override-file` cannot be repeated. It is also 2 if the release has no Node.js or no `evoal-lang`, or if its Node.js does not start on the system, e.g. in a package
of another platform. On Linux, Node.js needs the library `libatomic1`
(`apt-get install libatomic1` on Debian and Ubuntu), which minimal systems and container images
may lack.

From EvoAl 2027.4.0 on, a run reads its configuration files with the same tool and prints its
messages in the same form on standard error, e.g. `search.ol:12:5: error: …`.

## Parameters and exit codes

EvoAl checks all arguments before it reads a configuration file. From EvoAl 2027.4.0 on, the
launcher stops with exit code 2 and a message on standard error that names the option or the
argument if

* the command or an option is unknown. The message proposes the closest option, e.g. `--seed`
  for `--sed`,
* an option of a command comes before the command, e.g. `evoal --seed 1 run search.ol`. The
  message says that it belongs after the command,
* a value is missing or empty, or wrong: `--runs` and `--threads` need a positive integer,
  `--seed` a whole number, `--logging` a logging level, `--jvm` and `--folder` a value that is not
  empty and `--jdwp` a value as in [Debugging with `--jdwp`](#debugging-with---jdwp),
* an option is given twice that cannot be repeated, or is not valid for the run, e.g.
  `--training-data` with an MLL file or `--target-points` without `--runs`,
* `--output` is missing for an OL file,
* the file of `evoal run` has another extension than `.ol`, `.mll` or `.generator`, a command
  gets too few or too many arguments, or an input file does not exist,
* the folder of `--folder` does not exist,
* an EvoAl parameter comes before `--`, or one after `--` sets a name that an option or an
  argument of the command sets already, e.g. `--seed 1 -- -Bcore:seed=2`, or
* the installation lacks the plugin of the run or of an option, e.g. `--training-data` in a
  release without the surrogate plugins. The message names the option and the plugin.

For the EvoAl parameters, also in the [`-B` form](#the--b-form), EvoAl stops with exit code 2
and a message on standard error if

* a parameter is not of the form `-B<name>=<value>`, e.g. `-Bcore:seed` or `core:seed=42`,
* no installed plugin knows the name of a parameter. The message proposes the closest known
  names, e.g. `core:seed` for `-Bcore:sed=42`,
* the logging level of `core:logging` is unknown, or
* `-Bcore:main` is missing or names an application that is not installed. The message lists
  the installed applications. The commands and the scripts set it themselves.

A parameter given twice keeps its last value, except `core:override`, which can be given several
times (see [Overrides of the configuration file](#overrides-of-the-configuration-file)). The help
marks such a parameter as "(repeatable)".

The start scripts end with exit code 2 as well if their execution folder does not exist or is
empty (`""`), and if an EvoAl parameter sets the name of an environment variable that is set,
e.g. `-Bcore:seed=1` with `EVOAL_SEED`. Before EvoAl 2027.4.0, the variable won silently.

| Exit code | Meaning |
| --------- | ------- |
| 0 | the run succeeded |
| 1 | the application failed, e.g. because a file cannot be read, and the log names the application. A script also ends with 1 if its arguments do not match its usage, which it prints. From EvoAl 2027.4.0 on, a run also ends with 1 if the release has no Node.js or no `evoal-lang`, or if its Node.js does not run on the system, e.g. in a package of another platform or on a Linux without `libatomic1`, or if `evoal-lang` itself fails. The message is that of `evoal-lang.sh` or of the failure. |
| 2 | an option, an argument or a parameter is wrong, see above |
| 3 | a configuration file or an override has errors, which EvoAl prints (see [Checking files without a run](#checking-files-without-a-run)) |

## Overrides of the configuration file

From EvoAl 2027.4.0 on, the parameter `core:override` changes a value of the configuration file of
a run for this run only, without a copy of the file, e.g. for a series of runs with other budgets:

```bash
evoal run search.ol --output output/budget-150 -- \
    "-Bcore:override=/algorithm/'stopping-criteria'[evaluation-budget]/'maximum-evaluations' := 150"
```

The start scripts take it after their file arguments, e.g. `evoal-search.sh . search.ol
output/budget-150 "-Bcore:override=…"`.

An override has one of three forms:

| Override | Effect |
| -------- | ------ |
| `<path> := <expression>` | sets the value that the path selects. If the instance does not set the attribute, also one with a default, it adds the attribute. |
| `<path> += <expression>` | appends one element to an array. If the instance does not set the attribute, it adds `'<name>' := [<expression>];`, if the attribute is optional, required without a default or has the default `[]`. |
| `<path> -= <filters>` | removes the one element of the array that the filters select, e.g. `-= [2]` for the second element or `-= [iteration-count]` for the element of the type `'iteration-count'`. Without its last element the array is `[]`. `-=` never unsets an attribute. |

* The path is a [path expression](/docs/user/dsl/definition-language/#path-expressions) without
  `path "…"`, starting at the module of the file, e.g. `/algorithm/'size-of-population'`. It has to
  select exactly one place, else the message lists the places it found. The places that the file
  writes count first, an attribute that an instance does not set only if no written place matches.
  `*` and `//` walk only what the file writes.
* A value in a constant, in the default of a DL attribute or in an imported file is no target, and
  the message says what to set instead. A `document` or a `given` that a block leaves out is added
  with its keyword.
* A step of a pipeline is no value: an override cannot replace, add or remove one, but it can change
  a value inside a step.
* The overrides apply in the order of the command line, each to the result of the ones before it.
  Every check of the configuration then runs on the result. The file itself stays as it is.
* Only the configuration file of the run gets the overrides, not the files that it imports. The
  search, the evaluation of a search, the training and the pipeline apply them.
  `evoal arff-to-ddl` (and `evoal-arff-to-ddl.sh`), which reads no configuration file, stops with
  exit code 3 if overrides are given.
* An override that cannot be applied is an error of the configuration (exit code 3). Its message, and
  every message at a place that an override wrote, names the override with its line and column in
  the text of the override, e.g.
  `search.ol (override 1):1:12: error: The path "/algorithm/unknown" selects no place: …`.
* A search writes its results into a folder named after the OL file, so give each variant an output
  folder of its own, e.g. `output/budget-150`. Otherwise the next run replaces them.
* An override is one argument: always quote it in the shell. Inside double quotes, write a `"` of a
  string as `\"`.
* The [record of the run](/docs/user/provenance-of-a-run/) lists the overrides that the run applied.

The [`stopping-criteria` example](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.api/src/main/examples/stopping-criteria)
runs its search a second time with an override (`02-run-with-override.sh`).

## Settings of a run

The launcher `evoal` takes the settings of a run as [options](#the-launcher-evoal), e.g. `--seed`,
`--threads`, `--logging` and `--jvm`. Of the variables below, it reads only `EVOAL_HOME`, the
release to use, by default the release that contains `bin/evoal`.

The start scripts read these environment variables and pass them to `evoal` as options. From
EvoAl 2027.4.0 on, a variable that is set but empty counts as unset, except `EVOAL_DEBUG`:

| Variable | Effect | Option |
| -------- | ------ | ------ |
| `EVOAL_HOME` | the release to use, by default the release that contains the script | – |
| `EVOAL_SEED` | the seed of the random numbers (`-Bcore:seed`). The same seed gives the same results. | `--seed` |
| `EVOAL_THREADS` | the number of threads that evaluate candidates in parallel or run other parallel work, such as the split `'kennard-stone-split'` of a generator (`-Bcore:evaluation-threads`), see [Running a Search in Parallel](/docs/user/optimisers/#running-a-search-in-parallel). From EvoAl 2027.4.0 on, all six scripts that start a run read it. | `--threads` |
| `EVOAL_LOGGING` | the logging level `TRACE`, `DEBUG`, `INFO`, `WARN` (also `WARNING`), `ERROR` or `OFF`, in any case (`-Bcore:logging`). Without it, the level is `ERROR`. | `--logging` |
| `EVOAL_DEBUG` | if set, also to an empty value, Java waits for a debugger on port 1044 of this machine before EvoAl starts | `--jdwp` |
| `EVOAL_VM` | further options for the Java virtual machine, separated by spaces | one `--jvm` per word |

```bash
EVOAL_SEED=42 EVOAL_THREADS=4 bash "$EVOAL_HOME/bin/evoal-search.sh" . search.ol output
evoal run search.ol --output output --seed 42 --threads 4
```

The two lines run the same search. The scripts pass the values as they are, so a value with spaces
around it, e.g. `EVOAL_SEED=" 42"` or `EVOAL_THREADS="4 "`, ends with exit code 2. `EVOAL_VM` is
split at spaces and tabs without wildcard expansion, so an option that contains a space, e.g. a
path, needs `--jvm` of `evoal`.

A run outside a release, e.g. in the tests of a plugin or from an IDE, needs the environment
variable `EVOAL_LANG_HOME`, see [Extending EvoAl](/docs/developer/extending-evoal/#runs-outside-a-release).

## Random numbers

If a run draws random numbers and has no seed, EvoAl chooses one and prints it on standard error
with the way to repeat the run:

```text
EvoAl uses the random seed 123. Pass --seed 123, or -Bcore:seed=123 in the -B form, to repeat the run.
```

With a start script, set `EVOAL_SEED=123` instead.

The [record of the run](/docs/user/provenance-of-a-run/) holds the seed as well. A component of
a configuration that draws random numbers, e.g. the initialisation, an operator of an
evolutionary algorithm or a noisy function, has a stream of its own, named after the component
and the path of its configuration. So two instances of a component, e.g. two noisy parts of a
mixed function, draw different numbers. With the same seed, a component draws other numbers if
it moves to another place of the configuration, e.g. to another position of a list, or if a
new version of EvoAl renames an attribute on its path.

## Results

A search writes its results into a folder named after the OL file in the output folder, e.g.
`output/search` for `search.ol`: the files of its statistics writers (see
[Documentation](/docs/user/dsl/optimisation-language/#documentation)), e.g. the memory model, the
literature of the configuration (`citations.bib`) and the provenance of the run, which records
what is needed to verify and repeat it (see [Provenance of a Run](/docs/user/provenance-of-a-run/)).
