---
title: "Examples"
permalink: /pages/examples
excerpt: "One example for every concept, and the projects that use EvoAl."
toc: true
toc_sticky: true
---

{% assign src = "https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins" %}

Every release of EvoAl contains its examples in the folder `examples`. Each example shows one
concept, runs with one script and has a README that explains what to look at in the output and
what to try next. The [Quickstart](/pages/quickstart) shows how to run them.

## Comparing optimisers

The three local search examples share the problem and the start point, so their results can be
compared directly.

| Example | What it shows |
| --- | --- |
| [random-search]({{ src }}/de.evoal.optimisation.random_search/src/main/examples/random-search) | Uniform samples of the search space, the baseline of every comparison. |
| [local-search-hill-climbing]({{ src }}/de.evoal.optimisation.local_search/src/main/examples/local-search-hill-climbing) | Hill climbing stops in the first local minimum. |
| [local-search-simulated-annealing]({{ src }}/de.evoal.optimisation.local_search/src/main/examples/local-search-simulated-annealing) | Simulated annealing accepts worse neighbours with a falling probability. |
| [local-search-threshold-accepting]({{ src }}/de.evoal.optimisation.local_search/src/main/examples/local-search-threshold-accepting) | Threshold accepting accepts worse neighbours below a falling threshold. |
| [ea-basic]({{ src }}/de.evoal.optimisation.ea/src/main/examples/ea-basic) | An evolutionary algorithm with a real-valued chromosome. |
| [ea-mixed-genotype]({{ src }}/de.evoal.optimisation.ea/src/main/examples/ea-mixed-genotype) | A genotype of several chromosomes, each with its own operators. |
| [cma-es-rosenbrock]({{ src }}/de.evoal.optimisation.cma_es/src/main/examples/cma-es-rosenbrock) | CMA-ES adapts its sampling distribution to the curved valley of the Rosenbrock function. |
| [pso-basic]({{ src }}/de.evoal.optimisation.pso/src/main/examples/pso-basic) | A particle swarm with personal and neighbourhood best and a falling inertia. |
| [pso-topologies]({{ src }}/de.evoal.optimisation.pso/src/main/examples/pso-topologies) | Global and ring topology in one run. |
| [pso-arpso]({{ src }}/de.evoal.optimisation.pso/src/main/examples/pso-arpso) | Switching between attraction and repulsion depending on the diversity of the swarm. |
| [search-evaluation]({{ src }}/de.evoal.optimisation.api/src/main/examples/search-evaluation) | Repeated runs of one configuration for a statistical comparison. |
| [stopping-criteria]({{ src }}/de.evoal.optimisation.api/src/main/examples/stopping-criteria) | Iteration count and evaluation budget. |
| [statistics-output]({{ src }}/de.evoal.optimisation.api/src/main/examples/statistics-output) | All statistics writers EvoAl offers. |

## Constraints, several objectives and noise

| Example | What it shows |
| --- | --- |
| [ea-constraints]({{ src }}/de.evoal.optimisation.ea/src/main/examples/ea-constraints) | Constraint groups, each with its own handling. |
| [ea-correlations]({{ src }}/de.evoal.optimisation.ea/src/main/examples/ea-correlations) | Correlated search variables and the operators that keep them. |
| [ea-nsga2]({{ src }}/de.evoal.optimisation.ea/src/main/examples/ea-nsga2) | Two objectives and the Pareto front of NSGA-II. |
| [ea-noisy-evaluation]({{ src }}/de.evoal.optimisation.ea/src/main/examples/ea-noisy-evaluation) | A noisy function with single evaluation, resampling and re-evaluation. |

## Searching formulas and models

| Example | What it shows |
| --- | --- |
| [genetic-programming]({{ src }}/de.evoal.optimisation.gp/src/main/examples/genetic-programming) | Symbolic regression finds the formula `y = 5 x³ + 42` from a table of values. |

## Surrogate models

| Example | What it shows |
| --- | --- |
| [search-with-benchmark-and-training]({{ src }}/de.evoal.generator.main/src/main/examples/search-with-benchmark-and-training) | A search on a surrogate trained from generated data. |
| [surrogate.adaption-search]({{ src }}/de.evoal.surrogate.adaption/src/main/examples/surrogate.adaption-search) | The surrogate adaption keeps the search where the model is reliable. |
| [training.gradient-boosting]({{ src }}/de.evoal.surrogate.smile/src/main/examples/training.gradient-boosting) | Gradient boosting with a prediction interval, stored in the ONNX format. |
| [training.resampling]({{ src }}/de.evoal.surrogate.knn/src/main/examples/training.resampling) | Cross-validation and the bootstrap estimate the prediction error. |
| [surrogate.onnx.simple]({{ src }}/de.evoal.surrogate.api/src/main/examples/surrogate.onnx.simple) | A model of another tool in the ONNX format as a surrogate. |

## Generating data

| Example | What it shows |
| --- | --- |
| [generator-distributions]({{ src }}/de.evoal.generator.main/src/main/examples/generator-distributions) | Data from statistical distributions. |
| [generator-gaussian-copula]({{ src }}/de.evoal.generator.main/src/main/examples/generator-gaussian-copula) | Correlated data with any marginal distributions, coupled by a copula. |
| [generator-sobol-sequence]({{ src }}/de.evoal.generator.main/src/main/examples/generator-sobol-sequence) | Points of a Sobol' sequence that cover a box evenly. |
| [generator-rejection-sampling]({{ src }}/de.evoal.generator.main/src/main/examples/generator-rejection-sampling) | Rejection sampling from a density. |
| [generator-timeseries]({{ src }}/de.evoal.generator.main/src/main/examples/generator-timeseries) | A time series with sequences. |
| [correlation-estimation]({{ src }}/de.evoal.generator.main/src/main/examples/correlation-estimation) | Estimating the correlations of existing data for the data description. |

The release contains further examples, for example for each type of surrogate model.

## Benchmark suites

The plugins of [evoal-benchmark-suites](https://github.com/EvoAlOSS/evoal-benchmark-suites) bring
their own examples (see [Benchmark Suites](/docs/user/benchmark-suites/)).

{% assign suites = "https://github.com/EvoAlOSS/evoal-benchmark-suites/tree/release/src" %}

| Example | What it shows |
| --- | --- |
| [coco-experiment]({{ suites }}/de.evoal.benchmark.coco/src/main/examples/coco-experiment) | A random search and an evolutionary algorithm on the 24 BBOB functions, compared by COCO's post-processing. |
| [coco-cma-es]({{ suites }}/de.evoal.benchmark.coco/src/main/examples/coco-cma-es) | EvoAl's CMA-ES compared with the results in the COCO archive. |
| [lsgo-linkage-crossover]({{ suites }}/de.evoal.benchmark.lsgo/src/main/examples/lsgo-linkage-crossover) | A crossover that keeps the interacting variables of CEC 2013 LSGO f13 together. |

## Projects that use EvoAl

**Game policies for 2048.** EvoAl searches policies for the game 2048 as models of a metamodel:
rules with conditions on the board and the move they choose. The approach won the
[GECCO'24 2048 competition](https://arxiv.org/abs/2408.16780) and led to work on
[Boolean literals](http://dx.doi.org/10.1515/itit-2024-0072) and on
[explainability metrics in genetic programming](https://doi.org/10.1145/3795101.3814717).

**Ride-hailing and ride-sharing.** A simulation of a vehicle fleet with dynamic requests and
traffic, the basis of the [GECCO'26 competition](/pages/competition26) and of a
[comparison of repositioning and scheduling algorithms](http://dx.doi.org/10.1007/978-3-032-32335-4_24).

**MRI sequences.** An optimisation workflow that searches
[MRI sequences tailored to the patient](https://doi.org/10.1109/CEC60901.2024.10612198).

**Real-world application data.** Operators that respect the
[ranges](https://doi.org/10.1145/3520304.3529066) and
[correlations](https://doi.org/10.1109/CEC45853.2021.9504931) of real-world data, and
[encodings for repetitive processes](https://doi.org/10.1145/3583133.3596389).

All papers are listed on the [publications page](/pages/publications).
