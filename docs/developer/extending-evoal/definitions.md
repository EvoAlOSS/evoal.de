---
title: "Definitions"
permalink: /docs/developer/extending-evoal/definitions/
---

Every component that a configuration can name, e.g. an optimisation function, an operator or a
statistics writer, has a type in the [Definition Language](/docs/user/dsl/definition-language/) (DL).
The type declares the attributes of the component and their checks; the configurations in the
other languages instantiate it. This page describes how a plugin connects its DL types to its
Java classes; the language itself (types, attributes, annotations, functions) is described on the
[Definition Language](/docs/user/dsl/definition-language/) page.

## The DL file

The DL file of a plugin lies in its resources, in the folder of the module name: the module
`com.example.functions` is the file `src/main/resources/com/example/functions.dl` (the last
segment of the name is the file name). EvoAl reads the DL files from the plugin jars when a
configuration imports them (`import "definitions" from 'com.example.functions';`), so the
package of the folder has to be open in the `module-info.java` of the plugin:

```java
module com.example.plugin {
    requires de.evoal.models; // the EMF models of the runtime and of the languages
    // ...
    opens com.example; // the DL files
}
```

From EvoAl 2027.4.0 on, the module `de.evoal.models` contains the models of the runtime, e.g.
`TypedEObject` and `OptimisationFunction`, and passes on the models of the languages
(`de.evoal.languages`) and EMF. Maven finds both modules through the parent `core.plugin`, so the
plugin declares no dependency on them.

A type extends the base type of its kind, e.g. `'fitness-function'` for an optimisation
function, `mutation` for a mutation of the evolutionary algorithm, `'statistics-writer'` for a
statistics writer, `'candidate-check'` for a candidate check, `'problem-data'` for the data
that a problem gives with `given` (see [Problem Data](/docs/developer/extending-evoal/problem-data/)),
`'model-to-text'` for a readable text of a model that the memory model writes (a bean that
implements `ModelToText` and turns the root object of the model into a text in `transform`, see
[Readable Texts of Models](/docs/user/dsl/optimisation-language/#readable-texts-of-models)),
or `'algorithm'` for an optimisation algorithm (see [Writing an Optimisation Algorithm](/docs/developer/extending-evoal/optimisation-algorithm/)).
Its documentation comments describe the component for the users.
A statistics writer type whose writer always writes the same output files carries the annotation
`@OncePerRun {}`, with `per` and a path that tells the outputs apart if there are several, e.g.
`@OncePerRun { per := path "feature"; }` of `'model-xmi'`, which writes one folder per feature, so
that the editor and `evoal-lang` report a run that lists it twice.
A type cannot extend a final type, e.g. `variable` of genetic programming or the tree method
`grow`, which the Java code knows by their exact names, and no configuration can write an
instance of a type with the annotation `@Internal {}`, e.g. `'limit'`, which only EvoAl creates
(see [Structured types](/docs/user/dsl/definition-language/#structured-types)). Declare a type of
the plugin as `final type` if its Java code looks for the type by its exact name, so that a subtype
is reported in the DL file instead of failing during the run.

```text
import "definitions" from 'de.evoal.optimisation.core';

module com.example.functions {
  /**
   * The sum of the squares of all search variables.
   */
  type 'sum-of-squares' extends 'fitness-function' {
    /**
     * The objective that gets the sum.
     */
    objective : data;
  }
}
```

## The Java class

The component is a CDI bean named after the module and the type, `<module>.<type>`. EvoAl creates
it when a configuration names the type and passes the configuration, the instance of the DL type,
to `init`. `AttributeHelper.lookup` reads an attribute; an attribute of type `data` gives the
feature of the data, which the class looks up in its space:

```java
@Dependent
@Named("com.example.functions.sum-of-squares")
public class SumOfSquares extends OptimisationFunctionImpl {
    @Inject
    private AttributeHelper attributes;

    @Inject @Named("optimisation-space")
    private Space optimisationSpace;

    private EStructuralFeature objective;

    @Override
    public OptimisationFunction init(final EObject configuration) {
        final EStructuralFeature data = attributes.lookup(configuration, "objective");
        objective = optimisationSpace.find(data.getName()).orElseThrow();

        return this;
    }

    @Override
    public TypedEObject evaluate(final TypedEObject candidate) {
        double sum = 0.0;
        for(final EStructuralFeature feature : candidate.eSpace()) {
            final double x = candidate.eGetAsDouble(feature);
            sum += x * x;
        }

        final TypedEObject result = optimisationSpace.newEObject();
        result.eSet(objective, NumericConversions.toType(sum, objective.getEType()));

        return result;
    }

    @Override
    public boolean isThreadSafe() {
        return true;
    }
}
```

* The plugin needs a `META-INF/beans.xml`, so CDI finds its beans, and every package with beans
  needs `opens <package> to weld.core.impl;` in the `module-info.java`; without it, every run
  fails with an `InaccessibleObjectException`.
* An optimisation function is evaluated in parallel only if `isThreadSafe()` returns `true`: then
  `evaluate` may only read what `init` set up and has to draw random numbers from the task stream
  of the evaluation (`RandomService.taskRandom`). Name the stream in `init` with
  `RandomService.streamName(<name of the function>, configuration)`, so that two instances of
  the function draw different numbers. The
  [README of `de.evoal.optimisation.api`](https://github.com/EvoAlOSS/evoal-core/blob/develop/src/evoal/plugins/de.evoal.optimisation.api/README.md#thread-safe-optimisation-functions)
  lists the rules.
* A benchmark of the generator (a type that extends `benchmark` of `de.evoal.pipeline.benchmarks`)
  is a pipeline component with `isThreadSafe()` of its own (default `false`). A
  `'benchmark-function'` is evaluated in parallel only if all its benchmarks return `true`, so a
  benchmark of a plugin without an `isThreadSafe` override is evaluated sequentially.
* An optional attribute without a default that is not set has no value: `lookup` gives `null`
  and logs a warning. Test it with `eIsSet` before `lookup` to avoid the warning, and use
  `lookupRequired` for a value that the component cannot do without: it stops with a message
  that names the attribute and the type.

The configuration then uses the type like every other function:

```text
import "definitions" from 'com.example.functions';

'optimisation-function' := 'sum-of-squares' { objective := data 'y'; };
```

## Checks in the DL

Write the checks of the attributes as annotations of the DL type instead of Java code, so the
configuration is checked when it is loaded and the users see the rules in the DL file:

* constraint annotations such as `@LowerBoundary` and `@UpperBoundary` for the values of
  attributes, `@MinimumNumberOfElements` and `@MaximumNumberOfElements` for arrays;
* requirement annotations such as `@Requires`, `@Excludes`, `@RequiresScale` and
  `@RequiresRepresentation` for the configuration around the component, e.g. the scale of the
  search variables it works on;
* `@RequiresOneEntryPerData` for a list with one entry for each data, e.g. the step sizes of the
  search variables, and `@FitsRepresentation` for values that have to fit their data.

The [Definition Language](/docs/user/dsl/definition-language/#constraint-annotations) page lists them.

## Literature and credits

`@Literature { keys := ["kennedy1995particle"]; }` on a type names the publications the
component implements. The BibTeX entries lie in `META-INF/evoal/credits.bib` of the plugin, and
`META-INF/evoal/credits.json` lists the citations and the libraries of the plugin. A run writes
the literature of its configuration into `citations.bib` of its output folder; see
[Credits and Licences](/docs/user/credits-and-licences/#credits-of-your-own-plugin).

## A plugin outside the core repository

The [EvoAl template](https://github.com/EvoAlOSS/evoal-template) is a
Maven project for a plugin of your own: the module declaration, `beans.xml`, a DL file, a
component with a unit test, the credits and a usage example. A plugin of the core repository is registered as described in
[Writing an Optimisation Algorithm](/docs/developer/extending-evoal/optimisation-algorithm/#the-plugin).

### Unit tests with DSL files

The module `core.junit` of EvoAl loads the DSL files of a unit test. Add it in test scope (the
template inherits the version of EvoAl from its parent `core.plugin`):

```xml
<dependency>
    <groupId>de.evoal</groupId>
    <artifactId>core.junit</artifactId>
    <version>${project.parent.version}</version>
    <scope>test</scope>
</dependency>
```

`LanguageHelper` reads a file of the test's class path (`src/test/resources`) or parses a text.
The extension of the file name selects the language (`ddl`, `dl`, `generator`, `mll`, `ol`):

```java
final OptimisationModule search = LanguageHelper.loadFromClasspath("com/example/search.ol");

final DataDescriptionModule data = LanguageHelper.parse("data.ddl", """
        module 'data' {
            data:
                quotient real data 'x';
        }
        """);
```

Both resolve all references, also those of imported files, and fail with the file, the line and
the text of each error. `loadFromFile(path)` reads a file of the file system, whose imports still
come from the class path. `loadFromFile(path, overrides)` reads it after the overrides changed its
values, as [`core:override`](/docs/user/running-evoal/#overrides-of-the-configuration-file) does for a
run.

From EvoAl 2027.4.0 on, the helper reads the files with `evoal-lang`, as a run does. It applies all
checks of a configuration, e.g. of annotations and scales, and the name of the module has to match
the file name, as in `data.ddl` above. The tests need the environment variable `EVOAL_LANG_HOME`,
which names a folder with Node.js and `evoal-lang` as an absolute path, e.g. a release of EvoAl:

```bash
export EVOAL_LANG_HOME=<release>
mvn verify
```

Without it, every test that loads a DSL file fails. Instead of a release, the script
[`ci/setup-evoal-lang.sh`](https://github.com/EvoAlOSS/evoal-core/blob/develop/ci/setup-evoal-lang.sh)
of the core repository fills such a folder.

`ResourceUtils.copyFromClasspath` copies test resources into a folder for code that reads files.
