---
title: "Provenance of a Run"
permalink: /docs/user/provenance-of-a-run/
---

# Provenance of a Run

Every search, training and pipeline run of EvoAl, and every run of the ARFF tools, records what
it used, so that you can verify its results later and repeat the run: the EvoAl build, the
environment, the configuration files and the data files. It also writes the literature of the
methods it used.

## Where the record is

| Run | Folder of the record | Literature |
|---|---|---|
| Search (`evoal run <file.ol>`, also with `--runs`, or `evoal-search.sh`, `evoal-evaluate-search.sh`) | `<output>/<name of the OL file>/provenance/` | `citations.bib` in `<output>/<name of the OL file>/` |
| Training (`evoal run <file.mll>` or `evoal-training.sh`) | `provenance/<name of the MLL file>/` in the execution folder | `citations.bib` in the folder of the record |
| Pipeline (`evoal run <file.generator>` or `evoal-pipeline.sh`) | `provenance/<name of the generator file>/` in the execution folder | `citations.bib` in the folder of the record |
| ARFF conversion (`evoal convert-arff` or `evoal-convert-arff.sh`) | `provenance/<name of the output file>/` in the execution folder | `citations.bib` in the folder of the record |
| DDL from an ARFF file (`evoal arff-to-ddl` or `evoal-arff-to-ddl.sh`) | `provenance/<name of the DDL file>/` in the execution folder | `citations.bib` in the folder of the record |

The execution folder is the folder of `--folder` of [`evoal`](/docs/user/running-evoal/#the-launcher-evoal),
otherwise the current folder, or the first argument of a start script.

A later run with the same configuration file, or for the ARFF tools with the same output file
name, replaces the record. The record is written when the
application finished without an error. If the record cannot be written, EvoAl logs an error
and the run still ends with exit code 0.

## What the record contains

| File | Content |
|---|---|
| `environment.json` | EvoAl's version, the git commit it was built from, the commit time and whether the build had uncommitted changes (`dirty`). The application and its arguments, from EvoAl 2027.4.0 on the overrides that the application applied to its configuration file (`overrides`, missing without applied overrides, see [Overrides of the configuration file](/docs/user/running-evoal/#overrides-of-the-configuration-file)), the seed, start and end. Java version and vendor, from EvoAl 2027.4.0 on the arguments of the Java virtual machine (`java.arguments`, see [Arguments of the Java virtual machine](#arguments-of-the-java-virtual-machine)) and the version of Node.js that read the configuration files (`node`), the operating system and its architecture. The `EVOAL_*` environment variables. Every jar of the installation (`modules`) with its Java module, version and SHA-256. |
| `files.json` | Every file of the run with its role (`configuration`, `input` or `output`), size and SHA-256: the configuration files and their imports, the data files the run read (e.g. training data, a model file of a surrogate, a template, the files of a memory model) and the files it wrote (e.g. a model file, generated data). |
| `configuration/` | Copies of the configuration files and the files they import, see [Copies of the configuration files](#copies-of-the-configuration-files). |

### Paths in the record

The record holds no absolute path, which could contain a user name. EvoAl records neither the
user name nor the host name nor `EVOAL_HOME`. The jars of `modules` are relative to the
installation. The arguments, the arguments of the Java virtual machine and the `EVOAL_*`
variables of `environment.json` keep relative paths as they are and write an absolute path as
follows:

| Absolute path | Recorded as |
|---|---|
| below the execution folder | relative to it, e.g. `data/train.csv` |
| below the installation | `${EVOAL_HOME}/…` |
| below the user's home | `~/…` |
| any other path | `<absolute>/<file name>` |

If a path lies below several of these folders, e.g. with the execution folder in the home, the
innermost folder counts. EvoAl rewrites the value after the `=` of an argument, every word of
`EVOAL_VM`, the absolute paths in the arguments of the Java virtual machine and every entry of a
path list such as `core:search-path`, also a path with a space below the three folders.

The path of an override starts with `/` like an absolute path, so EvoAl rewrites only the content of
the string literals of an override, in `overrides` and in an argument `-Bcore:override=…`, e.g.
`/problem/'file' := "~/data.csv"`. `overrides` lists only the overrides that the run applied, in their
order. The [memory model](/docs/user/dsl/optimisation-language/#documentation) of a search lists them
in the same form as `setup.overrides` of `execution-information.json`. The copies of the
configuration files are the files as they are, without the overrides.

The files of `files.json` keep their paths relative to the execution folder, also above it,
e.g. `../shared/x.ddl`. Only a path that would enter the user's home or the installation from
outside is written as `~/…` or `${EVOAL_HOME}/…`, and a file on another drive as
`<absolute>/<file name>`.

### Arguments of the Java virtual machine

From EvoAl 2027.4.0 on, `java.arguments` of `environment.json` lists the arguments of the Java
virtual machine of the run as Java got them: the options of `--jvm` of
[`evoal`](/docs/user/running-evoal/#the-launcher-evoal) or of `EVOAL_VM`, the debugger agent of
`--jdwp` or `EVOAL_DEBUG`, and the options that the release adds itself, e.g. the module path. Their
absolute paths are rewritten as above. The address of the debugger keeps only its port, e.g.
`address=5005` for `--jdwp=buildhost:5005`, so the record holds no host name. The other options are
recorded as they are given, as `EVOAL_VM` was before, so a secret, e.g. a password in a `-D`
option, does not belong in `--jvm` or `EVOAL_VM`.

### Copies of the configuration files

`configuration/` holds a copy of every configuration file of the run and of the files it
imports. A file in the execution folder keeps its relative path. A file outside it is copied
below `configuration/external/`, whose first folder says where the rest of the path starts:

| First folder | File | In `files.json` | Copy |
|---|---|---|---|
| `up-<n>` | above the execution folder, `<n>` is the number of `..` | `../shared/x.ddl` | `configuration/external/up-1/shared/x.ddl` |
| `home` | in the user's home, with the execution folder outside it | `~/models/x.ddl` | `configuration/external/home/models/x.ddl` |
| `installation` | in the installation, with the execution folder outside it | `${EVOAL_HOME}/models/x.ddl` | `configuration/external/installation/models/x.ddl` |
| `drive-<d>` | on another drive, e.g. `D:\models\x.ddl` | `<absolute>/x.ddl` | `configuration/external/drive-D/models/x.ddl` |

So two files of one name never share a copy.

The definitions of the plugins (`.dl` files) are not copied: they are part of the jars, whose
hashes the record holds.

## Literature

`citations.bib` contains the BibTeX entries of the methods the run used, each once: the EvoAl
paper first, then the sources of every DL type of the configuration with its super types, and the
citations the plugins ask for. For a search, see
[Literature of a run](/docs/user/dsl/optimisation-language/#literature-of-a-run).

- A **training** run cites the types of its use cases, e.g. the machine learning method with its
  kernel, and the functions that its file calls, e.g. the measure `'R²'`. The model file
  records the types as `definitions`, but not the functions.
- A **search or pipeline that uses a surrogate model** (`surrogate` as fitness function,
  `'trained-model'` in a pipeline) also cites the types recorded in the model file: the method,
  the types of its training (`definitions`) and of its prediction pipeline. A model file written
  before the types were recorded gives only the method and the prediction pipeline.
- A **pipeline** run cites the types of its components, e.g. a copula or a Sobol' sequence, and the
  functions that its file calls.
- A run of the **ARFF tools** cites EvoAl and WEKA, which reads the ARFF file.

## Repeating a run

1. **Same EvoAl.** Compare the `modules` of `environment.json` with your installation, e.g. with
   `sha256sum modules/*.jar plugins/*/*.jar`. Two builds of the same commit give the same jars,
   so a build from the recorded `commit` (with `dirty` false) can be checked this way as well.
   A SNAPSHOT version alone does not identify a build: compare the commit and the hashes.
2. **Same configuration.** Run from a copy of `configuration/` as the execution folder. Put the
   copies below `configuration/external/` at the places that `files.json` names.
3. **Same data.** Check the `input` files of `files.json` against their hashes.
4. **Same seed.** Pass the recorded `seed`, e.g. `-Bcore:seed=42` or `EVOAL_SEED=42`, also a seed
   that EvoAl chose, and the recorded `arguments`. Replace `${EVOAL_HOME}`, `~` and `<absolute>` in
   them by the folders of your machine. From EvoAl 2027.4.0 on, the recorded `arguments` are those
   of the [`-B` form](/docs/user/running-evoal/#the--b-form), also for a run of `evoal run` or of a
   start script, so the run repeats as `evoal --folder <copy of configuration> <arguments>`, with
   `-Bcore:seed=<seed>` added if they do not set the seed. Add the options of the Java virtual
   machine of `java.arguments` that the run needs, e.g. `--jvm -Xss16m`.

EvoAl's own computations give the same results on every platform. Libraries with native code can
differ between platforms, e.g. the linear algebra of some surrogate models. Compare `os` and
`java` of the record in that case. Compare the `output` files of `files.json` with the files of
the repeated run to confirm the repetition.

A repeated search gives the same results, but other times. The
[memory model](/docs/user/dsl/optimisation-language/#documentation) records when the run started
(`run.start`), when every iteration finished (`iteration.end`, also a column of
`metrics-per-iteration.csv`) and when the run finished (`run.end`). These values differ in every run,
so compare these files without them. `start` and `end` of `environment.json` are the times of the
record, not of a run: the record starts with the application and ends when it is written, so it
spans the whole execution, with the setup, all repetitions and targets of an evaluation and the end
of the application. They therefore differ from `run.start` and `run.end` of every run.
