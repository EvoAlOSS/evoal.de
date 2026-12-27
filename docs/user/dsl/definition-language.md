---
title: "Definition Language"
permalink: /docs/user/dsl/definition-language/
---

The definition language lets EvoAl extenders specify their extension for the domain-specific languages.
For this purpose, it provides capabilities to describe types and functions and allows you to define constants.
The files follow the standard [file structure](/docs/user/dsl/common-file-syntax/) and have the file ending `.dl`.
Whether you must define constants, functions or types—or all—depends on the extension you create.

# Constants
A constant is a non-changeable value that can be used in any DSL, e.g. the constant π.
π is a value that can come in handy in many situations.
Therefore, we can define it using the following specification in a definition module:

```
module 'de.evoal.core.math' {
  const real PI := 3.141592653589793;
}
```

This example specifies the module `de.evoal.core.math`, which must be stored in `de/evoal/core/math.dl`.
As described in the [common file syntax page](/docs/user/dsl/common-file-syntax/), we can also use the name π itself:

```
module 'de.evoal.core.math' {
  const real 'π' := 3.141592653589793;
}
```

The keyword `const` tells EvoAl that a constant definition follows.
Then, we have to specify the type—`real` in this case—of the constant.
Existing types are described in the following [types section](#types).
Afterwards, the constant's name is defined, followed by the constant value.

A constant can also hold an instance of a [structured type](#structured-types), e.g. a mutation that several configurations share.
The files of the other languages can define constants as well.
The section [Constants](/docs/user/dsl/common-file-syntax/#constants) of the common file syntax describes the rules for all languages.

# Types
In EvoAl, data is typed, meaning every expression has a type.
EvoAl pre-defines a limited set of basic data types to use: `boolean`, `integer`, `real`, `string`, and `void`.
Additionally, every type can be used in an array as well as shown in the following example:

```
import "definitions" from 'de.evoal.core.math';

module com.example {

	const boolean booleanValue := true;

	const integer integerValue := 1;
	
	const real realValue := 2.0;
	
	const string stringValue := "Hello EvoAl";
			
	const array array integer twoDimensional := [
		[1, 2],
		[3, 4]
	];

    // the example is continued below
}
```

Before EvoAl 2027.4.0, the type `integer` was called `int`.
This name is deprecated and gives a warning, and a later version removes it, so replace `int` with `integer` in your own files.

Furthermore, it is possible to use a self-defined [structure type](/docs/user/dsl/definition-language/#structured-types) by using `instance <structured type name>` and self-defined [data](/docs/user/dsl/data-definition-language/).
An attribute of type `path` takes a [path expression](#path-expressions), e.g. `features : path;`.
We will explain these data types in the corresponding sections on [structure types](/docs/user/dsl/definition-language/#structured-types) and the [Data Description Language](/docs/user/dsl/data-definition-language/).


# Functions
In some cases, EvoAl allows you to define functions, for instance, goodness-of-fit measures for the surrogate training.
A function definition starts with the keyword `def`.
After that, a function has a return type, which may be `void` if your method does not return a value.
Afterwards, you specify the function's name and the list of parameters (enclosed by parentheses).

```
  // ...
  def void 'my-function'(expression parameter);

  // the example is continued below
```

The shown code-snipped defines a function called `my-function` of type `void` that expects a single parameter.
In this case, the parameter is expected to be an `expression` of some type that the function will interpret.


# Structured types
A type allows you to specify structured data.
It is comparable to classes from object-oriented programming languages (except for no methods) or structures.

```
  // ...

  abstract type shape {
    x : integer := 0;
    y : integer := 0;
  }

  type circle extends shape {
    circumference : real := 2 * 'π' * 4.0;
  }

  // the example is continued below
```

The example above defines an abstract type named `shape` in the module `com.example`.
The abstract modifier tells EvoAl that this type cannot be used in one of the other DSL files.
Instead, it can be referenced by other type definitions.
The `shape` defines two integer attributes, called `x` and `y` and assigns them a default value.

In the example, the type `circle` extends the `shape`.
This means the circle inherits all attributes of `shape` and adds the `circumference` attribute.
In this case, the default value is more complex and uses the constant `'π'` from module `de.evoal.core.math`.

A final type cannot be extended, e.g. `final type circle extends shape { … }`.
EvoAl reports a type that extends a final type at its `extends`, in the DL file that declares it.
A final type may extend another type.
The types that EvoAl knows by their exact names are final, e.g. `variable` of [genetic programming](/docs/user/optimisers/genetic-programming/) and the tree methods `grow` and `full`, since a subtype of them would not work as one.
`final` stands after `abstract`, and a type that is `abstract final` is an error, since it could have no instance.
`final` is a keyword of the Definition Language only.
Before EvoAl 2027.4.0, it was a name.

The annotation `@Internal {}` of `de.evoal.core.constraints` is the counterpart for instances: only EvoAl creates the instances of an internal type, and no DSL file can write an instance of it or of a type that extends it.
An example is the step `'limit'`, which the generator adds for `write ... with n samples`.

An attribute of type `instance shape` accepts an instance of `shape` or of a type that extends it, e.g. `circle {}`.
The instance is part of the instance that holds it: an attribute `instance T` or `array instance T` is a containment, so a configuration or a model is a tree of instances.
Likewise, an attribute of type `enum E` accepts only the literals of the enum `E`, and an `array` attribute applies these rules to each element.
EvoAl checks values that are instances, literals or arrays when it loads a configuration and stops with an error that names the file and the attribute, e.g. for a string where an enum literal is expected.

# Annotations
Types, enumerations, functions, the parameters of functions and attributes can carry
annotations, written in front of the declaration as `@<type> { … }`. An annotation is an
instance of a DL type, e.g. the constraints of `de.evoal.core.constraints`:

```
  import "definitions" from 'de.evoal.core.constraints';

  // ...
  @Literature { keys := ["harik1997learning"]; }
  def void 'building-block'(@MinimumNumberOfElements { bound := 2; } array data features);

  type circle extends shape {
    @LowerBoundary { boundary := 0.0; }
    radius : real;
  }
```

`@LowerBoundary` restricts the values of the attribute, `@MinimumNumberOfElements` the
argument of every call of `'building-block'`: an annotation on a parameter is checked for every
call against the argument, e.g. `'building-block'([data 'x:0'])` stops EvoAl with the file, the
line, the function and the parameter. A requirement on data (`@RequiresScale`,
`@RequiresRepresentation`, `@RequiresBoundaries`) on a parameter starts its path at the data
of the argument, so `features := path "."` checks the data itself, e.g. the features of
`correlation` must be at least ordinal. `@Literature` names the sources of a
type or function by their BibTeX keys, and a type also has the literature of its super types.
The full entries are in `META-INF/evoal/credits.bib` of the plugin (or of a module it depends
on). Every run lists the literature of the types its configuration uses. A training and a pipeline
run also list that of the functions their file calls, e.g. `'R²'`, and an optimisation run that of
the functions the data description of its problem calls, e.g. `'building-block'`
(see [Provenance of a Run](/docs/user/provenance-of-a-run/#literature)). The documentation of a type
names the source briefly, e.g. "(Harik and Goldberg 1997, section 2)".

## Constraint annotations
These annotations of `de.evoal.core.constraints` are checked when EvoAl loads a configuration,
before the run starts, and some of them also on values of a run (see
[Checks in the configuration and at run time](#checks-in-the-configuration-and-at-run-time)):

| Annotation | On | A valid value |
|---|---|---|
| `@LowerBoundary { boundary := b; inclusive := i; }` | a number, or every element of an array | `>= b` (`inclusive := true`, the default) or `> b` |
| `@UpperBoundary { boundary := b; inclusive := i; }` | a number, or every element of an array | `<= b` (`inclusive := true`, the default) or `< b` |
| `@MinimumNumberOfElements { bound := n; }` | an array | has at least `n` elements |
| `@MaximumNumberOfElements { bound := n; }` | an array | has at most `n` elements |
| `@Scale { scale := 'measurement-scale.cardinal'; }` | an attribute | no check; states the scale of measurement of the attribute (see below) |
| `@MultiVariateConstraint { 'expression' := …; message := "…"; }` | a type | the expression is true, e.g. `self.'c1' + self.'c2' > 4.0` (see [below](#reading-attributes-with-self)). In the configuration it can use [path expressions](#path-expressions), e.g. `!exists(path "c1") OR …` for an optional attribute. The optional `message` says what is wrong if the expression is false (see [below](#reading-attributes-with-self)) |
| `@RequiresScale { minimum := …; features := path "…"; }` | a type | every data the path selects has at least the scale `minimum` (nominal < ordinal < cardinal < quotient); data without a scale is nominal, typed data has the scale of its type |
| `@RequiresRepresentation { representations := […]; features := path "…"; }` | a type | every data the path selects is real, integer, boolean, string or enum data as listed. A component that supports [enums](/docs/user/dsl/data-definition-language/#enums) lists `'representation.enum'` |
| `@RequiresBoundaries { lower := …; upper := …; features := path "…"; }` | a type | every data the path selects has the required `@LowerBoundary`/`@UpperBoundary`; the range of the representation does not count, but boolean and enum data is always bounded |
| `@RequiresProperInterval { features := path "…"; }` | a type | every data the path selects has more than one value: a number with a lower and an upper boundary has a smallest valid value below its largest one (whole numbers for integer data), and an enum has at least two literals. Data with one boundary or none, boolean, string and structured data meet it. A proper interval is an interval that is neither empty nor a single point |
| `@RequiresOneEntryPerData { features := path "…"; entries := path "…"; 'data' := path "…"; }` | a type | the list that `entries` selects has exactly one entry for each data that `features` selects and no other entry; `'data'` is the path from an entry to its data. With the optional `when := path "…"`, the list is only checked if this path selects something |
| `@FitsRepresentation { entries := path "…"; 'data' := path "…"; value := path "…"; }` | a type | the `value` of every entry fits its `'data'`: a whole number for an integer, a number for a real, `true` or `false` for a boolean, a string for a string, a literal of its enum for an enum. Without `entries`, the instance itself has the data and the value |
| `@Requires { selection := path "…"; }` | a type | the path selects at least one object |
| `@Excludes { selection := path "…"; }` | a type | the path selects nothing |
| `@RequiresFitnessComponents { minimum := n; maximum := m; }` | a type | the fitness has at least `n` (default 1) and at most `m` (no limit if not set) components. Checked when the configuration is loaded and again when the run builds its fitness pipeline, see below |
| `@Internal {}` | a type | no DSL file writes an instance of the type or of a type that extends it, since only EvoAl creates them (see [Structured types](#structured-types)) |

The annotations on a type are checked for every instance of the type and of its subtypes. The
requirement annotations state what a component needs from the data it works on or from the
other components of a configuration, e.g.:

```
@RequiresRepresentation { representations := ['representation.real']; features := path "/algorithm/problem/searchSpace"; }
@RequiresScale { minimum := 'measurement-scale.cardinal'; features := path "/algorithm/problem/searchSpace"; }
@RequiresBoundaries { lower := true; upper := true; features := path "/algorithm/problem/searchSpace"; }
type 'particle-swarm-optimisation' extends 'algorithm' { … }

@Requires { selection := path "../mover[attractive-repulsive-mover]"; }
type 'attractive-repulsive-swarm' extends 'swarm' { … }
```

`@RequiresScale`, `@RequiresRepresentation`, `@RequiresBoundaries`, `@RequiresProperInterval`,
`@RequiresOneEntryPerData` and `@FitsRepresentation` have the optional setting `'applies-to'`, which
limits them to data with the listed representations. So a component can ask for boundaries of the
numbers only, or for a list without entries for enums, e.g.:

```
@RequiresOneEntryPerData {
  features := path "/algorithm/problem/searchSpace";
  entries := path "step-size";
  'data' := path "var";
  'applies-to' := ['representation.real', 'representation.integer'];
}
```

A configuration that violates one stops with the file, the line, the path of the instance and
the data or the selection, e.g. "'particle-swarm-optimisation' needs data of at least cardinal
scale, but 'x:1' is ordinal". Alternatives of `@Requires` are a union in the path; several
annotations on a type must all hold.

The number of fitness components follows from the goals of the problem and the steps of the
`'fitness-pipeline'` (a scalarisation such as `'weighted-sum'` or an `'objective-selection'` makes
one, every other step keeps the number). `@RequiresFitnessComponents` is checked for the algorithm
and every configuration in its attributes, also in the DL defaults, when the configuration is loaded
(in the editor and by `evoal-lang`) and again when an optimisation run builds its fitness pipeline,
before the algorithm starts. The second check also covers a pipeline that only the run computes,
e.g. by a function call. For example, the roulette wheel selection needs exactly one component and
`'nsga2-selection'` at least two.

The value is computed from the configuration, so formulas and constants are allowed
(`2.0 / 4.0` is checked as 0.5). An attribute that a configuration does not set is not
checked there, and its DL default is checked against the annotations where it is declared. A
value that is only known during the run (e.g. data) is not checked in the configuration, and
EvoAl reports this as an info.

Every constraint annotation has a `severity` that states how serious a violation is:

| `severity` | Meaning | When EvoAl loads a configuration |
|---|---|---|
| `Severity.error` (the default) | the value cannot work, e.g. a parameter the library rejects | EvoAl stops with an error that names the file, the line and the attribute |
| `Severity.warning` | the value works but is likely a mistake | EvoAl prints a warning and the run continues |

```
@LowerBoundary { boundary := 0.0; severity := Severity.warning; }
offset : real;
```

`@RequiresFitnessComponents` always reports an error, also when the run checks it. A `severity` on
it has no effect, and the editor and `evoal-lang` warn about it: "'severity' has no effect on
@RequiresFitnessComponents, which always reports an error, as the run does."

### Checks in the configuration and at run time
EvoAl checks an annotation at one or both of two moments: in the configuration, when it loads a
configuration, and at run time, on values that exist only during a run. The values of a run are
the rows of the generator step
[`'constraint-validation'`](/docs/user/dsl/generator-language/#keeping-the-rows-that-satisfy-the-data-description)
and the fitness cases of
[genetic programming](/docs/user/optimisers/genetic-programming/#problem-data-symbolic-regression),
both also for structured data (`data 'p' of instance T`), whose object is checked against the
annotations of `T` and of its attributes.

| Annotation | In the configuration | At run time |
|---|---|---|
| `@LowerBoundary`, `@UpperBoundary` | yes | yes, a number or every element of an array, also of the inner arrays of an array of arrays |
| `@MinimumNumberOfElements`, `@MaximumNumberOfElements` | yes | yes |
| `@MultiVariateConstraint` | yes | yes, with `self` as the object of the run, but without path expressions and function calls such as `count`, `exists`, `min` and `max`, which need the configuration tree. An array of arrays reads as nested lists, e.g. `self.'cells' = [[1.0, 2.0], [3.0]]` |
| `@RequiresScale`, `@RequiresRepresentation`, `@RequiresBoundaries`, `@RequiresProperInterval`, `@RequiresOneEntryPerData`, `@FitsRepresentation`, `@Requires`, `@Excludes`, `@Internal` | yes | no |
| `@RequiresFitnessComponents` | yes, and again when the run builds its fitness pipeline | no |
| `@Scale`, `@Literature` | no check | no check |

At run time, an attribute of a DL type that the object does not set has its default: the DL
default, otherwise 0, `false` or the first literal of its enum. The checks see this default and
cannot tell it from a value set to it, e.g. an enum attribute without a value satisfies
`self.'colour' = 'colour.red'` if `red` is the first literal. Only an attribute without any
value, e.g. an `optional` number or a missing object, passes its own annotations and those of
its type, and a `@MultiVariateConstraint` that reads it cannot be evaluated, which stops the run.

A plugin can add annotations with a checker of its own, e.g. `@InvertibleOnOutputs` of the
[machine learning language](/docs/user/dsl/machine-learning-language/), which is checked in the
configuration only. A step or a function that checks values of a run creates its checks at its
start and stops there if one of the annotations can only be checked in the configuration, e.g.
`@Requires` on the type of structured data or a `@MultiVariateConstraint` with a path
expression. The message names the annotation and the reason.

At run time, the reaction to a violation depends on the component that checks:

- The step `'constraint-validation'` of the
  [generator language](/docs/user/dsl/generator-language/#keeping-the-rows-that-satisfy-the-data-description)
  checks every generated row and chooses its reaction by the severity: by default it drops a
  row with an error and keeps a row with a warning.
- The problem data `'symbolic-regression'` of
  [genetic programming](/docs/user/optimisers/genetic-programming/#problem-data-symbolic-regression)
  checks every fitness case at the start of a run. The fitness cases are part of the problem,
  like a configuration: an error stops the run and names the file, the row and the annotation,
  and a row with a warning is kept. One warning per annotation then gives the number of kept
  rows, up to five of them and the first violation, and an error logs the warnings about the
  rows before it first.

### Reading attributes with self
In a `@MultiVariateConstraint`, `self` is the instance that is checked:

| Reference | Reads |
|---|---|
| `self.'a'` | the attribute `a` of the instance, also one that its type inherits |
| `'a'` | the same, and it hides a constant with this name |
| `self.'a'.'b'` | the attribute `b` of the instance in the attribute `a` |

For example, a constraint can compare its own attribute with one of the instance in `range`:

```
@MultiVariateConstraint { 'expression' := self.'start' >= self.'range'.'lower'; }
type 'sampler' {
  start : real;
  range : instance 'range';
}
```

An attribute that a configuration does not set has its default. Every name must be an attribute of
the type before it, so `self` does not reach the elements of an array or an attribute that only a
subtype has. Use a [path expression](#path-expressions) for those. Attributes can only be read in
annotations on a type, and `'a'.'b'` needs `self`. Anything else is an error when EvoAl loads the
file. The only exceptions are `@OneOf` and `@WithinBoundariesOf` on an attribute: they name an
attribute and do not read it, see [Annotations of model attributes](#annotations-of-model-attributes).

An attribute that is optional and has no default has no value when a configuration does not set
it, so `self.'a'` cannot be read then. `exists(path "a")` tells whether it has a value, and
`AND`/`OR` stop at the operand that decides the result (see [Logic and
Comparison](/docs/user/dsl/common-file-syntax/#logic-and-comparison)), e.g. for CMA-ES:

```
@MultiVariateConstraint { 'expression' := !exists(path "parent-number") OR !exists(path "population-size")
                                          OR 2 * self.'parent-number' <= self.'population-size'; }
type 'cma-es' extends 'algorithm' { … }
```

A condition can be hard to read in an error message. The optional attribute `message` says in words
what is wrong if the condition does not hold, without a full stop:

```
@MultiVariateConstraint {
    'expression' := self.'start' >= self.'range'.'lower';
    message := "the start is below the lower limit of the range";
}
```

The language server of EvoAl shows the `message` instead of the condition. The output of a run still
shows the condition.

Before EvoAl 2027.4.0, inherited attributes were not found, with and without `self`, and
`self.'a'.'b'` read the attribute `b` of the *type* `a`.

### Annotations of model attributes
When a DL type describes a model that is searched (structured data `data 'x' of instance T` in the
search space, see [Optimisers](/docs/user/optimisers/#random-initial-population-deevoaloptimisationcore)), the
annotations of its attributes also describe the values the search draws:

- `@LowerBoundary`/`@UpperBoundary` on a number are the range of its random values; without them the
  range of `integer` or `real` is used.
- `@MinimumNumberOfElements`/`@MaximumNumberOfElements` on an array are the number of its elements;
  an array of a model needs `@MaximumNumberOfElements`.
- `@AttributeName { 'problem-data' := "…"; }` of `de.evoal.optimisation.core` on a string
  attribute: its value is drawn among the names of the attributes of a type that the problem
  gives (see
  [Attribute Names from the Problem Data](/docs/user/optimisers/#attribute-names-from-the-problem-data)).
  It has no checker. A string attribute without it cannot be part of a model.
- `@OneOf { values := 'my-problem'.signals; }` of `de.evoal.optimisation.core` on an attribute of the
  type `data`: the attribute refers to one of the data that the problem lists in the attribute
  `signals` of its type `'my-problem'`. An attribute of the type `data` without it and an attribute of
  the type `array data` cannot be part of a model.
- `@WithinBoundariesOf { feature := self.signal; }` or `{ feature := 'my-problem'.time; }` of
  `de.evoal.optimisation.core` on a number or an array of numbers: the values keep the boundaries of the
  data in this attribute, the one of the same object with `self`, else the one of the problem. Its own
  `@LowerBoundary` and `@UpperBoundary` also apply. See
  [References to Data of the Problem](/docs/user/optimisers/#references-to-data-of-the-problem) for
  both annotations. They have no effect on types that are not part of a model.
- `@Scale` states the scale of measurement (nominal < ordinal < cardinal < quotient) that the scale
  of DDL data states; an attribute without `@Scale` is nominal, an attribute of an enum has the
  scale of its enum, which is `nominal` or `ordinal`. `cardinal` and `quotient` before `enum` are
  syntax errors since EvoAl 2027.4.0.

# Path expressions
A path expression selects objects of the configuration tree, starting at the instance it is
evaluated for, in the style of XPath: `path "../mover[attractive-repulsive-mover]"`. The path is a string
because `//` starts a comment and `/` is the division in the expressions.

| Step | Selects |
|---|---|
| `.` | the object itself |
| `..` | the containing object |
| `/` (at the start) | the root: the module of the file, in every language |
| `//` | all objects below, including the object itself |
| `name` | the child `name`: an attribute of a DL instance, or a property of a language construct |
| `*` | all children |
| `[T]` | the selected instances of the DL type `T` or one of its subtypes; after a step (`criteria[T]`) or as a step of its own (`[T]/criteria`) |
| `[exactly T]` | the selected instances of exactly the type `T` |
| `[n]` | the n-th of the values that the step selected from one object, from 1 on (since EvoAl 2027.4.0), e.g. `criteria[2]` or `criteria[iteration-count][1]` |
| `p1 \| p2` | the union of the selections of both paths |
| `p1 otherwise p2` | for each object, what `p1` selects, or what `p2` selects if `p1` selects nothing (the operator `otherwise` of XPath 4.0) |
| `(p)` | a group |
| `(p)*` | `p` zero or more times |
| `(p)+` | `p` one or more times |

- Names can be quoted (`'maximum-iterations'`) and mean the same as without quotes; inside a
  path, unquoted names can contain `-`. Groups and repetitions follow the property paths of
  SPARQL 1.1; `*` directly after a closing parenthesis is the repetition, elsewhere it selects
  all children. A group directly after a step repeats from that step.
- A DL instance has its DL attributes as children; an attribute that the instance does not set
  has its DL default. A language construct has its properties as children, e.g. `algorithm` of
  an OL module, `problem` of the `configure` block, `searchSpace` of the problem. The component of a
  generator step does not reach its step, e.g. its `writes`: `..` skips the step and selects what
  contains it, e.g. the pipeline. The `configure` block has both: the DL attributes of its algorithm and the
  properties `definition`, `problem`, `attributes` and `documentation`. A DL attribute of an
  algorithm type with one of these names would hide the property; no such attribute exists.
- A step into an array selects its elements, a reference to data selects the data. `*` and
  `//` follow only what an object contains, not references such as `problem`. A value (e.g. a
  number) has no parent.
- A path selects every object once, a value as often as it is reached. A type name that no DL
  module of the configuration declares is an error.
- The children of an object come in the order of the file: the attributes that an instance sets and
  the properties of a construct by their places, then the attributes that the instance does not set
  in the order of its type. `//` walks the tree in this order, the children of an object before those
  of its next sibling. `p1 | p2` keeps the order of its alternatives.
- A position counts as in XPath, for each object on its own, among what the step selected from it
  after the type filters and groups before the position: `//x[1]` is the first `x` of each object,
  `(//x)[1]` the first `x` of the whole selection, and `(..)+[T][1]` the nearest enclosing `T`. A
  position counts values: an array of arrays counts its innermost values, a constant with a list its
  elements. A value that is only known during the run is left out, so the path is then incomplete.
- A position in a step that selects at most the object itself, e.g. `.[1]` or `//[T][1]`, is an
  error with the hint to write the selection in parentheses, e.g. `(//[T])[1]`. `[0]` is an error
  (positions start at 1), and so are `[exactly 2]` and a step that starts with a digit, e.g. `x/2`,
  whose message proposes `[2]`. No path that was valid before EvoAl 2027.4.0 changes its meaning.
- A path of an annotation that selects nothing since a position found too few values gives a warning
  with the count, e.g. `has a constraint with a path "children[3]/n" that selects nothing: [3] finds no
  value, the step finds 2`.
- `otherwise` binds less tightly than `|`, so `a | b otherwise c` selects `c` only if neither `a`
  nor `b` selects something. It applies to each selected object on its own: in
  `*/(x otherwise y)`, every child gives its `x`, or its `y` if it has no `x`.
- `otherwise` is an operator only as a whole unquoted name after a complete path. Elsewhere it is
  the name of a step, so no valid path changes its meaning.
- If `p1` leaves out a value that is only known during the run, `p1 otherwise p2` cannot tell
  whether `p2` applies. The path is then incomplete, and a check that uses it is not made in the
  configuration, as for other values that are only known during the run.
- The operator comes from the draft of XPath 4.0 (W3C, section 4.17), which is not yet a
  recommendation and may still change.

Examples:

| Path | Selects |
|---|---|
| `path "/algorithm/problem/searchSpace"` | the search variables of the problem the configuration is bound to, also if the problem is declared in another module |
| `path "../features"` | the data of the attribute `features` of the containing instance |
| `path "(..)+[double-chromosome]"` | the enclosing `'double-chromosome'`, at any depth (e.g. for an EA operator inside another operator) |
| `path "../inputs otherwise (..)+[model-learner]/input-features otherwise //[model-learner]/input-features otherwise /task/inputs"` | the `'inputs'` of the containing instance, otherwise the `'input-features'` of the `'model-learner'` whose `'model'` holds the instance, otherwise those of the `'model-learner'` steps of the file (for a model of `specify model`), otherwise the inputs of the learning task (the DL constant `'model-inputs'` of the [machine learning language](/docs/user/dsl/machine-learning-language/#regressions-and-their-outputs)) |
| `path "/algorithm/stopping-criteria([any-of]/criteria)*[iteration-count]"` | the `'iteration-count'`s among the stopping criteria, also inside (nested) `'any-of'`s, but not inside an `'all-of'` |

In a `@MultiVariateConstraint`, the functions `count`, `exists`, `min` and `max` of
`de.evoal.core.constraints` take the selection of a path, e.g. the rule of
`'linear-decrease'`:

```
@MultiVariateConstraint {
    'expression' := count(path "/algorithm/stopping-criteria([any-of]/criteria)*[iteration-count]") = 0
                    OR self.'iterations' <= min(path "/algorithm/stopping-criteria([any-of]/criteria)*[iteration-count]/maximum-iterations");
}
type 'linear-decrease' extends 'decreasing-strategy' { … }
```

EvoAl checks the paths when it loads a configuration: a syntax error or an unknown type name
is reported with its position in the path. The IDE does not know path expressions yet.

An [override](/docs/user/running-evoal/#overrides-of-the-configuration-file) of a run
(`-Bcore:override`) selects the value that it changes with a path from the module of the file, e.g.
`/algorithm/'stopping-criteria'[evaluation-budget]/'maximum-evaluations'`. There `*` and `//` walk
only what the file writes. An element of the array of `document` is a target, e.g.
`/problem/documentation[2]` for the second writer of the `specify` block. A step of a pipeline is
none, but the values inside a step are.

# Documentation
Like well-known programming languages like Java, EvoAl interprets multi-line comments in front declarations (constants, functions, types, and attributes) as the declaration's documentation.
Documenting your definition files will help users to use your extensions since they will see the documentation as a tooltip.
Thus, we suggest you to document your extensions properly.
