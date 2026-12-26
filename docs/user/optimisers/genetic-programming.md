---
title: "Genetic Programming (GP)"
permalink: /docs/user/optimisers/genetic-programming/
---

Genetic programming (GP) searches a mathematical expression, e.g. a formula that fits a table of
values (symbolic regression). It represents an expression as a tree: the inner nodes are
functions such as `plus` or `multiply`, the leaves are terminals, the variables of the inputs and
constants.

In EvoAl, an expression is a model: a tree of DL objects that is the structured search data of
the problem (`data 'f' of instance 'expression'`). The plugin `de.evoal.optimisation.gp` adds
the functions, the terminal `variable`, the problem data `'symbolic-regression'`, a fitness
function and a check. The search itself is the one of every model search space:

* `'random-population'` builds the initial trees with `grow`, `full` or
  `'ramped-half-and-half'` (see [Optimisers](/docs/user/optimisers/#random-initial-population-deevoaloptimisationcore)).
  The root of a grown tree is a function, as in Koza (1990), so no initial tree is a single
  terminal,
* the evolutionary algorithm changes them with the operators of a `'model-chromosome'`:
  `'subtree-crossover'`, `'subtree-mutation'` and the value mutations of the constants (see
  [Evolutionary Algorithm](/docs/user/optimisers/evolutionary-algorithm/#model-chromosome)),
* the candidate checks `'maximum-size'` and `'maximum-depth'` limit the trees,
  [`'maximum-nesting'`](/docs/user/dsl/optimisation-language/#nesting) limits how often chosen
  functions are nested inside each other, and
  [`'duplicate-check'`](/docs/user/dsl/optimisation-language/#duplicates) finds expressions that
  already exist. It compares the trees, so `x + y` and `y + x` are different. With its reactions
  `resample` and `replace`, the reproduction of genetic programming, which copies a parent
  unchanged into the next generation, has no effect any more.

Random search can search the same models with the same candidate checks.

The `'subtype-weights'` of a `'tree-method'` restrict the function set without changing the DL
module and set the share of the terminals: a weight of 0 for
`"de.evoal.optimisation.gp.genetic-programming.protected-square-root"` keeps the square root out
of the trees of that method, a weight of 2 for
`"de.evoal.optimisation.gp.genetic-programming.constant"` makes every constant twice as likely
(see [Optimisers](/docs/user/optimisers/#random-initial-population-deevoaloptimisationcore)). Name the
weights in the `method` of `'random-population'` and in the one of `'subtree-mutation'`. Without
a weight of its own, `variable` counts once per input (see below).

## Function set and terminal set

The module `de.evoal.optimisation.gp.genetic-programming` declares the functions, the terminal
`variable` and the abstract type `constant` of the constants:

| DL type | Value |
|---|---|
| `plus`, `minus`, `multiply` | `left + right`, `left - right`, `left * right` |
| `'protected-division'` | `left / right`, 1 if `right` is 0 (Poli, Langdon and McPhee 2008, sec. 3.2.1, p. 22) |
| `'protected-square-root'` | the square root of `\|operand\|` (Koza 1990) |
| `'protected-power'` | `\|left\|^right`, 1 if the result is not finite |
| `variable` | the value of the input that its `'input'` names |
| subtypes of `constant` | their attribute `'value'` |

The inputs and the constants belong to the problem, so its own DL module declares them. The
inputs are the attributes of a DL type, which the problem gives as its
[problem data](#problem-data-symbolic-regression). A constant is a subtype of `constant`:

```text
import "definitions" from 'de.evoal.core.constraints';
import "definitions" from 'de.evoal.optimisation.gp.genetic-programming';

module 'gp-example' {
  type 'regression-inputs' {
    @LowerBoundary { boundary := -1000.0; }
    @UpperBoundary { boundary := 1000.0; }
    x0 : real;
  }

  type 'c' extends constant {
    @Scale { scale := 'measurement-scale.cardinal'; }
    @LowerBoundary { boundary := -50.0; }
    @UpperBoundary { boundary := 50.0; }
    'value' : real;
  }
}
```

A variable names its input by its string attribute `'input'`, e.g. `"x0"`. The attribute
carries `@AttributeName { 'problem-data' := "inputs"; }`, so the builder draws its value among
the attributes of the type of the `inputs` (see
[Attribute Names from the Problem Data](/docs/user/optimisers/#attribute-names-from-the-problem-data)),
and `'subtree-mutation'` and `'random-reset-mutation'` change it. The name is a string,
since it names an attribute of a type. `variable` is a
[final type](/docs/user/dsl/definition-language/#structured-types), so it has no subtypes: the
language (`evoal-lang`, the editor and every run) reports a type such as
`type x extends variable {}` at its `extends` in the DL file that declares it, with the hint to
declare the inputs as attributes of the type of the `inputs`. The functions are final as well,
since the evaluator knows them by their names.

A terminal is drawn as in Koza (1990) and Poli, Langdon and McPhee (2008, Algorithm 2.1), which
count every variable as a terminal of its own: without `'subtype-weights'`, the builder counts
`variable` once per input, so a terminal is a variable with the probability n/(n+k) for n
inputs and k constant types. With one input, all terminals are equally likely.

A constant type has exactly one real attribute `'value'` with its scale and both boundaries,
`@LowerBoundary` and `@UpperBoundary`. The language reports in the DL file that declares it a
constant type without exactly one real `'value'`, declared or inherited, and a `'value'` that lacks
a boundary, since the builder would draw its values from the whole range of real. The value of a
constant is drawn when the tree or a new subtree is built, an ephemeral random constant (Poli,
Langdon and McPhee 2008, sec. 3.1, p. 20). The Field Guide keeps it fixed for the rest of the run.
EvoAl's value mutations (`'gaussian-mutation'`, `'random-reset-mutation'`) can change it, as the
Gaussian mutation of constants of Schoenauer et al. (1996) does (Poli, Langdon and McPhee 2008,
sec. 5.2.2, p. 43). A fixed constant, e.g. pi, has equal boundaries. A tree may contain every concrete subtype of `'expression'` of
the loaded modules. `'expression'` is written in quotes because `expression` is a keyword.

The builder takes the types in the order of their qualified names and draws a place in that
list, so the place of `variable` among the terminals follows the qualified names, e.g.
`de.evoal.optimisation.gp.genetic-programming.variable` before `gp-example.c`. The trees of a
seed depend on this order: renaming a constant type or its module can change them.

## Problem data `'symbolic-regression'`

The problem gives the inputs, the fitness cases and the target with
[`given`](/docs/user/dsl/optimisation-language/#problem-data):

```text
given 'symbolic-regression' {
  inputs          := data 'inputs';
  'fitness-cases' := "gp-example-function-data.csv";
  'target'        := data 'y0';
}
```

The DDL module declares the data:

```text
data 'inputs' of instance 'regression-inputs';
quotient real data 'y0';
```

* `inputs`: structured data whose type declares the inputs as its attributes, each a single
  number.
* `'fitness-cases'`: the table, one row per fitness case (Poli, Langdon and McPhee 2008, sec.
  3.3), with a column per input and a column of the target, named by the attributes and by the
  target data, e.g. a CSV file with the header `x0,y0`. The reader is chosen by the file
  extension.
* `'target'`: the numeric data that an expression should compute. No input may have its name.
  `'target'` is written in quotes because `target` is a keyword of the optimisation language
  (`towards target`).

The data belongs to the problem, so every algorithm and every function of the problem uses the
same fitness cases. The inputs and the target are neither searched nor optimised. At the start
of every run, EvoAl reads the table once and checks every row against the annotations of the
type of the inputs, as
[`'constraint-validation'`](/docs/user/dsl/generator-language/#keeping-the-rows-that-satisfy-the-data-description)
checks structured data: the annotations of each attribute on its value, e.g. the boundaries of
`x0`, and the annotations of the type, e.g. a `@MultiVariateConstraint`, on the inputs of the
row. The `severity` of the violated annotation decides:

| `severity` | A row that violates the annotation |
|---|---|
| `Severity.error` (the default) | stops the run, and the message names the file, the row and the annotation. The warnings about the rows before it are logged first |
| `Severity.warning` | is kept, and after the check one warning per annotation gives the number of kept rows, up to five of them and the first violation. Two annotations of the same name, e.g. on the type and on a supertype, give two warnings |

The fitness cases are part of the problem, so no row is dropped, unlike in
`'constraint-validation'`, which filters generated data. An annotation that can only be checked
in the configuration, e.g. a `@MultiVariateConstraint` with a path expression, stops the run
before the first row (see
[Constraint annotations](/docs/user/dsl/definition-language/#constraint-annotations)). The run
also stops if an input is not a single number, if the target is not numeric or has the name of
an input, if a row has no value of a column, or if the table has no row.

## Fitness `'symbolic-regression-fitness'`

```text
'optimisation-function' := 'symbolic-regression-fitness' {
  function := data 'regression-function';
  error    := data 'error';
  measure  := 'regression-error.sum-of-absolute-errors';
};
```

* `function`: the searched expression.
* `error`: the real objective data that gets the error.
* `measure`: `'regression-error.sum-of-absolute-errors'` or `'regression-error.mean-squared-error'`.

The fitness cases come from the problem data. The function can also be the function of the
problem (`map with 'symbolic-regression-fitness' { ... }`), and the algorithm then uses
`'problem-function' {}`.

Before the run, the language checks that the `function` is structured data whose type extends
`'expression'` and that the `error` is real data, since an integer error would stop the run at the
first error that is not a whole number. When the configuration is loaded, the function checks
that the problem gives `'symbolic-regression'` and that every subtype of `'expression'` is a
function, `variable` or a constant. A candidate without an expression stops the run with an error
that names the `function`. A prediction that is not finite
gives an error that is not finite, which ranks worst when the error is minimised.

## Check `'uses-variable'`

`'uses-variable' { model := data 'f'; count := 1; reaction := ...; 'replacement-source' := ...; }`
fails a new candidate whose expression uses fewer than `count` different inputs, e.g. a constant
expression. It counts the different values of `'input'` of the variables of the expression. A
`count` above the number of inputs stops the run at its start, since no expression could pass.
Its reactions are `warn`, `replace` and `resample`. A `'random-population'` as
`'replacement-source'` needs a `method`, e.g. the one of the `'initialisation'`. The language
checks before the run that `model` is structured data whose type extends `'expression'`.

## Readable formulas

The memory model writes an expression as a tree of `type` and `values`. A model-to-text
transformation of the memory model also writes it as a formula (`texts`, see
[Readable Texts of Models](/docs/user/dsl/optimisation-language/#readable-texts-of-models)). The
example has the FreeMarker template `expression.ftl` and names it in its problem:

```text
document := [
  'memory-model' {
    texts := [ 'text-template' { model := data 'regression-function'; template := "expression.ftl"; } ];
  }
];
```

The template prints an expression infix with parentheses:

```text
<#function short node><#return node.type?replace("^.*[./#]", "", "r")></#function>
<#macro expression node>
  <#local kind = short(node)>
  <#local values = node.values>
  <#if kind == "plus">(<@expression values.left/> + <@expression values.right/>)<#t>
  <#elseif kind == "minus">(<@expression values.left/> - <@expression values.right/>)<#t>
  <#elseif kind == "multiply">(<@expression values.left/> * <@expression values.right/>)<#t>
  <#elseif kind == "protected-division">(<@expression values.left/> % <@expression values.right/>)<#t>
  <#elseif kind == "protected-square-root">psqrt(<@expression values.operand/>)<#t>
  <#elseif kind == "protected-power">ppow(<@expression values.left/>, <@expression values.right/>)<#t>
  <#elseif kind == "variable">${values.input}<#t>
  <#elseif values.value??>${values.value}<#t>
  <#else>${kind}<#t>
  </#if>
</#macro>
<@expression model/><#t>
```

A variable is written in the tree as `{"type": "de.evoal.optimisation.gp.genetic-programming.variable", "values": {"input": "x0"}}`.
Every candidate of `iteration-<n>.json` then has its formula in `texts`, e.g.
`(32.44493290334067 * (49.17922195877084 * x0))`. `plus`, `minus` and `multiply` are
written as `+`, `-` and `*`. The protected operators have no common infix notation. The
protected division is written `%`, as GP often writes it (Poli, Langdon and McPhee 2008, sec.
3.2.1), although `%` is the remainder in most programming languages. The protected square root
and power, which have no symbol, are the functions `psqrt` and `ppow`. A constant is written by
its value, a variable by the input it names, e.g. `x0`. A template of your own can print
the trees in another notation, e.g. as prefix S-expressions as in Lisp.

## Example

The example
[genetic-programming](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.gp/src/main/examples/genetic-programming)
searches an expression for the fitness cases of `y = 5 x^3 + 42` on `x0 = -1000, -998, ..., 1000`
with the evolutionary algorithm, and its README explains the configuration. With the seed 42,
the best candidate of the last generation is the straight line 2670851.59 x0 + 16620.73: 20
generations are too few to find the formula. The
[README of the plugin](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.gp)
gives the details and the literature: Koza 1990 (technical report STAN-CS-90-1314, Stanford
University), Koza 1992 (ISBN 0-262-11170-5), Poli, Langdon and McPhee 2008, *A Field Guide to
Genetic Programming* (ISBN 978-1-4092-0073-4), Montana 1995,
https://doi.org/10.1162/evco.1995.3.2.199, and Schoenauer, Sebag, Jouve, Lamy and Maitournam
1996, *Evolutionary Identification of Macro-Mechanical Models*, in *Advances in Genetic
Programming*, https://doi.org/10.7551/mitpress/1109.003.0030.
