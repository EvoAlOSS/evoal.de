---
title: "Optimisation Algorithm"
permalink: /docs/developer/extending-evoal/optimisation-algorithm/
---

# Writing an Optimisation Algorithm

An optimisation algorithm in EvoAl is a *template of steps* after the unified meta-algorithm
model: the steps of the initialisation (iteration 0) and the steps of one iteration, e.g.
sample candidates, evaluate them, accept them. A shared run kernel executes the template. It
numbers the iterations, checks the stopping criteria, handles an exhausted evaluation budget,
records the memory model and passes the run events to the statistics writers. The algorithm
only describes its search.

The full guide, including the search state, candidates and lineage, budget handling and the
run events, is the
[README of `de.evoal.optimisation.api`](https://github.com/EvoAlOSS/evoal-core/blob/develop/src/evoal/plugins/de.evoal.optimisation.api/README.md).
The plugin
[`de.evoal.optimisation.random_search`](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.random_search)
is the smallest complete example.

## DL: the configuration

Declare a type that extends `'algorithm'` in a `.dl` file of your plugin. The type inherits
`'initialisation'`, `'optimisation-function'`, `'comparator'`, `'stopping-criteria'` and
`'candidate-checks'`, among others. Add the options of your algorithm:

```text
import "definitions" from 'de.evoal.core.constraints';
import "definitions" from 'de.evoal.optimisation.core';

module com.example.optimisation {
  type 'new-algorithm' extends 'algorithm' {
    @LowerBoundary { boundary := 1; }
    'samples-per-iteration' : integer;
  }
}
```

Before EvoAl 2027.4.0, the type `integer` was called `int`.

## Java: the template

Extend `TemplateAlgorithm` and name the bean after the DL module and type. `configure` reads
the options, `template()` assembles the steps for a run:

```java
@Dependent
@Named("com.example.optimisation.new-algorithm")
public class NewAlgorithm extends TemplateAlgorithm {
    @Inject
    private Evaluator evaluator;

    @Inject
    private AttributeHelper helper;

    @Inject @Named("initial")
    private InitialCandidatesProvider provider;

    private int samplesPerIteration;

    @Override
    protected void configure(final EObject configuration) {
        samplesPerIteration = helper.<Integer>lookup(configuration, "samples-per-iteration");
    }

    @Override
    protected Template template() {
        final List<Step> steps = List.of(new SampleCandidates(provider, samplesPerIteration),
                                         new EvaluateCandidates(evaluator),
                                         new ReplacePopulation());

        return new Template(steps, steps);
    }
}
```

`TemplateAlgorithm` creates the stopping criteria and the candidate checks before `configure` is
called. Throw an `InitializationException` in `configure` if the configuration cannot be used.

## Steps

Every step has one kind of the meta-algorithm model, given by the interface it implements:
`Initialization`, `Selection`, `Adaption`, `FitnessCalculation`, `Acceptance`,
`ParameterAdjustment` or `Check`. Reusable steps are `SampleCandidates`, `EvaluateCandidates` (also
`EvaluateCandidates.untilAccepted` for one candidate after the other and `EvaluateCandidates.inBlocks`
for blocks of candidates evaluated together) and `ReplacePopulation`. `inBlocks` tests the candidates
of a block in offered order until it accepts one and marks the evaluated candidates after it with the
individual property `discarded`. Whoever creates the step defines this property with
`EvaluateCandidates.defineDiscarded(recorder)` while the algorithm is created, otherwise the run fails
when it records the first discarded candidate.
Your own steps implement a kind interface and work on the `SearchState`.

Always evaluate candidates through the `Evaluator`. It calls the `EvaluationService`, which counts
the evaluations and enforces the evaluation budget, then the fitness pipeline and the comparator.

## Candidate checks

The algorithm above rejects every entry of `'candidate-checks'`, because it offers no check point.
To offer checks of new candidates, return `CheckPoint.NEW_CANDIDATES` in `checkPoints()` and place
the steps of `newCandidateChecks()` before the evaluation. They are empty if no check is
configured. The reaction `resample` also needs `resamples()` to return `true` and a `Resampler`,
which `SampleCandidates` already is:

```java
@Override
protected Set<CheckPoint> checkPoints() {
    return Set.of(CheckPoint.NEW_CANDIDATES);
}

@Override
protected boolean resamples() {
    return true;
}

@Override
protected Template template() {
    final SampleCandidates sampling = new SampleCandidates(provider, samplesPerIteration);

    final List<Step> steps = new ArrayList<>();
    steps.add(sampling);
    steps.addAll(newCandidateChecks(sampling));
    steps.add(new EvaluateCandidates(evaluator));
    steps.add(new ReplacePopulation());

    return new Template(steps, steps);
}
```

An algorithm that keeps candidates over several iterations can offer `CheckPoint.POPULATION` as
well, with the steps of `populationChecks(evaluator)` at the end of an iteration.

The checks compare new candidates with the population in `SearchState.getPopulation()`, so it has to
hold the members of the last iteration until the new candidates are checked.

### Writing a check

Extend `AbstractCandidateCheck` and declare a DL type that extends `'candidate-check'`. A check that
looks at one candidate at a time implements `test(candidate)`, which returns why the candidate fails
or an empty `Optional`. A check that compares candidates implements `test(candidate, others)`
instead, as `DuplicateCheck` does, and throws an `UnsupportedOperationException` in
`test(candidate)`. `others` is an unmodifiable view of the current population (empty
for the initial candidates) and the new candidates before the tested one. When a later check creates
a candidate again, `others` contains the population and all other new candidates. The
[README of `de.evoal.optimisation.api`](https://github.com/EvoAlOSS/evoal-core/blob/develop/src/evoal/plugins/de.evoal.optimisation.api/README.md#writing-a-check)
explains the details.

## What else you can inject

| Injection | Content |
|---|---|
| `@Inject @Named("initial") InitialCandidatesProvider` | the configured `'initialisation'`; `create()` returns a stream of candidates |
| `@Inject Evaluator` | evaluates candidates with the configured `'optimisation-function'` and computes their fitness and optimisation value (`'fitness-pipeline'`, `'comparator'`) |
| `@Inject @Named("search-space") Space` | the search variables of the problem |
| `@Inject AttributeHelper` | reads attributes of the configuration (`lookup(configuration, "name")`) |
| `@Inject RandomService` | named, seeded random streams: `random(name)` for decisions of the algorithm, `taskRandom(name)` for values drawn while a candidate is evaluated (a new generator per evaluation, derived from the evaluation index, so the values do not depend on the order or thread of the evaluations). A configured component names its stream with `RandomService.streamName("my-plugin.my-algorithm", configuration)`, its name, `@` and the path of its configuration, so two instances of it draw different numbers. A suffix such as `"/purpose"` separates the streams of one instance. |

## Parallel evaluation

`Evaluator.evaluateAll` (used by `EvaluateCandidates` in batch mode and in blocks) evaluates a batch of
candidates on the threads of the run. `--threads` of `evoal`, `-Bcore:evaluation-threads` or
`EVOAL_THREADS` set their number. The result of a run must not depend on it, so:

- Evaluate a batch where the candidates are independent, and handle a batch cut by the
  budget (`BatchEvaluation`) like a sequential run would.
- Other parallel work of your algorithm (e.g. moving particles) runs on the
  `EvaluationExecutor` and uses one random stream per entity, never a shared one.
- An optimisation function declares with `isThreadSafe()` (default `false`) whether
  `evaluate` may run on several threads: no shared mutable state in `evaluate`, no new
  EClasses during a run, random numbers only from `taskRandom`. Functions that are not
  thread-safe are evaluated one after the other.

The [README of `de.evoal.optimisation.api`](https://github.com/EvoAlOSS/evoal-core/blob/develop/src/evoal/plugins/de.evoal.optimisation.api/README.md#parallel-evaluation) explains the details.

## The plugin

Register the plugin in `plugins/pom.xml`, the regression and JaCoCo modules, and
`RELEASE_PLUGINS` in `ci/create-release.sh`. Add golden-output regressions under
`src/test/regressions/<name>/`. The README lists the details.
