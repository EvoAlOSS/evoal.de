---
title: "Covariance Matrix Adaptation Evolution Strategy (CMA-ES)"
permalink: /docs/user/optimisers/cma-es/
---

The covariance matrix adaptation evolution strategy (CMA-ES, Hansen and Ostermeier 2001,
https://doi.org/10.1162/106365601750190398) samples its candidates from a normal distribution
N(m, σ² C). In every iteration it moves the mean m towards the best candidates, adapts the step
size σ and learns the covariance matrix C. C learns the dependencies between the variables while
the algorithm runs, so CMA-ES is the baseline for comparing learned with declared linkage. The
equations and default parameters are those of figure 6 and table 1 of Hansen's tutorial (The CMA
evolution strategy: a tutorial, arXiv:1604.00772v2, https://doi.org/10.48550/arXiv.1604.00772), and
the update is checked against pycma, the reference implementation (Hansen, Akimoto and Baudis 2019,
https://doi.org/10.5281/zenodo.2559635, used in version 4.6.0). This page describes the concepts.
The configuration is in the section [CMA-ES](/docs/user/dsl/optimisation-language/#cma-es) of the
Optimisation Language.

## Search space and fitness

The distribution adds normal vectors to the mean, so the search variables must be real-valued and of
at least cardinal scale. Every variable needs more than one value: `'cma-es'` carries the requirement
`@RequiresProperInterval` (see
[Constraint annotations](/docs/user/dsl/definition-language/#constraint-annotations)), so a variable
without more than one valid value, e.g. one whose lower boundary equals its upper one, is rejected
when the configuration is loaded. A variable may have one boundary or none. Boundaries that only the
run computes, e.g. by a function call, are checked when the run starts.

CMA-ES compares the candidates by one value. `'cma-es'` carries
`@RequiresFitnessComponents { minimum := 1; maximum := 1; }`, so a fitness with several components
is rejected when the configuration is loaded (in the editor and by `evoal-lang`) and again when the
run builds its fitness pipeline. A problem with several goals needs a scalarisation in the
`'fitness-pipeline'`, e.g. `'weighted-sum'`.

## One iteration

```mermaid
flowchart LR
  select[Select the μ best candidates] --> update[Update m, σ and C]
  update --> terminate[\Check the termination criteria of the run/]
  terminate -->|go on| sample[Sample λ candidates]
  terminate -->|restart| start[Start a new run]
  start --> sample
  sample --> evaluate[Evaluate the candidates]
  evaluate --> select
```

The first run takes the first candidate of the `'initialisation'` as its mean m, starts with the step
size σ₀ (`'initial-step-size'`) and with C = I. In every iteration it samples λ candidates
(`'population-size'`, by default 4 + ⌊3 ln n⌋ for n variables), maps them into the boundaries of the
DDL and evaluates them (in parallel, see
[Optimisers](/docs/user/optimisers/#running-a-search-in-parallel)). The μ best candidates
(`'parent-number'`, by default ⌊λ / 2⌋) move the mean with positive recombination weights. The
cumulative step-size adaptation changes σ, the rank-one and the rank-μ update change C. The
candidates of an iteration replace those of the previous one (comma selection).

The full covariance model learns all of C. The diagonal model (sep-CMA-ES, Ros and Hansen 2008,
https://doi.org/10.1007/978-3-540-87700-4_30) learns only the variances, in linear time and space per
candidate, for many variables. It learns no correlations.

## Termination criteria of a run

The `'stopping-criteria'` end the whole search. The termination criteria of CMA-ES
(`'cma-es-termination'`, appendix B.3 of the tutorial) end one run of CMA-ES, and the restart strategy
then starts the next run or ends the search. With L = 10 + ⌈30 n / λ⌉ iterations and the iteration g,
in the order in which they are checked:

| Criterion | The run ends when |
|---|---|
| `'no-effect-axis'` | adding 0.1 standard deviations along the principal axis (g mod n) + 1 of C does not change m. One axis per iteration, as footnote 31 of the tutorial defines it. The full model takes its axes in ascending order of their eigenvalues, the diagonal model the coordinate axes |
| `'no-effect-coord'` | adding 0.2 standard deviations in one coordinate does not change m |
| `'condition-cov'` | the condition number of C exceeds the limit (1e14 by default, below 1e20). `'condition-cov-check' := false` turns it off (`true` by default) |
| `'equal-fun-values'` | the best values of the last L iterations are equal |
| `stagnation` | in the best and in the median values of the last 20 % of all iterations of the run (at least 120 + 30 n / λ, at most 20 000 iterations), the median of the most recent 30 % is not better than the median of the first 30 % |
| `'tol-x-up'` | σ times the largest standard deviation of C grew by more than the factor (1e4 by default) |
| `'tol-fun'` | the best values of the last L iterations and all values of the last iteration lie within the tolerance (1e-12 by default) |
| `'tol-x'` | the standard deviations of the distribution and the evolution path are below the tolerance (1e-12 by default) times σ₀ in every coordinate |

`'no-effect-axis'`, `'no-effect-coord'`, `'equal-fun-values'` and `stagnation` are turned off by
the boolean of the same name, `'condition-cov'` by `'condition-cov-check'`, and `'tol-fun'` and
`'tol-x'` by a tolerance of 0. The condition number of both covariance models is at most 1e20: the
full model raises the small eigenvalues of its decomposition to the largest one divided by 1e20 and
leaves C unchanged, the diagonal model raises the small variances of C in the same way. So a limit of
`'condition-cov'` must lie below 1e20, a higher one would never hold. The optional
`'maximum-iterations'` ends a run after a number of iterations that is computed for every run from n
and its λ, and it is checked before the other criteria.

## Restarts

Every run takes its mean from the next candidate of the `'initialisation'` and starts with C = I.

| Strategy | Runs |
|---|---|
| `'no-restart'` | one run, then the search ends |
| `'ipop-restart'` | restart r has ⌊λ_def f^r⌋ candidates with the factor f (`'population-factor'`, 2 by default) and the step size σ₀ (IPOP-CMA-ES, Auger and Hansen 2005, https://doi.org/10.1109/CEC.2005.1554902) |
| `'bipop-restart'` | large restarts as in IPOP and small restarts with a random population size and step size, in two regimes (BIPOP-CMA-ES, Hansen 2009, https://doi.org/10.1145/1570256.1570333) |

λ_def is the configured or the default population size. The schedule is the one of `cma.fmin` of
pycma 4.6.0, but with the whole-number default 4 + ⌊3 ln n⌋ of Hansen's MATLAB code. pycma takes the
real number 4 + 3 ln n, so for n = 10 its restarts have 21, 43 and 87 candidates, those of EvoAl 20,
40 and 80 as in the archived BBOB entries.

BIPOP has two regimes, and each counts the candidates its runs sampled, λ per iteration. With the
evaluation strategy `'resampling'`, a candidate that is evaluated several times counts once. The
first run counts for the small regime. A restart is small while the small regime has sampled fewer
candidates than the large one, otherwise it is large, so the first restart is always large. With k
large restarts so far, a large restart has ⌊λ_def f^(k + 1)⌋ candidates and the step size σ₀. A small
restart draws v and u uniformly from [0, 1), in this order, and has the step size σ₀ 0.01^v and
max(2, ⌊λ_def (f^k)^(u²)⌋) candidates. It ends after at most ⌈c / (2 λ)⌉ iterations, with c the
candidates of the large regime so far and λ its own population size. `'maximum-restarts'` counts only
the large restarts, and the search ends after the last of them. Unlike Hansen's MATLAB code, the first
run counts once and no small restarts follow the last large one.

## Boundaries

The distribution lives in an unbounded space. Every sample is mapped into the boundaries of the DDL
with the transformation of pycma's `BoundTransform`: the identity in the inner part, quadratic in a
margin of max(1, |boundary|) / 20 at each boundary and periodic with mirrors outside. So no sample is
wasted, and on the BBOB functions ([-5, 5]) the transformation is the identity around the optimum.
Its image is the closed interval from the smallest to the largest valid value of a variable, so an
excluded boundary is never evaluated. A side without boundary stays unbounded.

The mean of a run comes from the `'initialisation'`. A mean outside the boundaries, e.g. from
`'specify-candidates'` or `'candidates-from-file'`, is mapped into them by the same transformation,
and the run warns once with the names of the variables.

## Memory model

The candidates have no predecessors, they come from the distribution of their iteration. With a
restart strategy, every candidate has the property `restart`, the number of its run. A candidate that
the boundaries changed has the point of the distribution as the property `genotype`, so the update
can be followed. If no variable has a boundary, no candidate has a `genotype`.

Every iteration records the distribution that sampled it as metrics:

| Metric | Meaning |
|---|---|
| `sigma` | the step size σ |
| `axis-ratio` | the square root of the condition number of C |
| `population-size` | λ |
| `restart` | the number of the run |
| `mean-<variable>` | the mean, mapped into the boundaries |
| `learned-correlation-<n>` | the correlation ρ = C_ij / √(C_ii C_jj) of the variables of correlation n of the DDL |
| `learned-within-building-block-<n>` | the mean \|ρ\| of the pairs within building block n of the DDL |
| `learned-between-building-block-<n>` | the mean \|ρ\| of the pairs of a variable of block n and one outside it |
| `correlation-<f>-<g>` | ρ of every pair of variables, with `'record-all-correlations'` |

The diagonal model records no correlations. The statistics writer `'learned-linkage'` writes the
learned values next to the declared ones into `learned-linkage.csv`. A problem whose DDL declares
neither a building block nor a correlation cannot use it: the configuration is rejected before the
run.

## Example

[cma-es-rosenbrock](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.cma_es/src/main/examples/cma-es-rosenbrock)
runs CMA-ES with IPOP restarts on the Rosenbrock function of five variables and shows the learned
correlations next to the declared ones. The COCO plugin of the
[benchmark suites](/docs/user/benchmark-suites/) compares EvoAl's CMA-ES with the archived CMA-ES
entries of BBOB.

## References

- N. Hansen, A. Ostermeier: Completely derandomized self-adaptation in evolution strategies.
  Evolutionary Computation 9(2), 2001, pp. 159-195, https://doi.org/10.1162/106365601750190398
- N. Hansen, S. D. Müller, P. Koumoutsakos: Reducing the time complexity of the derandomized
  evolution strategy with covariance matrix adaptation (CMA-ES). Evolutionary Computation 11(1),
  2003, pp. 1-18, https://doi.org/10.1162/106365603321828970
- N. Hansen: The CMA evolution strategy: a tutorial. arXiv:1604.00772v2, 2023,
  https://doi.org/10.48550/arXiv.1604.00772
- A. Auger, N. Hansen: A restart CMA evolution strategy with increasing population size. IEEE
  Congress on Evolutionary Computation 2005, pp. 1769-1776, https://doi.org/10.1109/CEC.2005.1554902
- N. Hansen: Benchmarking a BI-population CMA-ES on the BBOB-2009 function testbed. GECCO 2009
  companion, pp. 2389-2396, https://doi.org/10.1145/1570256.1570333
- R. Ros, N. Hansen: A simple modification in CMA-ES achieving linear time and space complexity.
  PPSN X, LNCS 5199, 2008, pp. 296-305, https://doi.org/10.1007/978-3-540-87700-4_30
- N. Hansen, Y. Akimoto, P. Baudis: CMA-ES/pycma on Github. Zenodo, 2019,
  https://doi.org/10.5281/zenodo.2559635 (used in version 4.6.0, tag r4.6.0)
