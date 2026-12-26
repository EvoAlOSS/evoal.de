---
title: "Architecture"
permalink: /docs/developer/documentation/architecture/
---

EvoAl core implementation consists of multiple modules (realised as Maven projects) that provide different APIs and functionality. In the following, we will sketch the currently existing modules, their purpose, and their dependencies (among each other).

```mermaid
flowchart LR
    languages
    models
    core.language
    core.main
    core.junit
    core.arff
    generator.main
    optimisation.api
    optimisation.cma_es
    optimisation.ea
    optimisation.gp
    optimisation.local_search
    optimisation.pso
    optimisation.random_search
    surrogate.api
    surrogate.knn
    surrogate.simple
    surrogate.smile
    surrogate.adaption

    models --> languages
    core.language --> languages
    core.junit --> core.language
    core.main --> core.language
    core.main --> models

    core.arff --> core.main
    core.main -.->|test| core.junit

    generator.main --> core.main
    generator.main --> optimisation.api

    optimisation.api --> core.main
    optimisation.api --> core.language
    optimisation.cma_es --> optimisation.api
    optimisation.ea --> optimisation.api
    optimisation.gp --> optimisation.api
    optimisation.local_search --> optimisation.api
    optimisation.pso --> optimisation.api
    optimisation.random_search --> optimisation.api

    surrogate.api --> core.main
    surrogate.api --> optimisation.api
    surrogate.knn --> surrogate.api
    surrogate.simple --> surrogate.api
    surrogate.smile --> surrogate.api
    surrogate.adaption --> surrogate.api
    surrogate.adaption --> surrogate.smile
    surrogate.adaption --> optimisation.api
```


### languages and models
The modules `languages` (`de.evoal.languages`) and `models` (`de.evoal.models`) contain the EMF models of EvoAl: `languages` those of the DSLs, with the evaluation of their expressions, and `models` those of the runtime, e.g. of the optimisation and its memory. `models` passes `languages` and EMF on to the modules that require it. Every plugin has both as dependencies (not shown in the overview).

### core.language
The module `core.language` reads configurations: it starts the command-line tool `evoal-lang`, which checks the DSL files and exports their models, and reads the exported models. It needs neither CDI nor `core.main`.

### core.main
The module `core.main` contains the most fundamental concepts of EvoAl, such as the [Blackboard](/docs/developer/documentation/blackboard/), the CDI orchestration, model handling, and DSL handling. This module contains no optimisation or machine-learning-specific code to keep EvoAl as flexible as possible.

### core.junit
The module `core.junit` contains the helpers for unit tests: `LanguageHelper` loads and parses DSL files with `evoal-lang`, `ResourceUtils` copies test resources into a folder. It depends only on `core.language` and the languages. core.main and the plugins use it in test scope (the dotted edge), see [Unit tests with DSL files](/docs/developer/extending-evoal/definitions/#unit-tests-with-dsl-files).

### releng.jacoco and releng.regressions
The modules `releng.jacoco` and `releng.regressions` (not shown in the overview) are technical: `releng.jacoco` collects the code coverage of all modules, and `releng.regressions` runs the regressions and the examples of all plugins against a local release and compares their output with the stored references.

### core.arff
The module `core.arff` contains code to support the Weka ARFF format for datasets.

### generator.main
The module `generator.main` runs the pipelines of the [Generator DSL](/docs/user/dsl/generator-language/): it generates, reads, filters and writes data with pipelines of steps, e.g. data drawn from distributions, sequences or the values of a function.
The benchmark functions of the optimisation domain, e.g. `ackley` or `zdt1`, are some of these steps, and the `'benchmark-function'` makes them the optimisation function of a search.

### optimisation.api
The module `optimisation.api` provides the core concepts that are common to all optimisation algorithms, such as fitness functions, initial population providers, and so on.
Any optimisation algorithm uses these elements to be able to reuse existing implementations and extensions, such as benchmark functions or surrogate models.

### optimisation.cma_es
The module `optimisation.cma_es` implements the covariance matrix adaptation evolution strategy (CMA-ES).

### optimisation.ea
The module `optimisation.ea` implements the evolutionary algorithm on the step model of `optimisation.api`: chromosomes, variation operators, selections, and replacements, including NSGA-II and model chromosomes.

### optimisation.gp
The module `optimisation.gp` provides genetic programming for symbolic regression: the function set, an evaluator and the fitness of a searched expression.

### optimisation.local_search
The module `optimisation.local_search` implements hill climbing, simulated annealing and threshold accepting.

### optimisation.pso
The particle swarm optimisation algorithm is implemented in the module `optimisation.pso`.

### optimisation.random_search
The module `optimisation.random_search` implements random search, the simplest algorithm on the step model.

### surrogate.api
API and default implementations for surrogate learning (and usage) can be found in the `surrogate.api` module.
The module parses the training specification, loads data, starts the training process, and calls quality of fit calculators.

### surrogate.knn
The module `surrogate.knn` implements k-nearest-neighbour regression.

### surrogate.simple
The module `surrogate.simple` implements simple model learners with one input: linear and polynomial regression, and the identity as a baseline.

### surrogate.smile
The module `surrogate.smile` uses the SMILE library to offer *support vector regression*, *Gaussian process regression* and *gradient boosting*.

### surrogate.adaption
Surrogate adaption techniques, based on the density of training data or the prediction interval are implemented in the module `surrogate.adaption`.
