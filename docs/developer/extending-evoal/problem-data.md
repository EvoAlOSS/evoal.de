---
title: "Problem Data"
permalink: /docs/developer/extending-evoal/problem-data/
---

A problem can give data of its own with the clause `given` of the
[Optimisation Language](/docs/user/dsl/optimisation-language/#problem-data), e.g. the graph of a
routing problem or the reference table of a regression. This page describes how a plugin defines
a type of such data, how its components read the data and how a problem data provider prepares
it once per run. The
[README of `de.evoal.optimisation.api`](https://github.com/EvoAlOSS/evoal-core/blob/develop/src/evoal/plugins/de.evoal.optimisation.api/README.md#problem-data)
gives the same rules next to the code.

## DL: the type of the data

The data is one object of a DL type that extends the abstract type `'problem-data'` of
`de.evoal.optimisation.core`. The type declares the attributes that a problem sets in `given`.
The type `'tsp-graph'` below is an example and not part of EvoAl:

```text
import "definitions" from 'de.evoal.optimisation.core';

module routing {
  /**
   * The cities and distances of a travelling salesperson problem, read from a file.
   */
  type 'tsp-graph' extends 'problem-data' {
    /**
     * The file with the graph.
     */
    file : string;
  }
}
```

The problem then gives an object of the type after its goals:

```text
specify problem 'tour' {
  search for data 'tour'
  map with 'tour-length' {}
  and minimise data 'length'
  given 'tsp-graph' { file := "cities.txt"; }
}
```

An object of a type that does not extend `'problem-data'` is rejected when EvoAl loads the
configuration.

## Reading the data

The runtime model holds the object as `problemData` of the problem, a `Configuration` of its
type. A component injects it like any other
[configuration value](/docs/developer/documentation/blackboard/#injecting-configuration-values):

```java
@Inject
@ConfigurationValue(entry = OptimisationBlackboardEntries.OPTIMISATION_CONFIGURATION,
                    access = "problem.problemData")
private Configuration data;
```

Without `given` the value is `null` and the log has a warning. All runs of a configuration share
the object, so components only read it and never change it.

## Writing a problem data provider

A type of problem data may have a provider that prepares the data once per run, e.g. reads the
graph from its file. The provider is a CDI bean that

* is named after the fully qualified name of the type, `@Named("<module>.<type>")`,
* is `@RunScoped`, so that every run prepares the data anew and a nested optimisation gets its
  own instance,
* extends `AbstractProblemDataProvider` of `de.evoal.optimisation.api.model` and prepares the
  data in `prepare`,
* calls `requireInitialised()` in every method that gives prepared data.

```java
import jakarta.inject.Inject;
import jakarta.inject.Named;

import org.eclipse.emf.ecore.EObject;

import de.evoal.core.api.cdi.RunScoped;
import de.evoal.core.api.utils.AttributeHelper;
import de.evoal.models.core.exceptions.InitializationException;
import de.evoal.optimisation.api.model.AbstractProblemDataProvider;

@RunScoped
@Named("routing.tsp-graph")
public class TspGraphProvider extends AbstractProblemDataProvider {
    @Inject
    private AttributeHelper helper;

    private Graph graph;

    @Override
    protected void prepare(final EObject configuration) throws InitializationException {
        final String file = helper.lookup(configuration, "file");
        graph = Graph.read(file);
    }

    public Graph graph() {
        requireInitialised();

        return graph;
    }
}
```

Components inject the concrete class, e.g. `@Inject TspGraphProvider graph;`, and get the
instance of their run. The threads that evaluate the candidates of a run share it, so the
prepared data must not change after `prepare`. Like every bean of a plugin, the provider needs
the `beans.xml` and the `opens` of its package described in
[Definitions](/docs/developer/extending-evoal/definitions/#the-java-class).

## Lookup at the start of a run

At the start of every run, `SearchRunner` looks up the provider and initialises it with the data,
before the fitness pipeline and the algorithm are created. So their components can already use
the data in `init`. The lookup goes from the type of the data up its DL supertypes to
`'problem-data'`: the data of `'my-tsp' extends 'tsp-graph'` gets the provider of `'tsp-graph'`.

* At most one type of the chain from the type of the data up to `'problem-data'` may have a
  provider. Components inject the concrete provider class, which a provider of a subtype would
  make ambiguous. Two providers in one chain stop the run with a message that names both types
  and both provider classes.
* A type without a provider is allowed. The run logs it, and components read the configuration
  themselves.
* A provider that is not `@RunScoped`, that cannot be created or that fails in `prepare` stops
  the run with a message that names the problem and the type.
* A component that asks a provider for data that the problem does not give gets an
  `IllegalStateException` from `requireInitialised()`.
