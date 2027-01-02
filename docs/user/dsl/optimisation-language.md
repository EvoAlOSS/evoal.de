---
title: "Optimisation Language"
permalink: /docs/user/dsl/optimisation-language/
---

An Optimisation Language file describes an optimisation problem and configures one or more
algorithms to solve it. The optimisation language use the `.ol` file ending.

## When to Use the Optimisation Language

Use the Optimisation Language when you want to:

- **Define an optimisation problem** by specifying its search and optimisation space
- **Configure an optimisation algorithm** such as an evolutionary algorithm, particle swarm
  optimisation, or local search
- **Connect a surrogate model** to act as the optimisation function when the real function is
  unknown or too expensive to evaluate

## Basic Structure
An OL file consists of imports and a module. The module contains a problem specification, an
algorithm configuration, or both:

```text
import "definitions" from 'de.evoal.optimisation.core';

module com.example {
  specify problem 'my-problem' {
    // problem definition
  }

  configure 'some-algorithm' for 'my-problem' {
    // algorithm configuration
  }
}
```

The module can define [constants](/docs/user/dsl/common-file-syntax/#constants) before the problem, and
it can use those of the modules that it imports, e.g. a limit of the data. The following constants
are used by both chromosomes of a genotype:

```text
module com.example {
  const instance mutation noise := 'gaussian-mutation' { sigma := 0.05 * limit; };
  const instance recombination blend := 'sbx-crossover' { probability := 0.9; };

  // specify problem ...

  configure 'evolutionary-algorithm' for 'my-problem' {
    genotype := genotype {
      chromosomes := [
        'double-chromosome' { features := [data 'x:0']; recombination := [blend]; mutation := [noise]; },
        'double-chromosome' { features := [data 'x:1']; recombination := [blend]; mutation := [noise]; }
      ];
    };
    // ...
  }
}
```

The problem of a search is the problem of its algorithm configuration (`for 'my-problem'`).
A module that specifies one problem and configures its algorithm for another one is rejected.

### Problem and Configuration in Separate Modules

The problem can be specified in a module of its own, so several algorithm configurations can
share it. Shared problem modules and their data are kept in a library folder, here `lib`, that
is added to the search path:

```text
// file lib/problems/sphere.ol
import "definitions" from 'de.evoal.optimisation.core';
import "data" from 'problems.variables';

module problems.sphere {
  specify problem 'sphere' {
    // problem definition
  }
}
```

```text
// file search.ol
import "definitions" from 'de.evoal.optimisation.core';
import "data" from 'problems.variables';
import "optimisation" from 'problems.sphere';

module 'search' {
  configure 'some-algorithm' for 'sphere' {
    // algorithm configuration
  }
}
```

```bash
evoal run search.ol --output output --search-path lib
```

- An import names a file by its qualified name: `'problems.sphere'` with `"optimisation"` is
  `problems/sphere.ol`, `'problems.variables'` with `"data"` is `problems/variables.ddl`. The file
  is searched in the working directory, then in the entries of `core:search-path` (one folder
  per `--search-path` of [`evoal`](/docs/user/running-evoal/#the-launcher-evoal), or separated by
  the path separator of the platform in `-Bcore:search-path=…` of the start scripts), then in the
  jars of EvoAl and its plugins. A module
  in a subfolder finds its own imports in the same way, starting in the working directory.
  Before EvoAl 2027.4.0, a module in a subfolder of the working directory does not find its own
  imports, so keep imported modules in folders below a search path entry there.
- A module whose name contains a keyword is declared with quotes, like the names in imports:
  `module 'problems.data' { … }`.
- The algorithm refers to the problem by its name (`'sphere'`) or by its qualified name
  (`problems.sphere.'sphere'`). A name that cannot be resolved stops the search with
  "Could not resolve reference to ProblemInstance named …".
- The configuration module imports the data itself if it names features, e.g. in a genotype
  or in start candidates.
- A plugin that ships problem modules has to open their package in its `module-info.java`
  (`opens problems;`), like the packages of its DL files.

## Specifying the Problem

The `specify problem` block defines the optimisation problem. It has three required parts:

```text
specify problem 'example-search' {
  search for data 'x:0'

  map with 'some-function' { ... }

  and maximise data 'y:0'
}
```

- **`search for`** — the data dimensions that form the search space, i.e. the variables the
  algorithm will adjust. Multiple dimensions are separated by commas
- **`map with`** — the function used to evaluate candidates. This maps the search space to the
  optimisation space
- **`and maximise` / `and minimise`** — the data dimension to optimise, and whether it should be
  maximised or minimised

After the goals, a problem may give data of its own with `given` (see
[Problem Data](#problem-data)) and then name writers with `document` (see
[Documentation](#documentation)).

Instead of maximising or minimising, a goal can bring an objective as close as possible to a
target value. The distance from the target is minimised:

```text
and optimise data 'y:0' towards 3.0 with distance {}
```

| Distance              | Value                                                              |
| --------------------- | ------------------------------------------------------------------ |
| `distance`            | `abs(v - t)`                                                       |
| `'squared-distance'`  | `(v - t)^2`; large deviations count more than small ones           |
| `'relative-distance'` | `abs(v - t) / max(abs(t), scale)`; `scale` (default `1.0`, greater than 0) is the smallest denominator, so a target of 0 is measured absolutely in units of `scale` |

The target is an expression, e.g. `-1.0`, `1 / 3` or a
[constant](/docs/user/dsl/common-file-syntax/#constants). EvoAl computes it when it loads the file,
and a target that is no finite number, e.g. `"x"` or `1 / 0`, stops EvoAl with an error that names the
objective and the expression. Before EvoAl 2027.4.0, negative targets and calculations were syntax
errors.

With `towards target` instead of a value, the target is taken from the target points of a
search evaluation (`evoal run search.ol --output output --runs <n> --target-points <file>`, or
`evoal-evaluate-search.sh` with `-Boptimisation:target-points-file=<file>`):
every target point is searched for separately.

```text
and optimise data 'y:0' towards target with 'relative-distance' { scale := 2.0; }
```

The search and optimisation space data references data specified in a [.ddl file](/docs/user/dsl/data-definition-language/).

### Optimisation Functions

The `map with` clause specifies how candidates are evaluated. The following functions appear in
the examples:

#### Benchmark Function

Uses a known benchmark function to evaluate candidates. Multiple benchmark configurations can be
provided:

```text
map with 'benchmark-function' {
  'benchmarks' := [
    'benchmark-configuration' {
      function := ackley {};
      reads    := [data 'x:0'];
      writes   := [data 'y:0'];
    }
  ];
}
```

Available benchmark functions include `ackley` and `rosenbrock`, among others. The required
import is `de.evoal.pipeline.benchmarks`.

#### Unknown Function
Used when the optimisation function is not known directly and will be provided by a surrogate
model configured in the algorithm block:

```text
map with 'unknown-function' {}
```

### Problem Data

A problem can give data of its own with the optional clause `given`, e.g. the graph of a routing
problem or the fitness cases of a symbolic regression. The data belongs to the problem, not to an
algorithm or a function, so every algorithm, function and check of a run can use it. It is one
object of a DL type that extends `'problem-data'` of `de.evoal.optimisation.core`. A plugin
or your own [DL module](/docs/user/dsl/definition-language/) defines the type. The type
`'tsp-graph'` below is an example and not part of EvoAl:

```text
// file routing.dl
import "definitions" from 'de.evoal.optimisation.core';

module routing {
  type 'tsp-graph' extends 'problem-data' {
    file : string;
  }
}
```

`given` follows the goals and comes before `document`:

```text
// file search.ol
import "definitions" from 'de.evoal.optimisation.core';
import "definitions" from 'routing';
import "data" from 'tour';

module 'search' {
  specify problem 'tour' {
    search for data 'tour'
    map with 'tour-length' {}
    and minimise data 'length'
    given 'tsp-graph' { file := "cities.txt"; }
  }
}
```

- An object whose type does not extend `'problem-data'` is rejected when EvoAl loads the
  configuration. The editor does not check this yet.
- All runs of a configuration share the object, and components only read it. A plugin may
  prepare the data once per run, e.g. read the graph from its file, with a problem data provider
  (see [Problem Data](/docs/developer/extending-evoal/problem-data/)). A type without a provider
  is allowed, and the run logs that it has none.
- `execution-information.json` of the [memory model](#documentation) holds the object as
  `problemData` of `problem`.

An attribute of type `data` can refer to data of the DDL that is neither searched nor optimised.
[Genetic programming](/docs/user/optimisers/genetic-programming/#problem-data-symbolic-regression)
gives its inputs, the file of its fitness cases and the target this way, with the type
`'symbolic-regression'` of `de.evoal.optimisation.gp.genetic-programming`:

```text
// file search.ol
import "definitions" from 'de.evoal.optimisation.core';
import "definitions" from 'de.evoal.optimisation.gp.genetic-programming';
import "definitions" from 'gp-example';
import "data" from 'gp-example';

module 'search' {
  specify problem 'regression-function-search' {
    search for data 'regression-function'
    map with 'unknown-function' {}
    and minimise data 'error'
    given 'symbolic-regression' {
      inputs          := data 'inputs';
      'fitness-cases' := "gp-example-function-data.csv";
      'target'        := data 'y0';
    }
  }
}
```

`data 'inputs'` is structured data whose type declares the inputs as its attributes, so a
variable of an expression names one of them. `'target'` is written in quotes because `target` is
a keyword of the optimisation language (`towards target`).

The objects of a searched model can refer to data of the problem too, e.g. a formula to one of its
signals (see
[References to Data of the Problem](/docs/user/optimisers/#references-to-data-of-the-problem)).

## Configuring an Algorithm
The `configure` block selects an algorithm and provides its parameters as key-value pairs. The
algorithm is linked to a problem by name:

```text
configure 'some-algorithm' for 'example-search' {
  // parameters
}
```

### Initialisation Strategies

All algorithms require an initialisation strategy that determines the starting population or
candidate. Here, we introduce two examples:

#### Random Population
Generates an initial population of candidates randomly within the search space:

```text
'initialisation' := 'random-population' {};
```

#### Specify Candidates
Provides an explicit list of starting candidates (`'candidate-list'`, at least one). The
`random` flag (default `true`) controls whether the candidates are drawn randomly from the
list, with repetition, or always taken in order, starting again after the last one:

```text
'initialisation' := 'specify-candidates' {
  'candidate-list' := [
    'candidate' {
      'values' := [
        'variable' { var := data 'x:0'; val := 1.0; },
        'variable' { var := data 'x:1'; val := 5.0; }
      ];
    }
  ];
  'random' := false;
};
```

Every value has to fit its data: a whole number for an integer, a number for a real, `true` or
`false` for a boolean, a string for a string, and one of its literals for an
[enum](/docs/user/dsl/data-definition-language/#enums), e.g.
`'variable' { var := data 'frame'; val := 'material.steel'; }`. EvoAl checks this when it loads the
configuration.

Models cannot be given yet, neither here nor in a file: with
[structured data](/docs/user/dsl/data-definition-language/#structured-data) in the search space, the
run stops at its start.

#### Candidates from a File
`'candidates-from-file'` takes the starting candidates from the file `'candidate-file'`, read
by the reader of its extension (e.g. `.json`); `random` works as for `'specify-candidates'`:

```text
'initialisation' := 'candidates-from-file' { 'candidate-file' := "start.json"; };
```

A candidate without a value is left out with a warning. If the missing value is that of an enum, the
run stops and names the candidate.

### Stopping Criteria
All algorithms require at least one stopping criterion, e.g. by terminating after a given number of iterations/generations:

```text
'stopping-criteria' := [
  'iteration-count' { 'maximum-iterations' := 200; }
];
```

If several criteria are listed, the search stops as soon as one of them is met:

| Criterion           | Stops                                                                       |
| ------------------- | --------------------------------------------------------------------------- |
| `iteration-count`   | After `maximum-iterations` iterations (the initial evaluation is iteration 0) |
| `evaluation-budget` | When `maximum-evaluations` evaluations have been counted (`counted-evaluations`: real ones by default) |
| `file-check`        | When the file `file` (default `evoal-stop.txt`) exists in the working folder |
| `target-value`      | When the best candidate so far reaches the value `target` of the objective `objective` |
| `stagnation`        | When a measure of the fitness has not improved for `iterations` iterations    |
| `all-of`            | When all of its `criteria` are met                                          |
| `any-of`            | When at least one of its `criteria` is met                                  |

The example
[stopping-criteria](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.api/src/main/examples/stopping-criteria)
compares the iteration count with the evaluation budget.

`evaluation-budget` counts the evaluations of the real optimisation function by default
(`'counted-evaluations' := 'evaluation-count.real'`). A search on a surrogate model only makes
predictions, so its budget counts them with `'evaluation-count.surrogate'`. Otherwise the
budget is never used up and the search never stops. `'evaluation-count.all'` counts both
together, e.g. if a study prescribes one budget for real evaluations and predictions. An
evaluation of a `mixed-function` (see [below](#mixed-function)) counts once for every source of
its parts, e.g. as one real evaluation and one prediction, so it uses 2 of a budget on
`'evaluation-count.all'`. Budgets with different counted evaluations can be combined, and the
first one that is used up stops the search:

```text
'stopping-criteria' := [
  'evaluation-budget' { 'maximum-evaluations' := 300; 'counted-evaluations' := 'evaluation-count.surrogate'; }
];
```

A search has at most one budget per counted evaluations, also inside `any-of` or `all-of`. Two
budgets that count the same evaluations end the search at its start with an error.

If the budget runs out in the middle of an iteration, `'exhaustion'` decides what happens:

- `'budget-exhaustion.finish-iteration'` (default): the iteration is finished, so the search can
  use a few more evaluations than the budget. The search stops after the iteration.
- `'budget-exhaustion.cut-off'`: the search never uses more evaluations than the budget. It stops
  at once and records the interrupted iteration. Its ranks hold the population as it was before
  the iteration, e.g. without the offspring of an evolutionary algorithm. The candidates that the
  iteration evaluated within the budget still compete for the best candidate so far. The steps
  version of the memory model (`'memory-model' { 'steps' := true; }`, see
  [Documentation](#documentation)) holds all of them, the final version only the one that becomes
  the best candidate so far. The iteration has the metric `interrupted` with the value 1.

With `block-evaluation` of local search, `'budget-exhaustion.finish-iteration'` evaluates the last
block completely, so up to `'block-size'` - 1 neighbours more, and `'budget-exhaustion.cut-off'` cuts
the block to the neighbours that the budget covers (see [Evaluating the Neighbours](#evaluating-the-neighbours)).

```text
'stopping-criteria' := [
  'evaluation-budget' { 'maximum-evaluations' := 300; 'exhaustion' := 'budget-exhaustion.cut-off'; }
];
```

`target-value` measures how many iterations and evaluations an algorithm needs to get close to
a known optimum, e.g. "stop after 1000 iterations or as soon as `y:0` is below 0.001":

```text
'stopping-criteria' := [
  'iteration-count' { 'maximum-iterations' := 1000; },
  'target-value' { 'objective' := data 'y:0'; 'target' := 0.001; }
];
```

- The problem needs a goal for the objective. The target is given in the units of the
  objective and compared in the direction of the goal: the value has to be below the target for
  `minimise`, above it for `maximise`, and closer to the goal's target for `towards`.
- The target is reached only if the value is strictly better, as in the
  [COCO](https://github.com/numbbo/coco-experiment) benchmarks. A target equal to the optimum (e.g. 0 for
  a function whose minimum is 0) is never reached; use the optimum plus a precision instead.
- The criterion reads the best candidate found so far, so it also works for algorithms that move
  to worse candidates, such as simulated annealing. An infeasible candidate (one that violates a
  constraint of the problem) never reaches the target.
- With several goals, the best candidate so far is the one the comparator prefers; the run stops
  only if this candidate reaches the target in the given objective.

The local search examples (`local-search-hill-climbing`, `local-search-simulated-annealing`,
`local-search-threshold-accepting`) and the examples `random-search` and `pso-basic` use it to
show how many iterations and evaluations each algorithm needs.

`stagnation` stops a run that no longer makes progress, e.g. "stop when the best fitness has not
improved by more than 1 % for 5 iterations":

```text
'stagnation' {
  'iterations'         := 5;
  'relative-tolerance' := 0.01;
  'measure'            := 'best-fitness' {};
}
```

- The measure is computed from the recorded fitness of every iteration, where smaller is better:
  `'best-fitness'` is the smallest fitness of the best candidates (rank 0, as chosen by the
  comparator, e.g. feasible ones first), `'mean-fitness'` the mean fitness of the population.
  Plugins can add further measures. These are the criteria ImpBest and ImpAv of K. Zielinski,
  P. Weitkemper, R. Laur, K.-D. Kammeyer: *Examination of Stopping Criteria for Differential
  Evolution based on a Power Allocation Problem* (OPTIM 2006).
- Iteration 0 sets the reference value. An iteration improves if its value is below the
  reference by more than the tolerance, the larger of `'absolute-tolerance'` and
  `'relative-tolerance'` times the magnitude of the reference (both default to 0). An
  improvement becomes the new reference, so small improvements add up until they exceed the
  tolerance.
- The measures need a fitness with one component. With several goals, add a scalarisation such
  as `'weighted-sum'` to the `'fitness-pipeline'`; otherwise the configuration is rejected.

`all-of` and `any-of` combine criteria and can be nested. Both check every criterion in every
iteration. For example, "stop after at most 500 iterations, or when the mean fitness stagnates,
but not before iteration 20":

```text
'stopping-criteria' := [
  'iteration-count' { 'maximum-iterations' := 500; },
  'all-of' {
    'criteria' := [
      'stagnation' { 'iterations' := 5; 'relative-tolerance' := 0.01; 'measure' := 'mean-fitness' {}; },
      'iteration-count' { 'maximum-iterations' := 20; }
    ];
  }
];
```

Every run states its plan before iteration 0, so a tool can show how far the run has come. The
plan is four execution metrics of the [memory model](#documentation), defined in every run:

| Metric                         | Value                                                              |
| ------------------------------ | ------------------------------------------------------------------ |
| `iterations.budget`            | The number of the last iteration the run can reach                 |
| `evaluations.real.budget`      | The `maximum-evaluations` of the `evaluation-budget` on real evaluations |
| `evaluations.surrogate.budget` | The `maximum-evaluations` of the `evaluation-budget` on predictions |
| `evaluations.all.budget`       | The `maximum-evaluations` of the `evaluation-budget` on all evaluations |

The iteration maximum comes from the criteria:

- `iteration-count` reports its `maximum-iterations` n. Iteration 0 is the initial evaluation, so
  the run records the iterations 0 to n, and `iterations.budget` is n. 0 is a valid value.
- `any-of` reports the smallest maximum among its criteria that have one. The list of
  `'stopping-criteria'` works the same way.
- `all-of` reports the largest maximum, but only if every one of its criteria has one. Otherwise it
  reports none.
- The other criteria of the table report none. The `'maximum-iterations'` of the
  [CMA-ES termination criteria](#cma-es) is no stopping criterion and is not part of the plan.

In the example above, `iterations.budget` is 500: the `all-of` reports no maximum, since
`stagnation` has none.

A plan metric whose maximum no criterion sets is defined without a value, e.g. `iterations.budget`
of a run that stops only by `stagnation`. The values are maxima, not forecasts:

- Another criterion, e.g. `stagnation`, can stop the run earlier, and so can the algorithm itself,
  e.g. hill climbing in a local optimum.
- With `'budget-exhaustion.finish-iteration'`, the last iteration can use more evaluations than the
  budget. Inside an `all-of`, such a budget is no maximum, since the run goes on until the other
  criteria are met.
- `evaluations.all.budget` also bounds the real and the surrogate evaluations, but
  `evaluations.real.budget` and `evaluations.surrogate.budget` get no value from it.

### Fitness and Comparators

The algorithms compare candidates by their **fitness**, not by the objectives directly. The
fitness has one component per goal, and smaller is always better: a minimised objective is its
own fitness, a maximised one is negated, and a target goal contributes its distance from the
target. The steps configured in `'fitness-pipeline'` then change the fitness in their order.
The `comparator` finally compares the fitness of two candidates.

| Step                  | Effect                                                                         |
| --------------------- | ------------------------------------------------------------------------------ |
| `scaling`             | Divides components by a reference value (`f / r`, `r > 0`); unlisted components stay unchanged |
| `objective-selection` | Keeps the component of `objective` and drops all others                        |
| `weighted-sum`        | Reduces the fitness to one component `weighted-sum`: the sum of the components multiplied by their weights |
| `tchebycheff`         | Reduces the fitness to one component `tchebycheff`: the largest weighted difference of a component from its reference value, `max_i w_i (f_i - z_i)` |
| `augmented-tchebycheff` | Like `tchebycheff`, plus `augmentation` times the unweighted sum of the differences, `max_i w_i (f_i - z_i) + augmentation * sum_i (f_i - z_i)` |
| `constraint-penalty`  | Adds `weight` times the violation of a constraint `group` to every component (see [Constraints](#constraints)) |

The editor and `evoal-lang` check the order of the steps before the run. A scalarisation
(`weighted-sum`, `tchebycheff`, `augmented-tchebycheff` or a subtype) can only be the last step,
so a pipeline has at most one. A [surrogate adaption](#surrogate-adaption) works in the units of
the objectives and cannot follow `scaling`, `constraint-penalty` or a scalarisation, which change
them. Another order is an error, also for a pipeline held in a constant. A step of a plugin whose
type extends none of these types is checked by the run when it builds its fitness pipeline.

`weighted-sum` is a scalarisation: it must be the last step, and a pipeline has at most one.
`weights` lists every component exactly once, also if all components have the same weight;
weights are not negative and at least one is greater than 0. With
`normalise := true` (the default), the weights are divided by their sum, which only changes the
scale of the fitness, not the order of the candidates. The scale matters for simulated
annealing and threshold accepting, which compare fitness differences and need a fitness with
one component.

A weighted sum cannot find candidates on a part of the Pareto front that is not convex,
whatever the weights are (Das and Dennis 1997, https://doi.org/10.1007/BF01197559). The
Tchebycheff scalarisations can (Miettinen 1998, https://doi.org/10.1007/978-1-4615-5563-6).
They are scalarisations, too, so they must be the last step:

- `weights` lists every component exactly once, as for `weighted-sum`. There is no
  `normalise`.
- `'reference-point'` lists the reference value `z_i` of every component exactly once. The
  values are in the units of the fitness the step gets: in the canonical direction (a maximised
  objective with the best value 2 has the reference value -2) and after the steps before it,
  e.g. `scaling`. Usually it is the ideal point, the best value of every component, or a point
  slightly better than that. Another point works as an aspiration level. The reference point
  is fixed during the run, because the fitness of a candidate is computed once and compared
  with later candidates.
- `tchebycheff` finds weakly Pareto-optimal candidates: a candidate that is worse in a
  component with a small weight can have the same value. `'augmented-tchebycheff'` adds the
  unweighted sum of the differences, multiplied by a small `augmentation` such as 0.001
  (Steuer and Choo 1983, https://doi.org/10.1007/BF02591870). Its best candidates are
  Pareto-optimal. A suitable `augmentation` depends on the scale of the components, so it has
  no default.

```text
'comparator' := 'numeric-comparator' {};
'fitness-pipeline' := [
  'augmented-tchebycheff' {
    weights := [
      'variable' { var := data 'f:1'; val := 0.5; },
      'variable' { var := data 'f:2'; val := 0.5; }
    ];
    'reference-point' := [
      'variable' { var := data 'f:1'; val := 0.0; },
      'variable' { var := data 'f:2'; val := 0.0; }
    ];
    augmentation := 0.001;
  }
];
```

```text
'comparator' := 'numeric-comparator' {};
'fitness-pipeline' := [
  scaling {
    references := ['variable' { var := data 'y:0'; val := 100.0; }];
  },
  'weighted-sum' {
    weights := [
      'variable' { var := data 'y:0'; val := 2.0; },
      'variable' { var := data 'y:1'; val := 1.0; }
    ];
  }
];
```

| Comparator                | Compares                                                        |
| ------------------------- | --------------------------------------------------------------- |
| `numeric-comparator`      | The only fitness component (one goal, or after a scalarisation or `objective-selection`) |
| `hierarchical-comparator` | The components of the objectives in `order`: the next one only if the previous ones are equal |
| `crowded-comparator`      | All components by Pareto dominance; the selections compare by front and crowding distance (NSGA-II, evolutionary algorithm only, see below) |
| `feasibility-comparator`  | The only component, after the feasibility rules of a constraint `group` (see [Constraints](#constraints)) |
| `epsilon-comparator`      | Like `feasibility-comparator`, but a violation up to `epsilon` counts as feasible |

The former comparator `'weighted-sum'` is replaced by the step of the same name. The former
`'epsilon-comparator' { 'goal-objective' := data 'y'; }`, which compared one objective, becomes
`'comparator' := 'numeric-comparator' {};` with
`'fitness-pipeline' := ['objective-selection' { objective := data 'y'; }];`; the name
`'epsilon-comparator'` now denotes the epsilon-level comparison of constraint violations.

### Evaluation Strategies

`'evaluation-strategy'` says how often the optimisation function is called for a candidate. It
is an option of every algorithm; without it, every candidate is evaluated once. Every call
counts as one evaluation of the budget. A strategy with several samples aggregates the
objectives of a candidate before the fitness pipeline, so the constraints, the pipeline, the
comparator and the stopping criteria see the aggregated objectives. Averaging and re-evaluation
are the usual remedies for noisy objectives (Jin and Branke 2005, https://doi.org/10.1109/TEVC.2005.846356).

| Strategy | Evaluations of a candidate |
| -------- | -------------------------- |
| `'single-evaluation' {}` | once (the default) |
| `'resampling' { samples := n; }` | `n` times when it is new; its objectives are the aggregate of the samples |
| `'re-evaluation' { samples := n; }` | `n` times when it is new and once more at the start of every iteration it stays in the population; its objectives are the aggregate of all its samples so far, so a lucky sample does not keep it in the population. Only the evolutionary algorithm and local search carry candidates over and support it |

`aggregation` chooses the aggregate of the samples: `'sample-aggregation.mean'` (the default)
or `'sample-aggregation.median'`. The memory model records the number of samples (`samples`)
and the sample standard deviation of every objective (`objective-standard-deviations`) of a
candidate; a re-evaluated member is related to its previous individual with the property
`re-evaluated`.

```text
'evaluation-strategy' := 'resampling' { samples := 5; aggregation := 'sample-aggregation.median'; };
```

#### The Best Candidate So Far under Noise

With several samples, `'best-so-far'` of `'resampling'` and `'re-evaluation'` decides how the
best candidate so far is chosen. The writer `best-candidate-so-far`, the memory model
(`bestSoFar`), `'model-xmi'` with `'model-candidates.best-so-far'` and the stopping criterion
`'target-value'` follow it. Only members of the population compete, as with a single evaluation.

| Rule | The best candidate so far is |
| ---- | ---------------------------- |
| `'best-record' {}` | the member with the best value ever recorded (the default). A candidate whose first samples were lucky stays the best candidate so far after a re-evaluation has corrected its value |
| `'best-current-estimate' { 'minimum-samples' := m; }` | the candidate with the best latest value, among the candidates with at least `m` samples (default 1). A re-evaluated member replaces the value of its earlier individuals, so the best candidate so far can change to another candidate |
| `'best-confidence-bound' { weight := k; 'minimum-samples' := m; }` | the candidate with the best pessimistic bound of its latest value, among the candidates with at least `m` samples (default 2) |

A candidate that has left the population keeps its last value. A member that is re-evaluated
and leaves the population in the same iteration keeps the value of this re-evaluation. Until a
candidate has `'minimum-samples'` samples, it does not compete, and an iteration without a
competing candidate has no best candidate so far. With `'resampling'`, the value of a candidate
never changes, so only `'best-confidence-bound'` differs from `'best-record'`. Every candidate then
has exactly the `samples` of `'resampling'`, so a larger `'minimum-samples'` leaves the run without a
best candidate so far, which EvoAl reports as a warning when it loads the configuration.

The bound of `'best-confidence-bound'` is computed per component of the canonical fitness
(smaller is better): the fitness plus `k` times the standard error s/√n, where s is the sample
standard deviation of the component over the fitness of the n single samples. A candidate that
was evaluated once with a lucky value then loses against one with many samples. Ranking by such
a bound is a usual way to select the best system under noise (Kim and Nelson 2006,
https://doi.org/10.1016/S0927-0507%2806%2913017-0). For the median, s/√n underestimates the
standard error (by a factor of about 1.25 for normal noise). The memory model records the bound
of every individual with at least two samples (`fitness-bound`). The weight has no default:
`weight := 2.0` gives a bound that a normally distributed estimate exceeds with a probability of
about 2.3 %.

```text
'evaluation-strategy' := 're-evaluation' {
    'best-so-far' := 'best-confidence-bound' { weight := 2.0; 'minimum-samples' := 3; };
};
```

The function `'noisy-function'` (see [below](#noisy-function)) adds noise to another function,
e.g. to test a strategy on a benchmark function. The example
[ea-noisy-evaluation](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.ea/src/main/examples/ea-noisy-evaluation)
compares the strategies on a noisy function.

### Candidate Checks

`'candidate-checks'` lists tests on candidates. Each check has a `reaction` to a candidate that
fails it:

| Reaction                 | Effect                                                                 |
| ------------------------ | ---------------------------------------------------------------------- |
| `check-reaction.warn`     | The failure is logged; the candidate stays                             |
| `check-reaction.replace`  | A new candidate takes the place of the failed one                      |
| `check-reaction.resample` | The failed candidate is created again, at most `'maximum-attempts'` times (checks of new candidates): the evolutionary algorithm redoes the variation, CMA-ES and random search take a new sample. The new candidate also has to pass the checks before this one (see [Several Checks](#several-checks)) |
| `check-reaction.repair`   | The repair strategy of the check changes the candidate, at most `'maximum-attempts'` times; then its `'repair-fallback'` reacts |

A configuration with a reaction that the check does not support is rejected when it is loaded.

Every check type has a check point: checks of new candidates run before the candidates are
evaluated (in the evolutionary algorithm also on the initial population, where `resample` takes
the next candidate of the `'initialisation'`), population checks run at the end of every
iteration. An algorithm that does not
offer the check point of a configured check rejects the configuration. The evolutionary
algorithm offers both check points, local search offers population checks; CMA-ES offers checks
of new candidates with the reactions `warn` and `resample` (a candidate that is not a sample of
its distribution would bias its update). Random search offers checks of new candidates with all
four reactions, and particle swarm optimisation offers none yet.

Replacements come from `'replacement-source'` (any initialisation strategy). Every check states
it, also one that never replaces, but only the reaction `replace` and a `replace` fallback of a
repair use it. With `'random-population'` every replacement is a new random candidate. In a
search space with models, the `'random-population'` needs a `method`, as in the
`'initialisation'`. `'specify-candidates'` and `'candidates-from-file'` repeat their candidates,
which the log warns about.

| Check         | Check point | Reactions          | Fails a candidate                                         |
| ------------- | ----------- | ------------------ | --------------------------------------------------------- |
| `maximum-age` | population  | `warn`, `replace`  | that stayed unchanged for more than `iterations` iterations |
| `constraint-check` | new candidates | all four | that violates a constraint of its `group` (see [Constraints](#constraints)) |
| `maximum-size` | new candidates | all four | with a model of more objects than `size` (see [models](/docs/user/optimisers/evolutionary-algorithm/#model-chromosome)) |
| `maximum-depth` | new candidates | all four | with a model deeper than `depth`; the root of a model has depth 0 |
| `maximum-nesting` | new candidates | all four | with a model that nests the objects of a type more often than its `'nesting-limits'` allow (see [Nesting](#nesting)) |
| `duplicate-check` | new candidates | `warn`, `replace`, `resample` | that equals a member of the population or an earlier new candidate (see [Duplicates](#duplicates)) |
| `uses-variable` | new candidates | `warn`, `replace`, `resample` | whose expression uses fewer than `count` different variables (see [Genetic Programming](/docs/user/optimisers/genetic-programming/)) |

`maximum-size` and `maximum-depth` test every model of the search space; `repair` replaces the
parts of a model that are too large or too deep by the smallest subtrees that fit their places
("minimal-subtree repair") and falls back to its `'repair-fallback'` after `'maximum-attempts'`.
`maximum-nesting` works in the same way for the parts that exceed a nesting limit.

In a local search, `maximum-age` with `replace` is a random restart: the current candidate is
replaced after `iterations + 1` iterations without an accepted neighbour. Hill climbing and
threshold accepting already stop at the first iteration without an accepted neighbour, so the
check acts with simulated annealing:

```text
'candidate-checks' := [
  'maximum-age' {
    iterations := 3;
    reaction := 'check-reaction.replace';
    'replacement-source' := 'random-population' {};
  }
];
```

#### Several Checks

The checks run in the order of the list, and each one tests the candidates as the checks before it
left them.

- A candidate that a check creates again (`resample`) has to pass this check and all checks before
  it. A check before it with the reaction `warn` is left out, and one with the reaction `repair`
  repairs the new candidate first. If the repair fails, the attempt counts as failed.
- If no attempt passes, the last one that passed the checks before is kept, or the failed candidate
  itself if there is none. The log warns about it.
- A repaired or replaced candidate is not tested by the checks before it again. Several repairs can
  undo each other, and a replacement can violate an earlier check.

The repairs of `maximum-depth` and `maximum-size` do not know the nesting limits. So the order for
models is `maximum-depth`, `maximum-size`, `maximum-nesting`, `duplicate-check`.

Every attempt counts: the metric `constraint-evaluations` grows with each attempt that a
`constraint-check` tests.

#### Nesting

`maximum-nesting` limits how often objects of a type are nested inside each other, e.g. at most two
temporal operators in a formula of temporal logic, with any number of negations and conjunctions:

```text
'candidate-checks' := [
  'maximum-nesting' {
    'nesting-limits' := [ 'nesting-limit' { subtype := "formulas.temporal"; limit := 2; } ];
    reaction := 'check-reaction.repair';
    'replacement-source' := 'random-population' {
      method := grow {
        'maximum-depth' := 5;
        'nesting-limits' := [ 'nesting-limit' { subtype := "formulas.temporal"; limit := 2; } ];
      };
    };
  }
];
```

- The nesting is the largest number of objects of the type and its subtypes on a path from the root
  of a model, whatever stands between them. Logic calls this measure the temporal height of a
  formula (Demri and Schnoebelen 2002, https://doi.org/10.1006/inco.2001.3094).
- `maximum-depth` counts the steps below the root, and the nesting counts objects. An object of the
  type at the root has the depth 0 and the nesting 1. A limit of 0 excludes the type.
- `subtype` names a class or a supertype as in `'subtype-weights'`. Several limits are independent,
  and an object can count for more than one.
- The methods that build random trees take the same `'nesting-limits'` (see
  [Optimisers](/docs/user/optimisers/#random-initial-population-deevoaloptimisationcore)) and never
  exceed them. The check is still needed, because `'subtree-crossover'` can move a subtree below
  another object of the type. Usually the methods and the check have the same limits. EvoAl does not
  compare them, since different limits can be intended.
- `repair` replaces the parts that exceed a limit by the smallest subtrees that keep all limits, and
  leaves the others unchanged. An optional object or an array element is removed if its place allows
  no tree. The new subtrees can be deeper or larger than `maximum-depth` and `maximum-size` allow if
  the smallest subtrees without objects of the type are large.
- A candidate of `replace` is not tested again, so the `method` of the `'replacement-source'` needs
  the limits too.

BUSTLE (Pigozzi, Nenzi and Medvet 2025, https://doi.org/10.1162/evco_a_00347) allows two nested
temporal operators, which is a limit of 2, and writes it as i_max = 3. The regression
[ea-nesting-limit](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.ea/src/test/regressions/ea-nesting-limit)
shows the limits in the methods and in the check.

#### Duplicates

Crossover and mutation often create a candidate that already exists, above all with models, enums
and other discrete search spaces. Its evaluation gives nothing new, and the copies reduce the
diversity of the population. `duplicate-check` finds such candidates before their evaluation
("phenotypic duplicate elimination", Raidl and Gottlieb 1999):

```text
'candidate-checks' := [
  'maximum-depth' {
    depth := 5;
    reaction := 'check-reaction.resample';
    'replacement-source' := 'random-population' { method := grow { 'maximum-depth' := 5; }; };
  },
  'duplicate-check' {
    reaction := 'check-reaction.resample';
    'replacement-source' := 'random-population' { method := grow { 'maximum-depth' := 5; }; };
  }
];
```

Place it at the end of the list, so that a candidate that it creates again passes the other checks
too.

- Two candidates are equal if all their search data are equal. Numbers are compared without a
  tolerance, models as trees, and the order of array elements counts.
- A new candidate is compared with the current population and with the new candidates before it, so
  the first of several equal ones passes. The initial candidates are only compared with each other.
  In random search and CMA-ES, the population consists of the samples of the previous iteration, so
  older samples are not found.
- A child that the variation left unchanged is a duplicate of its parent. With `resample` or
  `replace`, another candidate takes its place and is evaluated, so an `'evaluation-budget'` lasts
  for fewer generations. With `'comma-replacement'`, a good parent can no longer survive as an
  unchanged child.
- Duplicates can remain, e.g. in a small search space after `'maximum-attempts'`, or if a given
  list of initial candidates is shorter than the population. The log warns about them. A candidate
  of `replace` is not tested again and can be a duplicate itself.

The regressions
[ea-duplicate-check](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.ea/src/test/regressions/ea-duplicate-check)
and
[ea-without-duplicate-check](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.ea/src/test/regressions/ea-without-duplicate-check)
run the same search with and without the check.

### Constraints

The constraints are declared in the DDL with a group, e.g.
`constraint(data 'x:0' + data 'x:1' >= 1.0, "budget");` (see the
[Data Definition Language](/docs/user/dsl/data-definition-language/#constraints)). The `constraints` sections of
two kinds of DDL modules belong to a problem: those of the modules that declare its features, and
those of every module that the OL module specifying the problem imports with `import "data" from
…;`, even if the module declares no data, e.g. a module of correlations estimated from data (see
[Modules of Constraints](/docs/user/dsl/data-definition-language/#modules-of-constraints)). The imports of a module
that only configures the algorithm for an imported problem do not count. The algorithm measures every
constraint of every evaluated candidate with its `'constraint-measure'`; the optimisation
function is not called again, so the evaluation budget does not change.

| Measure             | Degree of violation                                                    |
| ------------------- | ---------------------------------------------------------------------- |
| `exact-measure`     | `max(0, -g)` for an inequality `g >= 0`, `max(0, abs(g) - 'equality-tolerance')` for an equality (the default) |
| `tolerance-measure` | The smallest degree when every feature with a `'standard-deviation'` is moved by `-factor`, 0 or `+factor` times it |

A degree of 0 means satisfied. The violation of a group is the sum of the degrees of its
constraints. Strict and non-strict comparisons are measured alike. The default
`'equality-tolerance'` is `1.0e-4`.

Every group is handled by the configuration. A group that the configuration names but the DDL
does not declare is rejected; a group that nothing handles is reported as a warning.

| Handling                                     | Where                     | Effect |
| -------------------------------------------- | ------------------------- | ------ |
| `constraint-check { group; reaction; 'replacement-source'; ... }` | `'candidate-checks'` | Tests new candidates before their evaluation, only groups without constraints on objectives |
| `constraint-penalty { group; weight; }`      | `'fitness-pipeline'`      | Static penalty: adds `weight` times the violation to every fitness component |
| `feasibility-comparator { group; }`          | `'comparator'`            | Feasible before infeasible; two feasible by fitness, two infeasible by violation (K. Deb, 2000) |
| `epsilon-comparator { group; epsilon; }`     | `'comparator'`            | Like the feasibility rules, but a violation up to `epsilon` counts as feasible, and equal violations are compared by fitness (Takahama and Sakai, 2006) |
| `nsga2-selection { group; }`                 | replacement of the EA     | Constrained domination in the non-dominated sorting (Deb et al., 2002) |
| `stochastic-ranking-selection { group; }`    | selections of the EA      | Stochastic ranking: neighbours are compared by fitness with probability `'fitness-probability'` (or if both are feasible), otherwise by violation (Runarsson and Yao, 2000) |

The repair strategies of `constraint-check` (reaction `repair`):

| Repair              | Constraints                       | Effect |
| ------------------- | --------------------------------- | ------ |
| `saturation-repair` | linear in one search feature      | A violated bound sets the feature to the bound; an integer feature takes the nearest integer on the feasible side, one step inside a strict bound |
| `projection-repair` | linear in the search features     | Projects the candidate onto every violated constraint once per attempt, in the order of the DDL (S. Agmon, 1954) |

Both round integer features and move the values onto the nearest value within the bounds of the
DDL, never onto an excluded bound. If the candidate
still fails after `'maximum-attempts'` attempts, `'repair-fallback'` reacts (`warn`, the
default, keeps the unrepaired candidate; `replace`; `resample`).

```text
'candidate-checks' := [
  'constraint-check' {
    group := "budget";
    reaction := 'check-reaction.repair';
    'replacement-source' := 'random-population' {};
    repair := 'projection-repair' {};
    'repair-fallback' := 'check-reaction.replace';
    'maximum-attempts' := 3;
  }
];
'fitness-pipeline' := [ 'constraint-penalty' { group := "vague"; weight := 10.0; } ];
```

The examples
[ea-constraints](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.ea/src/main/examples/ea-constraints),
[search-with-benchmark](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.generator.main/src/main/examples/search-with-benchmark),
[search-with-benchmark-and-training](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.generator.main/src/main/examples/search-with-benchmark-and-training)
and
[search-with-benchmark-and-target](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.generator.main/src/main/examples/search-with-benchmark-and-target)
show the handlings; the
[README of `de.evoal.optimisation.api`](https://github.com/EvoAlOSS/evoal-core/blob/develop/src/evoal/plugins/de.evoal.optimisation.api/README.md#constraints)
gives the details and the references.

### Documentation

The `document` parameter controls what information is recorded during the run. It can be in the
problem, after the goals, and in the algorithm, after the attributes. A run uses the writers of
both. Multiple documentation targets can be listed:

```text
document := [
  'best-candidate-per-iteration' {},
  'candidates-per-iteration' {}
];
```

An entry can also be a [constant](/docs/user/dsl/common-file-syntax/#constants) with one writer, but not
one with a list of writers.

A run lists each writer type of EvoAl once: two writers of the same type, in one list or in the
lists of the problem and the algorithm together, would write the same file, so the editor and
`evoal-lang` report the second one as an error before the run. If both are in the list of an
imported problem, the error is at the problem that the algorithm configures. `model-xmi` may be
listed once per `feature`, and `none` any number of times. A writer type of a plugin may be listed
more than once, unless it carries the annotation `@OncePerRun`.

If the run does not list `memory-model`, the editor offers the action "Add the 'memory-model'
writer" in the algorithm and in its problem (under the light bulb and in the Refactor menu). It
adds `'memory-model' {}` to a `document` list of the run, or adds
`document := ['memory-model' {}];` if the run has no list in the file.

Before EvoAl 2027.4.0, `document` in a problem was written `document [ ... ].`, which is a syntax
error now.

| Writer                         | Output                             | Content                                              |
| ------------------------------ | ---------------------------------- | ---------------------------------------------------- |
| `best-candidate-per-iteration` | `best-candidate-per-iteration.csv` | The best candidates (rank 0) of every iteration       |
| `best-candidate-so-far`        | `best-candidate-so-far.csv`        | The best candidate found up to and including every iteration |
| `candidates-per-iteration`     | `candidates-per-iteration.csv`     | All candidates of every iteration                     |
| `metrics-per-iteration`        | `metrics-per-iteration.csv`        | The metrics of every iteration, e.g., the number of evaluations and the time when the iteration finished (`iteration.end`) |
| `constraint-statistics`        | `constraint-statistics.csv`        | Per iteration and constraint group: the number of infeasible candidates and the sum of their violations |
| `correlation-statistics`       | `correlation-statistics.csv`       | Per iteration and correlation of the DDL: the empirical correlation of the candidates in its ranges and its deviation from the declared one |
| `learned-linkage`              | `learned-linkage.csv`              | Per iteration, correlation and building block of the DDL: the correlations the covariance matrix of CMA-ES implies, compared with the declared ones (see [CMA-ES](#cma-es)). A DDL without building blocks and correlations is rejected before the run |
| `linkage-statistics`           | `linkage-statistics.csv`           | Per iteration, building block and correlation of the DDL: how often the recombinations of the evolutionary algorithm preserve it (see [below](#correlation-aware-operators)) |
| `memory-model`                 | `memory-model/*.json`              | The whole run: candidates with objectives and fitness, their origin, ranks, metrics, the times of the run, and the best candidate so far (`bestSoFar`), optionally with readable texts of their models (see below) |
| `model-xmi`                    | `models/<data>/*.xmi`              | The models of structured data of an Ecore metamodel as XMI files (see below) |
| `reference-values-per-individual` | `reference-values-per-individual.csv` | The values of a reference function at the candidates of `candidates-per-iteration` (see below) |
| `stopping-criteria-per-iteration` | `stopping-criteria-per-iteration.csv` | Per iteration: which of the given stopping `criteria` are satisfied (1 or 0), see below |
| `stopping-criteria-per-individual` | `stopping-criteria-per-individual.csv` | Per iteration and member of the population: which of the given `criteria` it satisfies (1 or 0), only criteria that judge single candidates such as `target-value`, see below |
| `none`                         | nothing                            | Disables the output                                   |

The CSV writers show the objectives (the output of the optimisation function). The
`memory-model` writer also records the fitness that the algorithm compared: one value per
component, where smaller is better. A minimised objective is its own fitness, a maximised one
appears negated, and a target goal contributes its distance from the target. The fitness
components and the steps configured in `'fitness-pipeline'` are listed in
`execution-information.json`, and every target goal there states its target and its distance
(DL type and attribute values, e.g. the `scale` of `'relative-distance'`).

`execution-information.json` also holds the whole configuration of the run, so analysis tools do
not have to read the OL file: `algorithm` (the `configure` block), `problem.function` (the
`map with` function), `problem.problemData` (the object of [`given`](#problem-data), only if
the problem gives data) and `documentation` (the writers of the problem, then those of the
algorithm block). Each is written as its fully qualified DL type and the values of all its
attributes in their order (inherited ones first), with the default values applied. Excerpt of
the regression `hill-climbing-weighted-sum`:

```json
"algorithm" : {
  "type" : "de.evoal.optimisation.local_search.optimisation.local-search",
  "attributes" : {
    "initialisation" : {
      "type" : "de.evoal.optimisation.core.specify-candidates",
      "attributes" : { "candidate-list" : [ … ], "random" : false }
    },
    …
    "stopping-criteria" : [ {
      "type" : "de.evoal.optimisation.core.iteration-count",
      "attributes" : { "maximum-iterations" : 10 }
    } ],
    …
    "accepting-strategy" : {
      "type" : "de.evoal.optimisation.local_search.optimisation.hill-climber",
      "attributes" : { }
    },
    "neighbour-evaluation" : {
      "type" : "de.evoal.optimisation.local_search.optimisation.sequential-evaluation",
      "attributes" : { }
    }
  }
},
"documentation" : [ …, {
  "type" : "de.evoal.optimisation.core.memory-model",
  "attributes" : { "steps" : false, "texts" : [ ] }
} ]
```

Nested instances are written the same way, data by its name, enum literals by name and
expressions as their source text. An optional attribute without a value is `null`, an array
without a value is empty (`[]`). File names,
e.g. `'candidate-file'`, are written as in the OL file; the files themselves are not copied.

`setup` of the file holds EvoAl's version, the seed and the number of the run. In an evaluation
(`heuristic-search-evaluation`), it also holds the position of the run (`repetition`, and `target` with
target points) and the planned numbers (`numberOfRepetitions` and `numberOfTargets`), so a tool can
find out whether a run is missing. From EvoAl 2027.4.0 on, `overrides` of `setup` lists the
[overrides](/docs/user/running-evoal/#overrides-of-the-configuration-file) that the run applied to the
OL file, in the form of the [record of the run](/docs/user/provenance-of-a-run/#paths-in-the-record),
and is missing without applied overrides.

`metricDefinitions` of the file defines the metrics of the run. `metrics` follows it and holds the
values of the execution metrics recorded before iteration 0, above all the plan of the run (see
[Stopping Criteria](#stopping-criteria)) and its start (`run.start`, see below). Excerpt of a run of
the regression `inertia-weight-mover-evaluation-budget-cut-off`, with an `iteration-count` of 10 and
a budget of 40 real evaluations:

```json
"metrics" : {
  "evaluations.real.budget" : 40,
  "iterations.budget" : 10,
  "run.start" : 1798536600000
}
```

`metrics` is always written and holds at least `run.start`. It can hold
other execution metrics too, e.g. `evaluations.reference` of `reference-values-per-individual`, so a
tool should not expect only the plan. `execution-finished.json` holds the final values of all
execution metrics. The four plan metrics are defined in `metricDefinitions` of every run:

- Defined with a value in `metrics`: a stopping criterion sets this maximum.
- Defined without a value: no stopping criterion sets this maximum.
- Not defined: the run did not state its plan, e.g. a result of an older EvoAl. Such a file has
  no `metrics` either, and a tool treats it as empty.

Every run records three times as integer metrics, in milliseconds since 1970-01-01T00:00:00Z (Unix
time, UTC), e.g. 1798536600000 for 2026-12-29T09:30:00Z:

| Metric | Value | Where |
|---|---|---|
| `run.start` | When the run started | `metrics` of `execution-information.json` and of `execution-finished.json` |
| `iteration.end` | When the iteration finished, also an iteration that the budget cut off | `metrics` of every `iteration-<n>.json`, and a column of `metrics-per-iteration.csv` |
| `run.end` | When the run finished | `metrics` of `execution-finished.json` |

The three metrics are defined in `metricDefinitions` of every run, also of every repetition and
target of an evaluation, and every run records them. A duration is a difference: the run took
`run.end` - `run.start`, iteration n took its `iteration.end` minus that of iteration n - 1, and
`iteration.end` - `run.start` is the time elapsed until the iteration finished. Only the start is
read from the system clock. Every later time adds the time measured since the start, so the times
of a run never decrease, even if the system clock is corrected during the run. In a long run, the
later times can therefore differ a little from the system time. The times differ in every run, also
with the same seed. A result of an older EvoAl has no times, and a tool works without them. In
`metrics-per-iteration.csv`, the column `iteration.end` follows `evaluations.surrogate` and moves the
columns after it, e.g. `interrupted`, one place to the right compared with an older EvoAl, so a tool
finds the columns by their names, not by their positions.

`searchSpace` and `optimisationSpace` of the file list the features with their `type`. An
[enum](/docs/user/dsl/data-definition-language/#enums) has the type `enum` and lists its `literals` in
their order. The values of the candidates are the names of the literals.

A value that is missing is `null`, in the search data and the objectives as well as in the attributes
of a model. Before EvoAl 2027.4.0, a missing number or boolean was written as 0 or `false`, and an unset
attribute of a model of an Ecore metamodel with its default value. There is one exception: an optional
enum attribute of a DL type without a value is written as the first literal of its enum.

A single run writes into the folder `memory-model`. In an evaluation, every run has its own folder:
`memory-model/repetition-<n>`, or `memory-model/target-<m>/repetition-<n>` with target points. The
numbers start at 0 and have as many digits as the largest one, e.g. `repetition-0` with 10 repetitions
and `repetition-07` with 30. A new search or evaluation deletes the whole folder `memory-model` with
the results of the one before. Copy the results to another place if you still need them.

The pipeline step
[`'memory-model-reader'`](/docs/user/dsl/generator-language/#reading-the-candidates-of-a-finished-run)
of the Generator Language reads the candidates of a finished run or evaluation again, with their models.

A TypeScript program can read the files with the types of the npm package `@evoal/models` (from
EvoAl 2027.4.0 on, in the npm registry of EvoAl's GitLab project). Its subpath
`@evoal/models/memory-model` holds the types `ExecutionInformation`, `Iteration` and
`ExecutionFinished`, generated from the JSON schemas of the files, the schemas (`SCHEMAS`), the
format version (`FORMAT_VERSION`) and the names of the folders, files and metrics, e.g. `RUN_START`
for `run.start`. A type does not check a file: compare `formatVersion` with `FORMAT_VERSION` first,
or validate the file against `SCHEMAS`.

The `memory-model` writer has two options, `'steps'` and `texts` (see
[below](#readable-texts-of-models)). `'steps'` selects one of two versions of the memory model.
Both versions use the same individual ids. The run records the steps only if a
writer writes them, so a run without `'steps' := true` is faster.

- **Final** (`'steps' := false`, the default): an iteration holds its ranked members, and every
  member is related to the individuals of the previous iteration it came from. The `steps` of
  `iteration-<n>.json` are empty. The best candidate so far (`bestSoFar`) can be one that is no
  member of any iteration, e.g. a candidate that was re-evaluated and then left the population
  (see `'best-so-far'` of the evaluation strategies). The first iteration that names it then also
  holds it, after its members, so both versions contain every individual that `bestSoFar` names.
- **Steps** (`'steps' := true`): every executed step of an iteration is listed with the ids of its
  outputs, e.g. `Selection: select 10 parents by tournament-selection` with the selected members,
  `Adaption: recombine 5 pairs` with the recombined children, `FitnessCalculation: evaluate the
  candidates` with the evaluated ones, or `Acceptance: …` with the next population. The
  individuals of the iteration also contain these outputs, and every individual is related to
  its direct predecessor, which may belong to the same iteration (e.g. a mutated child to its
  recombined child). A candidate that was created but not evaluated, e.g. because the
  evaluation budget ran out, has an empty `output`. Algorithms whose candidates stay inside the
  algorithm, e.g. the particles of a swarm, record their steps without outputs.

```text
document := ['memory-model' { 'steps' := true; }];
```

Besides the relationship to where a member came from, an algorithm can record influences: a
relationship of the kind `influence` names individuals of any earlier iteration that influenced
how the member was created without being its predecessors, e.g. the personal bests that pulled a
particle (see [PSO](/docs/user/optimisers/particle-swarm-optimiser/#memory-model)). The member is
not derived from them. The role of the targets is the property `role` of the relationship,
e.g. `"kind": "influence"` with `"properties": {"role": "personal-best"}`. The steps version
records the influences of the step in which a candidate was created. They are the same as in the
final version unless the algorithm gives that step influences of its own.

`correlation-statistics` needs correlations in the DDL and has two options.
`'empirical-correlation'` (default `true`) writes, for the n-th correlation, the number of
candidates inside its ranges (`n-<n>`), their Pearson correlation, or the Spearman rank
correlation if a feature is ordinal (`correlation-<n>`), and the empirical minus the declared
coefficient (`deviation-<n>`). `'covariance-difference'` (default `false`) writes the covariance
in the population minus the one in the initial population (`covariance-difference-<n>`). A
value that cannot be computed, e.g. with fewer than two candidates in the ranges, is empty.

A replacement by a candidate check is recorded as a relationship of the kind `replacement` to
the candidate it replaced, with the property `reason`, e.g. `maximum-age: age 4 exceeds 3
iterations`; the check itself is a step of the kind `Check`. The properties are declared in
`propertyDefinitions` of `execution-information.json`. A resampled candidate has the property
`attempts`, the number of candidates that were created for it, the failed one included. A repaired
candidate keeps the relationship of the failed one (e.g., to its parents) with the properties
`repair` and `attempts`, here the number of repair attempts. With several checks, `attempts`
belongs to the last one that created the candidate again or repaired it. With constraints, every individual has the
property `violation-<n>`, the degree of violation of the n-th constraint of the DDL, and the
metric `constraint-evaluations` counts the measured constraints.

`model-xmi` writes the models of structured search data whose classes come from an Ecore
metamodel (`@EcoreType`, see the [Data Definition Language](/docs/user/dsl/data-definition-language/#structured-data))
as XMI files, one per candidate: `models/<data>/<iteration>-<individual id>.xmi`. `candidates`
chooses them: `'model-candidates.all'` (every candidate of every iteration),
`'model-candidates.best-per-iteration'` (the best candidates of every iteration),
`'model-candidates.best-so-far'` (the best candidate so far, written only when it changes, so
the last file is the result of the run) or `'model-candidates.best-of-last-iteration'` (the best
candidates of the last iteration, the result of a run with several objectives, written when the run
ends). A file holds only the model; its fitness is in the
memory model under the same iteration and individual id. The files have no schema location: a
reader registers the packages of the metamodel by their namespace URIs. A new search or evaluation
deletes the models of the same data of the one before. Models of DL types are written by the memory
model only, and so are models that
[refer to data of the problem](/docs/user/optimisers/#references-to-data-of-the-problem).

```text
document := ['memory-model' {}, 'model-xmi' { feature := data 'policy'; candidates := 'model-candidates.best-so-far'; }];
```

`best-candidate-so-far` differs from `best-candidate-per-iteration` for algorithms that also move
to worse candidates, such as simulated annealing: it keeps the best candidate found earlier. The
example
[statistics-output](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.api/src/main/examples/statistics-output)
uses `best-candidate-per-iteration`, `best-candidate-so-far`, `candidates-per-iteration`,
`metrics-per-iteration` and `memory-model`.

`reference-values-per-individual` evaluates a second optimisation function, the `reference`, at
the candidates of every iteration and writes its values. With a benchmark as reference, a search
on a surrogate model shows the true values along the search; with a surrogate model as
reference, a search on the real function shows what the model predicts there; with two models,
they can be compared. Excerpt of the example
[surrogate.gaussianprocess](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.surrogate.smile/src/main/examples/surrogate.gaussianprocess),
whose EA searches on a Gaussian process model of the Forrester function:

```text
document := [
    'candidates-per-iteration' {},
    'reference-values-per-individual' {
        reference := 'benchmark-function' {
            'benchmarks' := [
                'benchmark-configuration' {
                    function := forrester {};
                    reads := [data 'x:0'];
                    writes := [data 'y:0'];
                }
            ];
        };
    }
];
```

The file has the columns `individual-id`, `generation` and the optimisation space as the
reference computes it. Its rows are those of `candidates-per-iteration.csv`, in the same order,
so both files join by `individual-id` and `generation`; prediction minus reference value is the
error of the model where the search goes. The reference is evaluated in addition to the run: it
uses no evaluation budget, is neither a real nor a surrogate evaluation, and the run does not
change when the writer is added. The number of reference evaluations is the execution metric
`evaluations.reference` of the memory model. The reference has to be deterministic: a function
that draws random numbers during its evaluation (e.g. `random-fitness`) fails as reference.

`stopping-criteria-per-iteration` and `stopping-criteria-per-individual` show when stopping
criteria would be met without stopping the search. They check their own `criteria`, which do
not affect the run: the search stops by its `'stopping-criteria'` only, and an
`evaluation-budget` in a writer does not limit the evaluations. The column `criterion-<n>` holds
1 if the n-th criterion is met and 0 otherwise. `stopping-criteria-per-iteration` writes one row
per iteration with the column `iteration`. `stopping-criteria-per-individual` writes one row per
member of the population with the columns `iteration` and `individual-id` and takes only
criteria that judge single candidates, today `target-value`: a candidate meets it if it is
feasible and strictly better than the target. Both need at least one criterion.

```text
document := [
  'stopping-criteria-per-iteration' {
    criteria := [ stagnation { iterations := 20; measure := 'best-fitness' {}; },
                  'target-value' { 'objective' := data 'y:0'; 'target' := 0.001; } ];
  },
  'stopping-criteria-per-individual' {
    criteria := [ 'target-value' { 'objective' := data 'y:0'; 'target' := 0.001; } ];
  }
];
```

If a CSV file cannot be written, e.g. on a full disk, the search goes on. EvoAl logs an error
and writes no further rows to this file, also not in the later runs of
`heuristic-search-evaluation`, so the file has no gap.

#### Readable Texts of Models

The memory model writes the model of structured search data as a tree
(`{"type": …, "values": {…}}`), which is complete but hard to read. The option `texts` of the
`memory-model` writer names model-to-text transformations that also write a model as a text
that people can read, e.g. an expression of
[genetic programming](/docs/user/optimisers/genetic-programming/#readable-formulas) as a
formula. Without them, the default, the memory model writes no texts. The transformation
`'text-template'` runs an [Apache FreeMarker](https://freemarker.apache.org) template on the
model of one data:

```text
document := [
  'memory-model' {
    texts := [ 'text-template' { model := data 'regression-function'; template := "expression.ftl"; } ];
  }
];
```

Every individual of `iteration-<n>.json` then has `texts` next to `input` and `output`: the text
of every such model, by the name of its data. This holds for the members, the outputs of the
steps and the best candidate so far. An unset optional model has no text. Excerpt of the example
[genetic-programming](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.gp/src/main/examples/genetic-programming),
with the tree of `input` shortened:

```json
{
  "id" : 1032,
  "input" : {
    "regression-function" : {
      "type" : "de.evoal.optimisation.gp.genetic-programming.multiply",
      "values" : { … }
    }
  },
  "output" : { "error" : 1.6922337310810802E10 },
  "texts" : {
    "regression-function" : "(((psqrt(-36.813578186194405) * (x * x)) - (x * x)) * x)"
  },
  "fitness" : [ 1.6922337310810802E10 ],
  …
}
```

Every `model` has to be structured search data, and a data can have only one transformation.
Otherwise the run does not start. A transformation that fails on a model, e.g. because the
template uses a value that is missing, leaves out the text of this model and writes one error
per data and run to the log, and the run goes on.

The template file of `'text-template'` is relative to the execution folder. It is parsed when
the run starts, so a missing file or a syntax error stops the run. It is not read again, so
editing it during the run does not change the later texts. Templates that it includes or
imports (`<#include>`, `<#import>`) are found in its folder, and names outside it (e.g.
`../common.ftl`) are refused. The template and its includes are found by their exact names:
FreeMarker's localized lookup is switched off, so a locale variant such as `common_de.ftl` next
to `common.ftl` is never used. Included templates are loaded when the template first uses them:
a missing one does not stop the run, but leaves out the text of every model. The template sees
the model as `model`, the same tree as the JSON:

- `model.type` is the full name of the type, the DL type (e.g.
  `de.evoal.optimisation.gp.genetic-programming.plus`) or `<nsURI>#//<class>` for a class of an
  Ecore metamodel. `model.type?replace("^.*[./#]", "", "r")` gives the short name of both, e.g.
  `plus`.
- `model.values` holds the values of the features by name, in the order of the features
  (`<#list model.values as name, value>`). A contained object has the same form, an array is a
  list, an enum literal is its name, a reference to data of the problem is the name of the data, and
  a number that is not finite is one of the strings
  `"NaN"`, `"Infinity"` and `"-Infinity"`. A missing value, e.g. an unset optional one, is
  missing in the template too (`value??`, `value!"-"`).

Numbers are written in FreeMarker's format `computer` (e.g. `0.5`, `42` or `1E-7`), with the
locale `ROOT`, the time zone UTC and `\n` line ends, so the text is the same on every machine.
Templates cannot create or call Java objects (`?new` and `?api` are disabled). The template and
every template it includes or imports are copied into the
[provenance](/docs/user/provenance-of-a-run/#copies-of-the-configuration-files) of the run. A
plugin can add a transformation of its own (see
[Definitions](/docs/developer/extending-evoal/definitions/)).

### Literature of a run
Every run writes `citations.bib` into its output folder (`<output>/<name of the OL file>/`),
independent of the writers: the BibTeX entries of the methods its configuration uses, so you
can cite them when you publish results. The file contains, each entry once and in this order:

- the EvoAl paper;
- the sources of every DL type of the configuration (the algorithm with all its components,
  the optimisation function, the target distances and the writers) and of its super types,
  in the order of the configuration, e.g. Deb et al. 2002 for `'nsga2-selection'`;
- the sources of the DDL declarations of the problem, e.g. Harik and Goldberg 1997 for
  `'building-block'`;
- for a surrogate model as fitness function, the sources of the types its model file records:
  the machine learning method, the types of its training and of its prediction pipeline;
- the citations that the plugins declaring these types ask for, for themselves and for their
  libraries.

The runs of `heuristic-search-evaluation` share one file. The memory model lists the same keys
in `citations` of `execution-information.json`, so analysis tools can relate a run to its
literature. The sources of a type are named in its DL with `@Literature` (see
[Annotations](/docs/user/dsl/definition-language/#annotations)); a plugin adds its entries to
`META-INF/evoal/credits.bib` (see [Credits and Licences](/docs/user/credits-and-licences/#credits-of-your-own-plugin)).
The regression `ea-literature` of the evolutionary algorithm shows a complete file. The folder
`provenance/` next to it records the environment, the configuration and the files of the run (see
[Provenance of a Run](/docs/user/provenance-of-a-run/)).

### Algorithms
EvoAl provides several optimisation algorithms, we will give an short (and incomplete) overview here.

#### Evolutionary Algorithm

An evolutionary algorithm (EA) keeps a population of candidates. In every generation it
selects parents, recombines pairs of parents into two children, mutates the children,
evaluates them, and forms the next population from parents and children. Import
`de.evoal.optimisation.ea.optimisation` to use this algorithm.

```text
configure 'evolutionary-algorithm' for 'example-search' {
  'size-of-population'  := 40;
  'number-of-offspring' := 40;
  'initialisation'      := 'random-population' {};

  genotype := genotype {
    chromosomes := [
      'double-chromosome' {
        features      := [data 'x:0', data 'x:1'];
        recombination := [ 'sbx-crossover' { probability := 0.9; } ];
        mutation      := [ 'polynomial-mutation' {} ];
      }
    ];
  };

  'parent-selection' := 'tournament-selection' { size := 3; };
  replacement   := 'plus-replacement' {
    selection := 'elite-selection' {
      count := 2;
      rest  := 'tournament-selection' { size := 2; };
    };
  };

  'comparator'            := 'numeric-comparator' {};
  'optimisation-function' := 'problem-function' {};
  'stopping-criteria'     := [ 'iteration-count' { 'maximum-iterations' := 100; } ];
}
```

The key parameters are:

| Parameter               | Description                                                          |
| ----------------------- | -------------------------------------------------------------------- |
| `size-of-population`    | Number of candidates in the population (N)                           |
| `number-of-offspring`   | Number of children per generation (lambda)                           |
| `genotype`              | Which chromosomes represent the search variables, with their operators |
| `parent-selection`      | Selects 2 * ceil(lambda / 2) parents, and consecutive parents form a pair |
| `replacement`           | Forms the next population of N candidates                            |
| `boundary-handling`     | Brings values outside the bounds back after every operator and in the genes of the parents before the first operator: `boundary-handling.stick` (default, the nearest valid value), `bounce`, or `wrap` |
| `initialisation`        | Strategy for creating the initial population                         |
| `comparator`            | How candidates are ranked against each other                         |
| `optimisation-function` | The function used to evaluate candidates                             |
| `stopping-criteria`     | Conditions under which the algorithm stops                           |

Every integer and real search variable needs a lower and an upper bound (boolean, enum and
structured search variables need none). Every search variable belongs to exactly one chromosome,
a chromosome holds no feature that is not a search variable, and every chromosome needs features of
its kind (real, integer, enum, or for bit and Gray chromosomes also boolean). The editor,
`evoal-lang` and every run report a mistake in these rules when the configuration is loaded. A
feature twice in one chromosome and a model chromosome whose features are not structured data or
whose models cannot be built stop the algorithm at its start.

The `'boundary-handling'` is also applied to the genes of both parents before the first operator,
so every operator gets genes within the bounds, also from a given candidate outside them. No
boundary handling sets a value onto an excluded bound. A real gene that is not a number (NaN)
stops the run with its variable named. The EA offers both
check points of [candidate checks](#candidate-checks), and it can `resample` a child that
fails a check of new candidates: it recombines the parents again and mutates the child again,
at most `'maximum-attempts'` times (default 10). A
[`duplicate-check`](#duplicates) finds children that already exist. The `'fitness-pipeline'` applies as for the
other algorithms.

##### Genotype

A genotype maps every search variable to exactly one chromosome:

| Chromosome           | Genes                                       | Variables              |
| -------------------- | ------------------------------------------- | ---------------------- |
| `double-chromosome`  | One real value per variable                 | real                   |
| `integer-chromosome` | One integer per variable                    | integer                |
| `categorical-chromosome` | One literal per variable                | [enum](/docs/user/dsl/data-definition-language/#enums), nominal or ordinal |
| `bit-chromosome`     | 1 bit per boolean, `precision` bits (default 16) per real or integer, standard binary code | boolean, integer, real |
| `gray-chromosome`    | Like `bit-chromosome`, real and integer variables in Gray code | boolean, integer, real |
| `model-chromosome`   | One model, a tree of objects, per variable (see [`model-chromosome`](/docs/user/optimisers/evolutionary-algorithm/#model-chromosome)) | structured data |

Every chromosome lists its `recombination` and `mutation` operators, applied in list order.
Both lists are required, and an empty list means that the chromosome is not recombined or not
mutated. A chromosome with neither never changes, which the log reports:

```text
genotype := genotype {
  chromosomes := [
    'gray-chromosome' {
      features      := [data 'x:0', data 'x:1'];
      precision     := 12;
      recombination := [ 'multi-point-crossover' { points := 2; } ];
      mutation      := [ 'bit-flip-mutation' {} ];
    },
    'integer-chromosome' {
      features      := [data 'n:0'];
      recombination := [ 'uniform-crossover' {} ];
      mutation      := [ 'creep-mutation' { step := 1; } ];
    },
    'categorical-chromosome' {
      features      := [data 'frame', data 'size'];
      recombination := [ 'uniform-crossover' {} ];
      mutation      := [ 'random-reset-mutation' { 'allow-same-value' := false; } ];
    }
  ];
};
```

##### Operators

Each operator applies only to some representations and scales, which its type declares
(`@Requires` on the type of its chromosome, `@RequiresScale` on its features, see
[requirement annotations](/docs/user/dsl/definition-language/#constraint-annotations)). An operator of a
chromosome that does not apply to it is rejected when the configuration is loaded, also inside
another operator such as `'single-choice-mutation'`. The algorithm has no
operators of its own, and a chromosome gets no default operators: the configuration states
every operator.

| Operator                 | Representations | Description                                                    |
| ------------------------ | --------------- | -------------------------------------------------------------- |
| `single-point-crossover` | all             | Swaps the genes after one random point                         |
| `multi-point-crossover`  | all             | Swaps the genes between `points` random points (default 2)     |
| `uniform-crossover`      | all             | Swaps every gene with `swap-probability` (default 0.5)         |
| `sbx-crossover`          | double          | Simulated binary crossover, `distribution-index` (default 20)  |
| `line-crossover`         | double          | A point on the line through both parents, extended by `extension` (default 0.25) |
| `arithmetic-crossover`   | double          | Weighted mean of the parents, `alpha` (default 0.5)            |
| `blx-alpha-crossover`    | double          | Uniform in the interval of the parents, extended by `alpha` (default 0.5) |
| `random-reset-mutation`  | double, integer, categorical, model | A new uniform value within the bounds, or one of the literals of an enum. `'allow-same-value' := false` excludes the value that the gene already has (see below) |
| `gaussian-mutation`      | double, model   | Adds a normal value with standard deviation `sigma` times the range (default 0.1) |
| `polynomial-mutation`    | double, model   | Polynomial mutation, `distribution-index` (default 20)         |
| `creep-mutation`         | integer, categorical, model | Adds a value from -`step`, ..., -1, 1, ..., `step` (default 1). An ordinal enum moves by this many literals |
| `bit-flip-mutation`      | bit, Gray, model | Flips the bit                                                 |
| `subtree-crossover`, `subtree-mutation`, `array-size-mutation`, `array-reorder-mutation` | model | The structural operators, which change the trees of the models (see [`model-chromosome`](/docs/user/optimisers/evolutionary-algorithm/#model-chromosome)) |
| `single-choice-mutation` | all its `children` have in common | Applies exactly one of its `children`, chosen by `weights` (one per child) |
| `correlation-aware-mutation` | those of its `mutation`, not models | Applies `mutation` and propagates the changes to correlated features (see below) |
| `linkage-crossover`      | those of its `crossover`, not models | Applies `crossover` and keeps building blocks and correlated features together (see below) |

Every operator has a `probability` (default 1.0): a recombination fires once per pair, a
mutation once per child. A mutation changes every gene of its chromosome with
`gene-probability` (default 1 / n for a chromosome with n genes, which changes one gene per
mutation on average, the usual rate of Mühlenbein 1992 and Bäck 1993). A pair that is not
recombined passes on two copies. On a model chromosome, the value mutations change the attribute
values of the models, and the structural mutations change every model once and have no
`gene-probability`, which the editor, `evoal-lang` and every run report when the configuration is
loaded.

`random-reset-mutation` draws from all values by default, so a mutated gene may keep its value. With
`'allow-same-value' := false`, it draws from the other values only (Doerr, Doerr and Kötzing 2016,
https://doi.org/10.1145/2908812.2908891). This applies to integers and enums, in models also to
booleans, to the names of attributes marked with `@AttributeName` and to references marked with
`@OneOf`, and has no effect on real values. A gene with only one possible value keeps it.

In a model, numbers can have the boundaries of the data that their object refers to
(`@WithinBoundariesOf`, see
[References to Data of the Problem](/docs/user/optimisers/#references-to-data-of-the-problem)). If
`random-reset-mutation` changes the reference, its attribute `'dependent-values'` decides about these
numbers:

| `'dependent-values'` | Numbers of the object |
|---|---|
| `'dependent-values.redraw'` (default) | A number outside the new boundaries is drawn again, one within them stays |
| `'dependent-values.rescale'` | Every number keeps its relative position between the boundaries |
| `'dependent-values.boundary-handling'` | The mutation leaves the numbers, and the `'boundary-handling'` of the algorithm brings them back |

`creep-mutation` needs variables with an order. This is checked for all variables of a chromosome, so
a nominal enum needs another `categorical-chromosome` than the ordinal ones. The `'boundary-handling'`
keeps the values among the literals, where `wrap` joins the first and the last literal. The example
`ea-enums` searches a nominal and an ordinal enum.

##### Correlation-Aware Operators

Two operators use the [correlations of the DDL](/docs/user/dsl/data-definition-language/#correlations). Both
wrap another operator, whose `probability` and representations apply, and use every
correlation whose absolute coefficient is at least `'minimum-correlation'` (default 0). The
default `gene-probability` of a `correlation-aware-mutation` and the check of the chromosome
are those of the wrapped operator. Both operators apply to every chromosome but a
`'model-chromosome'`, which is rejected when the configuration is loaded. They work on the features,
so a correlation can connect features of different
chromosomes and representations.

```text
// in a chromosome
mutation := [
  'correlation-aware-mutation' {
    mutation := 'polynomial-mutation' { 'gene-probability' := 0.5; };
    'minimum-correlation' := 0.5;
    'propagation-depth' := 1;
  }
];
recombination := [
  'linkage-crossover' {
    crossover := 'uniform-crossover' { probability := 0.9; };
    'minimum-correlation' := 0.5;
  }
];
```

- `correlation-aware-mutation`: `mutation` makes the primary change. The change of every
  feature f is then propagated to every feature g correlated with it:
  change(g) = rho * change(f) / range(f) * range(g), where the range is given by the bounds of
  the DDL. An integer feature without bounds uses the range of its type, and a pair with an
  unbounded real feature is skipped (both are reported in the log). For an ordinal feature
  the change applies to its rank. The values of an ordinal enum are the positions of its literals. The new value is rounded for integer features and enums and set
  to the nearest value within the bounds, never onto an excluded bound. `'propagation-depth'` (default 1) is the number of steps: with 2, the changed
  correlated features pass their change on once more. The correlations are visited in the
  order of the DDL, and the first one wins. Every feature changes at most once, and the features
  that `mutation` changed are not changed again. The propagation uses no random numbers.
- `linkage-crossover`: `crossover` must exchange genes. Its type is `instance 'gene-exchange'`,
  which `single-point-crossover`, `multi-point-crossover` and `uniform-crossover` extend, so a
  blending crossover (e.g. `sbx-crossover`) is an error when the configuration is loaded. It
  keeps the [building blocks](/docs/user/dsl/data-definition-language/#building-blocks) and the correlated pairs
  together, and `'minimum-correlation'` only applies to the correlations. For every building
  block and correlation, in the order of the DDL, a feature that a child inherited from one
  parent (the anchor) makes the child inherit the other features of the group from the same
  parent, and its sibling from the other one. A feature that an earlier group already set
  keeps its value and serves as the anchor, so every feature is set at most once: the shared
  feature of overlapping building blocks anchors the later one, and a group with two features
  already set from different parents is not kept completely. A feature that took bits from
  both parents (bit and Gray genes) is no anchor. The model of a structured feature is compared
  as a whole, and a child gets a copy of it. The linkage of a group of genes is the probability
  that the crossover conserves it (Harik and Goldberg, 1997). This operator conserves every group
  whose anchor comes from one parent.

A ranged correlation applies only while the features lie in its ranges. The memory model
records the properties `primary-features` and `propagated-features` (e.g. `x:2 from x:1
(0.9)`) on a mutated child and `linked-features` (e.g. `x:2 with x:0` or `x:7, x:12 with x:0`)
on a recombined one. A `correlation-aware-mutation` records `primary-features` and
`propagated-features` only if it uses at least one correlation of the DDL. Otherwise it only
applies the wrapped mutation, records neither, and the start of the run logs a warning. The
`correlation-aware-mutation` ignores building blocks, since they have no coefficient. The
writer [`correlation-statistics`](#documentation) compares the declared correlations with the
population.

When the DDL declares building blocks or correlations, the evolutionary algorithm also counts
how often its recombinations preserve them: a group is preserved in a child if all its
features have the values of one parent. Every kept child of a recombination is counted, for
every recombination and not only `linkage-crossover`, and for every group that applies to its
parents (a ranged correlation only if both parents lie in its ranges). With an odd lambda, the
dropped second child of the last pair is not counted. A group is checked at
the end of the recombinations, before the mutation, and right before the first linkage step of
the pair. With a single `linkage-crossover`, the latter shows the wrapped crossover alone. The
memory model records the iteration metrics `linkage-children-<g>`, `linkage-preserved-<g>` and
`linkage-preserved-before-<g>` for `g` = `building-block-<n>` or `correlation-<n>`. The writer
`linkage-statistics` writes them with the rates into `linkage-statistics.csv`: per group
`children-<g>`, `preserved-<g>`, `rate-<g>`, `preserved-before-<g>` and `rate-before-<g>` (a
rate is empty without children). It needs building blocks or correlations in the DDL.

```text
document := ['linkage-statistics' {}, 'memory-model' {}];
```

The example
[ea-correlations](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.ea/src/main/examples/ea-correlations)
uses both operators and `correlation-statistics`.

##### Selections and Replacements

| Selection                       | Description                                                       |
| ------------------------------- | ----------------------------------------------------------------- |
| `tournament-selection`          | The best of `size` random candidates (default 2)                  |
| `elite-selection`               | The best `count` candidates, the rest by the selection `rest`     |
| `truncation-selection`          | Uniformly among the best fraction `threshold`                     |
| `random-selection`              | Uniformly at random                                               |
| `linear-ranking-selection`      | By rank, `eta-minus` is the expected number of selections of the worst candidate per n selections |
| `exponential-ranking-selection` | By rank, with exponentially falling weights (base `c`)            |
| `roulette-wheel-selection`      | Proportional to the distance of the fitness to the worst fitness  |
| `stochastic-universal-sampling` | Like roulette wheel, with evenly spaced pointers                  |
| `boltzmann-selection`           | Proportional to exp(-(f - f_min) / `temperature`)                 |
| `nsga2-selection`               | The best non-dominated fronts, the last one cut by crowding distance (NSGA-II, see below) |
| `stochastic-ranking-selection`  | The first candidates of a stochastic ranking on fitness and the violation of a constraint `group` (see below) |

Roulette wheel, stochastic universal sampling, Boltzmann selection and stochastic ranking use
the fitness itself and need a fitness with one component (`@RequiresFitnessComponents`, checked
when the configuration is loaded and again when the run builds its fitness pipeline). All selections except
`nsga2-selection` and `stochastic-ranking-selection` choose with replacement. A
`'parent-selection'` that cannot choose 2 ⌈λ / 2⌉ parents from the μ candidates is rejected
when the run starts.

Roulette wheel, stochastic universal sampling and Boltzmann selection treat a fitness of
`Infinity` (e.g. an infinite penalty) as the worst value, which is not selected while another
candidate has a finite fitness, and `-Infinity` as the best value: if a candidate has it, only
the candidates with `-Infinity` are selected. A fitness of `NaN` stops the run with an error.
Stochastic universal sampling returns its selection in random order, so as
`'parent-selection'` it forms random pairs. `elite-selection` returns the best candidates
first, so as `'parent-selection'` the best candidates are paired with each other.

`stochastic-ranking-selection` (T. P. Runarsson, X. Yao: Stochastic ranking for constrained
evolutionary optimization, IEEE Transactions on Evolutionary Computation 4(3), 2000) ranks the
candidates by sweeps over neighbouring pairs, as in a bubble sort, starting from a random
order. A pair is compared by fitness if both candidates are feasible or with the probability
`'fitness-probability'` (default 0.45, in [0, 1], the paper recommends less than 0.5),
otherwise by its penalty: `penalty := 'stochastic-ranking-penalty.squared-sum'` (default, the
sum of the squared degrees as in the paper) or `'stochastic-ranking-penalty.sum'` (the
violation of the group). The ranking stops after a sweep without swap or after `sweeps` sweeps
(default: the number of ranked candidates). The paper's (mu, lambda) evolution strategy keeps
the first mu of lambda children:

```text
replacement := 'comma-replacement' {
  selection := 'stochastic-ranking-selection' { group := "region"; };
};
```

Every ranked candidate gets the property `stochastic-rank` (its place, 0 for the first), and
the iteration metrics `stochastic-ranking-sweeps`, `stochastic-ranking-fitness-comparisons`
and `stochastic-ranking-penalty-comparisons` count the sweeps and how many pairs with an
infeasible candidate the fitness or the penalty decided.

| Replacement            | Next population                                                       |
| ---------------------- | --------------------------------------------------------------------- |
| `survivor-replacement` | N - lambda parents chosen by `selection`, then all children (lambda <= N) |
| `plus-replacement`     | N of parents and children chosen by `selection`, (mu + lambda)       |
| `comma-replacement`    | N of the children chosen by `selection`, (mu, lambda) (lambda >= N)  |

##### NSGA-II

NSGA-II (Deb et al. 2002) searches for the Pareto front of several goals. It is configured
from three parts:

```text
'parent-selection' := 'tournament-selection' { size := 2; };
'comparator'       := 'crowded-comparator' {};
replacement        := 'plus-replacement' { selection := 'nsga2-selection' {}; };
```

- `nsga2-selection` sorts parents and children into non-dominated fronts (a candidate is in
  the first front if no other candidate is at least as good in every goal and better in one),
  computes the crowding distance in every front (how far the neighbours are, infinite at the
  ends of a front), and keeps the best fronts. The last front that does not fit completely
  keeps the candidates with the largest crowding distance.
- Every component of the fitness has to be a number: one that is not a number (NaN) stops the
  run with the candidate named. An infinite component is allowed. A component whose range in a front is not a
  finite positive number, e.g. because a member has an infinite value, adds nothing to the
  crowding distances of the inner members, so no distance becomes NaN. The members at the ends
  keep their infinite distance, as in Deb et al. 2002.
- With a constraint `group`, the sorting uses constrained domination (Deb et al. 2002, section
  VI-A): a feasible candidate dominates an infeasible one, of two infeasible candidates the one
  with the smaller violation of the group dominates, and two feasible candidates are compared by
  Pareto dominance. `crowded-comparator` then compares by constrained domination, too.
- With `crowded-comparator`, the selections compare by the crowded comparison: the lower front
  wins, in the same front the larger crowding distance. On a tie, the tournament keeps the first
  drawn candidate (the reference implementation chooses at random).
- `crowded-comparator` and `nsga2-selection` are only used together and only in the
  evolutionary algorithm, and `nsga2-selection` is the `selection` of `plus-replacement` or
  `comma-replacement` itself, neither the `'parent-selection'` nor nested in another selection.
  The editor, `evoal-lang` and every run report a configuration that breaks these rules when it
  is loaded. The fitness needs at least two components, so `fitness-pipeline` must not contain a
  scalarisation step, which is checked when the configuration is loaded and again when the run builds
  its fitness pipeline.
- With `'re-evaluation'`, the population is sorted into new fronts right after the
  re-evaluation if it changed the fitness or the violation of the constraint group of at least
  one member. Otherwise the members keep their fronts and crowding distances of the last
  generation, as in canonical NSGA-II.
- The ranks of an iteration are its fronts, so `best-candidate-per-iteration` writes the first
  front of every generation. The memory model records `front` and `crowding-distance` for every
  individual.

The example
[ea-nsga2](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.ea/src/main/examples/ea-nsga2)
runs NSGA-II on the benchmark `zdt1`.

The memory model records how every child was created: a recombined child refers to both
parents and its sibling, a mutated child to its parent, an unchanged child is an identity of
its parent. The property `operators` names the operators that changed the child,
`changed-features` the variables whose genes changed. In the steps version, a child that was
recombined and then mutated appears twice: as the recombined child, a recombination of the
parents with the crossover operators, and as the mutated child, a mutation of the recombined
child with the mutation operators.

The examples
[ea-basic](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.ea/src/main/examples/ea-basic)
and
[ea-mixed-genotype](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.ea/src/main/examples/ea-mixed-genotype)
show a double chromosome and a mixed genotype. The README of the plugin
[de.evoal.optimisation.ea](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.ea)
gives the details and the literature.

#### Particle Swarm Optimisation

Particle swarm optimisation maintains a swarm of candidates that move through the search space
influenced by their own best position and their neighbours' best positions. Import
`de.evoal.optimisation.pso.optimisation` to use this algorithm. It needs real search variables
of at least cardinal scale with a lower and an upper boundary each, because the movers limit the
velocity to a fraction of the range of a variable. A configuration with other variables is rejected
when it is loaded ([requirement annotations](/docs/user/dsl/definition-language/#constraint-annotations)).

```text
configure 'particle-swarm-optimisation' for 'example-search' {
  'size-of-population'    := 25;
  'swarm'                 := 'default-swarm' {};
  'mover'                 := 'fips-mover' {
    'phi'                       := 4.1;
    'boundary-handling'         := 'boundary-handling.bounce';
    'maximum-velocity-fraction' := 1.0;
    'velocity-initialisation'   := 'velocity-initialisation.zero';
  };
  'topology'              := 'ring-topology' { 'number-of-neighbours' := 2; };
  'initialisation'        := 'random-population' {};
  'comparator'            := 'numeric-comparator' {};
  'optimisation-function' := 'problem-function' {};
  'stopping-criteria'     := [
    'iteration-count' { 'maximum-iterations' := 200; }
  ];
  document := [ 'candidates-per-iteration' {} ];
}
```

The key parameters are:

| Parameter               | Description                                                          |
| ----------------------- | -------------------------------------------------------------------- |
| `size-of-population`    | Number of particles in the swarm, at least 1                         |
| `swarm`                 | How the swarm moves its particles in an iteration                    |
| `mover`                 | How a particle computes its velocity from its own and its neighbours' personal bests |
| `topology`              | Which particles a particle learns from, without a default            |
| `initialisation`        | Strategy for creating the initial swarm                              |
| `comparator`            | How candidates are ranked against each other                         |
| `optimisation-function` | The function used to evaluate candidates                             |
| `stopping-criteria`     | Conditions under which the algorithm stops                           |
| `document`              | What information to record during the run                            |

##### Swarm Strategies

| Swarm           | Description                                                                         |
| --------------- | ----------------------------------------------------------------------------------- |
| `default-swarm` | Moves every particle once per iteration with the mover, in parallel, and evaluates the new positions as one batch |
| `attractive-repulsive-swarm` | The swarm of the attractive and repulsive PSO (ARPSO) of Riget and Vesterstrøm 2002. It switches the `attractive-repulsive-mover` to repulsion when the diversity of the swarm falls below `diversity-low` and back to attraction when it rises above `diversity-high`, and moves the particles in parallel like the `default-swarm`. The thresholds lie in [0, 0.5) with `diversity-low` less than `diversity-high`. They default to 0.000005 and 0.25, the values of Riget and Vesterstrøm, who took them from Ursem 2002 and found them reasonable in preliminary tests. The diversity is the mean distance of the particles from their mean position relative to the diagonal of the box that the boundaries of the search variables span, so it is at most 0.5. Requires the `attractive-repulsive-mover`, which is checked when the configuration is loaded |

##### Mover Strategies

| Mover          | Description                                                                          |
| -------------- | ------------------------------------------------------------------------------------ |
| `inertia-weight-mover` | The PSO with the inertia weight of Shi and Eberhart 1998 and the acceleration coefficients `c1` and `c2` (each at least 0, their sum greater than 0) |
| `constriction-factor-mover` | The PSO with the constriction factor of Clerc and Kennedy 2002. `c1` and `c2` are at least 0, and `c1 + c2` must be greater than 4 |
| `fips-mover`   | The fully informed particle swarm of Mendes, Kennedy and Neves 2004, controlled by a single parameter `phi` (greater than 4) |
| `attractive-repulsive-mover` | The mover of the attractive and repulsive PSO. It has the parameters of the `inertia-weight-mover` and reverses the attraction while the swarm repels. Requires the `attractive-repulsive-swarm`, which is checked when the configuration is loaded |

Every mover needs a `boundary-handling` that controls how particles behave when they reach the
boundary of the search space. It has no default, since every choice changes the moves. No
boundary handling puts a position onto an excluded bound. The examples use
`boundary-handling.bounce`. The names are EvoAl's own, as in the boundary handling of the
evolutionary algorithm, and the terms in brackets are those of Helwig 2010.

| Boundary handling            | Position                                   | Velocity               |
| ---------------------------- | ------------------------------------------ | ---------------------- |
| `boundary-handling.wrap`     | Enters the range from the other side       | Kept (Unmodified)      |
| `boundary-handling.bounce`   | Reflected at the boundary (Reflect)        | Component negated (Invert) |
| `boundary-handling.stick`    | Set to the largest or smallest valid position (Nearest) | Component set to 0 (Zero) |

Helwig 2010 has no term for the position of `wrap`. It is the repair that Padhye, Deb and Mittal
2012 call "Periodic", in the variant with the velocity unchanged. It is not the Periodic mode of Zhang and Xie 2003, which evaluates the
position mapped into the range and leaves the particle outside.

Every mover also needs a `maximum-velocity-fraction` δ in (0, 1] without a default: every
component of the velocity is limited to [-δ (u - l), δ (u - l)] with the boundaries l and u of its
variable before the boundary handling (the velocity clamping of Engelbrecht 2007). 1.0 is the
full range. The name is EvoAl's: Engelbrecht gives only the symbol δ and calls the value
problem-dependent, so it has no default.

The `velocity-initialisation` of a mover is the velocity with which a particle starts, one of the three
schemes of Helwig 2010. It has no default, since the sources disagree and every choice changes the
first moves.

| Start velocity                      | Value                                                            |
| ----------------------------------- | ---------------------------------------------------------------- |
| `velocity-initialisation.zero`      | 0, the recommendation of Engelbrecht 2007                        |
| `velocity-initialisation.uniform`   | Uniform in [-δ (u - l), δ (u - l)]                               |
| `velocity-initialisation.half-diff` | (z - x) / 2 with the start position x and a position z drawn uniformly within the boundaries |

The inertia weight of `inertia-weight-mover` and `attractive-repulsive-mover` changes linearly from
`inertia-start` to `inertia-end` within `inertia-iterations` moves and stays at `inertia-end`
afterwards. `inertia-start` is the weight before the first move, so the first move uses the weight
one step after it, and the move `inertia-iterations` is the first with `inertia-end`. Both weights
are greater than -1. For a constant weight w, -1 < w < 1 is necessary for a stable swarm, and the
stable region also depends on `c1 + c2` (Trelea 2003, Poli 2009 for c1 = c2). A decreasing schedule may start
above 1. Eberhart and Shi 2000 let the weight fall from 0.9 to 0.4:

```text
'mover' := 'inertia-weight-mover' {
  'inertia-start'             := 0.9;
  'inertia-end'               := 0.4;
  'inertia-iterations'        := 100;
  'c1'                        := 2.0;
  'c2'                        := 2.0;
  'boundary-handling'         := 'boundary-handling.bounce';
  'maximum-velocity-fraction' := 1.0;
  'velocity-initialisation'   := 'velocity-initialisation.zero';
};
```

##### Topologies

The topology decides which particles a particle learns from. It has no default.
`'topology' := 'global-topology' {};` is the one of Kennedy and Eberhart 1995.

| Topology               | Neighbours besides the particle itself                                     |
| ---------------------- | -------------------------------------------------------------------------- |
| `global-topology`      | All particles                                                              |
| `ring-topology`        | The `number-of-neighbours` k nearest particles on a ring, k/2 on each side. k is even, at least 2 and smaller than `size-of-population` |
| `wheel-topology`       | The particle 0 learns from all particles, every other particle from the particle 0 |
| `von-neumann-topology` | The particles to the left, to the right, above and below on a grid that wraps around at its edges, each once |

Every topology has the attribute `self-included`, which is `true` by default: the particle itself is one
of its neighbours. With `false` it learns only from the others. The movers with a neighbourhood best
keep their term of the personal best then. A swarm of one particle needs `true`. For the `fips-mover`,
the ring or the von Neumann topology is recommended.

```text
'topology' := 'ring-topology' { 'number-of-neighbours' := 2; };
```

The examples
[pso-basic](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.pso/src/main/examples/pso-basic),
[pso-topologies](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.pso/src/main/examples/pso-topologies),
and
[pso-arpso](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.pso/src/main/examples/pso-arpso)
show the movers, the topologies, and the attractive and repulsive swarm. The README of the plugin
[de.evoal.optimisation.pso](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.pso)
gives the details and the literature.

#### Local Search

A local search starts from one candidate and iteratively moves to a neighbouring solution. EvoAl
supports hill climbing, threshold accepting, and simulated annealing as
accepting strategies under the `local-search` algorithm. Import
`de.evoal.optimisation.local_search.optimisation` to use this algorithm. Since threshold
accepting and simulated annealing also move to worse candidates, the last candidate is not
necessarily the best one; the writer `best-candidate-so-far` records the best one.

```text
configure 'local-search' for 'example-search' {
  'neighbour-choosing-strategy' := ...;
  'accepting-strategy'          := ...;
  'initialisation'              := ...;
  'comparator'                  := 'numeric-comparator' {};
  'optimisation-function'       := 'problem-function' {};
  'stopping-criteria'           := [
    'iteration-count' { 'maximum-iterations' := 200; }
  ];
  document := [ 'candidates-per-iteration' {} ];
}
```

The key parameters are:

| Parameter                      | Description                                                     |
| ------------------------------ | --------------------------------------------------------------- |
| `neighbour-choosing-strategy`  | Strategy for choosing the neighbouring solutions and their order |
| `accepting-strategy`           | Strategy for deciding whether to move to a neighbouring solution |
| `neighbour-evaluation`         | How the offered neighbours are evaluated: one at a time (default) or in blocks, see [Evaluating the Neighbours](#evaluating-the-neighbours) |
| `initialisation`               | Source of the start: the search uses its first candidate        |
| `comparator`                   | How candidates are ranked against each other                    |
| `optimisation-function`        | The function used to evaluate candidates                        |
| `stopping-criteria`            | Conditions under which the algorithm stops                      |
| `document`                     | What information to record during the run                       |

##### Neighbour Choosing Strategy

The neighbour choosing strategy controls how the algorithm explores the neighbourhood of the
current candidate:

| Strategy                      | A neighbour changes     | Use it for                                                                 |
| ----------------------------- | ----------------------- | -------------------------------------------------------------------------- |
| `moore-neighbourhood`         | any number of variables | few numbers that have to change together, e.g. in a narrow diagonal valley |
| `one-exchange-neighbourhood`  | exactly one variable    | enums, booleans and many variables                                         |

Hill climbing and threshold accepting move to the first neighbour that the accepting strategy
accepts. The parameter `neighbour-order` of both strategies decides in which order the neighbours are
offered:

| Order                    | Description                                                                 |
| ------------------------ | --------------------------------------------------------------------------- |
| `neighbour-order.random` | A new random order in every iteration (default). Threshold accepting accepts a random acceptable neighbour, hill climbing moves to a random better neighbour |
| `neighbour-order.fixed`  | Always the same order. In the `moore-neighbourhood`, the first variable changes fastest. In the `one-exchange-neighbourhood`, the neighbours of the first variable come first, and a number goes up before it goes down. Threshold accepting tends to walk in the direction of the first neighbours, because it accepts worse neighbours, too |

Simulated annealing does not use the order: it tests a single random neighbour per iteration.

###### Moore Neighbourhood

The `moore-neighbourhood` searches in all directions: it decreases every numeric variable by its step
size, keeps it, or increases it. An ordinal enum moves by its step size in the order of its literals.
All combinations except the unchanged candidate are neighbours:

```text
'neighbour-choosing-strategy' := 'moore-neighbourhood' {
  'step-size' := [
    'variable' { var := data 'x:0'; val := 0.1; },
    'variable' { var := data 'x:1'; val := 0.1; }
  ];
  'neighbour-order' := 'neighbour-order.random';
};
```

- `'step-size'` has exactly one entry for every variable and none for other data, at most 19. `m`
  variables that can change give `3^m - 1` neighbours.
- The step size of an integer is a whole number, that of a real a number.
- The step size of an [enum](/docs/user/dsl/data-definition-language/#enums) is a whole number of
  literals, e.g. `'variable' { var := data 'size'; val := 1; }`. A nominal enum has no order, so its
  step size has to be 0. EvoAl stops at start-up otherwise.
- Other variables, e.g. boolean ones, and variables with a step size of 0 keep their value. A boolean
  variable needs an entry as well, e.g. with `val := false`, but its value is not used.
- Neighbours outside the boundaries of a variable, or beyond the first or the last literal of an enum,
  are skipped. If no neighbour is left, the search ends.

The name comes from cellular automata (Zaitsev 2017, https://doi.org/10.1016/j.tcs.2016.11.002).
For real variables, the patterns of coordinate search and of the method of Hooke and Jeeves contain
the same steps (Lewis and Torczon 1999, https://doi.org/10.1137/S1052623496300507), but these methods
try only some of them (Kolda, Lewis and Torczon 2003, p. 431,
https://doi.org/10.1137/S003614450242889) and reduce the step length when none is better. The step
sizes here stay as they are. Before EvoAl 2027.4.0, the neighbourhood was `manual-strategy`.

###### One-Exchange Neighbourhood

In the `one-exchange-neighbourhood`, every neighbour differs from the candidate in exactly one
variable. The number of neighbours is the sum over the variables, so there is no limit on the number of
variables:

| Variable                               | Neighbours                                |
| -------------------------------------- | ----------------------------------------- |
| nominal enum                           | every other literal                       |
| ordinal enum                           | the next and the previous literal         |
| boolean                                | the other value                           |
| integer or real with `fixed-steps`     | one step up and one step down             |
| integer or real with `gaussian-samples` | random values around the current one     |

```text
'neighbour-choosing-strategy' := 'one-exchange-neighbourhood' {
  'number-neighbours' := 'fixed-steps' {
    'step-size' := [
      'step' { var := data 'x:0'; size := 0.1; },
      'step' { var := data 'gears'; size := 1; }
    ];
  };
};
```

`'number-neighbours'` is one choice for all numbers. A search space without numbers does not need it:

- **`fixed-steps`** needs exactly one `step` above 0 for every number and none for other variables. The
  step of an integer is a whole number, and one above 1 leaves some values unreachable. Neighbours
  outside the boundaries are skipped.
- **`gaussian-samples`** draws `count` values (default 4) for every number in every iteration, normally
  distributed around the current value. `'standard-deviation'` (default 0.2) is a share of the range of
  the variable, so the numbers need both boundaries and a cardinal scale. A value outside the
  boundaries is drawn again, and an integer that rounds to its current value moves by 1 instead. Hill
  climbing ends when none of the drawn neighbours is better, so its last candidate is not necessarily a
  local optimum.

```text
'number-neighbours' := 'gaussian-samples' {
  count := 4;
  'standard-deviation' := 0.2;
};
```

Simulated annealing draws uniformly from all neighbours (van Laarhoven, Aarts and Lenstra 1992,
https://doi.org/10.1287/opre.40.1.113), so a nominal enum with many literals changes more often than a
boolean.

The name comes from algorithm configuration (Hutter et al. 2009, https://doi.org/10.1613/jair.2861).
The random values and their defaults are those of Hutter, Hoos and Leyton-Brown (2011,
https://doi.org/10.1007/978-3-642-25566-3_40). They use these neighbours in a best-improvement search
on a model, while the local search of EvoAl moves to the first acceptable one. The example
[local-search-enums](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.local_search/src/main/examples/local-search-enums)
searches two enums and a number.

##### Accepting Strategies

The accepting strategy decides whether to move to a neighbouring solution. Three strategies are
available. The examples
[local-search-hill-climbing](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.local_search/src/main/examples/local-search-hill-climbing),
[local-search-simulated-annealing](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.local_search/src/main/examples/local-search-simulated-annealing),
and
[local-search-threshold-accepting](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.local_search/src/main/examples/local-search-threshold-accepting)
solve the same problem with each of them.

###### Hill Climbing

Accepts only better neighbours and moves to the first one ("first improvement", Hoos and Stützle
2005, https://doi.org/10.1016/B978-155860872-6/50019-6). In random order, the default of
`neighbour-order`, this is also called random improvement. If no neighbour is better, the search
ends in a local optimum:

```text
'accepting-strategy' := 'hill-climber' {};
```

With noise, a later evaluation could find a rejected neighbour better after all. The search ends
nevertheless, also with the evaluation strategies `resampling` and `re-evaluation`. The same holds
for threshold accepting.

###### Threshold Accepting

Accepts a better neighbour, and a worse neighbour if it is worse than the current solution by less
than a threshold (Dueck and Scheuer 1990, https://doi.org/10.1016/0021-9991%2890%2990201-B). An equal
neighbour is accepted as long as the threshold is above 0. The threshold decreases over time
according to a decreasing function. If all neighbours of an iteration are rejected, the search
ends, because the threshold only falls (Nissen and Paul 1995,
https://doi.org/10.1007/BF01719267):

```text
'accepting-strategy' := 'threshold-accepting' {
  'initial-threshold'   := 10.0;
  'decreasing-function' := 'linear-decrease' { 'iterations' := 100; };
};
```

The original version and that of Nissen and Paul test one random neighbour at a time and keep the
threshold for several trials. EvoAl offers all neighbours and lowers the threshold after every
iteration.

With `feasibility-comparator` or `epsilon-comparator` (see [Constraints](#constraints)), the
difference of two candidates is the difference of their constraint violations, unless both are
feasible. Only `epsilon-comparator` also takes the fitness if both violations are the same. The
threshold therefore has to suit the size of the violations as well. The same holds for the
temperature of simulated annealing.

###### Simulated Annealing

Every iteration tests a single neighbour, chosen at random. A better neighbour is always
accepted, a worse one with the probability `exp(-Δ / T)`, which decreases as the temperature `T`
cools (`metropolis-criterion`, Metropolis et al. 1953, https://doi.org/10.1063/1.1699114). An equal
neighbour is always accepted, too, as by Kirkpatrick et al. (1983, p. 672). At a temperature of 0,
no worse neighbour is accepted. If the neighbour is rejected, the search keeps its candidate and
tries again in the next iteration at a lower temperature until a stopping criterion is met. The
original versions test many neighbours at each temperature (Kirkpatrick et
al. 1983, https://doi.org/10.1126/science.220.4598.671, Černý 1985,
https://doi.org/10.1007/BF00940812). EvoAl tests one, a variant that Franzin and Stützle (2019,
p. 196, https://doi.org/10.1016/j.cor.2018.12.015) name, so simulated annealing needs many iterations
(the example uses 3000):

```text
'accepting-strategy' := 'simulated-annealing' {
  'initial-temperature' := 40.0;
  'decreasing-function' := 'geometric-decrease' {
    'decrease-rate' := 0.998;
  };
  'acceptance-probability' := 'metropolis-criterion' {};
};
```

The temperature falls after every tested neighbour, in the literature usually after many. A factor
`a` per `L` neighbours is `a^(1/L)` per iteration: 0.95 per 24 neighbours is about 0.998 per
iteration.

Before EvoAl 2027.4.0, the `metropolis-criterion` was called `exponential-probability`.

##### Decreasing Functions

They lower the threshold or the temperature. `T(k)` is the value after `k` iterations, `T0` the
initial value:

| Function               | Description                                                           |
| ---------------------- | --------------------------------------------------------------------- |
| `linear-decrease`      | Reduces the value by a fixed amount each iteration, so that it reaches 0 after `iterations` iterations: `T(k) = T0 - k · T0 / iterations` |
| `geometric-decrease`   | Multiplies the value by a `decrease-rate` each iteration: `T(k) = T(k-1) · rate`. A rate below `1.0` causes gradual cooling |
| `arithmetic-decrease`  | Reduces the value by `rate` each iteration, not below 0: `T(k) = T(k-1) - rate`. The same line as `linear-decrease`, given by its slope instead of its end |
| `logarithmic-decrease` | `T(k) = T0 / ln(k + e)`, i.e., it starts at `T0` and falls slowly      |

The sources are:

- **Linear:** Nourani and Andresen (1998, eq. 3, https://doi.org/10.1088/0305-4470/31/41/011) give the
  form with a slope. `linear-decrease` is its special case with the slope `T0 / iterations`.
- **Arithmetic:** according to Franzin and Stützle (2019, p. 196,
  https://doi.org/10.1016/j.cor.2018.12.015), Dueck proposed this decrease in 1993. Franzin
  and Stützle add the limit at 0.
- **Geometric:** Kirkpatrick et al. (1983, https://doi.org/10.1126/science.220.4598.671). The
  literature also calls it exponential cooling.
- **Logarithmic:** the general form is `c / ln(k + d)` (Nourani and Andresen 1998, eq. 4), usually with
  `d = 1` (Geman and Geman 1984, https://doi.org/10.1109/TPAMI.1984.4767596, Hajek 1988,
  https://doi.org/10.1287/moor.13.2.311). EvoAl sets `d = e`, so that `T(0) = T0`. The convergence of
  simulated annealing to an optimum needs a `T0` of at least the depth of the deepest local minimum that
  is not global (Hajek 1988, p. 314). The temperature then usually falls too slowly for practical use
  (Nourani and Andresen 1998, p. 8375).

Before EvoAl 2027.4.0, `arithmetic-decrease` subtracted `rate · k` in iteration `k`, and there was an
`exponential-decrease`.

The settings are checked when the configuration is loaded: `rate` and `initial-threshold` must not
be negative, `initial-temperature` must be above 0, and `decrease-rate` from 0 to 1.

##### Evaluating the Neighbours

`'neighbour-evaluation'` decides how the offered neighbours are evaluated:

| Type                              | Evaluates                                                                    |
| --------------------------------- | ---------------------------------------------------------------------------- |
| `sequential-evaluation` (default) | One neighbour at a time until the accepting strategy accepts one. No neighbour after it is created |
| `block-evaluation`                | Blocks of `'block-size'` neighbours together, in parallel if the optimisation function is thread-safe and the run has more than one thread (see [Running a Search in Parallel](/docs/user/optimisers/#running-a-search-in-parallel)) |

```text
'neighbour-evaluation' := 'block-evaluation' { 'block-size' := 4; };
```

With `block-evaluation` the neighbours of a block are created first, in offered order, and then
evaluated together. The accepting strategy judges them in offered order, and the search moves to the
first acceptable one, as with `sequential-evaluation`. The neighbours after it in the block are
evaluated but never judged: they are discarded and carry the individual property `discarded` in the
steps version of the memory model (see [Documentation](#documentation)). They never compete for the
best candidate so far. Without an acceptable neighbour the next block follows. `'block-size'` is the
largest number of neighbours in a block, the last block of a neighbourhood can be shorter. It is at
least 1 and never derived from the number of threads.

- Every evaluation of a block counts against the evaluation budget, the discarded ones included.
  With `'budget-exhaustion.cut-off'` a block is cut to the neighbours that the budget covers, and the
  moves are a prefix of those of the same configuration without a budget. With
  `'budget-exhaustion.finish-iteration'` the last block is evaluated completely, so the run can
  evaluate up to `'block-size'` - 1 neighbours more than one neighbour at a time would, each with all
  its samples.
- The moves are reproducible for a given `'block-size'` whatever the number of threads. They equal
  those of `sequential-evaluation` only with `neighbour-order.fixed` or a `'block-size'` of 1, on a
  deterministic optimisation function without run state. With `neighbour-order.random` the extra
  neighbours of a block draw from the random stream of the order, so the path differs from the second
  iteration on. The discarded neighbours take individual ids, so later ids differ from those of
  `sequential-evaluation` unless the `'block-size'` is 1.
- Two configurations give a warning before the run: `block-evaluation` with `simulated-annealing`
  ("'simulated-annealing' tests one neighbour per iteration, so a block holds one and gains nothing")
  and a `'block-size'` of 1 ("a 'block-size' of 1 evaluates like 'sequential-evaluation', with the
  cost of a batch"). Blocks that are not evaluated in parallel, because the run has one thread or the
  optimisation function is not thread-safe, give a warning in the log of the run, since they then only
  cost evaluations.
- Blocks pay for expensive evaluations (about 1 ms and more) on idle cores, when the wall-clock time
  matters more than the evaluation budget. On cheap functions they make the search slower.

The block follows the by-block evaluation of NOMAD 4, as its user guide describes it (Tribes and
Rochon Montplaisir 2026,
https://nomad-4-user-guide.readthedocs.io/en/v.4.6.0/AdvancedFunctionalities.html). Audet et al.
(2022, section 4.2, https://doi.org/10.1145/3544489) call it grouping evaluations. Crainic and
Toulouse (2003, p. 485, https://doi.org/10.1007/0-306-48056-5_17) call it low-level or Type 1
parallelism, which includes evaluating several neighbours instead of one even when the search path
then differs. According to the user guide, NOMAD analyses the results of a block after all its points
are evaluated, applies its opportunistic strategy after a block and can exceed the evaluation budget
with blocks. EvoAl moves to the first acceptable neighbour in offered order. The name `'block-size'`
follows the maximum block size `BB_MAX_BLOCK_SIZE` of the user guide. The regressions
[hill-climbing-block-evaluation](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.local_search/src/test/regressions/hill-climbing-block-evaluation)
(fixed order, the moves of `sequential-evaluation`),
[threshold-accepting-block-evaluation](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.local_search/src/test/regressions/threshold-accepting-block-evaluation)
(random order) and
[hill-climbing-block-evaluation-cut-off](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.local_search/src/test/regressions/hill-climbing-block-evaluation-cut-off)
(a cut block with a discarded neighbour that is better than the accepted one) show it.


#### Random Search

Random search takes its candidates from the `initialisation` and keeps the best one found so
far. With independent random samples, usually uniform in the search space, it is the pure random
search of the literature (Brooks 1958, https://doi.org/10.1287/opre.6.2.244, Auger and Ros 2009,
https://doi.org/10.1145/1570256.1570347). It is a baseline for other algorithms, which should
find better candidates with the same number of evaluations. Import
`de.evoal.optimisation.random_search.optimisation` to use this algorithm.

Iteration 0 and every further iteration take the next `samples-per-iteration` candidates from
the `initialisation` and evaluate them. They form the population of the iteration. Use the
writer `best-candidate-so-far` to get the best candidate of the run.

Given candidates (`specify-candidates`, `candidates-from-file`) with `random := false` are taken
one after the other, again from the start after the last one. The search then evaluates a list
and is not random.

```text
configure 'random-search' for 'example-search' {
  'samples-per-iteration' := 20;
  'initialisation'        := 'random-population' {};
  'comparator'            := 'numeric-comparator' {};
  'optimisation-function' := 'problem-function' {};
  'stopping-criteria'     := [ 'iteration-count' { 'maximum-iterations' := 100; } ];
}
```

Random search offers [checks of new candidates](#candidate-checks), for example a
`constraint-check`. They run before the evaluation, so a failed candidate costs no evaluation of
the optimisation function:

- `resample` takes the next candidate of the `initialisation`. The number of samples, the failed
  ones included, is the property `attempts` of the individual in the memory model. From a given
  list with `random := false`, it uses up the next entry.
- A candidate that still fails after `'maximum-attempts'` is kept and can become the best one. If
  10 % of the search space are feasible, this happens to about 31 % of the candidates with the
  default of 10, and if 25 % are feasible, to about 4 %. A higher `'maximum-attempts'` or the
  `feasibility-comparator` helps.
- `replace` and `repair` change the distribution of the samples.

The population check `maximum-age` is rejected, because no candidate stays for a second iteration.

The example
[random-search](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.random_search/src/main/examples/random-search)
uses the same problem as `pso-basic` and at least as many evaluations, so the results can be
compared.

#### CMA-ES

The covariance matrix adaptation evolution strategy samples its candidates from a normal
distribution N(m, σ² C) and learns the mean m, the step size σ and the covariance matrix C from the
best candidates. The page [CMA-ES](/docs/user/optimisers/cma-es/) describes the algorithm, its
termination criteria, the restart strategies, the mapping into the boundaries and what the memory
model records. Import `'de.evoal.optimisation.cma_es.optimisation'` to use this algorithm.

The search variables must be real-valued, of at least cardinal scale and have more than one value
(`@RequiresProperInterval`), and the fitness must have exactly one component
(`@RequiresFitnessComponents`). A problem with several goals needs a scalarisation in the
`'fitness-pipeline'`, e.g. `'weighted-sum'`. All of this is checked when the configuration is
loaded, and the number of fitness components again when the run builds its fitness pipeline.

```text
configure 'cma-es' for 'example-search' {
  'initial-step-size'     := 2.0;
  'covariance-model'      := 'full-covariance' {};
  'restart-strategy'      := 'bipop-restart' {};
  termination             := 'cma-es-termination' {};
  'initialisation'        := 'random-population' {};
  'comparator'            := 'numeric-comparator' {};
  'optimisation-function' := 'problem-function' {};
  'stopping-criteria'     := [ 'evaluation-budget' { 'maximum-evaluations' := 10000; } ];
}
```

| Attribute | Meaning |
| --------- | ------- |
| `initial-step-size` | σ₀, greater than 0. The tutorial suggests 0.3 times the width of the search interval |
| `population-size` | λ, optional, at least 2. The default is 4 + ⌊3 ln n⌋ for n variables |
| `parent-number` | μ, optional, at least 1. The default is ⌊λ / 2⌋. At most λ / 2, so that every parent has a positive weight (checked when the configuration is loaded if both are set) |
| `covariance-model` | `full-covariance` or `diagonal-covariance` (sep-CMA-ES: only the variances, linear time per candidate, for many variables) |
| `restart-strategy` | `no-restart`, `ipop-restart` (the population grows by `population-factor` per restart, 2 by default, greater than 1) or `bipop-restart` (large restarts as in IPOP and small restarts with a random population size and step size). `maximum-restarts` is optional (unset: no limit, 0: no restart) and counts only the large restarts of BIPOP |
| `strategy-parameters` | optional, replaces the defaults of table 1 of the tutorial (see below) |
| `termination` | the termination criteria of a CMA-ES run (see below) |
| `record-all-correlations` | records the correlation of every pair of variables (default `false`) |

`'strategy-parameters'` sets the strategy parameters of the tutorial. A configured parameter is used
unchanged with both covariance models. A parameter that is not set keeps its default, which is
derived from the configured parameters where table 1 of the tutorial uses them (`d-sigma` from
`c-sigma`, `c-mu` from `c-1`), for the population size of every run of a restart strategy.

| Parameter | Meaning | Valid values |
|---|---|---|
| `c-sigma` | the decay rate c_σ of the conjugate evolution path p_σ for the step-size control. 1 / c_σ is the backward time horizon of the path | (0, 1) |
| `d-sigma` | the damping parameter d_σ of the step-size update | greater than 0 |
| `c-c` | the decay rate c_c of the evolution path p_c for the rank-one update of the covariance matrix. 1 / c_c is the backward time horizon of the path | (0, 1] |
| `c-1` | the learning rate c_1 of the rank-one update | [0, 1] |
| `c-mu` | the learning rate c_μ of the rank-μ update | [0, 1], and c_1 + c_μ ≤ 1 if both are set |
| `c-m` | the learning rate c_m of the mean | (0, 1] |

A configured `c-mu` whose sum with the default `c-1` exceeds 1 is rejected at the start of the run,
because the default `c-1` depends on the number of variables and the population size and is largest
for the population size of the first run.

`'cma-es-termination'` holds the termination criteria of appendix B.3 of the tutorial, which end one
run of CMA-ES. Their definitions are on the page [CMA-ES](/docs/user/optimisers/cma-es/#termination-criteria-of-a-run).

| Attribute | Default | Valid values |
|---|---|---|
| `tol-fun` | 1e-12 | at least 0, 0 turns the criterion off |
| `tol-x` | 1e-12, relative to σ₀ | at least 0, 0 turns the criterion off |
| `tol-x-up` | 1e4 | greater than 1 |
| `condition-cov` | 1e14 | greater than 1 and less than 1e20, the largest condition number that both covariance models keep |
| `condition-cov-check` | `true` | `true` or `false`, `false` turns `condition-cov` off |
| `no-effect-axis`, `no-effect-coord`, `equal-fun-values`, `stagnation` | `true` | `true` or `false` |
| `maximum-iterations` | no limit | an iteration limit (see below), checked before the other criteria |

`maximum-iterations` ends a CMA-ES run after L iterations, computed for every run with its
population size λ and the number of variables n:

| Type | L |
|---|---|
| `fixed-iteration-limit { iterations }` | `iterations`, at least 1 |
| `quadratic-iteration-limit { 'a'; 'b' }` | a + b (n + 3)² / √λ. The archived BBOB entries BIPOP-CMA-ES 2009 and IPOP-CMA-ES 2010 use a = 100, b = 50 |
| `sep-iteration-limit { 'a'; 'b' }` | a + b n √(n / λ). IPOP-SEP-CMA-ES 2009 uses a = 100, b = 300 |

```
termination := 'cma-es-termination' {
  'maximum-iterations' := 'quadratic-iteration-limit' { 'a' := 100.0; 'b' := 50.0; };
};
```

The `stopping-criteria` end the whole search, a termination criterion ends one CMA-ES run and the
restart strategy then starts the next one or ends the search. The writer `learned-linkage` compares
the correlations C has learned with the declared ones of the DDL. It needs a building block or a
correlation in the DDL of the problem, otherwise the configuration is rejected before the run.

The example
[cma-es-rosenbrock](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.cma_es/src/main/examples/cma-es-rosenbrock)
runs CMA-ES with IPOP restarts on the Rosenbrock function and shows the learned linkage.

#### Optimisation Functions for Optimisation Algorithm

Beyond the benchmark and unknown functions defined in the problem, the algorithms
supports additional function wrappers in its `optimisation-function` parameter:

##### Surrogate

Evaluates candidates using a previously trained machine learning model:

```text
'optimisation-function' := 'surrogate' {
  'model-file'   := "svr.pson";
  'input-space'  := [data 'x:0'];
  'output-space' := [data 'y:0'];
};
```

- `'input-space'` and `'output-space'` name exactly the input and output features of the model,
  in any order. The model reads and writes them in the order of its model file, so
  `[data 'x:1', data 'x:0']` predicts the same as `[data 'x:0', data 'x:1']`.
- The inputs must be search variables and the outputs optimisation features. The problem may
  have more features than the model, e.g. in a [mixed function](#mixed-function), and the
  surrogate sets only its own outputs.
- A feature that is missing, extra or outside the search or optimisation space stops the run at
  start with the surrogate and the features named. A foreign ONNX model stores no feature
  names, so its spaces are used in the order given.
- An output that the model does not predict is an error that names the model and the feature.
  The outputs are cleared before every prediction, so an old value never passes for a
  prediction.
- An input without a value is an error that names the model and the input, for every model
  type (see [the stored prediction pipeline](/docs/user/dsl/machine-learning-language/#the-stored-prediction-pipeline)).

The generator step [`'trained-model'`](/docs/user/dsl/generator-language/#using-a-trained-model)
follows the same rules for its `reads` and `writes`. Before EvoAl 2027.4.0, the spaces were not
checked, a model wrote into the first optimisation features whatever they were, an output
that the model did not predict became 0.0, and an input without a value was read as 0.0.

##### Problem Function

References the function already defined in the `specify problem` block, avoiding duplication:

```text
'optimisation-function' := 'problem-function' {};
```

##### Search Space Distance

A function with a known optimum, e.g. for tests: for every `mapping` from a search variable to
an objective, the objective gets the absolute difference between the variable and its `target`
value. The distance of a nominal enum is 0 for the target and 1 for any other literal (Wilson and
Martinez 1997, https://doi.org/10.1613/jair.346), that of an ordinal enum the difference of the
positions of the literals. The distance of a boolean is 0 for the target and 1 for the other value.
Every target value has to fit its data, which EvoAl checks when it loads the configuration.

```text
'optimisation-function' := 'search-space-distance' {
  'target' := [
    variable { var := data 'x:0'; val := 1.5; },
    variable { var := data 'frame'; val := 'material.steel'; }
  ];
  mapping := [
    mapping { input := data 'x:0'; output := data 'y:0'; },
    mapping { input := data 'frame'; output := data 'y:1'; }
  ];
};
```

##### Noisy Function

Evaluates another optimisation function and adds Gaussian noise with mean 0 and the
`'standard-deviation'` to every objective: `'noise-model.additive'` (the default) adds it,
`'noise-model.multiplicative'` scales the objective by 1 plus the noise. The noise of an
evaluation depends only on the seed, the run, the evaluation and the place of the function in
the configuration, not on the threads. So two noisy parts of a mixed function draw different
noise. The objectives have to be real-valued.

```text
'optimisation-function' := 'noisy-function' {
  function := 'problem-function' {};
  'standard-deviation' := 0.5;
};
```

##### Model Measures

For model search spaces: writes the size of a model (its number of objects) and its depth (the
depth of its deepest object; the root has depth 0) into numeric objectives, e.g. as a size
objective next to others in a part of a `mixed-function` or for tests. At least one of `size`
and `depth` is required.

```text
'optimisation-function' := 'model-measures' { model := data 'policy'; size := data 'size'; };
```

The pipeline step [`'tree-measures'`](/docs/user/dsl/generator-language/#measuring-models) calculates the
same values for the models of a finished run.

##### Mixed Function

Computes the outputs of a candidate with several functions, e.g. one objective with a surrogate
model and another one with a formula, a benchmark or a real simulation. Every `'function-part'`
has a `function` and the outputs it `writes`. The parts run in their order for every evaluation
(also for every sample of `'resampling'` and `'re-evaluation'`), and each delivers only the
outputs it writes. The writes of the parts must not overlap and must together cover every
output of the problem, otherwise the run stops at start with the outputs that are written twice
or not at all. A part cannot be another `mixed-function`, which is an error when EvoAl loads the
configuration.

```text
map with 'mixed-function' {
  parts := [
    'function-part' {
      function := 'surrogate' {
        'model-file'   := "taste.pson";
        'input-space'  := [data 'grind size', data 'water pressure'];
        'output-space' := [data 'taste'];
      };
      writes := [data 'taste'];
    },
    'function-part' {
      function := 'benchmark-function' { ... };
      writes := [data 'cost'];
      'counted-as' := 'evaluation-source.none';
    }
  ];
}
```

A part counts as the source its function reports: a `surrogate` as a prediction, every other
function as a real evaluation. `'counted-as'` states it explicitly: `'evaluation-source.real'`,
`'evaluation-source.surrogate'` or `'evaluation-source.none'` for a cheap part that uses no
budget. An evaluation counts once for every source of its parts. The function can be used in
`map with`, then the algorithm uses it with `'problem-function' {}`, which counts as the sources
of the problem's function, or directly as `'optimisation-function'`. The regression
`random-search-mixed-function` of the random search plugin combines a Gaussian process with the
Forrester function.

##### Symbolic Regression Fitness

For genetic programming: the error of a searched expression on the fitness cases of the problem
data `'symbolic-regression'`, see
[Genetic Programming](/docs/user/optimisers/genetic-programming/#fitness-symbolic-regression-fitness).

##### Surrogate Adaption

When candidates are evaluated with a surrogate, the fitness steps of the surrogate adaption
change the fitness of a prediction depending on how reliable it is. They are configured in
`'fitness-pipeline'` and run in their order, each on the result of the previous one:

| Step                    | Reliability measured by                                       |
| ----------------------- | ------------------------------------------------------------- |
| `prediction-interval`   | The width of the prediction interval of the surrogate (see below) |
| `gaussian-density`      | The normal density of each feature, fitted to the training data with `'gaussian-density-estimation'()` |
| `kernel-density`        | The kernel density of each feature with Gaussian kernels of width h, stored by `'kernel-density-estimation'(h)` |

The three steps extend the abstract type `'surrogate-adaption'` of the module
`de.evoal.surrogate.adaption.optimisation`. The density steps take `kind`, a literal of the enum
`'density-kind'` (`'source-based'`, `'target-based'` or `both`, e.g.
`kind := 'density-kind.both';`), `exponent` and `'root-exponent'`. The information they need
(density, prediction error) is calculated during training and stored with the model. A model
without the information that an adapted goal needs, or with the density of the other step, fails
at the start of the run with the goal or the feature and the estimation it needs. Before EvoAl
2027.4.0, `gaussian-density` used the logarithm of the density as a probability, which gave huge,
infinite or NaN fitness values.

A step finds the surrogate as the `'optimisation-function'` or as the function of a
`'problem-function'`, e.g. a `map with 'surrogate' { ... }` in the problem. Subtypes of
`surrogate` and of `'problem-function'` count as well. A `'noisy-function'` or a
`'mixed-function'` around the surrogate is not supported yet: the value of a noisy function is no
prediction of the model, and a part of a mixed function may predict outputs that another part
delivers. A step adapts the goals of the fitness that are outputs of the surrogate, its
`'output-space'`. An output that is no goal does not matter, and the other components of the
fitness stay unchanged.

- **Target goals:** the step adapts the distance of the prediction from the target, as Plump et
  al. (2021 and 2022) do. `prediction-interval` accepts a target goal only with the distance
  `distance`, which has the unit of the output like the width of the interval. The density steps
  accept every distance.
- **Minimise and maximise goals:** the step adapts the value of the objective. This is EvoAl's
  extension beyond the papers and has its limits: for `maximise` the effect is inverted,
  `prediction-interval` loses the sign of a negative value, and the value +∞ that a density step
  with positive exponents gives far from the training data becomes the best fitness of a
  maximised objective. The editor and `evoal-lang` therefore warn at a density step that adapts a
  maximise goal, until issue #288 revises the formulas.
- **Chains:** each step adapts the result of the previous one. A density step keeps an infinite
  value of the previous step as it is, so a chain gives no NaN where p = 0.

The editor and `evoal-lang` report these errors before the run:

- an optimisation function that reaches no surrogate, and a `'noisy-function'` or a
  `'mixed-function'` on the way to the surrogate,
- a target goal of `prediction-interval` with `'squared-distance'` or `'relative-distance'`,
- a surrogate adaption after `scaling`, `constraint-penalty` or a scalarisation (see
  [Fitness and Comparators](#fitness-and-comparators)).

A step in a constant is checked where a pipeline uses the constant, and the message appears at the
reference to the constant. After an `'objective-selection'` only the selected goal is checked.
Where only the run can decide, the run checks at its start: a function of a plugin, which may wrap
the surrogate, the goals after a fitness step of a plugin, which can change them, and whether the
model file has the information that a goal needs.

`prediction-interval` adapts a value v by the width of the prediction interval of the surrogate
at the candidate, 2 · v² / width, eq. (24) of Plump et al. (2021,
https://doi.org/10.1109/CEC45853.2021.9504722). For a target goal v is the distance |ŷ − t| of the
prediction from the target, which is eq. (24) exactly. A value v of 0 gives 0 whatever the width,
the limit of the formula, and the width 0 gives +∞ for another value. The interval comes from the
surrogate, in this order:

- A model that predicts its own interval (`gradient-boosting`) gives its bounds for every output,
  with the coverage of the model. The steps after the prediction convert both bounds into the
  original unit.
- Otherwise, a model with a predictive standard deviation σ (`gaussian-process`) gives ŷ ± z · σ
  for every output.
- Otherwise, an `'epsilon-svr'` gives the approximate prediction interval of De Brabanter et al.
  (2011, https://doi.org/10.1109/TNN.2010.2087769) for least-squares SVR (LS-SVR), from the
  prediction error data calculated during training (`'predictive-error'()`). As Plump et al.
  (2021), the training uses the soft margin C of the SVR as the regularisation γ of the LS-SVR. C
  is chosen for the scale of the prepared output, so the interval fits best for an SVR trained on
  a standardised output, e.g. after a `'z-score-normalisation'`. De Brabanter et al. derive the
  interval for LS-SVR only, so its coverage for an ε-SVR is unknown.

The quantile is z = Φ⁻¹((1 + `'confidence-level'`) / 2) of the standard normal distribution.
`'confidence-level'` lies strictly between 0 and 1 and is 0.95 by default, the α = 0.05 of
De Brabanter et al. (2011). A model with its own interval ignores it. Before EvoAl 2027.4.0,
`'prediction-interval' {}` gave a two-sided 90 % interval with z = Φ⁻¹(0.95) ≈ 1.645. The default
now gives wider intervals, and `'confidence-level' := 0.9` keeps the former width.

Every adapted goal needs an interval, a σ or the data of an SVR, otherwise the run stops at its
start with the goal named. Without an adapted goal `prediction-interval` still needs a surrogate
that predicts an interval, provides σ or is an SVR, but it reads none of the stored information.
An SVR model file of an older EvoAl can store a noise variance σ̂² that is negative or not finite.
The run then stops at its start, and the model has to be trained again with `'predictive-error'`.
A run with `prediction-interval` cites Plump et al. (2021) and De Brabanter et al. (2011) in its
[`citations.bib`](#literature-of-a-run).

The density steps adapt a value v by the probability p of the candidate under the density of the
training data, v · p^r + (1 − p) / p^e with r = `'root-exponent'` and e = `exponent`, after Plump
et al. (2022, https://doi.org/10.1109/CEC55065.2022.9870352). For a target goal v is the distance
of the prediction from the target. The probability of a feature at a value x is
p = min(pdf(x) · (max − min), 1), with the density pdf of the feature and the range of its training
values. It is the ratio of the density to the uniform density over the range, so it does not
depend on the unit of the feature. `kind` decides which features the probability uses:

- `'source-based'`: the geometric mean of the probabilities of all inputs at the candidate,
- `'target-based'`: the probability of the output of the adapted goal at the prediction of the
  surrogate, also when the step follows another adaption,
- `both`: the product of both.

Far from the training data p is 0. The kernel density of `kernel-density` is exactly 0 from five
bandwidths away from every training value, and the normal density of `gaussian-density` reaches 0
far out by underflow. With positive exponents the adapted value is then +∞, the limit of the
formula. For `kernel-density` this is a hard wall: at five bandwidths the value jumps from a large
finite value to +∞. With `exponent` 0 the penalty (1 − p) / p^e is 1 where p = 0, and with a
negative `exponent` it is 0. With a negative `'root-exponent'` a value 0 gives NaN, and so does a
negative value with a positive `exponent`. A feature whose training values are all the same has
the range 0 and p = 0 everywhere. If the kind uses it, the run stops at its start with the feature
named.

A `gaussian-density` model trained before EvoAl 2027.4.0 lacks the range of the training values:
the run stops at its start, and the model has to be trained again with
`'gaussian-density-estimation'()`. Before EvoAl 2027.4.0, p was min(1, pdf(x) + 1/range) with the
range of the data description, which made p 1 everywhere on a range of at most 1.

```text
'optimisation-function' := 'surrogate' {
  'model-file'   := "model.pson";
  'input-space'  := [data 'x:0'];
  'output-space' := [data 'y:0'];
};

'fitness-pipeline' := [
  'prediction-interval' {},
  'gaussian-density' { kind := 'density-kind.source-based'; exponent := 1.0; 'root-exponent' := 1.0; },
  'kernel-density'   { kind := 'density-kind.source-based'; exponent := 1.0; 'root-exponent' := 1.0; }
];
```

Requires importing `de.evoal.surrogate.adaption.density.optimisation` and
`de.evoal.surrogate.adaption.interval.optimisation`. The example
[surrogate.adaption-search](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.surrogate.adaption/src/main/examples/surrogate.adaption-search)
runs the same search on a surrogate of the Forrester function twice, without adaption and with
`'prediction-interval'`. Its training data has a gap around the minimum. The
[README of the plugin](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.surrogate.adaption)
gives the formulas with their sources and says where EvoAl differs from the papers.

The width of the interval of an SVR is computed in plain Java. The σ of a Gaussian process uses
native numeric libraries, whose results can differ slightly between platforms.
`prediction-interval` then warns about it in the log, and the `memory-model` writer records it in
`setup.reproducibility` of `execution-information.json`.

## A Complete Example

The following example minimises the Rosenbrock function using simulated annealing, starting
from a specified candidate:

```text
import "definitions" from 'de.evoal.core.math';
import "definitions" from 'de.evoal.optimisation.core';
import "definitions" from 'de.evoal.pipeline.base';
import "definitions" from 'de.evoal.pipeline.benchmarks';
import "definitions" from 'de.evoal.pipeline.optimisation';
import "definitions" from 'de.evoal.optimisation.local_search.optimisation';

import "data" from 'search';

module 'search' {
  specify problem 'example-search' {
    search for data 'x:0', data 'x:1'

    map with 'benchmark-function' {
      'benchmarks' := [
        'benchmark-configuration' {
          function := rosenbrock {};
          reads    := [data 'x:0', data 'x:1'];
          writes   := [data 'y:0'];
        }
      ];
    }

    and minimise data 'y:0'
  }

  configure 'local-search' for 'example-search' {
    'neighbour-choosing-strategy' := 'moore-neighbourhood' {
      'step-size' := [
        'variable' { var := data 'x:0'; val := 0.25; },
        'variable' { var := data 'x:1'; val := 0.25; }
      ];
    };

    'accepting-strategy' := 'simulated-annealing' {
      'initial-temperature' := 40.0;
      'decreasing-function' := 'geometric-decrease' {
        'decrease-rate' := 0.998;
      };
      'acceptance-probability' := 'metropolis-criterion' {};
    };

    'initialisation' := 'specify-candidates' {
      'candidate-list' := [
        'candidate' {
          'values' := [
            'variable' { var := data 'x:0'; val := 1.0; },
            'variable' { var := data 'x:1'; val := 5.0; }
          ];
        }
      ];
      'random' := false;
    };

    'comparator'            := 'numeric-comparator' {};
    'optimisation-function' := 'problem-function' {};

    'stopping-criteria' := [
      'iteration-count' { 'maximum-iterations' := 3000; }
    ];

    document := [ 'candidates-per-iteration' {} ];
  }
}
```
