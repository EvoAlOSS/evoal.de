---
title: "Machine Learning Language"
permalink: /docs/user/dsl/machine-learning-language/
---

A Machine Learning Language file configures how EvoAl trains a surrogate model. A surrogate model
is used in optimisation when the optimisation function is unknown or too expensive to evaluate
directly. MLL files use the `.mll` file ending.

## When to Use the Machine Learning Language

Use the Machine Learning Language when you want to:

- **Train a surrogate model** from previously generated data
- **Evaluate model quality** using goodness-of-fit measures, on the training data and on
  held-out test data
- **Store a trained model** for later use in optimisation or data generation

## Basic Structure

An MLL file consists of imports and a module. Inside the module, you provide the
learning task and the model. All other sections are optional, but their order is fixed:

```text
import "definitions" from 'de.evoal.surrogate.ml';
import "data" from 'surrogate';

module training {
  specify learning-task { ... }
  specify validation steps [ ... ]   // optional
  specify preparation steps [ ... ]  // optional
  specify model 'model-name' { ... }
  specify gof begin ... end          // optional
  use cases                          // optional
    specify learning begin ... end;    // optional
    specify predicting begin ... end;  // optional
    specify testing begin ... end;     // optional
    specify resampling begin ... end;  // optional
  end
}
```

Each section has a distinct responsibility, described below.

The module can define [constants](/docs/user/dsl/common-file-syntax/#constants) before the learning task,
e.g. for data that several sections name (see [Preparation Steps](#preparation-steps) and
[Resampling](#resampling)). Every module has the pipelines `'validation'` and `'preparation'`, so no
constant can have one of these names.

## Specifying the Learning Task

The `specify learning-task` block defines what data to learn from, which dimensions are inputs and
outputs, and where to store the trained model:

```text
specify learning-task {
  input features  'x:0', 'x:1', 'x:2'
  output features 'y:0'

  learning from  [ "data.json" ]
  testing with   [ "test.json" ]
  assessing with [ 'k-fold-cross-validation' { 'k' := 10; } ]
  serialise to   "my-model.pson" and "gof.json"
}
```

- **`input features`** — the data dimensions used as inputs to the model
- **`output features`** — the data dimensions the model is trained to predict. The inputs and
  outputs can be neither [enums](/docs/user/dsl/data-definition-language/#enums) nor structured data
  (`data … of instance …`), and EvoAl stops when it
  loads such a module
- **`learning from`** — a list of data files to train from, JSON, CSV or ARFF by their
  extension, also compressed (`data.csv.gz`)
- **`testing with`** (optional) — a list of data files the trained model is
  [tested](#testing) on; the model never sees them while learning. A generator file can write the
  training and test files with a [split](/docs/user/dsl/generator-language/#splitting-the-rows-into-several-files),
  at random, in their order or by their position in the input space
- **`assessing with`** (optional) — a list of [resampling schemes](#resampling) that assess the
  learning on parts of the training data
- **`serialise to`** — the file in which the trained model is stored, optionally followed by
  `and` and a file for the [goodness-of-fit values](#stored-goodness-of-fit-values). The extension
  of the model file selects its [format](#model-file-formats)

Every data file that `'training-data-loader'` or `'test-data-loader'` reads has to exist when the
training starts. Otherwise the training stops before its first [use case](#specifying-use-cases) and
names the missing files, so no model is learned from a part of the data. Only a file that an earlier
step names, e.g. the `filename` of a `writer`, may still be missing at the start.

## Specifying Validation and Preparation Steps

The `specify validation steps` and `specify preparation steps` blocks define pipeline
steps that are run before training. They follow the same step syntax as the Generator Language.
Leave a block out if no steps are needed. EvoAl then uses an empty pipeline, so a
[use case](#specifying-use-cases) can still run `pipeline 'validation'` or
`pipeline 'preparation'`, which does nothing.

Before EvoAl 2027.4.0, both blocks were required, and a module without steps contained
`specify validation steps []` and `specify preparation steps []`.

### Preparation Steps

A preparation step transforms the features it names with parameters that are fitted on the
training data. Scale-sensitive models (SVR, Gaussian processes, k-nearest neighbours) usually
need it, and so does a [polynomial regression](#linear-and-polynomial-regression) whose input is far
from 0 or whose degree is high. EvoAl has two steps (Han, Kamber and Pei 2012,
https://doi.org/10.1016/B978-0-12-381479-1.00003-4):

| Step                        | Transformation                                              | Fitted parameters (one value per feature) |
| --------------------------- | ----------------------------------------------------------- | ----------------------------------------- |
| `'min-max-normalisation'`   | v' = (v − minimum) / (maximum − minimum) · (`'new-maximum'` − `'new-minimum'`) + `'new-minimum'`, by default to [0, 1] | `minimum`, `maximum` |
| `'z-score-normalisation'`   | v' = (v − μ) / σ                                             | `'μ'`, `'σ'` (σ divided by n)              |

```text
specify preparation steps [
  step {
    component 'min-max-normalisation' {
      'features' := [data 'x:0'];
    }
  }
  step {
    component 'z-score-normalisation' {
      'features' := [data 'y:0'];
    }
  }
]
```

- `'features'` (quoted: `features` is a keyword of the MLL) is required and names features of
  the learning task. The step reads and writes them. The list and its entries can be
  [constants](/docs/user/dsl/common-file-syntax/#constants), e.g. `'features' := inputs;` with
  `const array data inputs := [data 'x:0', data 'x:1'];`. The learning task itself names its features
  as `'x:0', 'x:1'`.
- While learning, a step without parameters collects all training data that reaches it, fits its
  parameters on it and passes the transformed data on; later steps fit on the output of earlier
  ones. Stated parameters are kept and never fitted, e.g. a known physical range
  (`minimum := [250.0]; maximum := [350.0];`). Stating only some parameters, or a number of
  values other than the number of features, is an error.
- A feature that is constant in the training data gives a warning and is only shifted.
- Both steps are invertible. A preparation step that is not invertible must not transform an
  output feature (`@InvertibleOnOutputs`); EvoAl rejects such a module when it is loaded.

The model learns on the prepared data, so its settings refer to them, e.g. the length scale σ
of a kernel refers to the prepared inputs. No model standardises its inputs or its output itself.
A `'z-score-normalisation'` of the inputs and the output gives the settings the same meaning for
every data set: σ and the other lengths of a kernel are then in standard deviations of the inputs,
and the `'ε' := 0.05` of an SVR means 0.05 standard deviations of the output. Without the step, the
settings are in the units of the data, e.g. the ε of an SVR is in the unit of its output.

### The Stored Prediction Pipeline

The model file contains everything needed to predict: the prediction pipeline with the
preparation steps and their fitted parameters, `'model-prediction'`, and at the end the inverses
of the invertible steps on output features, in reverse order. The inverse of a step is the same
step with `inverse` true; it is derived and never written by hand. Every prediction runs this
pipeline: the goodness of fit (training and test data), the generator step `'trained-model'`,
the optimisation function and the surrogate adaption. Predictions are therefore always in the
original unit of the outputs, and nothing is refitted on the data to predict.

A prediction needs a value of every input of the model. An input without a value stops the run
with an error that names the model and the input, for every model type:
`The model '<model>' cannot predict, because these input features have no value: x:0.` An input of
0.0 is a value. Before EvoAl 2027.4.0, an input without a value was read as 0.0, and the model
predicted from it without a message.

An input that is NaN or infinite after the preparation steps stops the prediction as well, with an
error that names the model and the input and adds that the value may be a result of the data
preparation. This holds for every prediction and every model type, a foreign ONNX model included.
A training stops in the same way if an input or an output of a training row is NaN or infinite
after the preparation steps.

A model file without prediction pipeline is rejected, and so is one with a preparation step that
has no parameters, since the step would be fitted on the first predicted row. Train the model again
in both cases. A foreign ONNX model has no stored pipeline and predicts with the model only.

The example `training.preparation` of the plugin surrogate.smile trains an SVR on prepared data
and predicts with it in a generator pipeline.

### Model File Formats

The extension of the model file (`serialise to`, `'model-file'`), in upper or lower case, selects its
format. A name without an extension is an error. A training creates the missing folders of the file.

| Format  | Content                                                                                      |
| ------- | -------------------------------------------------------------------------------------------- |
| `.pson` | JSON: the model information and the state of the model (e.g. the support vectors of an SVR) |
| `.onnx` | an [ONNX](https://onnx.ai) model: the model as an ONNX graph, and the model information as JSON in the metadata of the model (key `de.evoal.surrogate.configuration`) |

The model information is the same in both formats: the model type (it selects the reader of the
file), the [format revision](#format-revisions) of the model type, the DL types of the training
(cited by a run that uses the model), the input and output features, the
[prediction pipeline](#the-stored-prediction-pipeline), and per feature the
[goodness-of-fit values](#stored-goodness-of-fit-values) and the data of the surrogate
adaption. Other ONNX tools ignore the metadata: they run the model without the prediction
pipeline.

- Each model type has its own formats. Training a model into a format that its type does not
  support is rejected before the training, with the formats it supports. Every model type
  except `gradient-boosting` supports `.pson`; `gradient-boosting` supports `.onnx` only.
- An ONNX file without the model information (a *foreign* model, e.g. exported from another
  tool) is read as the model type `de.evoal.surrogate.api.ml.general-onnx`. It predicts with the
  model only: no prediction pipeline, no goodness-of-fit values, no adaption data. The examples
  `surrogate.onnx.simple` and `surrogate.onnx.multi` of the plugin surrogate.api use such models.
- The graph of an ONNX model has one input per input feature and one output per output feature,
  each named after the feature and holding one value (shape `[1]`, `[1, 1]`, or dynamic
  dimensions, which EvoAl sets to 1). Float, double, 32-bit and 64-bit integer tensors are
  supported. EvoAl checks the inputs and outputs when it loads the file. A model with a
  prediction interval (`gradient-boosting`) has two more outputs per output feature *y*:
  `y.lower` and `y.upper`, the bounds of the interval; its coverage is in the model information.
- ONNX Runtime runs every model on one thread, so a model predicts the same values on every
  machine; with several threads, the last digits of a sum can depend on the machine.

#### Format Revisions

Every model file that EvoAl writes names the format revision of its model type in the model
information (`formatRevision`), in PSON as in ONNX. The revision says how the model type stores
its model, and each model type counts its own revisions. A model type raises its revision when
the content of its model files changes, e.g. `knn` and `epsilon-svr` with EvoAl 2027.4.0. A
[multi-model](#several-outputs-the-multi-model) names a revision for itself and one for each of
its parts.

- A model file without a revision has the revision 1. Every model file of an EvoAl release before
  2027.4.0 has none.
- A model file of a revision that EvoAl does not read stops with an error that names the file, the
  model type, the revision of the file and the one EvoAl reads, and asks to train the model again.
  For a multi-model, this holds for each part. If the model needs something else since the change,
  the error says so, e.g. an SVR model file of the revision 1 asks for a `'z-score-normalisation'`
  (see [below](#support-vector-regression-and-gaussian-processes)).
- A foreign ONNX model has no model information and therefore no revision. It is not affected.

## Specifying the Model

The `specify model` block selects the type of model to train and provides its configuration
parameters as key-value pairs, e.g. the SVR of the example `training.svr` of the plugin
surrogate.smile, which learns on data that a `'z-score-normalisation'` of `'x:0'` and `'y:0'`
prepares:

```text
specify model 'epsilon-svr' {
  'ε'            := 0.1;
  'soft-margin'  := 10.0;
  tolerance      := 0.001;
  'kernel'       := gaussian { 'σ' := 1.0; };
}
```

The model name determines which algorithm is used. The available models and their parameters
depend on which definition files you have imported. The following models are available:

| Model name                    | Import required                       | Description                        |
| ----------------------------- | ------------------------------------- | ---------------------------------- |
| `epsilon-svr`                 | `de.evoal.surrogate.smile.ml`         | [Support vector regression](#support-vector-regression-and-gaussian-processes) with one output |
| `gaussian-process`            | `de.evoal.surrogate.smile.ml`         | [Gaussian process regression](#support-vector-regression-and-gaussian-processes) with one output and a predictive standard deviation |
| `gradient-boosting`           | `de.evoal.surrogate.smile.ml`         | [Gradient boosting](#gradient-boosting-with-a-prediction-interval) with regression trees, one output and a prediction interval |
| `identity`                    | `de.evoal.surrogate.simple.ml`        | Predicts the i-th output as the i-th input of the learning task, which need the same number and types of features |
| `knn`                         | `de.evoal.surrogate.knn.ml`           | [k-nearest-neighbour regression](#k-nearest-neighbour-regression) of one or more outputs with the number of neighbours `'k'` and the rule `'tie-breaking'` |
| `linear-regression`           | `de.evoal.surrogate.simple.ml`        | [Linear regression](#linear-and-polynomial-regression) with one input and one output |
| `multi-model`                 | `de.evoal.surrogate.ml`               | One model of its own per part of the outputs (see [below](#several-outputs-the-multi-model)) |
| `polynomial-regression`       | `de.evoal.surrogate.simple.ml`        | [Polynomial regression](#linear-and-polynomial-regression) of the `degree` d ≥ 1 with one input and one output |

### Regressions and their Outputs

All models of the table except `identity` and `multi-model` are regressions in the sense of
machine learning: their outputs are quantitative (Hastie, Tibshirani and Friedman 2009, §2.2).
Classification and ordinal regression (McCullagh 1980) are not regression in this sense. Two
abstract types of `de.evoal.surrogate.ml` state the rules of the regressions:

| Type | Rule | Extended by |
|---|---|---|
| `regression` | every output has at least the [scale](/docs/user/dsl/data-definition-language/#scales) cardinal | `knn` and the types of `'single-output-regression'` |
| `'single-output-regression'` | exactly one output | `epsilon-svr`, `gaussian-process`, `gradient-boosting`, `linear-regression`, `polynomial-regression` |

- A model that predicts exactly one output is also called a single-target regression
  (Spyromitros-Xioufis et al. 2016), the name single-output regression follows Borchani et al.
  (2015). For several outputs, such a model needs a [multi-model](#several-outputs-the-multi-model)
  with a part per output. `knn` predicts all outputs from the same neighbours.
- The editor, `evoal-lang` and every run check the rules before the training, e.g. a nominal or an
  ordinal output of a regression and a second output of an SVR are errors that name the model.
- The rules on the outputs and the scale requirements on the inputs (cardinal for the SVR, the
  Gaussian process, kNN and the simple regressions, ordinal for gradient boosting) apply to the
  features of the model: the `'inputs'` and `'outputs'` of its part of a multi-model, otherwise the
  `'input-features'` and `'output-features'` of the `'model-learner'` step whose `'model'` holds
  it, otherwise those of the `'model-learner'` steps of the file (for a model of `specify model`),
  otherwise those of the learning task. A part with its own cardinal inputs can therefore be a
  Gaussian process, although another input of the learning task is ordinal. The DL constants
  `'model-inputs'` and `'model-outputs'` of `de.evoal.surrogate.ml` select these features with the
  path operator [`otherwise`](/docs/user/dsl/definition-language/#path-expressions):
  `../inputs otherwise (..)+[model-learner]/input-features otherwise //[model-learner]/input-features otherwise /task/inputs`,
  and the outputs alike. With a model of `specify model`, the features of a second
  `'model-learner'` step in the file also count.
- A plugin's own model type extends `regression` or `'single-output-regression'` to get their rules.

Before EvoAl 2027.4.0, no model checked the scales of its features, and a second output of an SVR
or a Gaussian process stopped the training only when it started.

Literature: Hastie, Tibshirani and Friedman 2009 (https://doi.org/10.1007/978-0-387-84858-7),
McCullagh 1980 (https://doi.org/10.1111/j.2517-6161.1980.tb01109.x), Borchani et al. 2015
(https://doi.org/10.1002/widm.1157), Spyromitros-Xioufis et al. 2016
(https://doi.org/10.1007/s10994-016-5546-z).

### Checks of the Settings

EvoAl checks the hyperparameters when it loads the module (see
[constraint annotations](/docs/user/dsl/definition-language/#constraint-annotations)): a value that the
library rejects, such as a degree of 0, ν = 1.0 or a `'soft-margin'` C of 0, is an error. A value
that is likely a mistake, such as a negative offset of the hyperbolic tangent kernel in a Gaussian
process, is a warning. Some mistakes depend on the training data and are logged as warnings during
training: an SVR whose ε is at least half the range of its prepared output, and a kNN model whose k
is at least the number of complete training rows, are constant.

### Support Vector Regression and Gaussian Processes

`epsilon-svr` is ε support vector regression (Smola and Schölkopf 2004): errors up to ε are not
penalised, and the soft margin C weighs the errors outside this ε-tube against the flatness of the
model. `gaussian-process` is Gaussian process regression, also called kriging (Rasmussen and
Williams 2006): the kernel is the covariance of the modelled function, and the prediction at a
point is the mean of the function given the training data. A Gaussian process also gives the
predictive standard deviation of its prediction, which the surrogate adaption step
`'prediction-interval'` uses. The [complete example](#a-complete-example) at the end of this page
trains one.

Both models learn on the data as the [preparation steps](#preparation-steps) leave them, without a
standardisation of their own:

- The ε of the SVR is in the unit of the prepared output, and C weighs the errors in that unit.
  With a `'z-score-normalisation'` of the output, a C of about 1 to 100 is usual. Without it, a
  large output needs a much larger C, and the training becomes much slower. On the data of the
  example `training.preparation`, whose output is about 20000, the SVR has a test RMSE of 397 with
  C = 10 and of 1.03 with C = 1e5 on the raw output, and of 21.2 with C = 10 on the z-scored
  output.
- The `'noise'` of the Gaussian process is a variance in the unit of the prepared output, e.g. a
  share of its variance with a `'z-score-normalisation'` of the output. A small value (e.g. 1e-6)
  makes the model interpolate the training data, a larger one smooths it.
- The prior of a Gaussian process has the mean 0 and, with a stationary kernel (`gaussian`,
  `laplacian`, `'matérn'`, `pearson`), the variance 1 (Rasmussen and Williams 2006, eqs. 2.31 and
  5.1). The output should therefore be centred at 0 with a spread of about 1, e.g. by a
  `'z-score-normalisation'`. Otherwise the predictions are pulled towards 0 away from the training
  data. A constant output is no problem: the step only shifts it, and the process predicts the
  constant.
- σ and the other lengths of a kernel are in the unit of the prepared inputs.

Both models take a kernel, e.g. `gaussian { 'σ' := 0.2; }` or
`'matérn' { 'σ' := 0.2; 'ν' := 2.5; }`:

| Kernel | Parameters | k(u, v) |
|---|---|---|
| `linear` | – | uᵀv |
| `polynomial` | `degree` d ≥ 1, `scale` γ > 0, `offset` λ ≥ 0 | (γ uᵀv + λ)^d |
| `gaussian` | `'σ'` > 0 | exp(−‖u − v‖² / (2σ²)) |
| `laplacian` | `'σ'` > 0 | exp(−‖u − v‖ / σ), the `'matérn'` kernel with ν = 1/2 |
| `'matérn'` | `'σ'` > 0, `'ν'` ∈ {0.5, 1.5, 2.5} | Matérn kernel of smoothness ν (Rasmussen and Williams 2006, eq. 4.17) |
| `'hyperbolic-tangent'` | `scale` γ, `offset` λ (in a `gaussian-process`, a negative λ gives a warning) | tanh(γ uᵀv + λ), the sigmoid kernel |
| `pearson` | `'σ'` > 0, `'ω'` > 0 | (1 + 4‖u − v‖² (2^(1/ω) − 1) / σ²)^(−ω) |
| `hellinger` | – (prepared inputs ≥ 0) | Σᵢ √(uᵢ vᵢ) |
| `sum`, `product` | `'kernel-1'`, `'kernel-2'` | k₁ + k₂, k₁ · k₂ |

The scale γ of the polynomial kernel is positive (Hsu, Chang and Lin 2003). The kernel matrix of
the hyperbolic tangent kernel is not positive semi-definite for every γ and λ (Burges 1998), and the
kernel is in general not better than the Gaussian kernel (Lin and Lin 2003). For an SVM, Lin and Lin
(2003) find γ > 0 and λ < 0 the most suitable parameters. A Gaussian process needs a positive
definite kernel, and the kernel is positive definite only if γ ≥ 0 and λ ≥ 0 (Burges 1999, cited by
Lin and Lin 2003), so a negative offset gives a warning there. A positive offset is no guarantee
either. In both models, an offset of the hyperbolic tangent kernel beyond ±1e5 gives a warning,
since the kernel is then about ±1 for prepared inputs and a usual scale, a constant kernel.

`hellinger` (Vedaldi and Zisserman 2012) is meant for non-negative features such as histograms.
For probability vectors (non-negative, sum 1) it equals 1 − H²(u, v), with H the Hellinger
distance. It needs non-negative inputs after the preparation steps. The SVR and the Gaussian
process stop at the start of the training if a prepared training input is negative. In a search, a
candidate whose prepared input is negative stops the run with the input named, so the search space
and the preparation steps must keep the prepared inputs non-negative. A `'z-score-normalisation'`
makes some inputs negative, a `'min-max-normalisation'` to [0, 1] keeps them non-negative.

With `'iterations'` > 0, a Gaussian process fits the hyperparameters of its kernel and the noise
by maximising the log marginal likelihood of the training data (Rasmussen and Williams 2006,
section 5.4.1), with L-BFGS-B and 5 corrections (Byrd et al. 1995). `'tolerance'` is its gradient
tolerance, and `'iterations' := 0` switches the fit off. The configured values are the starting
point, and the model file stores the fitted ones. The fit keeps the values in bounds:

| Kernel | Fitted, with its bounds |
|---|---|
| `gaussian`, `laplacian`, `'matérn'`, `pearson` | `'σ'` in [1e-5, 1e5] |
| `polynomial`, `'hyperbolic-tangent'` | `scale` in [0.01, 100], `offset` in [1e-5, 1e5] |
| `linear`, `hellinger` | nothing |
| `sum`, `product` | the parameters of both kernels |
| every kernel | `'noise'` in [1e-10, 1e5] |

- ν, ω and the degree stay as configured.
- A starting value outside these bounds gives a warning when EvoAl loads the module, and the fit
  moves it into them. Without the fit (`'iterations' := 0`) the values are not bounded and give no
  warning.
- The result depends on the start: the fit can stop early at a point of lower likelihood. The
  example `training.gaussianprocess` starts with the noise 0.1 for this reason.
- If the fit fails, the learner warns and the model keeps the configured kernel and noise. If these
  do not give a model either, only their error stops the training.
- A kernel matrix that is not positive definite, also with the noise on its diagonal, stops the
  training with an error that names the kernel and the noise and advises to raise `'noise'` or to
  choose a positive definite kernel. Loading such a model file names the file.
- Smile 5.0.1 computes the derivatives of the Matérn, Pearson and polynomial kernels wrongly, and
  for the product kernel already its value (the sum instead of the product). EvoAl computes these
  kernels itself, so the fit gets the correct gradients.

An SVR model file has the [format revision](#format-revisions) 2 and holds no standardisation. A
file of the revision 1, which every EvoAl release before 2027.4.0 writes, stops with an error that
asks to train the model again with a `'z-score-normalisation'` of the inputs and the output.

Before EvoAl 2027.4.0, the SVR standardised its inputs and its output itself, and the attribute
`'normalize'` of `gaussian-process` standardised its output. Both divided by n − 1.

- `'normalize'` is removed, and an MLL file that sets it no longer loads ("Could not resolve
  reference"). Remove it and add a `'z-score-normalisation'` of the output to the preparation
  steps.
- To keep the meaning of the settings of an SVR, add a `'z-score-normalisation'` of the inputs and
  the output. The step divides by n, so for few rows the same SVR needs ε, C and σ larger by
  √(n / (n − 1)), 4.9 % for 11 rows and 0.5 % for 100.
- Any real `scale` of the polynomial kernel was accepted. The fit of a Gaussian process with a
  Matérn, Pearson, polynomial or product kernel used the wrong derivatives of Smile.
- The kernel `'thin-plate-spline'` existed. It is removed because its k(u, u) is not defined and
  its matrices are never positive semi-definite, so an MLL file with it no longer loads.
- A `'soft-margin'` of 0 was accepted and gave a constant model. `hellinger` turned into a linear
  kernel in a Gaussian process, an SVR with a constant feature predicted NaN, a `knn` model
  predicted only its first output, and `identity` predicted 0.0.

Literature: Smola and Schölkopf 2004 (https://doi.org/10.1023/B:STCO.0000035301.49549.88),
Rasmussen and Williams 2006 (https://doi.org/10.7551/mitpress/3206.001.0001), Byrd et al. 1995
(https://doi.org/10.1137/0916069), Hsu, Chang and Lin 2003
(https://www.csie.ntu.edu.tw/~cjlin/papers/guide/guide.pdf), Burges 1998
(https://doi.org/10.1023/A:1009715923555), Lin and Lin 2003
(https://www.csie.ntu.edu.tw/~cjlin/papers/tanh.pdf), Vedaldi and Zisserman 2012
(https://doi.org/10.1109/TPAMI.2011.153).

### Linear and Polynomial Regression

`linear-regression` fits the line ŷ = β₀ + β₁·x, and `polynomial-regression` the polynomial
ŷ = β₀ + β₁·x + β₂·x² + … + β_d·x^d of the `degree` d with all powers up to d. Both use ordinary
least squares: the coefficients minimise the sum of the squared errors on the training rows.

```text
specify model 'polynomial-regression' {
  degree := 2;
}
```

- Both models predict exactly one output from exactly one input. The editor, `evoal-lang` and every
  run report a learning task, a part of a [multi-model](#several-outputs-the-multi-model) or a
  written-out `'model-learner'` step with more, with the features of the model as
  [above](#regressions-and-their-outputs). Each `'model-learner'` step with its own `'model'`
  counts its own features, so two such steps with one input and one output each are fine. For several outputs, use a
  multi-model with a part per output.
- `degree` is an integer of at least 1, without an upper limit. 1 gives a line and 2 a parabola. A
  large degree follows the noise of the data and can oscillate between the points.
- The line needs at least two different values of the input, the polynomial at least d + 1.
  With fewer, the training stops with an error. This also holds for every part of a
  [resampling](#resampling) scheme.
- An input or an output of a training row without a value, or with one that is not a finite
  number, is an error, and so is a coefficient that is not a finite number. The errors name the
  model and the feature. `'training-data-loader'` leaves out an incomplete row of a data file with
  a warning.
- The model file stores `slope` (β₁) and `intercept` (β₀) of the line, and `degree` and
  `coefficients` (β₀, …, β_d) of the polynomial.

The models use the input as the [preparation steps](#preparation-steps) give it, without a
standardisation of their own, so the coefficients in the model file belong to the prepared input.
The predictions of a polynomial can lose digits without a message, for two reasons:

- **An input far from 0** compared with its range: its powers are almost linearly dependent. Bradley
  and Srivastava 1979 calculate the correlation of x and x² and say that higher powers behave
  alike. Add `'z-score-normalisation'` to `specify preparation steps [...]`. The model stays the
  same polynomial, only the rounding changes.
- **A high degree**: the powers become ill-conditioned with the degree (Seber and Lee 2003, pp.
  165-166, Brubeck, Nakatsukasa and Trefethen 2021). In our measurements the z-score is enough up to
  about degree 10. Above it, check the model on test data. Scaling the input to [-1, 1] (Seber and
  Lee 2003, p. 166) was more accurate than the z-score for skewed inputs, but does not remove the
  limit. It is `'min-max-normalisation'` with `'new-minimum' := -1.0`, because the default range is
  [0, 1], which is worse.

The table shows the largest error of the prediction at 1001 equidistant points. The models learned
the Chebyshev polynomial of the degree, scaled to the range of the inputs, so its values are in
[-1, 1], from 100 equidistant inputs without noise:

| Inputs       | Degree | Without a step   | With the z-score |
| ------------ | ------ | ---------------- | ---------------- |
| [-5, 5]      | 8      | 3e-13            | 5e-13            |
| [100, 110]   | 3      | 2e-10            | 2e-15            |
| [1000, 1010] | 5      | 0.1              | 2e-14            |
| [100, 110]   | 8      | 0.1              | 5e-14            |
| [100, 110]   | 20     | 2                | 1e-8             |
| [100, 110]   | 30     | 4                | 4e-5             |

Scaling to [-1, 1] gives similar errors for equidistant, uniform and normal inputs. For 1000 inputs
with an exponential or a log-normal distribution and the degree 15, its error was more than 1000
times smaller than with the z-score, in each of four random samples.

The training stops with an error that recommends the z-score if the calculation finds the powers
linearly dependent. This needs an exact dependence, which is rare. Without the error, predictions
can still be wrong in all digits.

The example `training.simple` of the plugin surrogate.simple trains a line and a polynomial of
degree 2 on the same curved data and compares their R². The example `surrogate.simple` searches
the maximum of this polynomial.

Before EvoAl 2027.4.0, the model `simple-quadratic-regression` fitted ŷ = a·x² + b, a parabola
with its vertex at x = 0. It is removed, and an MLL file with it no longer loads.
`'polynomial-regression' { degree := 2; }` learns every parabola, including those of the old
model. A model file of the old type has to be trained again. The one input and the one output
were only checked when the training started.

Literature: Draper and Smith 1998 (https://doi.org/10.1002/9781118625590), Seber and Lee 2003
(https://doi.org/10.1002/9780471722199), Bradley and Srivastava 1979
(https://doi.org/10.1080/00031305.1979.10482644), Brubeck, Nakatsukasa and Trefethen 2021
(https://doi.org/10.1137/19M130100X).

### k-Nearest-Neighbour Regression

`knn` predicts every output as the mean of the outputs of the k training rows nearest to the
input, all outputs from the same neighbours. The distance is the Euclidean distance on the
prepared inputs, without a scaling of its own, so inputs of different ranges should be scaled by
a preparation step such as `'z-score-normalisation'`. A training row with a missing value in any
input or output is left out for all outputs. A training without a complete row is an error, and
so is a value that is NaN or infinite after the preparation steps, in a training row or in the
input of a prediction, as for [every model type](#the-stored-prediction-pipeline). The model file
stores the training rows once (see below).

```text
specify model 'knn' {
  'k'            := 3;
  'tie-breaking' := 'stone' {};
}
```

`'tie-breaking'` is required and decides how the rows at the distance of the k-th nearest row
count. Without ties, every rule gives the mean of the k nearest rows:

| Rule | Rows that count | Source |
|---|---|---|
| `'stone' {}` | the rows nearer than the k-th distance get the weight 1/k each, and the rows at the k-th distance share the remaining weight equally | Stone 1977, formula (3) of Devroye et al. 1994 |
| `'all-tied' {}` | every row within the k-th distance, in an unweighted mean | not from the regression literature. R's `class::knn` includes every candidate tied for the k-th nearest vector in its classification vote |
| `'by-indices' {}` | the rows at the k-th distance that come first in the training data fill the remaining places | Devroye 1981, Devroye et al. 1994, who call the rule unstable |
| `'randomisation' {}` | every training row i has a uniform number Zᵢ and the query a number z, and the rows at the k-th distance with the smaller \|Zᵢ − z\| fill the remaining places | Devroye et al. 1994 |

- Two squared distances a and b count as tied if |a − b| ≤ 10⁻¹² · max(a, b), so rows whose
  distances differ only by rounding, e.g. on a decimal grid, are tied.
- `'stone'` and `'all-tied'` do not depend on the order of the training rows. With
  `'by-indices'`, the prediction after a shuffled [resampling](#resampling) depends on the
  random order of the rows.
- `'randomisation'` draws the numbers once at training from a random stream of the run's seed
  (`--seed` or `EVOAL_SEED`) and stores them in the model file. Devroye et al. draw a new z for every query.
  EvoAl keeps one z, so the model is deterministic and a loaded model predicts like the trained
  one.

The state of a kNN model file holds `k`, `tie-breaking`, for `'randomisation'` also
`tie-breaking-query` and `tie-breaking-rows`, and the training rows as two matrices:

| Entry | Content |
|---|---|
| `training-inputs` | the inputs of the training rows, one row per complete training row and one column per input |
| `training-outputs` | the outputs of the training rows, one row per complete training row and one column per output |

- The rows follow the order of the training, the columns the order of the input and the output
  features of the model (`inputFeatures` and `outputFeatures` of the file). A run keeps this
  order, but a hand-edited order of these lists would swap the columns without a message.
- The values are those after the preparation steps. The prediction pipeline of the file applies
  the same steps to an input.
- A kNN model file has the [format revision](#format-revisions) 2. A file of the revision 1,
  which every EvoAl release before 2027.4.0 writes, stores the training rows in another form and
  stops with an error that asks to train the model again.
- A model file without `tie-breaking` is an error that names the file and the entry, like one
  without `k`.

The example `training.knn` of the plugin surrogate.knn uses `'by-indices'`, the example
`training.resampling` uses `'stone'`.

Literature: Cover 1968 (https://doi.org/10.1109/TIT.1968.1054098), Hastie, Tibshirani and
Friedman 2009 (https://doi.org/10.1007/978-0-387-84858-7), Stone 1977
(https://doi.org/10.1214/aos/1176343886), Devroye 1981 (https://doi.org/10.1214/aos/1176345647),
Devroye et al. 1994 (https://doi.org/10.1214/aos/1176325633), Ripley, R package class
(https://doi.org/10.32614/CRAN.package.class).

### Gradient Boosting with a Prediction Interval

`gradient-boosting` fits three gradient boosting models (Friedman 2001, 2002) of regression trees
with the same attributes: one for the prediction and two quantile regressions (Koenker and
Bassett 1978) for the lower and the upper bound of a prediction interval. The interval holds a
new observation with the probability `coverage`; its width follows the noise of the data. The
model has a single output and is stored as `.onnx` only. The example
`training.gradient-boosting` of the plugin surrogate.smile trains one on data whose noise grows
with the input.

```text
specify model 'gradient-boosting' {
  'point-prediction'  := 'point-prediction.median';
  'number-trees'      := 100;
  shrinkage           := 0.1;
  'max-depth'         := 4;
  'max-nodes'         := 8;
  'node-size'         := 10;
  'sampling-fraction' := 0.7;
  'row-sampling'      := 'row-sampling.shared';
  coverage            := 0.9;
}
```

| Attribute | Meaning |
|---|---|
| `'point-prediction'` | `mean`: the prediction model minimises the squared error; `median`: it fits the 0.5 quantile (robust against outliers, and it lies in the interval) |
| `'number-trees'` | the number of trees of each of the three models, ≥ 1 |
| `shrinkage` | the weight of each tree (learning rate), in (0, 1] |
| `'max-depth'`, `'max-nodes'` | the maximum depth (≥ 2) and number of leaves (≥ 2) of a tree |
| `'node-size'` | the minimum number of training rows in a leaf, ≥ 1; the bounds are quantiles of the rows of a leaf, so a leaf needs enough of them |
| `'sampling-fraction'` | the share of the training rows each tree is fitted on, drawn without replacement, in (0, 1] |
| `'row-sampling'` | with `'sampling-fraction'` < 1: `shared`, tree *t* of the three models sees the same rows; `independent`, every model draws its own rows |
| `coverage` | the probability that a new observation lies in the interval, in (0, 1); the bounds are the (1 − `coverage`) / 2 and (1 + `coverage`) / 2 quantiles |

The three models are fitted separately, so their values can cross at a point; EvoAl sorts them
(rearrangement, Chernozhukov, Fernández-Val and Galichon 2010). With `median` the middle value
is the prediction and the outer ones are the bounds; with `mean` only the bounds are sorted, and
the prediction may lie outside the interval. The rows of the trees are drawn from a random
stream named after the model and the path of its configuration,
`de.evoal.surrogate.smile.ml.gradient-boosting@<path>` (with `independent` rows, one stream per
model), so a run with the same seed trains the same model.

The ONNX file holds the three models as one `TreeEnsemble` graph (ai.onnx.ml opset 5) in double
precision; it predicts the same values as the trained model up to the last digits. The
surrogate adaption step `'prediction-interval'` uses the interval, and the measures `picp` and
`mpiw` assess it.

### Several Outputs: the Multi-Model

The SVR, the Gaussian process, gradient boosting and the simple regressions learn one output
feature (`'single-output-regression'`, see [above](#regressions-and-their-outputs)). A learning task
with several outputs uses a `multi-model`, whose parts are models of their own. Every output
belongs to exactly one part. With one part per output, this is the single-target method of problem
transformation (Borchani et al. 2015, Spyromitros-Xioufis et al. 2016). A part uses the inputs in
`'inputs'`, a subset of the inputs of the learning task. Without `'inputs'`, it uses all inputs of
the multi-model: those of the `'model-learner'` step that learns it, otherwise those of the learning
task. A `multi-model` needs the [preparation steps](#preparation-steps) that its parts need, e.g.
a `'z-score-normalisation'` of `'f:1'` for the Gaussian process below:

```text
specify model 'multi-model' {
  'parts' := [
    'model-part' {
      'inputs'  := [data 'x:0'];
      'outputs' := [data 'f:1'];
      'model'   := 'gaussian-process' { 'kernel' := gaussian { 'σ' := 0.2; }; 'noise' := 0.01; 'tolerance' := 1e-5; 'iterations' := 0; };
    },
    'model-part' {
      'outputs' := [data 'f:2'];
      'model'   := 'gradient-boosting' { ... };
    }
  ];
}
```

- The model predicts every output with its part. The predictive standard deviation and the
  prediction interval of an output come from its part, if the part has them, so the surrogate
  adaption works per output.
- The goodness-of-fit values are stored per output, as for every model. The preparation steps
  of the learning task are shared by all parts.
- The rules and scale requirements of the model of a part apply to the inputs and outputs of its
  part (see [above](#regressions-and-their-outputs)).
- A multi-model is stored as `.pson`. The file holds all parts: a part whose type supports
  `.pson` as its state, otherwise (`gradient-boosting`) as its ONNX model in Base64.
- The example `training.multi-model` of the plugin surrogate.smile learns ZDT1 with a Gaussian
  process and gradient boosting and runs NSGA-II on the model.

## Specifying Goodness-of-Fit Measures

The `specify gof` block lists the measures used to evaluate model quality after training:

```text
specify gof begin
  'rmse'();
  'R²'();
end
```

The block is optional. Without it, no measures are computed, and the model file holds no data of the
calculators for a surrogate adaption (see below).

Available measures depend on which definition files you have imported. The module
`de.evoal.surrogate.ml` provides the following ones. They are computed for every output feature
on the assessed data set (the training data while learning, the test data while
[testing](#testing)) and stored with the model. *y* are the values of the data, *ŷ* the
predictions of the model, *ȳ* is the mean of the assessed values and *ȳₜ* the mean of the rows that
the model learned from.

| Measure                 | Definition                         | Meaning                                                        |
|-------------------------|------------------------------------|----------------------------------------------------------------|
| `'rmse'()`              | √(Σ(y − ŷ)² / n)                   | Root mean squared error, in the unit of the feature           |
| `'rrse'('reference-mean.assessment')` | √(Σ(ŷ − y)² / Σ(y − ȳ)²) | Root relative squared error: 0 is perfect, 1 is as good as predicting the mean of the assessed values. It equals √(1 − R²) |
| `'rrse'('reference-mean.training')` | √(Σ(ŷ − y)² / Σ(y − ȳₜ)²) | Root relative squared error as Witten, Frank and Hall (2011) define it: 1 is as good as predicting the mean of the training rows |
| `'R²'()`                | 1 − Σ(y − ŷ)² / Σ(y − ȳ)²          | Coefficient of determination (Kvålseth 1985, Alexander et al. 2015): 1 is perfect, 0 is as good as predicting the mean, worse models are negative |
| `'picp'()`              | #{L ≤ y ≤ U} / n                   | Prediction interval coverage probability: the share of values in their interval [L, U]; close to the coverage of a well-calibrated model |
| `'mpiw'()`              | Σ(U − L) / n                       | Mean prediction interval width, in the unit of the feature |

`rrse` needs the mean that it compares with, and one `specify gof` can list both calls. The means are
the same on the training data. In a [resampling scheme](#resampling), *ȳₜ* is the mean of the
training rows of each part. Before EvoAl 2027.4.0, `rrse` had no argument. An MLL file with `rrse()`
no longer loads and has to name one of the two means.

`R²` and `rrse('reference-mean.assessment')` are undefined if all values of a feature are equal, and
`rrse('reference-mean.training')` if every value equals its mean *ȳₜ*. They are then not stored
and a warning is logged. `picp` and `mpiw` (Khosravi et al. 2011) need a model that predicts an
interval, e.g. `gradient-boosting`; the bounds are converted by the
[prediction pipeline](#the-stored-prediction-pipeline) like the prediction. For another model
they are undefined, not stored, and a warning is logged. Read together: a high `picp` with a
small `mpiw` is an informative interval, a high `picp` with a large `mpiw` may only be wide.

`specify gof` can also list calculators of the `de.evoal.surrogate.adaption` plugin that describe
the training data for a surrogate adaption. `'kernel-density-estimation'(0.05)` stores a kernel
density estimate with Gaussian kernels of the standard deviation h = 0.05 in the unit of each
feature (Rosenblatt 1956, Parzen 1962) and the training values, whose range the density adaption
uses. `'gaussian-density-estimation'()` stores a normal distribution per feature with the sample
mean and the sample standard deviation, and the minimum and the maximum of the training values
(`density-minimum`, `density-maximum`). A model file of `'gaussian-density-estimation'` written
before EvoAl 2027.4.0 lacks them, so a `gaussian-density` search stops on it and asks to train the
model again. The density estimations need at least two complete training rows.

`'predictive-error'()` stores the data of the approximate prediction interval of De Brabanter et
al. (2011) for least-squares SVR, which the adaption step `'prediction-interval'` uses (see
[Surrogate Adaption](/docs/user/dsl/optimisation-language/#surrogate-adaption)). As Plump et al.
(2021), it uses the soft margin C of the SVR as the regularisation γ of the LS-SVR. C is chosen for
the scale of the prepared output, so the interval fits best for an SVR trained on a standardised
output, e.g. after a `'z-score-normalisation'`.

- It needs a plain `'epsilon-svr'` as model, the model that the last `'model-learner'` before it
  learned. Another model and a `'multi-model'` with an SVR part are an error in the editor and in
  the run.
- A singular kernel matrix stops the training with the kernel named, and so does a denominator of
  the noise variance (De Brabanter et al. 2011, eq. 10) that is not positive.
- The model file stores n × n numbers for n training rows, so it grows with n².
- It no longer writes `prediction-error-calculated`, so an EvoAl before 2027.4.0 fails on a model
  file written now. A model file of an older EvoAl with a stored noise variance that is negative
  or not finite stops `'prediction-interval'` at its start and has to be trained again.

The calculators run only while learning, never on test data. Before EvoAl 2027.4.0,
`'gaussian-density-estimation'` took a bandwidth that it did not use. An MLL file that still passes
one no longer loads.

Literature: Rosenblatt 1956 (https://doi.org/10.1214/aoms/1177728190), Parzen 1962
(https://doi.org/10.1214/aoms/1177704472), De Brabanter et al. 2011
(https://doi.org/10.1109/TNN.2010.2087769), Plump et al. 2021
(https://doi.org/10.1109/CEC45853.2021.9504722), Kvålseth 1985
(https://doi.org/10.1080/00031305.1985.10479448), Alexander et al. 2015
(https://doi.org/10.1021/acs.jcim.5b00206), Witten, Frank and Hall 2011
(https://doi.org/10.1016/B978-0-12-374856-0.00005-5), Khosravi et al. 2011
(https://doi.org/10.1109/TNN.2011.2162110).

### Stored Goodness-of-Fit Values

`'store-model'()` stores one entry per output feature and measure, named by the qualified name
of the measure (for `rrse` with its mean, e.g. `de.evoal.surrogate.ml.rrse(training)`), with the
value of each data set: `training`, after testing `test`, and after [resampling](#resampling) one
entry per scheme with the mean, the standard deviation, the pooled value and the values of its
parts. If the
learning task names a goodness-of-fit file (`serialise to "model.pson" and "gof.json"`), the
values are written to it as JSON as well. The example `surrogate.adaption-training` of the
`de.evoal.surrogate.adaption` plugin trains an SVR on the Forrester function without the
points in (0.69, 0.81) and tests it on that gap (rounded, the trained model differs slightly
between platforms):

```json
{
  "y:0" : {
    "de.evoal.surrogate.ml.rmse" : { "training" : 0.19, "test" : 0.95 },
    "de.evoal.surrogate.ml.R²" : { "training" : 0.998, "test" : -3.39 }
  }
}
```

A value on the training data is in-sample: it shows how well the model reproduces its training
data, not how well it predicts new points. The values on the test data show the latter; in the
gap, the model above is worse than predicting the mean of the test data. Without test data,
[resampling](#resampling) estimates them from the training data.

## Specifying Use Cases

The `use cases` block defines the execution scenarios **learning**, **predicting** and, optionally,
**testing** and **resampling**. Each scenario is a sequence of pipeline steps and function calls.
When EvoAl trains a model, it runs *learning* and then, if present, *testing* and *resampling*; it
stores *predicting* with the model.

EvoAl derives everything the module leaves out from the learning task:

- **Use cases:** a use case that the module does not write out gets the default shown in the
  sections below; *testing* only if the learning task has test data (`testing with [...]`),
  *resampling* only if it states resampling schemes (`assessing with [...]`).
  Most modules can leave out the whole `use cases` block.
- **Reads and writes:** a standard step without `reads` or `writes` gets the features of the
  learning task: the loaders write the input and output features, `'model-learner'` and
  `'assessment-data'` read them, `'model-prediction'` reads the input features and writes the
  output features.
- **Settings:** a left-out attribute of a standard step gets its value from the module:

  | Step                     | Attribute           | Derived from                    |
  | ------------------------ | ------------------- | ------------------------------- |
  | `'training-data-loader'` | `'training-files'`  | `learning from [...]`           |
  | `'test-data-loader'`     | `'testing-files'`   | `testing with [...]`            |
  | `'model-learner'`        | `model`             | `specify model`                 |
  | `'model-learner'`        | `'model-file'`      | the model file of `serialise to` |
  | all three                | `'input-features'`  | `input features`                |
  | all three                | `'output-features'` | `output features`               |

`'execute'` takes an array of steps, as in the defaults below, or one pipeline, e.g.
`'execute'('validation');`. Unlike in the Generator Language, the name of the pipeline cannot be a
string. Apart from pipelines, steps can only be written as arguments of calls. The training does not
run `write`, so both of its forms are an error in an MLL file.

A value that the module states is kept. It may be a subset of the features of the learning task,
e.g. a prediction step that reads only some inputs. A feature outside the learning task (or an
output feature in `'input-features'`) is an error. EvoAl logs the effective use cases, including the
derived parts, in MLL syntax.

The goodness of fit on the training data and the estimates for the
[surrogate adaption](/docs/user/dsl/optimisation-language/#surrogate-adaption) use the training rows that
`'assessment-data' { 'data-set' := "training"; }` records after the validation pipeline, i.e.
the rows the model learned from. The example `surrogate.adaption-validation` of the plugin
surrogate.adaption cuts a gap with two outliers out of the training data and shows the goodness of
fit and the density of the inputs on the rows that are left.

### Rules for Written-Out Use Cases

The derived use cases follow these rules. The editor, `evoal-lang check` (see
[Checking files without a run](/docs/user/running-evoal/#checking-files-without-a-run)) and every run
report a use case that breaks one, since its model or its goodness of fit would be wrong:

- Learning and predicting run the same preparation steps in the same order, and so do the learning
  steps of `'resample'`. Write the steps in `specify preparation steps` and run
  `pipeline 'preparation'` in each use case. A copy of a step is an error, also with the same
  attributes, because the fitted parameters belong to the step.
- No preparation step runs before `'assessment-data'` in the same `'execute'` or in the assessment
  steps of `'resample'`. The prediction prepares the assessed rows itself, so they would be prepared
  twice.
- A use case that calls `'gof-calculator'()` records the rows to assess with `'assessment-data'`:
  learning as the data set `"training"`, testing as another one, e.g. `"test"`.
- `'resample'` is only called in `specify resampling`, with each scheme at most once and not in a
  loop.

## Learning

The `specify learning` block defines the steps EvoAl executes when training the model. The
default loads the training data, runs the validation pipeline, records the rows that pass it,
runs the preparation pipeline, trains the model, evaluates the goodness of fit on the recorded
rows, and stores the result:

```text
specify learning
begin
  'execute'([
    step {
      component 'training-data-loader' {}
    },
    pipeline 'validation',
    step {
      component 'assessment-data' { 'data-set' := "training"; }
    },
    pipeline 'preparation',
    step {
      component 'model-learner' {}
    }
  ]);

  'gof-calculator'();
  'store-model'();
end;
```

The key components in the learning scenario are:

| Component               | Description                                              |
| ----------------------- | -------------------------------------------------------- |
| `training-data-loader`  | Loads the training data (`'training-files'`, by default the files of `learning from`) |
| `assessment-data`       | Records the rows after `validation` as the data set `training`; it keeps copies, so `preparation` does not change them |
| `model-learner`         | Trains the model on the loaded data                      |

The key function calls after `execute` are:

| Call               | Description                                              |
| ------------------ | -------------------------------------------------------- |
| `gof-calculator()` | Evaluates the goodness-of-fit measures defined in `specify gof` on the recorded training rows |
| `store-model()`    | Saves the trained model to the file specified in the learning task |

A training run records its provenance and the literature of its methods and measures in
`provenance/<name of the MLL file>/` in the execution folder. The model file lists the DL types of
the training as `definitions`, so a search that uses the model cites them as well (see
[Provenance of a Run](/docs/user/provenance-of-a-run/)).

## Predicting

The `specify predicting` block defines the steps EvoAl executes when using the trained model to
make predictions. EvoAl stores them with the model as the
[stored prediction pipeline](#the-stored-prediction-pipeline), with the fitted parameters of
the preparation and the derived inverses after the prediction. The default runs the preparation
pipeline and then applies the model:

```text
specify predicting
begin
  pipeline 'preparation'
  step {
    component 'model-prediction' {}
  }
end;
```

The `model-prediction` component applies the trained model to the input dimensions and writes
the predicted values to the output dimensions.

The model runs the steps of predicting once per prediction, so a `writer` cannot be one of them,
neither directly nor in `pipeline 'preparation'`: it would close its file after the first
prediction. The editor, `evoal-lang check` and every run report such a `writer`.

## Testing

The `specify testing` block assesses the trained model on the test data of the learning task
(`testing with [...]`). It runs after *learning*. If the learning task has test data and the
module does not write the block out, EvoAl uses this default:

```text
specify testing
begin
  'execute'([
    step {
      component 'test-data-loader' {}
    },
    pipeline 'validation',
    step {
      component 'assessment-data' { 'data-set' := "test"; }
    }
  ]);

  'gof-calculator'();
  'store-model'();
end;
```

| Component / call      | Description                                              |
| --------------------- | -------------------------------------------------------- |
| `test-data-loader`    | Loads the test data (`'testing-files'`, by default the files of `testing with`) |
| `assessment-data`     | Collects the data as the data set named `'data-set'`, which the next `gof-calculator()` assesses |
| `gof-calculator()`    | Runs the goodness-of-fit measures of `specify gof` on the collected data |
| `store-model()`       | Stores the model again, now with the values of both data sets |

The measures predict the outputs from the inputs of every test point and compare them with its
outputs. A `'test-data-loader'` without `'testing-files'` in a module without `testing with`
is an error.

## Resampling

The goodness of fit on the training data overstates the quality of a model: a nearest neighbour
reproduces its training data exactly. A test set costs data. A resampling scheme estimates the
prediction error from the training data alone: it splits the data that `'training-data-loader'`
loaded into parts, learns on the training rows of each part and assesses the rows it held out.
The schemes are stated in the learning task (`assessing with [...]`, DL module
`de.evoal.surrogate.pipeline`):

| Scheme | Parts |
|--------|-------|
| `'k-fold-cross-validation' { 'k' := 10; }` | the shuffled rows in `'k'` folds whose sizes differ by at most one. Each fold is held out once (Geisser 1975, Arlot and Celisse 2010) |
| `'leave-one-out-cross-validation' {}` | each row is held out once (Stone 1974, Arlot and Celisse 2010). R² and `rrse('reference-mean.assessment')` have only a pooled value |
| `'bootstrap' { 'repetitions' := 100; }` | each repetition draws as many rows as there are with replacement (Efron 1979) and holds out the rows not drawn (out of bag, Efron 1983). A repetition without such rows is skipped |
| `'block-cross-validation' { blocks := ...; }` | each block of rows is held out once (Roberts et al. 2017). With blocks of the input space, the model predicts a region it never saw, so the estimate is the extrapolation error. With `'given-blocks'`, it is the error on the rows of a new block |

The blocks of a block cross-validation are required:

| Blocks | Meaning |
|--------|---------|
| `'k-means-blocks' { 'k' := 5; }` | clusters of the inputs (min-max normalised on the training data) by k-means (Lloyd 1982) with k-means++ seeding (Arthur and Vassilvitskii 2007). Each non-empty cluster is a block |
| `'grid-blocks' { intervals := 4; }` | the range of every input cut into equal intervals; each non-empty cell is a block (a warning is logged if there are more blocks than half the rows) |
| `'given-blocks' { feature := data 'site'; }` | rows with the same value of a feature form a block; the feature is read from the training files and must not be an input or output feature, an enum or structured data |

Each scheme may be stated once, since its name is the name of its data set.

A scheme and its blocks can be [constants](/docs/user/dsl/common-file-syntax/#constants). They give the
same parts and the same values as a scheme that is written in place:

```text
module training {
  const instance 'block-definition' batches := 'given-blocks' { feature := data 'batch'; };

  specify learning-task {
    // ...
    assessing with [ 'block-cross-validation' { blocks := batches; } ]
    // ...
  }
  // ...
}
```

For each scheme, EvoAl derives the *resampling* use case unless the module writes it out:

```text
specify resampling
begin
  'resample'('k-fold-cross-validation' { 'k' := 10; },
             [pipeline 'validation', pipeline 'preparation', step { component 'model-learner' {} }],
             [pipeline 'validation']);
  'store-model'();
end;
```

A module that writes the use case out needs no `assessing with`, since the calls of `'resample'` name
the schemes. The example `training.given-blocks` of the plugin surrogate.knn holds out each batch of
its training data with `'given-blocks'`, once with `assessing with` and once with a written-out use
case, and both give the same values.

`'resample'(scheme, learning, assessment)` runs every part in an interpreter state of its own:
the `learning` steps on the training rows (so the preparation is fitted on these rows), the
`assessment` steps on the held-out rows, and the measures of `specify gof` on the rows that leave
them, through the part model's prediction pipeline. After the last part, the measures assess the
held-out rows of all parts together, each with the prediction of its part's model (pooled). The
final model, its prediction pipeline and its values on the training and test data are the same
as without resampling; `'store-model'()` stores them again with the new values. The data set of
a scheme holds, per output feature and measure, the mean, the standard deviation (divided by
*m* − 1 for *m* parts), the pooled value and the values of the parts:

```json
"de.evoal.surrogate.ml.R²" : {
  "training" : 1.0,
  "k-fold-cross-validation" : { "mean" : 0.94, "standard-deviation" : 0.05, "pooled" : 0.96, "values" : [ ... ] },
  "leave-one-out-cross-validation" : { "pooled" : 0.96, "values" : [ ] }
}
```

A measure that is undefined on a part (`R²` and `rrse('reference-mean.assessment')` on a single
held-out row, e.g. with leave-one-out) adds no value, and the log says on how many parts. Mean and
standard deviation are left out if no part has a value. The pooled value is left out if the measure
is undefined on all held-out rows.

Which value to read: with k-fold, leave-one-out and block cross-validation every row is held
out once, so the pooled value is the measure on the cross-validated predictions. It is the
better estimate when the parts are small or homogeneous: R² and `rrse('reference-mean.assessment')`
of a part compare with the mean of the part's rows, so a block of similar rows gets a strongly
negative R² even for a reasonable model. `rrse('reference-mean.training')` of a part is very large if
its held-out rows are close to the mean of its training rows. The mean of R² over the folds is biased
downwards and varies strongly for few rows (Hawinkel et al. 2024), and the mean of the parts' RMSEs is
not the RMSE of all predictions. Forman and Scholz (2010) recommend the pooled value for the
F-measure. For leave-one-out, the pooled RMSE is √(PRESS / n) with the prediction sum of squares PRESS
(Allen 1974) of the n rows, and the pooled R² is also called Q².
The standard deviation of the parts shows how much the estimate varies between parts. For the
bootstrap, a row counts in the pooled value as often as it was out of bag. The splits, the bootstrap draws
and the k-means seeding use random streams of the run's seed (`--seed` or `EVOAL_SEED`), so the same seed
gives the same values. The example `training.resampling` of the plugin surrogate.knn compares
the values of a nearest neighbour on its training data with those of all four schemes.

Literature: Geisser 1975 (https://doi.org/10.1080/01621459.1975.10479865), Stone 1974
(https://doi.org/10.1111/j.2517-6161.1974.tb00994.x), Arlot and Celisse 2010
(https://doi.org/10.1214/09-SS054), Efron 1979 (https://doi.org/10.1214/aos/1176344552), Efron 1983
(https://doi.org/10.1080/01621459.1983.10477973), Roberts et al. 2017
(https://doi.org/10.1111/ecog.02881), Lloyd 1982 (https://doi.org/10.1109/TIT.1982.1056489), Arthur
and Vassilvitskii 2007 (in the proceedings of SODA 2007, ISBN 978-0-89871-624-5), Allen 1974
(https://doi.org/10.1080/00401706.1974.10489157), Forman and Scholz 2010
(https://doi.org/10.1145/1882471.1882479), Hawinkel et al. 2024
(https://doi.org/10.1080/00031305.2023.2216252).

## A Complete Example

The following example trains a Gaussian process on the Forrester function from nine points
with a gap around the function's minimum after a `'z-score-normalisation'` of its output, tests it
on the gap, evaluates it using RMSE and R², and stores the model and the goodness of fit (example
`training.gaussianprocess` of the plugin surrogate.smile, whose generator writes the CSV files). It
leaves out the `use cases`, so EvoAl uses the default learning, predicting and testing use cases:

```text
import "definitions" from 'de.evoal.pipeline.base';
import "definitions" from 'de.evoal.surrogate.ml';
import "definitions" from 'de.evoal.surrogate.pipeline';
import "definitions" from 'de.evoal.surrogate.smile.ml';

import "data" from 'surrogate';

module 'training' {
  specify learning-task {
    input features  'x:0'
    output features 'y:0'

    learning from [ "output/left.csv", "output/right.csv" ]
    testing with  [ "output/test.csv" ]

    serialise to "output/gaussian-process.pson" and "output/gof.json"
  }

  // y:0 with mean 0 and standard deviation 1 for the prior of the Gaussian process (mean 0,
  // variance 1). The model file undoes the step after the prediction
  specify preparation steps [
    step {
      component 'z-score-normalisation' {
        'features' := [data 'y:0'];
      }
    }
  ]

  // σ and the noise (in the unit of the prepared y:0) are starting values, which the fit with
  // 'iterations' > 0 changes
  specify model 'gaussian-process' {
    'kernel'     := gaussian { 'σ' := 0.2; };
    'noise'      := 0.1;
    'tolerance'  := 1e-5;
    'iterations' := 100;
  }

  specify gof begin
    'rmse'();
    'R²'();
  end
}
```
