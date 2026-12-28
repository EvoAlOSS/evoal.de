---
title: "Generator Language"
permalink: /docs/user/dsl/generator-language/
---

A Generator Language file describes how EvoAl should create data. It defines a sequence of steps
that generate, transform, or annotate data, and specifies how the resulting data should be stored.
Generator files use the `.generator` file ending.

## When to Use the Generator Language

The Generator Language is useful in several scenarios:

- **Training data generation:** Create input and output data for machine learning models
- **Function landscape exploration:** Sample a function's output across its input space
- **Noised data generation:** Simulate experimental data by adding statistical noise to clean data
- **Algorithm initialisation:** Generate starting data for stochastic optimisation algorithms
- **Correlation estimation:** Estimate the correlations of tabular data for the correlation-aware
  operators of a search (see [Sinks and Pipeline Values](#sinks-and-pipeline-values))
- **Data in a region:** Keep only the rows that satisfy the constraints of the data description or
  a condition, e.g. to leave a gap in training data (see [Filtering Rows](#filtering-rows))
- **Evaluation of a finished search:** Read the candidates of a run and calculate further values
  from them, e.g. on test data that the search did not see (see
  [Reading the Candidates of a Finished Run](#reading-the-candidates-of-a-finished-run))

# Basic Structure

A Generator Language file consists of imports, a module, one or more named pipelines, and a
`begin`/`end` block that specifies what to do with those pipelines:

```text
module com.example {
  pipeline 'my-pipeline' [
    // steps go here
  ]

  begin
    write "output.csv" with 1000 samples from executing ['my-pipeline'];
  end
}
```

The module can define [constants](/docs/user/dsl/common-file-syntax/#constants) before its pipelines,
e.g. for numbers that several pipelines and the `begin`/`end` block use:

```text
module com.example {
  const integer rows := 1000;
  const real sigma := 0.1;

  pipeline 'my-pipeline' [
    step {
      component 'noise-data' {
        distributions := [ 'normal-distribution' { 'μ' := 0.0; 'σ' := sigma; } ];
      }

      reads  [data 'y:0'];
      writes [data 'y:0'];
    }
  ]

  begin
    write "output.csv" with rows samples from executing ['my-pipeline'];
  end
}
```

A constant cannot have the name of a pipeline of the module.

## Pipelines

A pipeline is a named sequence of steps. Each step reads data dimensions, processes them using a
component, and writes the results to data dimensions. Steps are executed in order, so a later step
can use data written by an earlier one.

```text
pipeline 'my-pipeline' [
  step {
    component 'some-component' {
      // component configuration
    }

    reads  [data 'x:0', data 'x:1'];
    writes [data 'y:0'];
  }
]
```

The `reads` clause specifies which data dimensions the step takes as input. The `writes` clause
specifies which data dimensions the step produces as output. Not every step requires both &mdash; for
example, a step that generates data from scratch does not need a `reads` clause.

## Steps and Components

Each step is driven by a **component**. A component is a named, configurable processing unit.
Configuration is provided as key-value pairs inside the component block:

```text
component 'some-component' {
  'key' := value;
}
```

The following components are shown in the examples. Note that available components depend on
which definition files you have imported. The source `empty`, with which every `write` starts, and
the step `'limit'` of `write ... with n samples` are internal (`@Internal`, see
[Structured types](/docs/user/dsl/definition-language/#structured-types)): only EvoAl creates them,
and a file cannot use them as a component.

### Generating Data from a Statistical Distribution

The `distribution-based-data` component generates values by sampling from statistical
distributions. You provide one distribution per output dimension, in the same order as the
`writes` clause:

```text
step {
  component 'distribution-based-data' {
    distributions := [
      'normal-distribution' {
        'μ' := 0.0;
        'σ' := 8192.0;
      },
      'normal-distribution' {
        'μ' := 0.0;
        'σ' := 8192.0;
      }
    ];
  }

  writes [data 'x:0', data 'x:1'];
}
```

Each of the following distributions gives one value per sample. They all have a quantile function,
so they can also be the marginals of a copula (see below). EvoAl checks their parameters when it
loads the file: a σ of 0, a `'lower'` that is not below `'upper'` or a mode outside [a, b] stops the
run before it starts. A parameter that the call of a function computes is checked once more when the
pipeline starts.

| Distribution | Parameters | Values | Typical use |
|---|---|---|---|
| `normal-distribution` | `'μ'`, `'σ'` > 0 | all reals | measurement errors, sums of many small effects |
| `uniform-distribution` | `'lower'` < `'upper'` | [lower, upper) | no preference within a range |
| `log-normal-distribution` | `'μ'`, `'σ'` > 0 of ln X | positive | skewed positive values, products of effects |
| `truncated-normal-distribution` | `'μ'`, `'σ'` > 0 before the truncation, `'lower'` < `'upper'` | [lower, upper] | a normal quantity with physical limits |
| `triangular-distribution` | minimum `'a'`, mode `'c'`, maximum `'b'` | [a, b] | an expert estimate "at least a, most likely c, at most b" (Kotz and van Dorp 2004) |
| `beta-distribution` | shapes `'α'`, `'β'` > 0, `'lower'` := 0.0, `'upper'` := 1.0 | [lower, upper] | proportions, bounded skewed values |
| `exponential-distribution` | rate `'λ'` > 0 | ≥ 0, mean 1/λ | waiting times between independent events |
| `gamma-distribution` | shape `'k'` > 0, scale `'θ'` > 0 | > 0, mean kθ | skewed positive values, sums of waiting times |
| `weibull-distribution` | shape `'k'` > 0, scale `'λ'` > 0 | ≥ 0 | lifetimes and strengths |
| `gaussian-mixture-distribution` | arrays `'weights'` (sum 1), `'μ'`, `'σ'` (> 0), one entry per component | all reals | multimodal values, e.g. two operating points (McLachlan and Peel 2000) |

The following distributions give whole numbers. Write them to integer data, e.g.
`quotient integer data 'defects';`, and all other distributions to real data. The values of a
categorical distribution name categories, so they need nominal or ordinal integer data, e.g.
`nominal integer data 'variant';`, or data of an enum (see below). EvoAl checks all this when the pipeline starts, as well as
that the distributions give exactly one value per written data.

| Distribution | Parameters | Values | Typical use |
|---|---|---|---|
| `bernoulli-distribution` | `'p'` in [0, 1] | 1 with probability p, else 0 | a switch that is on or off |
| `binomial-distribution` | `'n'` ≥ 0, `'p'` in [0, 1] | 0 to n, mean np | successes in n trials |
| `poisson-distribution` | mean `'λ'` > 0 | 0, 1, 2, … | events per interval, e.g. defects per part |
| `categorical-distribution` | `'values'` (whole numbers or literals of one enum), `'probabilities'` (one per value, sum 1) | the values | variants of a design |

The values of a categorical distribution can also be the literals of an
[enum](/docs/user/dsl/data-definition-language/#enums). `distribution-based-data` writes them to data of
this enum:

```text
'categorical-distribution' {
  'values'        := ['material.steel', 'material.aluminium', 'material.carbon'];
  'probabilities' := [0.2, 0.5, 0.3];
}
```

The example `generator-enums` draws, filters and reads enums.

μ and σ of the truncated normal distribution belong to the normal distribution before the
truncation; the mean of the generated data lies closer to the middle of [lower, upper]. For a
bound on one side only, place the other bound far in the tail, e.g. at μ + 10σ.

The truncated normal, triangular, beta, exponential, gamma, Weibull, Gaussian mixture and the
discrete distributions draw a uniform number u and return their quantile F⁻¹(u) (inversion,
Devroye 1986). For a discrete distribution, F⁻¹(u) is the smallest value k with F(k) ≥ u; for a
categorical distribution, this follows the order of the list. Like every distribution, they take
their numbers from EvoAl's random numbers, so the same seed gives the same data.

The example `generator-distributions` generates parts with properties from most of these
distributions, among them counts, a design variant, and a load with two operating points that is
coupled to a count of failures.

### Covering a Box Evenly: Sobol' Sequences

Independent random samples leave clusters and holes by chance. A low-discrepancy sequence spreads
its points evenly over a box. `sobol-sequence` is such a distribution: the Sobol' sequence (Sobol'
1967) with the direction numbers of Joe and Kuo (2008), for up to 1000 dimensions. Each row gets
the next point. One sequence fills several outputs at once, one per dimension of the box:

```text
step {
  component 'distribution-based-data' {
    distributions := [
      'sobol-sequence' {
        'lower' := [0.0, 0.0];
        'upper' := [1.0, 1.0];
        'randomisation' := 'random-shift' {};
      }
    ];
  }

  writes [data 'x', data 'y'];
}
```

- `lower` and `upper` give the box [lower, upper), one entry per dimension.
- `randomisation` is required:
  - `no-randomisation {}` keeps the points of the sequence. Every run then gives the same data,
    whatever the seed, starting with the corner `lower`.
  - `random-shift {}` (Cranley and Patterson 1976) shifts all points by one random vector and
    wraps them around the box. Every seed then gives different but equally even data.
- Use sample counts that are powers of two (e.g. 256 or 1024). For these counts, the points are
  evenly balanced. A filter after the sequence breaks this balance.
- Use one sequence for all outputs that should cover the box together. Two one-dimensional
  sequences return the same points, so their outputs would be (up to their shifts) the same.

The example `generator-sobol-sequence` writes 256 Sobol' points and 256 uniform points. On a
16 × 16 grid, the Sobol' points leave 16 cells empty, the uniform points 92.

`random-points` gives independent uniform points in a box with the same `lower` and `upper`.

### Correlated Data with Any Marginals: Copulas

`multivariate-normal-distribution` generates correlated data, but every value is normally
distributed. `copula-distribution` separates the two parts of a joint distribution (Sklar 1959;
Nelsen 2006): the marginals say how each value is distributed, the copula how the values depend on
each other. Each row takes the next point of `points`, the copula turns it into dependent uniform
values, and each marginal turns its value into data through its quantile function:

```text
step {
  component 'distribution-based-data' {
    distributions := [
      'copula-distribution' {
        copula := 'gaussian-copula' {
          correlation := [[1.0, 0.8], [0.8, 1.0]];
        };
        marginals := [
          'normal-distribution' { 'μ' := 0.0; 'σ' := 1.0; },
          'log-normal-distribution' { 'μ' := 0.0; 'σ' := 0.5; }
        ];
        points := 'sobol-sequence' {
          'lower' := [0.0, 0.0];
          'upper' := [1.0, 1.0];
          'randomisation' := 'random-shift' {};
        };
      }
    ];
  }

  writes [data 'x', data 'y'];
}
```

- `marginals` are distributions of one value from the table above, one per output.
- `copula` is required:
  - `independence-copula {}` keeps the values independent. Together with a Sobol' sequence, this
    gives evenly covering data with any marginals.
  - `gaussian-copula` takes the correlation matrix R of the normal scores: symmetric, with ones on
    the diagonal, and positive semi-definite. With normal marginals, the data has the Pearson
    correlation R. With other continuous marginals, Pearson's coefficient differs, but the rank
    correlations follow from R: Spearman ρ_S = (6/π)·arcsin(ρ/2), Kendall τ = (2/π)·arcsin ρ.
    A discrete marginal gives the same value for a range of normal scores. These ties lower the
    measured correlations below these values; EvoAl does not correct for them. For a
    categorical marginal, the order of `values` decides which values go with high values of the
    other marginals.
- `points` is `random-points` or a low-discrepancy sequence on the unit cube (every `lower` 0,
  every `upper` 1), one dimension per output. Use `random-shift` with a Sobol' sequence: its
  first unrandomised point is the origin (0, 0), whose normal scores are infinite. EvoAl reports a
  `gaussian-copula` over a `sobol-sequence` with `no-randomisation` when it loads the file. With
  the `independence-copula`, the coordinate 0 gives the lower bound of a bounded marginal and −∞
  for a marginal without lower bound, e.g. a normal one, which stops EvoAl with an error.

The example `generator-gaussian-copula` couples a normal and a log-normal value with R = 0.8.
Pearson's coefficient of the data is 0.754 (theory 0.751), Spearman's 0.789 (theory 0.786).

### Applying a Function

A function component reads input dimensions, evaluates a function, and writes the result to an
output dimension. The following example evaluates the Ackley function:

```text
step {
  component 'ackley' {
  }

  reads  [data 'x:0', data 'x:1', data 'x:2', data 'x:3', data 'x:4'];
  writes [data 'y:0'];
}
```

The benchmarks of `de.evoal.pipeline.benchmarks` are `ackley`, `forrester`, `rastrigin`,
`rosenbrock`, `weighted-sphere`, `zdt1`, and `zdt2`. A benchmark reads its variables x_1, ..., x_n
and writes its values. EvoAl reports a benchmark that reads or writes another number of data than
its formula needs when it loads the file, in a step and as the benchmark function of a search.

- `ackley` reads n >= 1 variables and writes
  `f = -a * exp(-b * sqrt((x_1^2 + ... + x_n^2) / n)) - exp((cos(c * x_1) + ... + cos(c * x_n)) / n) + a + e`
  with the attributes `'a'`, `b` and `'c'`, whose defaults are the usual values 20, 0.2 and 2π.
  Its global minimum is `f(0, ..., 0) = 0` if a > 0 and b > 0. Ackley (1987) gives it for two
  variables, the n-dimensional form is the one of Bäck and Schwefel (1993).
- `rastrigin` reads n >= 1 variables and writes
  `f = a * n + (x_1^2 - a * cos(2π * x_1)) + ... + (x_n^2 - a * cos(2π * x_n))` with the attribute
  `'a'`, whose default is the usual value 10. Its global minimum is `f(0, ..., 0) = 0` if a >= 0.
  Rastrigin (1974) gives it for two variables (after Törn and Žilinskas 1989), the n-dimensional
  form is the one of Mühlenbein, Schomisch, and Born (1991).
- `rosenbrock` reads n >= 2 variables and writes the chained form
  `f = 100 * (x_2 - x_1^2)^2 + (1 - x_1)^2 + ... + 100 * (x_n - x_{n-1}^2)^2 + (1 - x_{n-1})^2`
  (variant B of Kok and Sandrock 2009), not the sum of n/2 independent pairs. Rosenbrock (1960) gives
  it for two variables. Its global minimum is `f(1, ..., 1) = 0`. A second, local minimum is found
  numerically for 4 <= n <= 30 (Shang and Qiu 2006) and up to n = 100 (Kok and Sandrock 2009), for
  n = 4 near (-0.78, 0.61, 0.38, 0.15), for large n near (-1, 1, ..., 1).
- `weighted-sphere` reads n >= 1 variables and writes `f = 1 * x_1^2 + 2 * x_2^2 + ... + n * x_n^2`.
  Its global minimum is `f(0, ..., 0) = 0`. The literature also calls it "sum squares function"
  (Jamil and Yang 2013, function 143) or "axis parallel hyper-ellipsoid function" (Pohlheim,
  GEATbx 3.8, function 1a, which names "weighted sphere model" as another name).
- `zdt1` (Zitzler, Deb, and Thiele 2000) has two objectives: it reads n >= 2 variables in [0, 1]
  and writes two values, `f_1 = x_1` and `f_2 = g * (1 - sqrt(f_1 / g))` with
  `g = 1 + 9 / (n - 1) * (x_2 + ... + x_n)`. Its Pareto front is `f_2 = 1 - sqrt(f_1)`, which is
  convex.
- `zdt2` is the same with `f_2 = g * (1 - (f_1 / g)^2)`. Its Pareto front `f_2 = 1 - f_1^2` is not
  convex, so a weighted sum of both objectives only finds its two end points.
- `forrester` (Forrester, Sóbester, and Keane 2008), a one-dimensional test function of surrogate
  modelling, reads one variable x in [0, 1] and writes `f(x) = (6x - 2)^2 * sin(12x - 4)`. Its
  global minimum is `f(0.7572) = -6.0207`. The example `surrogate.adaption-training` generates its
  training data with it.

### Sequences

`'sequence-generator'` of `de.evoal.pipeline.sequences` generates data that depends on the
previous row, e.g. a time series. Every `'expression-based-sequence'` writes one `variable`: the
first row gets its `initial` value (default 0.0), every further row the value of its
`'expression'` on the values so far. The sequences advance in the order of `sequences`, whatever
the order of `writes`, so a sequence sees the new values of the sequences before it and the old
values of those after it:

```text
step {
  component 'sequence-generator' {
    sequences := [
      'expression-based-sequence' { variable := data time;    initial := 1; 'expression' := data time + 1; },
      'expression-based-sequence' { variable := data 'value'; initial := 1; 'expression' := data time * 42; }
    ];
  }

  writes [data time, data 'value'];
}
```

The rows are (1, 1), (2, 84), (3, 126), and so on. Every data that the step writes has exactly one
sequence, and the step writes the `variable` of every sequence, which is real or integer data. An
`'expression'` can only name the data of the sequences of its own step, since only their values are
known to it. EvoAl reports written data without a sequence, two sequences of one data, a sequence
of data that the step does not write and an expression over other data when it loads the file. The
example `generator-timeseries` of the plugin generator.main writes 25 rows.

Before EvoAl 2027.4.0, the sequences advanced in the order of the written data.

### Adding Noise

The `noise-data` component adds noise sampled from statistical distributions to existing data
dimensions. This is useful for simulating experimental data or testing the robustness of machine
learning models. It adds the i-th value of its distributions to the i-th data of `reads` and writes
the sum into the i-th data of `writes`:

```text
step {
  component 'noise-data' {
    distributions := [
      'normal-distribution' {
        'μ' := 0.0;
        'σ' := 1.0;
      }
    ];
  }

  reads  [data 'y:0'];
  writes [data 'y:0'];
}
```

Reading and writing the same data, as above, adds the noise in place. Writing other data, e.g.
`reads [data 'y:0']; writes [data 'noisy y:0'];`, keeps the read data and writes a noisy copy. The
step reads all values before it writes the first, so
`reads [data 'a', data 'b']; writes [data 'b', data 'a'];` swaps the two values and adds the noise.

The step reads as many different data as it writes, all of them real data. Together, its
distributions give one value per written data, e.g. one `normal-distribution` per data or one
`multivariate-normal-distribution` for all of them. A distribution of the literals of an enum
cannot give noise, also not as a marginal of a copula. EvoAl checks all this when it loads the
file.

Before EvoAl 2027.4.0, `noise-data` added its noise to the data of `writes` and did not use
`reads`.

The steps that calculate (`noise-data`, `constants`, `sequence-generator` and the benchmarks) need
numbers. EvoAl stops at start-up if one of them reads or writes data of an
[enum](/docs/user/dsl/data-definition-language/#enums) or
[structured data](/docs/user/dsl/data-definition-language/#structured-data).

### Reading from a File

The `reader` component reads existing data from a file instead of generating it. This is useful
when you want to reuse or reprocess previously generated data:

```text
step {
  component 'reader' {
    filename := "ackley-expanded.csv";
  }

  writes [data 'run', data 'target', data 'x:0', data 'y:0'];
}
```

A `reader` is finite: its type has the annotation `@Finite`, and the pipeline ends when the file has
no more rows, wherever the reader is in the pipeline. `write ... with all samples` (see
[The Begin/End Block](#the-beginend-block)) writes every row of the file this way. With
`write ... with n samples`, a file that ends before n rows are written stops the run with a message
that names the file and both counts.

A value that is missing in the file is missing in the row, too, e.g. an empty cell of a CSV file is
written as an empty cell again. Before EvoAl 2027.4.0, a missing number became 0.0.

### Writing to a File

The `writer` component writes the data of its `reads` to a file, one row per row and in the order of
`reads`. The file extension selects the format (`.csv`, `.json` or `.arff`):

```text
step {
  component 'writer' {
    filename := "output/results.csv";
  }

  reads [data 'x:0', data 'y:0'];
}
```

A `writer` without `reads` is an error. The writer writes each row and closes its file when the
stream of rows has ended. If the run fails, the file keeps the rows written before, and EvoAl logs
a warning with the file and their number. A trained model runs the steps of predicting once per
prediction, so a `writer` cannot be one of them (see
[Predicting](/docs/user/dsl/machine-learning-language/#predicting)).

In contrast, `write ... from executing` in [the `begin`/`end` block](#the-beginend-block) writes all
data that the steps of the module read or write. Use a `writer` in a pipeline that `execute` runs if
the file should hold only some of them. To divide the rows among several files, see
[Splitting the Rows into Several Files](#splitting-the-rows-into-several-files).

Steps can also read and write
[structured data](/docs/user/dsl/data-definition-language/#structured-data), i.e. models, but a data
file cannot hold it. `reader`, `writer` and `write` stop the run before they open a file if their data
is structured.

### Reading the Candidates of a Finished Run

The `'memory-model-reader'` component (`de.evoal.pipeline.optimisation`) reads the candidates of a
finished search, including the models of structured search data. Its source is the
[memory model](/docs/user/dsl/optimisation-language/#documentation) that the statistics writer
`'memory-model'` wrote during the search. This way, you can calculate further values from the
candidates without repeating the search, e.g. on test data that the search must not see.

The following generator file reads the best expressions of every iteration, calculates their size and
depth and writes the numbers to a CSV file:

```text
import "definitions" from 'de.evoal.optimisation.core';
import "definitions" from 'de.evoal.pipeline.base';
import "definitions" from 'de.evoal.pipeline.io';
import "definitions" from 'de.evoal.pipeline.optimisation';

import "data" from 'search';

module 'measure' {
  pipeline 'best-expressions' [
    step {
      component 'memory-model-reader' {
        folder := "output/search/memory-model";
        candidates := 'model-candidates.best-per-iteration';
        iteration := data 'iteration';
        individual := data 'individual';
      }

      writes [data 'iteration', data 'individual', data 'formula', data 'size'];
    }

    step {
      component 'tree-measures' {
        model := data 'formula';
        size := data 'calculated-size';
        depth := data 'calculated-depth';
      }

      reads  [data 'formula'];
      writes [data 'calculated-size', data 'calculated-depth'];
    }
  ]

  begin
    execute([
      pipeline 'best-expressions',
      step {
        component 'writer' { filename := "output/measures.csv"; }
        reads [data 'iteration', data 'individual', data 'size', data 'calculated-size', data 'calculated-depth'];
      }
    ]);
  end
}
```

Every candidate gives one row. The step finds search data and objectives of the run by their names,
here `formula` and `size`, and ignores everything else of the run. The data needs the same type as in
the run, so import the DDL module of the search. A value that is missing in the memory model is
missing in the row.

If the models
[refer to data of the problem](/docs/user/optimisers/#references-to-data-of-the-problem), the memory
model has the names of the data. The step looks for them in the DDL modules that the file imports, so
import the modules that declare the data as well. A name that none or several of them declare is an
error.

| Attribute | Meaning |
|---|---|
| `folder` | The folder `memory-model` of a run or of a whole evaluation, see below. The name can contain [variables](#variables-in-file-names). |
| `candidates` | The candidates to read, see the next table. |
| `iteration` | Optional: integer data that gets the number of the iteration. |
| `individual` | Optional: integer data that gets the id of the individual. Ids are only unique within a run. |
| `repetition` | Integer data that gets the number of the repetition of an evaluation. Required if the folder holds several repetitions. |
| `target` | Integer data that gets the number of the target point of an evaluation. Required if the folder holds the runs of several target points. |

The data of the last four attributes has to be in `writes`, and the run must not have data of the same
name. Declare it in a DDL module, e.g. `ordinal integer data 'iteration';`. `repetition` and `target` are an
error for a run without such a number.

| `candidates` | Rows |
|---|---|
| `'model-candidates.all'` | every candidate of every iteration |
| `'model-candidates.best-per-iteration'` | the best candidates of every iteration, several if they share the first rank |
| `'model-candidates.best-so-far'` | the best candidate so far, only in the iterations in which it changes. The last row is the result of the run |
| `'model-candidates.best-of-last-iteration'` | the best candidates of the last iteration, the result of a run with several objectives |

A candidate that survives several iterations gives a row for each of them with
`'model-candidates.all'` and `'model-candidates.best-per-iteration'`. The literals belong to the module
`de.evoal.optimisation.core`. A generator file has to import it, since imports are not transitive.

For a repeated search (`heuristic-search-evaluation`), `folder` is either the folder of a single run,
e.g. `"output/search/memory-model/repetition-07"`, or `"output/search/memory-model"` with all runs. The
rows are ordered by target point, repetition, iteration and rank.

EvoAl checks the memory model before the first row. It stops with an error if a run is not finished, an
iteration file or a whole run of an evaluation is missing, or the data does not fit the run. The finished runs
of an evaluation that was stopped early can still be read with their own folders. Evaluations from before
EvoAl 2027.4.0, also their single runs, do not hold the planned number of runs and have to be repeated.

Like `reader`, the step is finite: the pipeline ends when there are no more candidates. The example
[memory-model-reader](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.generator.main/src/main/examples/memory-model-reader)
contains the search, the pipeline above and its result.

### Measuring Models

The `'tree-measures'` component (`de.evoal.pipeline.optimisation`) calculates the size of a model, i.e.
its number of objects, and its depth. The root has depth 0. These are the same values as those of the
optimisation function [`'model-measures'`](/docs/user/dsl/optimisation-language/#model-measures). At
least one of `size` and `depth` is required. If a row has no model, both values are missing. See the
example in the previous section.

### Using a Trained Model

The `trained-model` component uses a previously trained machine learning model to predict output
values from input data:

```text
step {
  component 'trained-model' {
    'model-file' := "svr.pson";
  }

  reads  [data 'x:0'];
  writes [data 'y:0'];
}
```

`reads` and `writes` name exactly the input and output features of the model, in any order, and
the model reads and writes them in the order of its model file. A feature that is missing or
extra stops the run at start, and an output that the model does not predict is an error, as for
the [surrogate](/docs/user/dsl/optimisation-language/#surrogate) of a search. A row without a value
for an input of the model stops the run with an error that names the model and the input. Before
EvoAl 2027.4.0, the model read such an input as 0.0.

## Filtering Rows

A **filter** is a step that passes on the rows that satisfy its condition and drops the others.
`write ... with n samples` counts the rows after the filters, so the file holds n rows that passed
every filter. Every filter needs `'maximum-consecutive-rejections'`: if it drops that many rows one
after the other, EvoAl stops with an error that names the filter and the last violation. This keeps
a filter that the data never passes from running forever. At the end, every filter logs how many
rows it kept.

### Keeping the Rows that Satisfy the Data Description

`constraint-validation` checks the rows against the data description of their data in `reads`:
the annotations of the data and of their data types that can be checked at run time, e.g.
`@LowerBoundary` and `@UpperBoundary` (see
[Checks in the configuration and at run time](/docs/user/dsl/definition-language/#checks-in-the-configuration-and-at-run-time)),
the annotations of the type of structured data (see below), and the constraints
`constraint(comparison, "group")` of the DDL modules that declare the data:

```text
step {
  component 'constraint-validation' {
    'maximum-consecutive-rejections' := 100;
  }

  reads [data 'x', data 'y'];
}
```

What happens to a row that violates a constraint depends on the `severity` of the annotation
(see [constraint annotations](/docs/user/dsl/definition-language/#constraint-annotations)); a
`constraint(...)` declaration has no severity and counts as an error:

| Attribute | Default | Reaction to a row that violates |
|---|---|---|
| `'error-reaction'` | `'row-reaction.drop'` | an annotation with `Severity.error` or a `constraint(...)` declaration |
| `'warning-reaction'` | `'row-reaction.keep'` | an annotation with `Severity.warning` |

The reactions are `drop` (the row is dropped), `keep` (the row is passed on, and at the end the
step logs how many passed rows violated each constraint) and `stop` (EvoAl stops with the row and
the violated constraint). If a row violates several constraints, `stop` takes precedence over
`drop`, and `drop` over `keep`.

A read number without a value, e.g. an empty cell of a file that a `reader` reads, passes its
annotations and every constraint that uses it, as a row without an object passes the checks of its
type (see below). At the end, the step logs one warning with the number of rows that it passed with
such a number.

For structured data (`data 'r' of instance T`), the step checks the annotations of `T` and of its
supertypes on the object of the row, e.g. a `@MultiVariateConstraint` with `self` as the object,
and the annotations of the attributes of `T` on their values, e.g. `@LowerBoundary`. It goes
down the declared types: the objects of an attribute of type `instance U` or `array instance U`
are checked against `U` in the same way. A violation names its path, e.g.
`'r'.'shape'.'width' (@LowerBoundary)`, and the message names the index of an element of a list,
e.g. `'r'.'shapes'[1].'width'`. An object is checked against its declared type only, not against
a subtype it may have, and a row or an attribute without an object passes the checks of its
type. An attribute that the object does not set has its default, which is checked: the DL
default, otherwise 0, `false` or the first literal of its enum. A boundary of an
`array array real` attribute applies to every element of the inner arrays. When EvoAl stops, the
message shows an object with its type and the values of its attributes, e.g.
`'r' = 'rectangle' {'width' = -1.0, 'height' = 2.0}`. Data of an Ecore metamodel (`@EcoreType`)
has no annotations to check.

EvoAl stops before generating data if an annotation can only be checked in the configuration,
e.g. `@Requires` or a `@MultiVariateConstraint` with a path expression, at any depth of the
declared types, if a constraint compares data the step does not read or if a constraint is an
equality. Generated data almost never satisfies an equality exactly, so compute the
dependent data in a step instead. EvoAl never checks the data description on its own, only a
`constraint-validation` step does. The example `generator-constraints` keeps the normally
distributed points that lie in the triangle `x >= 0`, `y >= 0`, `x + y <= 1`.

### Keeping the Rows that Satisfy a Condition

`condition-filter` keeps the rows for which its `condition` is true. The condition may only use
data the step reads, also in the constants that it uses:

```text
step {
  component 'condition-filter' {
    'maximum-consecutive-rejections' := 20;
    'condition' := data 'x:0' < 0.695 OR data 'x:0' > 0.805;
  }

  reads [data 'x:0'];
}
```

Data of an [enum](/docs/user/dsl/data-definition-language/#enums) is compared with the literals of this
enum:

| Comparison | Nominal enum | Ordinal enum |
|---|---|---|
| `data 'frame' = 'material.steel'`, `data 'frame' != data 'other-frame'` | yes | yes |
| `data 'size' >= 'frame-size.medium'` | stops the run | in the order of the literals |

A comparison with a string, a number or a literal of another enum stops the run. If a row has no value
for the enum, `=` is false and `!=` is true, and a comparison of the order stops the run. A missing
number still counts as 0.0 in a condition.

The example `surrogate.adaption-training` generates a grid on [0, 1] once and uses two filters:
one keeps the training data outside the gap (0.69, 0.81), the other the test data inside it.

### Rejection Sampling

`rejection-sampling` keeps a row with the probability p that its `acceptance-probability`
computes from the data the step reads (the acceptance-rejection method of von Neumann 1951; see
also Devroye 1986). For every row, EvoAl draws a uniform random number u in [0, 1) and keeps the
row if u < p, so the same seed keeps the same rows. The kept rows follow a density shaped by p:

```text
step {
  component 'rejection-sampling' {
    'maximum-consecutive-rejections' := 50;
    'acceptance-probability' := data 'x';
  }

  reads [data 'x'];
}
```

With `x` drawn uniformly from [0, 1), the kept points have the density 2x: few near 0, many near
1 (example `generator-rejection-sampling`). The acceptance probability has to be in [0, 1]: a
constant outside is rejected when the file is loaded, and an expression of data that leaves
[0, 1] for a row stops EvoAl with an error.

## Sinks and Pipeline Values

A **sink** is a step that acts when the stream of rows has ended, e.g., to estimate values from
all rows or to write a file. A sink may also act on each row, as the `writer` does, which writes
each row and closes its file when the stream has ended. A sink passes the rows on unchanged, so
several sinks can follow each other, and they act in the order of the pipeline. Sinks can publish
**pipeline values** under a name (`result := "…"`) that later sinks read by that name. A pipeline
value is plain data (lists, maps with camelCase keys, strings, numbers and booleans). A name may be
set once per execution of a pipeline, and a later execution replaces the value.

### Estimating Correlations

The `correlation-estimation` sink (`de.evoal.pipeline.statistics`) estimates the correlation of
every pair of the data it reads and publishes the estimates as a pipeline value. It writes no data.

```text
step {
  component 'correlation-estimation' {
    result := "correlations";
    'minimum-correlation' := 0.3;
    'confidence-level' := 0.95;
    'confidence-interval' := 'bonett-wright' {};
    ranges := [
      'feature-range' { feature := data 'x:0'; lower := 0.0; upper := 5.12; },
      'feature-range' { feature := data 'x:1'; lower := 0.0; upper := 5.12; }
    ];
  }

  reads [data 'x:0', data 'x:1', data 'x:2'];
}
```

- The kind of a pair follows from the scales in the DDL: the Pearson correlation for cardinal and
  quotient data, the Spearman rank correlation (average ranks for ties) if one of the two is
  ordinal. Pairs with nominal data are skipped. The value of an ordinal enum is the position of its
  literal. Other data that is not numeric is rejected.
- The range of an ordinal enum consists of positions, starting at 0, e.g. 1 to 2 for the second and the
  third literal. The estimate cannot become a `'ranged-correlation'` of the data description, which
  accepts no enums.
- A row without a value for one of the two data is left out for that pair only.
- Every estimate has the number of rows `n`, the `coefficient` and a confidence interval by
  Fisher's z-transformation with the variance 1/(n−3) for Pearson. For Spearman,
  `'confidence-interval'` selects the variance: `'bonett-wright'` (1 + r²/2)/(n−3), the default,
  or `'fieller-hartley-pearson'` 1.06/(n−3) (meant for |r| ≤ 0.8). At most three rows give no
  interval.
- Every pair gets an estimate on all rows and, if `ranges` give ranges for both data, one per
  combination of their ranges (for `'ranged-correlation'`). Ranges are given by hand.
- `'minimum-correlation'` (default 0.0) leaves out estimates with a smaller absolute coefficient;
  estimates without a coefficient (fewer than two rows, constant data) are left out with a
  warning.
- The keys of an estimate are `first`, `second`, `firstLower`, `firstUpper`, `secondLower`,
  `secondUpper` (the ranges, missing on all rows), `ranged`, `kind` (`pearson` or `spearman`),
  `n`, `coefficient`, `absoluteCoefficient`, `confidenceLower`, `confidenceUpper`,
  `confidenceLevel` and `intervalMethod`.

The same computation is used by the statistics writer `'correlation-statistics'` of a search, so
both give the same values for the same data.

### Rendering a Template

The `template` sink (`de.evoal.pipeline.io`) renders an [Apache FreeMarker](https://freemarker.apache.org)
template with pipeline values, e.g., a DDL module of the estimated correlations that a search
imports:

```text
step {
  component 'template' {
    template := "estimated-correlations.ddl.ftl";
    filename := "estimated-correlations.ddl";
    values := ["correlations"];
  }
}
```

```text
import "definitions" from 'de.evoal.optimisation.constraint';
import "data" from 'search';

module 'estimated-correlations' {
  constraints:
<#list correlations?sort_by("absoluteCoefficient")?reverse as c>
    correlation(data '${c.first}', data '${c.second}', ${c.coefficient});
</#list>
}
```

The template and the templates it includes (`<#include>`, `<#import>`) are found in its folder by
their exact names: FreeMarker's localized lookup is switched off, so a locale variant such as
`common_de.ftl` next to `common.ftl` is never used.

Every value is available under its name. Numbers are written with a point, at most 16 decimals
and no exponent (e.g. `0.8031` or `1000`), so they are valid literals of the languages. A template
can format them differently (`${c.coefficient?string("0.00")}`). A missing value is an error, and
templates cannot create or call Java objects (`?new` and `?api` are disabled). The step reads and
writes no data.

### Writing a Pipeline Value as CSV

The `csv-writer` sink (`de.evoal.pipeline.io`) writes a pipeline value that is a list of maps as
a CSV file: one row per map, one column per key (in the order of the first map), the keys as
column names. A missing value is an empty cell, an empty list an empty file.

```text
step {
  component 'csv-writer' {
    name := "correlations";
    filename := "output/correlations.csv";
  }
}
```

## The Begin/End Block

The `begin`/`end` block specifies how to execute the pipelines and where to store the results.
The following statement executes a pipeline, generates 1000 samples, and writes the result to a
file:

```text
begin
  write "output.csv" with 1000 samples from executing ['my-pipeline'];
end
```

The output file format is determined by the file extension: `.csv`, `.json` or `.arff`, as for the
[`writer`](#writing-to-a-file). The sample count counts the rows that passed the filters of the
pipelines (see [Filtering Rows](#filtering-rows)). The pipelines of `executing [...]` run one after
the other on every row, so a pipeline can hold only a filter and be combined with others, e.g.
`executing ['grid', 'training-region', 'function']`.

The sample count is an expression, e.g. the variable of a loop, a constant or a calculation. The
following loop writes three data sets of different sizes, each with test data:

```text
begin
  for n in [100, 1000, 10000] begin
    write "training-${n}.csv" with n samples from executing ['my-pipeline'];
    write "test-${n}.csv" with n / 4 samples from executing ['my-pipeline'];
  end
end
```

`${n}` in the file name is the value of the loop variable (see
[Variables in File Names](#variables-in-file-names)). Every `write` draws its own rows, also in a
loop, so the smaller data sets are no part of the larger ones. The count has to be a whole number from 0
to 2147483647. Any other value stops EvoAl before the file is created, with the file and the value in
the message. An expression without a value, e.g. the call of a function or `5 % 0`, stops EvoAl as well,
with a message that does not name the file. Reals are not rounded: `0.8 * 1000` is 800, but `0.29 * 100`
is 28.999999999999996, so write `29 * 100 / 100` instead. The example `generator-sample-counts` of the
generator plugin writes such data sets.

Before EvoAl 2027.4.0, the count was a whole number.

`with all samples` instead of a count writes until a finite component has no more rows, e.g. every
row of the file of a `reader`:

```text
begin
  write "recalculated.csv" with all samples from executing ['read-and-recalculate'];
end
```

A finite component is one whose type has the annotation `@Finite` (of `de.evoal.pipeline.base`).
A pipeline without one would never end, so `with all samples` rejects it before the file is
created. Filters after the reader only reduce the rows that are written.

`execute` runs a pipeline once, without a sample count and without writing its rows. Its first
step is the source, e.g. `reader`, and the pipeline ends when the source has no more data, e.g. at
the end of the file:

```text
begin
  execute('estimate-correlations');
end
```

`execute` does nothing for an empty pipeline. It also runs an array of steps, which needs no pipeline of
its own and starts with the first step behind empty pipelines:

```text
begin
  execute([
    pipeline 'estimate-correlations',
    step {
      component 'csv-writer' { name := "correlations"; filename := "output/correlations.csv"; }
    }
  ]);
end
```

Apart from pipelines, steps can only be written as arguments of calls in the `begin`/`end` block. An
unknown pipeline is rejected before anything runs. The example `correlation-estimation` of the
generator plugin reads a file, estimates its correlations, renders them into a DDL module and
writes them as a table.

Before EvoAl 2027.4.0, `execute` only accepted the name of the pipeline as a string,
`execute("estimate-correlations")`. This still works.

A `for` loop repeats statements for each value of a range. A counter range counts from a start to an
end, both included, by an increment; a value range lists its values. Bounds, increment and values
are expressions:

```text
begin
  for i in [0 to 10 increment by 2] begin   // 0, 2, 4, 6, 8, 10
    execute("my-pipeline");
  end

  for j in [10 / 5 to -4 increment by -2] begin   // 2, 0, -2, -4
    execute("my-pipeline");
  end

  for k in [-1, 2 * 3, 0.5] begin
    execute("my-pipeline");
  end
end
```

The increment has to lead from the start to the end: it is positive if the range counts up and
negative if it counts down. An increment of 0, or one that points away from the end, stops EvoAl with
an error.

The variable of a loop is a value in its statements, e.g. in the range of an inner loop:

```text
begin
  for i in [1, 2, 3] begin
    for j in [0 to i increment by 1] begin   // 0 to 1, 0 to 2, 0 to 3
      execute("my-pipeline");
    end
  end
end
```

It is unknown outside its loop and in the range of its own loop, and it hides a constant of the same
name. The expressions in the attributes of a step cannot use it, since EvoAl reads them before the loop
runs, but file names can (see [Variables in File Names](#variables-in-file-names)).

A pipeline run records its provenance and the literature of its components and functions in
`provenance/<name of the generator file>/` in the execution folder (see
[Provenance of a Run](/docs/user/provenance-of-a-run/)).

### Splitting the Rows into Several Files

A `write` can divide its rows among several files, e.g. into training and test data. Each row goes to
exactly one file, so a row read from a file does not end up in both, and the sizes of the files add up
to the number of rows:

```text
import "definitions" from 'de.evoal.pipeline.split';

...

begin
  write all samples from executing ['events']
    split with 'random-split' { groups := data 'trace'; strata := data 'outcome'; }
    into "output/training.csv" with 0.7, "output/test.csv" with 0.3;
end
```

The split schemes are defined in `de.evoal.pipeline.split`, which the generator file imports. A split
needs at least two files, each with its share. Every share is a number in (0, 1], and the shares add up
to 1 within 1e-9, so thirds can be written as `1/3`. Shares are expressions, and both the shares and the
file names can use the variables of loops. `write 1000 samples from executing [...] split with ...`
writes 1000 rows across all files. The rows keep their order within a file, and the extension of each
file selects its format.

| Scheme | Divides the rows |
|---|---|
| `'random-split'` | at random, the hold-out method (Kohavi 1995) for several files. The same seed (`--seed` or `EVOAL_SEED`) gives the same files. |
| `'ordered-split'` | in their order: the first rows go to the first file, the next to the second, and so on, e.g. the latest cases of a process as test data. This is known as a temporal split (Teinemaa et al. 2019) or a chronological split (Tax et al. 2017). The scheme sorts nothing, so the order is the temporal one only if the rows come in time order. |
| `'kennard-stone-split'` | by their position in the space of `features`: the first files get the rows that cover this space evenly, chosen with the algorithm of Kennard and Stone (1969), the last file the rest. The scheme uses no random numbers. |

`'random-split'` and `'ordered-split'` take `groups`: rows with the same value of this data stay in one file, and the shares count
groups instead of rows. With the events of a case as a group, a model is never tested on a case that it
has partly seen in training (Saeb et al. 2017). `groups` needs `write all samples`, because a sample
count could end in the middle of a group. `'random-split'` also takes `strata`: every file gets its share
of the rows or groups of every value of this data, e.g. of the late and of the on-time cases
(proportional allocation, Neyman 1934). All rows of a group need the same stratum, and `strata` cannot be
a real number, since every value would then be a stratum of its own.

`'kennard-stone-split'` chooses rows that cover the space of its `features` evenly, the usual way in
chemometrics to choose the training set of a model:

```text
split with 'kennard-stone-split' {
    features := [data 'x', data 'y'];
    distance := 'standardised-euclidean-distance' {};
}
into "output/training.csv" with 0.7, "output/test.csv" with 0.3;
```

It starts with the two rows farthest apart and then again and again takes the row farthest from its
nearest chosen row, with ties to the smallest index. This order is cut into the files in their order, so
the first file gets the rows chosen first, a second file the next ones, and the last file the rest. The
`features` are cardinal real or integer data, usually the inputs of the later model. The `distance`
between two rows is one of these:

| Distance | Between two rows |
|---|---|
| `'euclidean-distance'` | the Euclidean distance of the raw values |
| `'standardised-euclidean-distance'` | each difference divided by the standard deviation of its feature, the scaling that Kennard and Stone recommend |
| `'range-scaled-euclidean-distance'` | each difference divided by the range of its feature |
| `'mahalanobis-distance'` | the distance of Mahalanobis (1936), which takes the correlations of the features into account |

The scheme starts on the boundary of the space, so the rows of the later files lie inside the space that
the first file covers, and an error measured on them is optimistic. An independent test set comes from a
`'random-split'` before. A row at the same point as a chosen row goes to the last file, with a warning
that counts these rows. The scheme computes about n² distances for n rows, on as many threads as
`--threads` or `EVOAL_THREADS` gives, and every number of threads gives the same files.

The number of rows or groups of every file, and of every stratum in it, is its exact share rounded down
or up. For example, 10 strata of 9 groups each, split 0.5, 0.3 and 0.2, give files of exactly 45, 27 and
18 groups. A stratum with fewer rows or groups than files gives a warning that names it, and a file that
gets no rows is written with its header only, also with a warning.

The editor reports what is known before the run: fewer than two files, a file named twice (also if the
names differ only in case), shares outside (0, 1] or not adding up to 1, `groups` and `strata` naming the
same data, data that no step of the written pipelines reads or writes, and `groups` with a sample count.
It also reports `features` of `'kennard-stone-split'` that name data twice or data that is not cardinal
real or integer.
The run checks the rest before it creates a file: shares from loop variables, two names of the same file
after their variables are replaced, a group with two strata, and a row without a value of `groups` or
`strata`. Each of these stops the run, and no file is created. `'kennard-stone-split'` also stops the
run on a row without a value of a feature or with one that is not finite, on features that are all
constant, and on a covariance matrix of `'mahalanobis-distance'` without an inverse.

The step `'split-writer'` of `de.evoal.pipeline.io` splits the rows in a pipeline that `execute` runs.
It writes the data of its `reads`:

```text
step {
  component 'split-writer' {
    targets := [
      'split-target' { filename := "output/training.csv"; share := 0.7; },
      'split-target' { filename := "output/test.csv"; share := 0.3; }
    ];
    scheme := 'ordered-split' { groups := data 'trace'; };
  }

  reads [data 'trace', data 'event', data 'duration', data 'outcome'];
}
```

The example `generator-split` of the generator plugin splits the events of 20 cases into training and
test data, once at random with the cases as groups and their outcome as strata, and once in their order.
The example `generator-kennard-stone` splits 40 measurements into training and test data with
`'kennard-stone-split'`.

### Variables in File Names

A file name can contain the variables of the loops around its statement. The following loop reads 30
files and writes a result for each of them:

```text
begin
  for i in [0 to 29 increment by 1] begin
    execute([
      step {
        component 'reader' { filename := "input/data-${i:2}.csv"; }
        writes [data 'x'];
      },
      step {
        component 'writer' { filename := "output/data-${i}.csv"; }
        reads [data 'x'];
      }
    ]);
  end
end
```

| Form | Value | Example |
|---|---|---|
| `${i}` | the value of `i`: a number, a string, a boolean or the name of an enum literal | `7` |
| `${i:2}` | a whole number that is not negative, with at least two digits | `07`, `29`, `100` |

The number of digits is from 1 to 99. A real number without a fraction, e.g. `7.0`, counts as a whole
number. The second form fits the folders of an evaluation, whose numbers have leading zeros: with 30
repetitions, `"output/search/memory-model/repetition-${i:2}"` is the folder of one run. Their number of
digits follows from the largest number, so with 10 repetitions the folders are `repetition-0` to
`repetition-9`, and the name needs `${i}`.

Variables work in the file names of `write`, in `filename` of `reader`, `writer`, `'split-target'`,
`'csv-writer'` and `template`, and in `folder` of `'memory-model-reader'`. They do not work in the
attribute `template` of `template`, in the steps of a prediction pipeline and of `'resample'` of the
[Machine Learning Language](/docs/user/dsl/machine-learning-language/), or in the other file names of its
steps.

An unknown variable stops the run before the file is opened. Before EvoAl 2027.4.0, it was only a
warning, and the file had `${n}` in its name.

## A Complete Example

The following example generates data for the Ackley function. It first generates normally
distributed input values, evaluates the Ackley function, and then adds noise to the output:

```text
import "definitions" from 'de.evoal.pipeline.base';
import "definitions" from 'de.evoal.pipeline.benchmarks';
import "definitions" from 'de.evoal.pipeline.distributions';
import "data" from 'ackley';

module ackley {
  pipeline 'main-pipeline' [
    /**
     * Step 1: Generate normally distributed input data.
     */
    step {
      component 'distribution-based-data' {
        distributions := [
          'normal-distribution' { 'μ' := 0.0; 'σ' := 8192.0; },
          'normal-distribution' { 'μ' := 0.0; 'σ' := 8192.0; },
          'normal-distribution' { 'μ' := 0.0; 'σ' := 8192.0; },
          'normal-distribution' { 'μ' := 0.0; 'σ' := 8192.0; },
          'normal-distribution' { 'μ' := 0.0; 'σ' := 8192.0; }
        ];
      }

      writes [data 'x:0', data 'x:1', data 'x:2', data 'x:3', data 'x:4'];
    }

    /**
     * Step 2: Evaluate the Ackley function.
     */
    step {
      component 'ackley' {}

      reads  [data 'x:0', data 'x:1', data 'x:2', data 'x:3', data 'x:4'];
      writes [data 'y:0'];
    }

    /**
     * Step 3: Add noise to the output.
     */
    step {
      component 'noise-data' {
        distributions := [
          'normal-distribution' { 'μ' := 0.0; 'σ' := 1.0; }
        ];
      }

      reads  [data 'y:0'];
      writes [data 'y:0'];
    }
  ]

  begin
    write "ackley.csv" with 1000 samples from executing ['main-pipeline'];
  end
}
```
