---
title: "Glossary"
permalink: /docs/user/glossary/
---

There are many terms that are used differently in different domains. In the following, we will give a
glossary of the most important terms.

##### Alterer
The former name of the variation operators of an [evolutionary algorithm](#evolutionary-algorithm) (`alterers` in older configurations). The evolutionary algorithm configures them as `recombination`, which combines two parents into two children, and `mutation`, which changes a single child.

##### Arff
ARFF (Attribute-Relation File Format) is the file format used by [WEKA](https://ml.cms.waikato.ac.nz/weka/). EvoAl can read and write ARFF files to exchange data with WEKA. See the [ARFF documentation](/docs/user/arff/) for details.

##### Black-Box Optimisation
Black-box optimisation (BBO) optimises an [objective function](#objective-function) whose inner structure, such as its formula or its derivatives, is unknown. The [optimisation algorithm](#optimisation-algorithm) only sees the values that the function returns for the inputs it tries, e.g. the results of an experiment, and compares these values instead of following gradients. In EvoAl, black-box problems are expressed using `map with 'unknown-function' {}` in the [Optimisation Language](/docs/user/dsl/optimisation-language/), and a [surrogate function](#surrogate-function) is typically used to approximate the objective function.

##### Candidate
A candidate is a single element of the [search space](#search-space) that is evaluated by an [optimisation algorithm](#optimisation-algorithm). It assigns a value to every decision variable and is a possible solution, not necessarily the best one. In [evolutionary algorithms](#evolutionary-algorithm), candidates form a population. In [local search](#local-search), the algorithm moves from one candidate to a neighbouring one.

##### Candidate Check
A candidate check tests the [candidates](#candidate) of an [optimisation algorithm](#optimisation-algorithm) and reacts to a candidate that fails it: it logs a warning, replaces the candidate, draws it again or repairs it. Examples are the age of a candidate, its [constraints](#constraint), the size of a [model](#model) or a candidate that already exists. See the [Optimisation Language](/docs/user/dsl/optimisation-language/#candidate-checks).

##### Constraint
A constraint is a condition on the data of a problem, e.g. an upper bound of a variable or a relation between variables. Constraints are declared in [DDL](#data-description-language-ddl) files. An [optimisation algorithm](#optimisation-algorithm) measures how much a [candidate](#candidate) violates them and handles the violation, e.g. with a penalty, the feasibility rules or a repair. See [Constraints](/docs/user/dsl/optimisation-language/#constraints).

##### CSV
CSV (Comma-Separated Values) is a plain text file format that stores tabular data with one record per line and values separated by commas. EvoAl can read and write CSV files as an alternative to [ARFF](#arff) and JSON files. Like ARFF files, CSV files can be used directly wherever a JSON file would normally be expected, provided that a corresponding [DDL](#data-description-language-ddl) file describing the data structure is available. The first line names the features, one column each. Numbers are plain decimals with an optional exponent (`1e-05`), real columns also accept `NaN`, `Infinity` and `-Infinity`, and integer columns accept whole numbers written as `3.0` or `3E2`. Booleans are `true` or `false` in any case. Units or suffixes such as `601µ` are errors. Empty lines are skipped. A file that cannot be read stops the run with the file named, and a bad row or cell with the file, the line and the column. EvoAl reads and writes CSV files in UTF-8.

##### Data Description Language (DDL)
The Data Description Language is the EvoAl DSL used to describe the structure of data. It defines the dimensions of your data, their [scale types](#scale-type), their [representation types](#representation-type), and optionally their constraints. DDL files use the `.ddl` file ending. See the [DDL documentation](/docs/user/dsl/data-definition-language/) for details.

##### Definition Language (DL)
The Definition Language is the EvoAl DSL that declares the vocabulary of the other languages: the types of algorithms, functions, operators and their parameters, together with their checks. EvoAl and its plugins ship their DL files, and you write your own only to extend EvoAl. DL files use the `.dl` file ending. See the [DL documentation](/docs/user/dsl/definition-language/) for details.

##### Domain-Specific Language (DSL)
A domain-specific language is a small, focused programming language designed for a particular task. EvoAl uses several DSLs, each covering a specific aspect of the optimisation workflow: the [Data Description Language](#data-description-language-ddl), the [Generator Language](#generator-language-generator), the [Machine Learning Language](#machine-learning-language-mll), and the [Optimisation Language](#optimisation-language-ol).

##### Evaluation Strategy
The evaluation strategy of an [optimisation algorithm](#optimisation-algorithm) decides how often the [objective function](#objective-function) is called for a [candidate](#candidate): once, several times with the mean or the median as the result (resampling), or again in every iteration (re-evaluation). Several evaluations reduce the effect of noise. See [Evaluation Strategies](/docs/user/dsl/optimisation-language/#evaluation-strategies).

##### Evolutionary Algorithm
An evolutionary algorithm (EA) is an [optimisation algorithm](#optimisation-algorithm) inspired by biological evolution. It maintains a population of [candidates](#candidate) and improves it over generations using selection, crossover, and mutation. EvoAl configures evolutionary algorithms using the [Optimisation Language](/docs/user/dsl/optimisation-language/).

##### Feasible Set
The feasible set is the part of the [search space](#search-space) whose [candidates](#candidate) satisfy all [constraints](#constraint). An optimisation under constraints searches for the best candidate of the feasible set.

##### Fitness
The fitness is the value by which an [optimisation algorithm](#optimisation-algorithm) compares [candidates](#candidate). EvoAl computes it from the objectives of a candidate in the fitness pipeline, e.g. by selecting or weighting objectives, by the distance to a target, or by a penalty for violated [constraints](#constraint). See [Fitness and Comparators](/docs/user/dsl/optimisation-language/#fitness-and-comparators).

##### Generator Language (Generator)
The Generator Language is the EvoAl DSL used to describe how data is created. It defines pipelines of steps that generate, transform, and store data. Generator files use the `.generator` file ending. See the [GL documentation](/docs/user/dsl/generator-language/) for details.

##### Genetic Programming
Genetic programming (GP) searches expressions, e.g. a formula that fits a table of values. An expression is a [model](#model) whose inner nodes are functions and whose leaves are variables and constants (Koza 1992, ISBN 0-262-11170-5). See [Genetic Programming](/docs/user/optimisers/genetic-programming/).

##### Genotype
The genotype defines how a [candidate](#candidate) is represented internally in an [evolutionary algorithm](#evolutionary-algorithm). It maps every search variable to exactly one chromosome. A chromosome holds the genes of its variables as real values, integers, bits or [models](#model).

##### Goodness-of-Fit (GoF)
Goodness-of-fit measures evaluate how well a trained [surrogate model](#surrogate-function) fits the training data and, with `testing with [...]`, how well it predicts held-out test data. Examples include R² and RMSE. GoF measures are configured in the [Machine Learning Language](/docs/user/dsl/machine-learning-language/) using the `specify gof` block.

##### Local Search
Local search is an [optimisation algorithm](#optimisation-algorithm) that starts from one [candidate](#candidate) and iteratively moves to neighbouring solutions. EvoAl supports hill climbing, threshold accepting and simulated annealing as accepting strategies within its local search implementation.

##### Machine Learning Language (MLL)
The Machine Learning Language is the EvoAl DSL used to configure the training of [surrogate models](#surrogate-function). It specifies the input and output features, the model type, goodness-of-fit measures, and the learning and prediction pipelines. MLL files use the `.mll` file ending. See the [MLL documentation](/docs/user/dsl/machine-learning-language/) for details.

##### Memory Model
The memory model is the complete record of a run: every [candidate](#candidate) with its values, objectives and [fitness](#fitness), its origin (its parents and the operator that created it), the ranks and the metrics of every iteration, and the times of the run: when it started, when every iteration finished and when it finished. The statistics writer `memory-model` writes it as JSON files, and the pipeline step `memory-model-reader` reads the candidates again. See [Documentation](/docs/user/dsl/optimisation-language/#documentation) and [Reading the Candidates of a Finished Run](/docs/user/dsl/generator-language/#reading-the-candidates-of-a-finished-run).

##### Model
A model is a value of structured data (`data 'x' of instance T`): a tree of objects whose classes come from DL types or from an Ecore metamodel. An [optimisation algorithm](#optimisation-algorithm) can search models, e.g. policies or [expressions](#genetic-programming). See [Structured Data](/docs/user/dsl/data-definition-language/#structured-data).

##### Module
A module is the top-level organisational unit in an EvoAl DSL file. Each file defines exactly one module, identified by a unique name. Modules allow EvoAl to distinguish between identically named elements in different files. See the [DSL Fundamentals](/docs/user/dsl/common-file-syntax/#fundamentals) documentation for details.

##### Multi-Objective Optimisation
Multi-objective optimisation optimises several [objective functions](#objective-function) at once, e.g., the taste of a coffee for two people, or the cost and the quality of a product. If the objectives conflict, no single [candidate](#candidate) is best in all of them. The result is the set of best compromises, the [Pareto front](#pareto-front). See [NSGA-II](/docs/user/dsl/optimisation-language/#nsga-ii).

##### Noise
Noise is random variation in the values of the [objective function](#objective-function): evaluating the same [candidate](#candidate) twice gives different results, e.g., because of measurement errors or uncontrolled conditions of an experiment. Noise can make a worse candidate look better. [Evaluation strategies](#evaluation-strategy) reduce its effect by evaluating candidates several times.

##### Objective Function
An objective function maps an element of the [search space](#search-space) to the [optimisation space](#objective-space). In EvoAl, the objective function is configured using the `map with` clause in the [Optimisation Language](/docs/user/dsl/optimisation-language/). It states what "better" means for a problem, e.g. a lower cost or a better taste. When the objective function is unknown, a [surrogate function](#surrogate-function) is used instead.

##### Objective Space
The objective space, also called the optimisation space, is the set of possible output values produced by the [objective function](#objective-function). In EvoAl, the objective space is defined by the output features of a problem specification and described using the [Data Description Language](#data-description-language-ddl).

##### Optimisation
Optimisation is the search for the values of the decision variables (the [search space](#search-space)) that minimise or maximise an [objective function](#objective-function), possibly under [constraints](#constraint). An [optimisation algorithm](#optimisation-algorithm) performs the search. With several objectives, it is [multi-objective optimisation](#multi-objective-optimisation).

##### Optimisation Algorithm
An optimisation algorithm searches the [search space](#search-space) for a [candidate](#candidate) that minimises or maximises the [objective function](#objective-function). EvoAl supports several optimisation algorithms, including [evolutionary algorithms](#evolutionary-algorithm), [particle swarm optimisation](#particle-swarm-optimisation), and [local search](#local-search), all configured using the [Optimisation Language](#optimisation-language-ol).

##### Optimisation Language (OL)
The Optimisation Language is the EvoAl DSL used to describe an optimisation problem and configure one or more algorithms to solve it. OL files use the `.ol` file ending. See the [OL documentation](/docs/user/dsl/optimisation-language/) for details.

##### Pareto Front
The Pareto front is the result of a [multi-objective optimisation](#multi-objective-optimisation): the [candidates](#candidate) that no other candidate beats in every objective at once (the non-dominated candidates). Along the front, one objective only gets better if another gets worse. Optimising a weighted sum of the objectives finds only some of these candidates (none in the non-convex parts of the front). [NSGA-II](/docs/user/dsl/optimisation-language/#nsga-ii) searches for the whole front.

##### Particle Swarm Optimisation
Particle swarm optimisation (PSO, Kennedy and Eberhart 1995, https://doi.org/10.1109/ICNN.1995.488968) is an [optimisation algorithm](#optimisation-algorithm) inspired by the collective movement of animals such as flocks of birds. It maintains a swarm of [candidates](#candidate) that move through the [search space](#search-space) influenced by their own best known position and their neighbours' best known positions. EvoAl supports several PSO variants: the PSO with an inertia weight or a constriction factor, the fully informed particle swarm (FIPS) and the attractive and repulsive PSO (ARPSO), with a global, ring, wheel or von Neumann topology.

##### Pipeline
A pipeline is a named sequence of processing steps defined in the [Generator Language](#generator-language-generator) or [Machine Learning Language](#machine-learning-language-mll). Each step reads data dimensions, processes them using a component, and writes the results to data dimensions. Steps are executed in order.

##### Problem Data
Problem data are the values that make a problem a concrete instance of its kind (Garey and Johnson 1979, ISBN 0-7167-1045-5), e.g. the graph of a routing problem or the fitness cases of a symbolic regression. In the [Optimisation Language](#optimisation-language-ol), a problem gives them with the optional clause `given`, as one object of a DL type that extends `'problem-data'`. Every [optimisation algorithm](#optimisation-algorithm), function and check of a run can read them, and a plugin may prepare them at the start of every run. See [Problem Data](/docs/user/dsl/optimisation-language/#problem-data).

##### Representation Type
A representation type defines how a data dimension's values are stored. EvoAl supports four representation types: `real` (floating-point numbers), `integer` (whole numbers), `boolean` (true or false), and `string` (text). Data of an [enum](/docs/user/dsl/data-definition-language/#enums) has its literals as values: its representation is `enum`, which is not written before `data`. Representation types are specified in [DDL](#data-description-language-ddl) files.

##### Scale Type
A scale type defines the mathematical properties of a data dimension's values. EvoAl supports four scale types: `nominal` (unordered categories), `ordinal` (ordered categories), `cardinal` (ordered values with meaningful differences), and `quotient` (ordered values with meaningful differences and a true zero). Scale types are specified in [DDL](#data-description-language-ddl) files.

##### Search Space
The search space is the set of all possible values that an [optimisation algorithm](#optimisation-algorithm) can explore. In EvoAl, the search space is defined by the `search for` clause in the [Optimisation Language](/docs/user/dsl/optimisation-language/) and described using the [Data Description Language](#data-description-language-ddl). With [constraints](#constraint), only its [feasible set](#feasible-set) is allowed.

##### Selector
A selector (selection) determines which [candidates](#candidate) are chosen as parents or survivors in an [evolutionary algorithm](#evolutionary-algorithm). EvoAl supports several selections, including elite selection, tournament selection, and roulette wheel selection.

##### Surrogate Function
A surrogate function is a trained machine learning model used to approximate an [objective function](#objective-function) that is unknown or too expensive to evaluate directly. Surrogate models are trained using the [Machine Learning Language](#machine-learning-language-mll) and used in the [Optimisation Language](#optimisation-language-ol) via the `surrogate` optimisation function. It is learned from evaluated samples, so that a search needs fewer of the expensive evaluations of the objective function. See also [black-box optimisation](#black-box-optimisation).
