---
title: "Custom Main"
permalink: /docs/developer/extending-evoal/custom-main/
---

To create your own application using EvoAl, you can create a custom main class.
Therefore, you implement the `MainClass` and annotate the class with `@Application`: its name
selects the main class on the command line, and its documentation is printed by
`bin/evoal --help` (or `bin/evoal-print-help.sh`).

```java
import jakarta.enterprise.context.ApplicationScoped;

import de.evoal.core.api.cdi.Application;
import de.evoal.core.api.cdi.MainClass;

@ApplicationScoped
@Application(
        name = DataGenerator.NAME,
        documentation = """
Generates the data of my experiment.
""")
public class DataGenerator implements MainClass {
    /**
     * The name of the application, the value of -Bcore:main.
     */
    public static final String NAME = "com.example.optimisation.my-main";

    @Override
    public void run() {
        // your main application code goes here
    }
}
```

You have to pass the parameter `-Bcore:main=com.example.optimisation.my-main` to EvoAl, so it creates, initialises, and starts your main class. From EvoAl 2027.4.0 on, the launcher passes it on in its [`-B` form](/docs/user/running-evoal/#the--b-form), e.g. `bin/evoal --folder run1 -Bcore:main=com.example.optimisation.my-main`, with its options `--jvm`, `--jdwp` and `--folder`.
Without `-Bcore:main`, or with the name of an application that is not installed, EvoAl ends with exit code 2 and lists the installed applications.
If `run` throws, EvoAl logs `The application '<name>' failed.` and ends with exit code 1.

The parameters your application reads are declared in a class that implements
`BlackboardEntries`. A field annotated with `@Commandline` is listed by the help under the
applications that `main` names (`main = ""` lists it under the general parameters):

```java
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Named;

import de.evoal.core.api.board.BlackboardEntries;
import de.evoal.core.api.cdi.Commandline;

@ApplicationScoped
@Named("com.example.optimisation.my-entries")
public class MyEntries implements BlackboardEntries {
    @Commandline(main = DataGenerator.NAME, name = "my:output-file", doc = "The file the data is written to.")
    public static final String OUTPUT_FILE = "my:output-file";
}
```

Use the name constant of the application in `main`, so that a typo does not compile. If a
`main` names an application that is not installed, the help logs an error.

Declare every key that your application reads from the command line this way. EvoAl accepts on
the command line only `core:main` and the keys of the `@Commandline` fields of the installed
plugins. Any other key ends EvoAl with exit code 2 before the application starts, and the
message proposes the closest known keys, e.g. `my:output-file` for `-Bmy:output-fil=data.csv`.

A parameter that can be given several times is declared with `repeatable = true`. Its entry is then
the list of its values in the order of the command line, and the help prints "(repeatable)" after its
doc. Every other key keeps its last value.

## Overrides of the configuration file

From EvoAl 2027.4.0 on, `core:override` changes values of the configuration file of an application
(see [Running EvoAl](/docs/user/running-evoal/#overrides-of-the-configuration-file)). The entry point
of the application passes the overrides with its own configuration file to the loader of the
language, e.g. `OptimisationModuleLoader` or `GeneratorModuleLoader`:

```java
final List<String> overrides = Overrides.of(board);
final GeneratorModule module = loader.load(configurationFile, overrides);
```

`Overrides.of(board)` gives the overrides in the order of the command line, an empty list if there are
none. `ModuleLoaderBase.load(file, overrides)` lets `evoal-lang` apply them to the text of the file
before its checks, so an override that cannot be applied ends EvoAl with exit code 3. A load with
overrides binds them as applied (`core:applied-overrides`), and the record of the run lists them. Every
other load, e.g. `load(file)`, gets none, also the files that the configuration imports. A search
passes them to `SearchRunner.setUp(file, overrides)`.

An application without a configuration file calls `Overrides.rejectIfGiven(board, NAME)` at the start
of `run`. If the command line gives overrides, it logs
`<name> applies no overrides, but core:override is given.` and ends EvoAl with exit code 3, so that
no override is left out without a word.
