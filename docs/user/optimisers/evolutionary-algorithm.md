---
title: "Evolutionary Algorithm (EA)"
permalink: /docs/user/optimisers/evolutionary-algorithm/
---

This page describes how the evolutionary algorithm (EA) of EvoAl represents candidates. The
configuration of the algorithm, its operators, selections, and replacements are described in
the section "Evolutionary Algorithm" of the
[Optimisation Language](/docs/user/dsl/optimisation-language/#evolutionary-algorithm).

## Mapping domain data to the EA
The `genotype` of the `evolutionary-algorithm` configuration maps the search variables to the
EA. A genotype consists of chromosomes. Every search variable belongs to exactly one
chromosome, and a chromosome holds the genes of its variables:

```mermaid
classDiagram
  class Genotype ["genotype"]
  class Chromosome ["chromosome"]
  class BitChromosome ["bit-chromosome"]
  class GrayChromosome ["gray-chromosome"]
  class DoubleChromosome ["double-chromosome"]
  class IntegerChromosome ["integer-chromosome"]
  class CategoricalChromosome ["categorical-chromosome"]
  class ModelChromosome ["model-chromosome"]

  Genotype *-- "1..*" Chromosome : chromosomes
  Chromosome : +data[] features
  Chromosome : +recombination[] recombination
  Chromosome : +mutation[] mutation
  BitChromosome --|> Chromosome
  BitChromosome : +integer precision
  GrayChromosome --|> Chromosome
  GrayChromosome : +integer precision
  DoubleChromosome --|> Chromosome
  IntegerChromosome --|> Chromosome
  CategoricalChromosome --|> Chromosome
  ModelChromosome --|> Chromosome
```

The `genotype` is required, and every chromosome lists its operators. Every integer and real
search variable needs a lower and an upper bound. Boolean, enum and structured search variables
need none, but in a model every integer and real attribute needs both boundaries. The editor,
`evoal-lang` and every run report a search variable in no chromosome or in two, and a feature of a
chromosome that is no search variable, when the configuration is loaded. A feature twice in one
chromosome stops the algorithm at its start.

After every operator, the `'boundary-handling'` of the algorithm (`stick`, `bounce` or `wrap`)
brings values outside the bounds back. It is also applied to the genes of both parents before the
first operator, so every operator gets genes within the bounds, also from a given candidate outside
them. A value is never set onto an excluded bound: `stick` sets it to the nearest valid value. A
real gene that is not a number (NaN) stops the run with its variable named.

### `double-chromosome`
A gene is the real value of one variable. Real-valued operators such as `sbx-crossover`,
`blx-alpha-crossover`, or `gaussian-mutation` apply to it.

### `integer-chromosome`
A gene is the integer value of one variable. `creep-mutation` and `random-reset-mutation`
apply to it.

### `categorical-chromosome`
A gene is the literal of one variable of an [enum](/docs/user/dsl/data-definition-language/#enums),
nominal or ordinal. `random-reset-mutation` applies to it, and `creep-mutation` if all its variables
are ordinal.

### `bit-chromosome`
Maps boolean, integer-, and real-valued variables to bits: one bit per boolean and `precision`
bits (default 16) per integer or real variable, in standard binary code. A real value is
represented in fixed-point precision within its bounds, since the IEEE-754 representation is
not useful for this purpose. `bit-flip-mutation` applies to it.

### `gray-chromosome`
Like `bit-chromosome`, but integer and real variables are encoded in
[Gray code](https://en.wikipedia.org/wiki/Gray_code): neighbouring values differ in one bit,
which changes how mutations move through the search space.

### `model-chromosome`
Holds structured search data (`data 'policy' of instance policy` in the DDL): one gene is the
whole model of one variable, a tree of objects whose classes come from DL types or from an Ecore
metamodel (see [Structured Data](/docs/user/dsl/data-definition-language/#structured-data)). The
initial models come from `'random-population'` with a tree `method` (see
[Optimisers](/docs/user/optimisers/#random-initial-population-deevoaloptimisationcore)). Two kinds of
operators change the models:

* The value mutations change the attribute values of the objects: `random-reset-mutation`
  (boolean, integer, real and enum attributes, string attributes marked with `@AttributeName`, see
  [Attribute Names from the Problem Data](/docs/user/optimisers/#attribute-names-from-the-problem-data),
  and references marked with `@OneOf`, see
  [References to Data of the Problem](/docs/user/optimisers/#references-to-data-of-the-problem)),
  `gaussian-mutation` and `polynomial-mutation` (real
  attributes of at least cardinal scale), `creep-mutation` (integer and enum attributes of at least
  ordinal scale) and `bit-flip-mutation` (boolean attributes). An attribute without `@Scale` is
  nominal. The default `'gene-probability'` 1 / n counts the attribute values a mutation
  applies to. Every `integer` and `real` attribute needs both boundaries, its own or those of data
  (`@WithinBoundariesOf`). A unique array of a class of an Ecore metamodel keeps its values distinct
  (see [Structured Data](/docs/user/dsl/data-definition-language/#structured-data)).
* The structural operators change the trees. A node is chosen uniformly or, with
  `'internal-node-probability'` p, an inner node with probability p and a leaf with 1 - p
  (Koza's 90/10 rule, Koza 1992, ISBN 0-262-11170-5):

| Operator | Change |
|---|---|
| `subtree-crossover` | the two children exchange a subtree of every model, and each subtree fits the place of the other (strongly typed genetic programming, Montana 1995, https://doi.org/10.1162/evco.1995.3.2.199). Every node may be exchanged, the roots included (Koza 1990, sec. 3.5.2, p. 13), and the exchange of the two roots gives copies of the parents |
| `subtree-mutation { method := ...; }` | a node, the root included, is replaced by a new random tree of its type, built with `method`. The depth limit of `method` counts from the root of the new tree and its `'maximum-size'` limits the new tree alone (Koza 1990, sec. 7.1, p. 99) |
| `array-size-mutation { method := ...; }` | an array of every model gets one element more or less within its element counts. `method` builds new objects, its limits counting from the new object as in `subtree-mutation` |
| `array-reorder-mutation` | two elements of an array of every model are exchanged |

The structural mutations change every model once and have no `'gene-probability'`, so the editor,
`evoal-lang` and every run report one when the configuration is loaded (a structural mutation of a
plugin whose type does not exclude it stops the run at its start). If no class
of a place fits the limits of the `method`, the new tree is a single object of one of the smallest
classes, drawn by the weights. The operators keep no size or depth limit of the whole model: the
candidate checks `'maximum-size'` and `'maximum-depth'` test the new candidates and can repair them (see
[Candidate Checks](/docs/user/dsl/optimisation-language/#candidate-checks)). The operators also
often create a model that already exists, which `'duplicate-check'` finds (see
[Duplicates](/docs/user/dsl/optimisation-language/#duplicates)).

Unlike its depth and size limits, the `'nesting-limits'` of a `method` also count the objects above
the new tree. `subtree-mutation`
chooses a node only if its place can take a tree within the limits. An array that can take no further
object within them only loses one in `array-size-mutation`, and it is not chosen at its smallest
element count. `subtree-crossover` has no `method` and can exceed the limits, so a configuration with
nesting limits also needs the check `'maximum-nesting'` (see
[Nesting](/docs/user/dsl/optimisation-language/#nesting)).

```text
'model-chromosome' {
  features := [data 'policy'];
  recombination := [ 'subtree-crossover' { probability := 0.8; 'internal-node-probability' := 0.9; } ];
  mutation := [
    'subtree-mutation' { probability := 0.3; method := grow { 'maximum-depth' := 5; 'maximum-size' := 30; }; },
    'random-reset-mutation' { probability := 0.5; }
  ];
}
```

[Genetic Programming](/docs/user/optimisers/genetic-programming/) is a model search space whose
models are expressions.

### Operators of a chromosome
Every chromosome lists its `recombination` and `mutation` operators. An empty list means that
the chromosome is not recombined or not mutated. An operator that does not apply to the
representation of its chromosome is rejected. The algorithm has no operators of its own, and
there are no default operators.

The examples
[ea-basic](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.ea/src/main/examples/ea-basic)
(one double chromosome) and
[ea-mixed-genotype](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.ea/src/main/examples/ea-mixed-genotype)
(Gray and integer chromosomes) show chromosomes with the operators of their representations, and
[genetic-programming](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.gp/src/main/examples/genetic-programming)
uses a model chromosome.
