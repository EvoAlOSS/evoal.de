---
title: "Optimisers"
permalink: /docs/user/optimisers/
---

EvoAl supports different optimisers, which are described in this section. While the algorithms work differently, they have common aspects. The following describes these common aspects, while the optimiser-specific aspects are described in the corresponding sub-pages: the
[Evolutionary Algorithm (EA)](/docs/user/optimisers/evolutionary-algorithm/),
[Particle Swarm Optimisation (PSO)](/docs/user/optimisers/particle-swarm-optimiser/),
[Genetic Programming (GP)](/docs/user/optimisers/genetic-programming/) and the
[Covariance Matrix Adaptation Evolution Strategy (CMA-ES)](/docs/user/optimisers/cma-es/). The configuration of all
algorithms, including local search and random search, is described in the section
[Algorithms](/docs/user/dsl/optimisation-language/#algorithms) of the Optimisation Language.

```mermaid
flowchart TD
  initial[Initial Population Generation]

  fitness[Fitness Evaluation]

  stopping[\Check stopping criteria/]
  selection[Offspring Selection]
  alteration[Alteration Process]
  
  result[\Resulting Individual\]

  initial --> fitness
  fitness --> stopping
  stopping -->|false| selection
  selection --> alteration
  alteration --> fitness
  stopping -->|true| result
```

The following definitions show the common aspects of all algorithms:

```
abstract type algorithm extends configuration {
    'initialisation'        : instance 'initial-population';
    'optimisation-function' : instance 'fitness-function';
    'comparator'            : instance comparator;
    'stopping-criteria'     : array instance 'stopping-criterion';
    'fitness-pipeline'      : array instance 'fitness-step' := [];
    'candidate-checks'      : array instance 'candidate-check' := [];
    'constraint-measure'    : instance 'constraint-measure' := 'exact-measure' {};
    'evaluation-strategy'   : instance 'evaluation-strategy' := 'single-evaluation' {};
}
```

| Attribute | Meaning |
|---|---|
| `'initialisation'` | where the initial candidates come from (see below) |
| `'optimisation-function'` | the function that evaluates a candidate, e.g. the problem's function or a surrogate |
| `'comparator'` | how two candidates are compared by their fitness |
| `'stopping-criteria'` | when the run stops: after the first iteration in which one of them is satisfied |
| `'fitness-pipeline'` | further steps that compute the fitness from the objectives, e.g. a weighted sum or a constraint penalty |
| `'candidate-checks'` | tests of candidates with a reaction to a failure |
| `'constraint-measure'` | how far a candidate violates the constraints of the DDL |
| `'evaluation-strategy'` | how often a candidate is evaluated, e.g. several times for a noisy function |

The section [Configuring an Algorithm](/docs/user/dsl/optimisation-language/#configuring-an-algorithm)
of the Optimisation Language describes them in detail.

## Running a Search in Parallel

EvoAl evaluates the candidates of an iteration on several threads. The number of threads
is set with the option `--threads <n>` of [`evoal`](/docs/user/running-evoal/#the-launcher-evoal),
with the environment variable `EVOAL_THREADS` of the start scripts or with the
parameter `-Bcore:evaluation-threads=<n>`. The default is the number of
processors. The same setting gives the threads of the split `'kennard-stone-split'` of a
generator:

```bash
evoal run search.ol --output output --threads 4
EVOAL_THREADS=4 bash "$EVOAL_HOME/bin/evoal-search.sh" . search.ol output
```

The result does not depend on the number of threads: with the same seed (`--seed` or `EVOAL_SEED`),
a search gives the same output with 1 or 64 threads, except the times of the run (`run.start`,
`iteration.end` and `run.end`, see
[Documentation](/docs/user/dsl/optimisation-language/#documentation)), which differ in every run.
Random search, the evolutionary algorithm (also with genetic programming), particle swarm
optimisation and CMA-ES evaluate in parallel, and particle swarm optimisation also moves its
particles in parallel. Local search evaluates one neighbour after the other, unless
`'block-evaluation'` evaluates blocks of neighbours together (see
[Evaluating the Neighbours](/docs/user/dsl/optimisation-language/#evaluating-the-neighbours)).
Several samples of a noisy evaluation are evaluated in parallel as well. Optimisation functions that are not
thread-safe are evaluated one after the other. A `'benchmark-function'` is thread-safe if
every one of its benchmarks is: the benchmarks of EvoAl are, a benchmark of a plugin only if its
class says so. A surrogate is thread-safe if its prediction
pipeline is: every model of EvoAl, the preparation steps with fitted parameters and
`'model-prediction'` are thread-safe. A surrogate whose predicting use case contains another
step is evaluated one after the other. Details are in the [README of `de.evoal.optimisation.api`](https://github.com/EvoAlOSS/evoal-core/blob/develop/src/evoal/plugins/de.evoal.optimisation.api/README.md#parallel-evaluation).

## Initial Population Generation
All population-based optimisation algorithms require an initial population. The generation of this population depends on your use case, and different strategies can be followed. The most straightforward approach is to generate the individuals randomly.

### Random Initial Population (`de.evoal.optimisation.core`)
The random initial population will generate random individuals within the bounds of the DDL. Constraints between dimensions are not respected by the generator. The algorithm handles them, e.g., with a `'constraint-check'` (see the [Optimisation Language](/docs/user/dsl/optimisation-language/#constraints)). A numeric value is drawn uniformly within the boundaries of its data, never on an excluded bound, and within the range of its type if it has none. A boolean or an enum literal is drawn uniformly.

Structured data in the search space (`data 'policy' of instance policy` in the DDL) is a model: the population builds a random tree of instances of the DL type, its subtypes and the types of its attributes with the `method`. The concrete subtype of an attribute of an abstract type is drawn among the subtypes in the loaded DL modules that fit the limits, by the `'subtype-weights'` of the method or by the default weights without them (see below), a string attribute marked with `@AttributeName` among the names of the problem data (see [Attribute Names from the Problem Data](#attribute-names-from-the-problem-data)), an attribute marked with `@OneOf` among the data of the problem (see [References to Data of the Problem](#references-to-data-of-the-problem)), the number of elements of an array within its `@MinimumNumberOfElements` and `@MaximumNumberOfElements`, a number within its `@LowerBoundary` and `@UpperBoundary` (see [Annotations of model attributes](/docs/user/dsl/definition-language/#annotations-of-model-attributes)). A model must not contain attributes of the types `path`, `expression` or `literal`, attributes of the type `data` without `@OneOf`, string attributes without `@AttributeName`, arrays of `data`, arrays without `@MaximumNumberOfElements` or multi-dimensional arrays, and the run reports every such attribute before it starts. The methods are the initialisation methods of tree-based genetic programming (Koza 1992, and Poli, Langdon and McPhee 2008, section 2.2): the root has depth 0, every contained instance one more than its container.

| Method | Trees |
|---|---|
| `grow { 'maximum-depth' := d; }` | every instance that fits the depth limit may be chosen, so branches may end early. The root of a model is drawn among the classes that need a level below them, the functions of genetic programming, as in Koza 1990 (sec. 3.3, p. 10), so no model is a single terminal. If none of them fits the size limit, every fitting class may be the root |
| `full { 'maximum-depth' := d; }` | as long as the depth limit can be reached, only instances that can reach it are chosen, optional attributes are set and arrays get at least one element |
| `'ramped-half-and-half' { 'minimum-depth' := a; 'maximum-depth' := b; }` | the depth limits from `a` to `b` in turn, each for one full and one grow tree |

All methods take `'maximum-size'` (the largest number of instances of a model, no limit if not given) and `'optional-probability'` (the probability that an optional attribute gets a value; required if the model has optional attributes). There are no default values. Koza used ramped half-and-half with the depths 2 to 6. If no class of a place fits both the depth and the size limit, the depth limit wins: the class is drawn by the weights among the smallest ones that fit it. The size budget is spent depth first from left to right, so a full tree that the size limit cuts has a deep first branch and short later ones. A size limit of at least 2^(d+1) - 1 keeps the full binary trees of depth d complete, e.g. 63 for depth 5.

All methods also take `'subtype-weights'`: a class is drawn with a probability proportional to its weight. A `'subtype-weight'` names a class or a supertype as the memory model writes it (the qualified DL name, `<nsURI>#//<class>` for a class of an `.ecore` file). The weight of a class is the one of the nearest named type among the class and its supertypes, its default weight if none is named, and a class of weight 0 is never created. The default weight of a class is 1, or the number of names if its only attribute is a string marked with `@AttributeName`, or the number of data if its only attribute is marked with `@OneOf` (see below for both). So without weights, the classes are drawn uniformly as long as no such class has more than one name or data. The concrete subtypes are listed in the order of their qualified names, and a draw picks a place in that list, so the order decides which subtype a random number gives. Every method states its own weights, e.g. the `method` of `'random-population'` and the one of `'subtree-mutation'`. The repairs of the candidate checks `'maximum-depth'`, `'maximum-size'` and `'maximum-nesting'` do not know the weights. The first two may insert an excluded class that ends a branch, and the third one also a larger one, if it is the smallest within the nesting limits. EvoAl warns about such classes when the configuration is loaded.

```
method := grow {
  'maximum-depth' := 4;
  'subtype-weights' := [
    'subtype-weight' { subtype := "de.evoal.optimisation.gp.genetic-programming.protected-square-root"; weight := 0.0; },
    'subtype-weight' { subtype := "de.evoal.optimisation.gp.genetic-programming.constant"; weight := 2.0; }
  ];
};
```

All methods also take `'nesting-limits'`, which limit how often objects of a type are nested inside each other, e.g. at most two temporal operators in a formula. A `'nesting-limit'` names a class or a supertype in the same way and counts all its subtypes. The method never creates a tree that exceeds a limit: it draws a class only if a tree of it can be completed with what is left of the limits at the place. The weights come first, then the nesting limits, then the depth and the size limit. Every method states its own limits, and the candidate check `'maximum-nesting'` finds the models in which a crossover exceeds them (see [Nesting](/docs/user/dsl/optimisation-language/#nesting)).

```
method := 'ramped-half-and-half' {
  'minimum-depth' := 2;
  'maximum-depth' := 4;
  'nesting-limits' := [ 'nesting-limit' { subtype := "formulas.temporal"; limit := 2; } ];
};
```

A run stops at the start if a limit names an unknown type, if a type is named twice or if no model can keep the limits. Up to three limits take no noticeable time. If all recursive types of a model count for limits, EvoAl computes every combination of what is left of the limits before the first model, and six limits of 9 can then take several seconds and more than one gigabyte of memory. Use fewer or smaller limits in this case, or one limit for a common supertype.

```
'initialisation' := 'random-population' {
  method := 'ramped-half-and-half' { 'minimum-depth' := 5; 'maximum-depth' := 7; 'maximum-size' := 60; };
};
```

The classes of a model can also come from an Ecore metamodel (`@EcoreType`, see the [Data Definition Language](/docs/user/dsl/data-definition-language/#structured-data)). The population then draws among the concrete subclasses of all its files, the multiplicities of the metamodel and the boundaries of the facets of its data types, and it keeps the values of a unique array distinct.

#### Attribute Names from the Problem Data

A string attribute of a model can name an attribute of a type that the problem gives with
[`given`](/docs/user/dsl/optimisation-language/#problem-data), e.g. the input that a variable of
[genetic programming](/docs/user/optimisers/genetic-programming/) reads. The annotation
`@AttributeName` of `de.evoal.optimisation.core` marks such an attribute, and its
`'problem-data'` names the attribute of the problem data that holds structured data. The names
are the attributes of the type of that data, in their order:

```text
// DL
type 'regression-inputs' { x0 : real; x1 : real; }
type 'my-regression' extends 'problem-data' { inputs : data; }
type variable extends term { @AttributeName { 'problem-data' := "inputs"; } 'input' : string; }

// DDL
data 'inputs' of instance 'regression-inputs';

// OL, in the problem
given 'my-regression' { inputs := data 'inputs'; }
```

- The population draws the value uniformly from the names, here `"x0"` and `"x1"`.
  `'random-reset-mutation'` draws it anew, the other value mutations leave strings alone, and
  the tree operators move whole subtrees, so a value always names an attribute.
- In the default weights, a class whose only attribute is a single marked string counts once per
  name (contained objects do not count as attributes). So with n names and k other classes it is
  drawn with the probability n/(n+k), as if every name were a class of its own, which is how
  Koza (1990, technical report STAN-CS-90-1314) and Poli, Langdon and McPhee (2008, Algorithm
  2.1) count the variables among the terminals. A class with a further attribute, e.g. a
  comparison of an input with a threshold, counts once. A weight in `'subtype-weights'`
  overrides the default weight.
- The run stops at its start if a marked attribute is not a string, if the problem gives no
  data, if its data has no attribute of the name or the attribute holds no structured data, or
  if the type of that data has no attributes. An optional attribute (`optional` in a DL type,
  lower bound 0 and `unsettable` in an Ecore class) may stay without value.
- A class of an Ecore metamodel (`@EcoreType`) carries the same marking as the annotation
  `https://evoal.de/v202704/models/optimisation/attribute-name` with the detail `problem-data`
  on the attribute (see
  [Structured Data](/docs/user/dsl/data-definition-language/#structured-data)).
- The value is a string, the name of an attribute of a type. A model refers to data itself with
  `@OneOf`, see the next section.

#### References to Data of the Problem

An attribute of the type `data` can refer to one of the data that the problem gives with
[`given`](/docs/user/dsl/optimisation-language/#problem-data), e.g. to the signal that a formula
compares with a threshold. Two annotations of `de.evoal.optimisation.core` describe it:

- `@OneOf` marks the reference. Its `values` names the attribute of the problem data that lists the
  data.
- `@WithinBoundariesOf` gives an `integer` or `real` attribute the boundaries of data. Its `feature`
  names an attribute of the problem data or, with `self`, a reference of the same object. With
  `self`, the boundaries follow the data that the object refers to.

```text
// DL, module formulas
type 'signal-problem' extends 'problem-data' { signals : array data; time : data; }

abstract type formula {}
type comparison extends formula {
  @OneOf { values := 'signal-problem'.signals; }
  signal : data;
  @WithinBoundariesOf { feature := self.signal; }
  @Scale { scale := 'measurement-scale.cardinal'; }
  threshold : real;
}
type eventually extends formula {
  @WithinBoundariesOf { feature := 'signal-problem'.time; }
  @Scale { scale := 'measurement-scale.cardinal'; }
  start : real;
  operand : instance formula;
}

// DDL
data 'formula' of instance formula;
@LowerBoundary { boundary := 0.0; } @UpperBoundary { boundary := 30.0; }
quotient real data 'speed';
@LowerBoundary { boundary := 600.0; } @UpperBoundary { boundary := 6000.0; }
quotient real data 'engine speed';
@LowerBoundary { boundary := 0.0; } @UpperBoundary { boundary := 50.0; }
quotient real data 'time';

// OL, in the problem
given 'signal-problem' {
  signals := [data 'speed', data 'engine speed'];
  time := data 'time';
}
```

A `comparison` of `speed` has a threshold between 0 and 30, one of `engine speed` a threshold between
600 and 6000. The types do not name the signals, so they can be used for every problem that gives
signals.

- The population draws the references of an object first, uniformly from the list, and then its
  numbers within the boundaries of the data.
- `@WithinBoundariesOf` needs numeric data with a lower and an upper boundary. If the attribute has
  `@LowerBoundary` or `@UpperBoundary` as well, the tighter boundary of each side applies. For an
  `integer`, the boundaries are rounded inwards. On an array, every element keeps the boundaries.
- The scale does not follow the data. `'gaussian-mutation'` and `'polynomial-mutation'` change the
  number only with a `@Scale` of at least cardinal, `'creep-mutation'` with one of at least ordinal.
- `'random-reset-mutation'` also changes the references. Its attribute `'dependent-values'` says what
  happens to the numbers that follow a changed reference (see
  [Operators](/docs/user/dsl/optimisation-language/#operators)).
- A class whose only attribute is a reference counts once per data in the default weights, like a
  class with a single `@AttributeName`.
- The editor, `evoal-lang` and every run report mistakes when the files are loaded, e.g. an empty list
  in `given`, data that is listed twice, or data without boundaries for a `@WithinBoundariesOf`.
- A class of an Ecore metamodel (`@EcoreType`) has annotations with the same meaning (see
  [Structured Data](/docs/user/dsl/data-definition-language/#structured-data)). Mistakes in them stop
  the run at its start.
- Not supported are arrays of references, references to other objects of a model, and the writer
  `model-xmi` for metamodels with references to data.

The memory model writes the name of the data, e.g. `"signal" : "engine speed"`. The regression
[ea-data-references](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.ea/src/test/regressions/ea-data-references)
is a complete configuration.

#### Models in the Outputs

The memory model writes a model as a tree (`{"type": …, "values": {…}}`, the type of a metamodel class as `<nsURI>#//<class>`). A model-to-text transformation of the memory model can also write it as a readable text, e.g. a GP expression as a formula (see [Readable Texts of Models](/docs/user/dsl/optimisation-language/#readable-texts-of-models)). `model-xmi` writes the models of a metamodel as XMI files. The pipeline step `'memory-model-reader'` reads the models of a finished run again, e.g. to evaluate them on other data (see [Reading the Candidates of a Finished Run](/docs/user/dsl/generator-language/#reading-the-candidates-of-a-finished-run)). The CSV writers of the candidates reject a search space with structured data.

### Training Population (`de.evoal.surrogate.optimisation`)
If you are working with a black box optimisation function you have trained, you can use the training data as individuals of the initial population. If your search space has many constraints, this might be a better starting point than random individuals. The candidates are drawn at random, with repetition, from the training data in `'training-file'`. Without `'training-file'`, the population uses the training data of the run, given on the command line with `--training-data <file-name>` of
[`evoal run`](/docs/user/running-evoal/#the-launcher-evoal) or `-Bsurrogate:training-data-file=<file-name>` and read once per run. This is the only place where a run setting instead of the configuration decides what runs. Without both, the configuration is rejected at start. Only the values of the search variables are read, so the data can contain the outputs but does not need them. A row without a value for a search variable is left out. It can also be the `'replacement-source'` of a candidate check. The specification of the training data-based initial population generator is the following:

```
type 'training-population' extends 'initial-population' {
    /**
     * The file with the training data.
     */
    'training-file' : optional string;
}
```
