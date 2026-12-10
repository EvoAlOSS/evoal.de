---
title: "Genetic Programming (GP)"
permalink: /docs/user/optimisers/genetic-programming/
---

Genetic programming (GP) searches a mathematical expression, e.g. a formula that fits a table of
values (symbolic regression). It represents an expression as a tree: the inner nodes are
functions such as `plus` or `multiply`, the leaves are terminals, the input variables and
constants.

In EvoAl, an expression is a model: a tree of DL objects that is the structured search data of
the problem (`data 'f' of instance 'expression'`). The plugin `de.evoal.optimisation.gp` adds
the functions, a fitness function and a check; the search itself is the one of every model
search space:

* `'random-population'` builds the initial trees with `grow`, `full` or
  `'ramped-half-and-half'` (see [Optimisers](/docs/user/optimisers/#random-initial-population-deevoaloptimisationcore));
* the evolutionary algorithm changes them with the operators of a `'model-chromosome'`:
  `'subtree-crossover'`, `'subtree-mutation'` and the value mutations of the constants (see
  [Evolutionary Algorithm](/docs/user/optimisers/evolutionary-algorithm/#model-chromosome));
* the candidate checks `'maximum-size'` and `'maximum-depth'` limit the trees.

Random search can search the same models with the same candidate checks.

The `'subtype-weights'` of a `'tree-method'` restrict the function set without changing the DL
module and set the share of the terminals: a weight of 0 for
`"de.evoal.optimisation.gp.genetic-programming.protected-square-root"` keeps the square root out
of the trees of that method, a weight of 2 for
`"de.evoal.optimisation.gp.genetic-programming.constant"` makes every constant twice as likely
(see [Optimisers](/docs/user/optimisers/#random-initial-population-deevoaloptimisationcore)). Name the
weights in the `method` of `'random-population'` and in the one of `'subtree-mutation'`.

## Function set and terminal set

The module `de.evoal.optimisation.gp.genetic-programming` declares the functions and the
abstract types of the terminals:

| DL type | Value |
|---|---|
| `plus`, `minus`, `multiply` | `left + right`, `left - right`, `left * right` |
| `'protected-division'` | `left / right`, 1 if `right` is 0 |
| `'protected-square-root'` | the square root of `\|operand\|` |
| `'protected-power'` | `\|left\|^right`, 1 if the result is not finite |
| subtypes of `variable` | the value of the input data the variable is bound to |
| subtypes of `constant` | their attribute `'value'` |

The terminals belong to the problem, so its own DL module declares them as subtypes:

```text
import "definitions" from 'de.evoal.core.constraints';
import "definitions" from 'de.evoal.optimisation.gp.genetic-programming';

module 'gp-example' {
  type x extends variable {}

  type 'c' extends constant {
    @Scale { scale := 'measurement-scale.cardinal'; }
    @LowerBoundary { boundary := -50.0; }
    @UpperBoundary { boundary := 50.0; }
    'value' : real;
  }
}
```

A variable type has no attribute. A constant type has exactly one real attribute `'value'` with
its boundaries and scale. A constant is an ephemeral random constant: its value is drawn when
the tree is built and then changed only by mutations (`'gaussian-mutation'`,
`'random-reset-mutation'`); a fixed constant has equal boundaries. A tree may contain every
concrete subtype of `'expression'` of the loaded modules. `'expression'` is written in quotes
because `expression` is a keyword.

A variable type and a data must not have the same qualified name: a type `x0` in a DL module
`'gp-example'` and a data `'x0'` in a DDL module `'gp-example'` clash. The example therefore
names its variable type `x`.

## Fitness `'symbolic-regression-fitness'`

```text
'optimisation-function' := 'symbolic-regression-fitness' {
  function  := data 'regression-function';
  input     := [ 'variable-binding' { variable := x {}; 'data' := data 'x0'; } ];
  output    := data 'y0';
  reference := "gp-example-function-data.csv";
  error     := data 'error';
  measure   := 'regression-error.sum-of-absolute-errors';
};
```

* `function`: the searched expression.
* `input`: binds every variable type to the data that holds its value.
* `output`: the data with the target value.
* `reference`: the table; its columns are named by the data, e.g. a CSV file with the header
  `x0,y0`. The reader is chosen by the file extension.
* `error`: the numeric objective that gets the error.
* `measure`: `'regression-error.sum-of-absolute-errors'` or `'regression-error.mean-squared-error'`.

When the configuration is loaded, the function checks that every variable type has exactly one
binding, that every constant type has one real `'value'`, that every subtype of `'expression'`
is a function, a variable or a constant, and that the table has a value of every bound data in
every row. A prediction that is not finite gives an error that is not finite, which ranks worst
when the error is minimised.

## Check `'uses-variable'`

`'uses-variable' { model := data 'f'; count := 1; reaction := ...; 'replacement-source' := ...; }`
fails a new candidate whose expression uses fewer than `count` different variable types, e.g. a
constant expression. Its reactions are `warn`, `replace` and `resample`. A `'random-population'`
as `'replacement-source'` needs a `method`, e.g. the one of the `'initialisation'`.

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
  <#elseif values.value??>${values.value}<#t>
  <#else>${kind}<#t>
  </#if>
</#macro>
<@expression model/><#t>
```

Every candidate of `iteration-<n>.json` then has its formula in `texts`, e.g.
`(((psqrt(-36.813578186194405) * (x * x)) - (x * x)) * x)`. `plus`, `minus` and `multiply` are
written as `+`, `-` and `*`. The protected operators have no common infix notation. The
protected division is written `%`, as GP often writes it (Poli, Langdon and McPhee 2008, sec.
3.2.1), although `%` is the remainder in most programming languages. The protected square root
and power, which have no symbol, are the functions `psqrt` and `ppow`. A constant is written by
its value, a variable by the short name of its type, e.g. `x`. A template of your own can print
the trees in another notation, e.g. as prefix S-expressions as in Lisp.

## Example

The example
[genetic-programming](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.gp/src/main/examples/genetic-programming)
searches an expression for the table of `y = 5 x^3 + 42` on `x = -1000, -998, ..., 1000` with
the evolutionary algorithm; its README explains the configuration. The
[README of the plugin](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.gp)
gives the details and the literature: Koza 1992 (ISBN 0-262-11170-5); Poli, Langdon and McPhee
2008, *A Field Guide to Genetic Programming* (ISBN 978-1-4092-0073-4); Montana 1995,
https://doi.org/10.1162/evco.1995.3.2.199.
