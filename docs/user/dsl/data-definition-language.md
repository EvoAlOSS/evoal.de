---
title: "Data Definition Language"
permalink: /docs/user/dsl/data-definition-language/
---

A Data Definition Language (DDL) file describes the structure of data used by EvoAl. It defines what dimensions your data has,
what type of values each dimension holds, and optionally what constraints apply to those values.
DDL files use the `.ddl` file ending (see the import categories table in the [common file syntax](/docs/user/dsl/common-file-syntax/#file-layout)).

## Basic Structure

A DDL file follows the same module and import rules as other EvoAl DSL files. The data
descriptions are placed inside a `data:` block within the module with `'x:0'` and `'x:1'` denoting any possible features. Here, `'x:0'` could also be exchanged for `'temperature'` and `'x:1'` for `'time'` for example.

```text
module com.example {
  data:
    quotient real data 'x:0';
    quotient real data 'x:1';
}
```

Each line inside the `data:` block declares one **data dimension**. A dimension declaration has
the following structure:

```text
<scale> <representation> data <name>;
```

A module can define [constants](/docs/user/dsl/common-file-syntax/#constants) before `data:`, e.g. for a
limit that its boundaries and constraints use (see [Annotations](#annotations)).

Data of a data type takes its scale from the type and is declared as
`<representation> data <name> of type <type>;` (see [Data Types](#data-types)). Data of an enum
takes its scale from the enum and is declared as `data <name> of enum <enum>;` (see [Enums](#enums)).

## Scales

The scale describes the mathematical properties of a dimension's values. EvoAl supports four
scale types:

| Scale      | Keyword    | Description                                                                 |
| ---------- | ---------- | --------------------------------------------------------------------------- |
| Nominal    | `nominal`  | Values are categories with no order, e.g. colours or labels                 |
| Ordinal    | `ordinal`  | Values have a defined order, but differences are not meaningful, e.g. rankings |
| Cardinal   | `cardinal` | Values have a meaningful order and differences, but no true zero, e.g. temperatures in Celsius |
| Quotient   | `quotient` | Values have a meaningful order, differences, and a true zero, e.g. distances |

The scales follow Stevens (1946, https://doi.org/10.1126/science.103.2684.677): `cardinal` is
his interval scale and `quotient` his ratio scale.

The values of an [enum](#enums) are categories, so an enum is `nominal` or `ordinal`. `cardinal` and
`quotient` before `enum` are syntax errors since EvoAl 2027.4.0.

## Representation Types

The representation type describes how values are stored. EvoAl supports four representation types:

| Type      | Keyword   | Description                        |
| --------- | --------- | ---------------------------------- |
| Real      | `real`    | Floating-point numbers, e.g. `3.14` |
| Integer   | `integer` | Whole numbers, e.g. `42`            |
| Boolean   | `boolean` | True or false values                |
| String    | `string`  | Text values                         |

## Enums

An enum lists the categories that a dimension can have, its literals. The `types` section declares
the enums of a module, and `data <name> of enum <enum>;` declares a dimension that takes its values
from one:

```text
module bicycles {
  types:
    nominal enum 'material' ( steel, aluminium, carbon );
    ordinal enum 'frame-size' ( small, medium, large, 'extra large' );

  data:
    data 'frame' of enum 'material';
    data 'size' of enum 'frame-size';
}
```

The scale comes from the enum. The literals of a nominal enum are only equal or not, and those of an
ordinal enum also have an order, the one in which they are listed. The enum can belong to another
module that is imported with `import "data" from '<module>';`. A dimension of an enum has no bounds,
and `@LowerBoundary` or `@UpperBoundary` on it stops EvoAl.

A data file contains the name of the literal, e.g. `extra large`, in CSV, JSON and
[ARFF](/docs/user/arff/) files. A name that the enum does not have stops the run with the file, the
place and the dimension named. In an EvoAl file, a literal is written with its enum, e.g.
`'material.steel'` or `'frame-size.extra large'`.

Enums can be used as follows:

| Where | Nominal | Ordinal |
| ----- | ------- | ------- |
| [Evolutionary algorithm](/docs/user/dsl/optimisation-language/#genotype) with a `categorical-chromosome` | yes | yes |
| `random-population`, random search | yes | yes |
| [`search-space-distance`](/docs/user/dsl/optimisation-language/#search-space-distance) | yes | yes |
| [`moore-neighbourhood`](/docs/user/dsl/optimisation-language/#neighbour-choosing-strategy) of the local search | only with the step size 0 | yes |
| [`one-exchange-neighbourhood`](/docs/user/dsl/optimisation-language/#one-exchange-neighbourhood) of the local search | yes | yes |
| [`categorical-distribution`](/docs/user/dsl/generator-language/#generating-data-from-a-statistical-distribution) of the generator | yes | yes |
| Comparisons with `=` and `!=`, e.g. in a [`condition-filter`](/docs/user/dsl/generator-language/#keeping-the-rows-that-satisfy-a-condition) | yes | yes |
| Comparisons with `<`, `<=`, `>` and `>=` | no | yes |
| [`correlation`](#correlations) | no | yes |
| PSO, CMA-ES, objectives, `constraint`, `'ranged-correlation'`, [machine learning models](/docs/user/dsl/machine-learning-language/), calculating steps of the generator | no | no |

EvoAl stops with an error if an enum is used where it is not supported.

> **Note:** EvoAl accepts `data <name> of enum <enum>;` since 2027.4.0. Before, the declaration had
> a representation, e.g. `string data 'frame' of enum 'material';`, but no search and no pipeline
> could use it. This form is a syntax error now.

## Annotations

Annotations attach additional information to a dimension declaration, such as constraints on the
allowed values. Annotations are placed **before** the dimension declaration they apply to.
Please remember that you have to import (c.f. [Common File Syntax](/docs/user/dsl/common-file-syntax/#fundamentals)) the corresponding definition files to use the annotations.
An annotation starts with `@`, followed by its name and a block of key-value pairs:

```text
@AnnotationName { 'key' := value; }
```

Multiple annotations can be stacked on a single dimension. The following example restricts the
dimension `x:0` to values between `-32768.0` and `32768.0`, with both boundaries being inclusive:

```text
@LowerBoundary { 'boundary' := -32768.0; 'inclusive' := true; }
@UpperBoundary { 'boundary' :=  32768.0; 'inclusive' := true; }
quotient real data 'x:0';
```

Note that boundary annotations require the corresponding constraint definitions to be imported:

```text
import "definitions" from 'de.evoal.core.constraints';
```

A [constant](/docs/user/dsl/common-file-syntax/#constants) states a limit that several dimensions share
only once:

```text
import "definitions" from 'de.evoal.core.constraints';

module 'search' {
  const real limit := 5.12;

  data:
    @LowerBoundary { 'boundary' := -limit; 'inclusive' := true; }
    @UpperBoundary { 'boundary' := limit; 'inclusive' := true; }
    quotient real data 'x:0';

    @LowerBoundary { 'boundary' := -limit; 'inclusive' := true; }
    @UpperBoundary { 'boundary' := limit; 'inclusive' := true; }
    quotient real data 'x:1';
}
```

The files that import this module can use `limit` as well. Before EvoAl 2027.4.0, only the Definition
Language has constants.

## Data Types

A data type gives several data the same scale and the same bounds, e.g. all temperatures in
degrees Celsius. The types of a module are declared in a `types:` section before the `data:`
section, and data uses a type with `of type`:

```text
<annotations> <scale> type <name>;
<annotations> <representation> data <name> of type <type>;
```

```text
import "definitions" from 'de.evoal.core.constraints';

module 'coffee' {
  types:
    /**
     * Temperatures in degrees Celsius, not below the absolute zero.
     */
    @LowerBoundary { 'boundary' := -273.15; 'inclusive' := true; }
    cardinal type celsius;

  data:
    real data 'water temperature' of type celsius;
    integer data 'room temperature' of type celsius;
}
```

A type can be used in the module that declares it and in every module that imports this module
with `import "data" from '<module>';`, e.g. the [SI unit types](#the-si-unit-types) of
`de.evoal.core.si`.

### What a Type Gives its Data

- **The scale.** Data of a type has no scale keyword of its own
  (`quotient real data 'x' of type meter;` is a syntax error): its scale is the scale of its
  type. It counts wherever the scale of data counts, e.g. for `@RequiresScale` (see [constraint
  annotations](/docs/user/dsl/definition-language/#constraint-annotations)) and for
  [correlations](#correlations).
- **The bounds.** The annotations `@LowerBoundary` and `@UpperBoundary` of the type (from
  `de.evoal.core.constraints`) are bounds of every data of the type. Data may add its own
  annotations, and on each side the tighter bound wins: data can narrow the bounds of its type
  but not widen them. At the same value an exclusive bound is tighter than an inclusive one. If
  the resulting bounds contradict each other, i.e. no value lies between them, EvoAl stops with
  an error that names the data.

The bounds of a type count as bounds of the data like the data's own: the optimisers use them,
they satisfy `@RequiresBoundaries`, and the generator step
[`constraint-validation`](/docs/user/dsl/generator-language/#keeping-the-rows-that-satisfy-the-data-description)
checks them. Bounds need numbers, so EvoAl stops if boolean or string data has a type with
bounds.

### Real and Integer Data of a Type

The representation (`real`, `integer`, …) belongs to the data, not to the type, so one type
serves real and integer data. Real data takes the bounds of its type as they are. For integer
data, the bounds of the type are rounded inwards to whole numbers and become inclusive: the
lower bound is rounded up and the upper bound down, and an exclusive bound that is a whole
number moves by one (`> 0` becomes `>= 1`). The rounded bounds allow the same integers as the
original ones, e.g. the lower bound −273.15 of `celsius` becomes −273 (inclusive) for the integer
data `'room temperature'` of the example above.

The data's own bounds are not rounded, since they are written for that data. They must fit its
representation: a bound of `0.5` on integer data stops EvoAl with an error that names the data.

### The SI Unit Types

The module `de.evoal.core.si` comes with EvoAl and declares units of the International System of
Units (SI) as data types, after the SI Brochure (BIPM 2019, 9th edition,
https://doi.org/10.59161/AUEZ1291):

```text
import "data" from 'de.evoal.core.si';
```

| Type | Quantity | Unit | Scale | Lower bound |
| ---- | -------- | ---- | ----- | ----------- |
| `second` | time interval (duration) | second (s) | `quotient` | 0 |
| `meter` | length | metre (m) | `quotient` | 0 |
| `kilogram` | mass | kilogram (kg) | `quotient` | 0 |
| `ampere` | electric current | ampere (A) | `quotient` | none |
| `kelvin` | thermodynamic temperature | kelvin (K) | `quotient` | 0 |
| `mole` | amount of substance | mole (mol) | `quotient` | 0 |
| `candela` | luminous intensity | candela (cd) | `quotient` | 0 |
| `hertz` | frequency of a periodic phenomenon | hertz (Hz = s⁻¹) | `quotient` | 0 |
| `newton` | force | newton (N = kg·m/s²) | `quotient` | none |
| `pascal` | absolute pressure | pascal (Pa = N/m² = kg/(m·s²)) | `quotient` | 0 |
| `speed` | speed, the magnitude of a velocity | metre per second (m/s) | `quotient` | 0 |
| `area` | area | square metre (m²) | `quotient` | 0 |
| `celsius` | Celsius temperature, t = T − 273.15 K | degree Celsius (°C) | `cardinal` | −273.15 |

Every lower bound is inclusive, and no type has an upper bound. The scale follows Stevens
(1946, https://doi.org/10.1126/science.103.2684.677): a quantity with a natural zero, whose
ratios are meaningful, is `quotient`, and a quantity whose zero is a convention is `cardinal`.
This is why `celsius` is cardinal although a degree Celsius is as large as a kelvin, and its
lower bound is the absolute zero. A quantity that cannot be negative has the lower bound 0.
`ampere` and `newton` have none, since they are signed: a current flows through a surface with
a reference direction and is negative against it, and a component of a force is negative
against its axis. For the magnitude of a force, give the data a lower bound of 0.

Some related quantities need a type of their own, which the module does not declare: a point
in time such as a date (its zero is a convention, so it is cardinal, unlike the duration
`second`), a gauge pressure or a mechanical stress (both can be negative, unlike the absolute
pressure `pascal`), and a component of a velocity (it can be negative, unlike `speed`). The
type `meter` keeps the US spelling of the metre.

The following module declares real and integer data of SI types and narrows the bounds of two
of them:

```text
import "definitions" from 'de.evoal.core.constraints';
import "data" from 'de.evoal.core.si';

module 'si-units' {
  data:
    real data 'temperature' of type kelvin;
    real data 'room temperature' of type celsius;
    integer data 'rounded temperature' of type celsius;
    real data 'force' of type newton;

    @LowerBoundary { 'boundary' := 0.0; 'inclusive' := true; }
    real data 'magnitude of the force' of type newton;

    @UpperBoundary { 'boundary' := 2.0; 'inclusive' := true; }
    integer data 'length' of type meter;
}
```

| Data | Representation | Bounds |
| ---- | -------------- | ------ |
| `'temperature'` | real | at least 0 |
| `'room temperature'` | real | at least −273.15 |
| `'rounded temperature'` | integer | at least −273 |
| `'force'` | real | none |
| `'magnitude of the force'` | real | at least 0 (its own bound) |
| `'length'` | integer | 0 (from `meter`) to 2 (its own bound) |

The import of `de.evoal.core.constraints` is only needed for the data's own annotations.

Before EvoAl 2027.4.0, the types of `de.evoal.core.si` stated their bounds as statements
(`with constraints: value >= 0.0`), which gave the optimisers no bounds, `ampere` and `newton`
could not be negative, and `newton` was cardinal. EvoAl 2027.4.0 removes `with constraints:`.
Write the bounds of your own data and types as annotations instead.

## Constraints

The `constraints` section after the dimensions declares constraints between dimensions. Each
constraint compares two arithmetic expressions over the searched dimensions and the objectives
with `<`, `<=`, `>`, `>=` or `=`, and belongs to a named group. It can only use numbers, so a
constraint on an [enum](#enums) stops EvoAl:

```text
import "definitions" from 'de.evoal.optimisation.constraint';

module search {
  data:
    quotient real data 'x:0';
    quotient real data 'x:1';

  constraints:
    constraint(data 'x:0' + data 'x:1' >= 1.0, "budget");
    'standard-deviation'(data 'x:0', 0.05);
}
```

The section contains only such declarations. Anything else, e.g. `data 'x:0' < 1.0;` or two
declarations joined by `AND`, is a syntax error. Before EvoAl 2027.4.0, EvoAl ignored it or read
only the first declaration.

A side of a constraint can use [constants](/docs/user/dsl/common-file-syntax/#constants) that are
numbers, also calculated ones: with `const real budget := 2 * limit;`, the constraint
`constraint(data 'x:0' + data 'x:1' <= budget, "budget");` is valid. A constant without a value before
the run, e.g. the call of a function that only the run computes, is an error.

`'standard-deviation'` declares the measurement uncertainty of a dimension, which the
`'tolerance-measure'` uses. How the optimisers measure and handle the groups is described in the
[Optimisation Language](/docs/user/dsl/optimisation-language/#constraints).

### Correlations

The `constraints` section can also declare correlations between two search features. They do
not restrict the search space; correlation-aware operators of the evolutionary algorithm and
the writer `'correlation-statistics'` use them:

```text
constraints:
  correlation(data 'x:0', data 'x:1', 0.8);
  'ranged-correlation'(data 'x:1', range(-1.12, 3.00), data 'x:2', range(-2.00, 0.00), 0.9);
```

| Declaration | Meaning |
| ----------- | ------- |
| `correlation(f, g, rho)` | The features `f` and `g` are correlated with the coefficient `rho` in [-1, 1] |
| `'ranged-correlation'(f, range(l, u), g, range(l, u), rho)` | Like `correlation`, but only while both features lie in their ranges (bounds included) |

A range can be a constant too, e.g. `const expression 'lower half' := range(-5.12, 0.0);`.

The coefficient is the Pearson correlation for cardinal and quotient features and the Spearman
rank correlation if a feature is ordinal. An ordinal [enum](#enums) counts the positions of its
literals, but only in `correlation`, since the ranges of a `'ranged-correlation'` are numbers. Nominal
features have no order, so a correlation with
a nominal feature stops EvoAl when the file is loaded. Both
declarations come from `de.evoal.optimisation.constraint`. How the evolutionary algorithm uses
them is described in the
[Optimisation Language](/docs/user/dsl/optimisation-language/#correlation-aware-operators).

### Modules of Constraints

A module can hold only constraints and refer to the data of another module that it imports, e.g.
correlations that a pipeline estimated from data (see the
[Generator Language](/docs/user/dsl/generator-language/#estimating-correlations)):

```text
import "definitions" from 'de.evoal.optimisation.constraint';
import "data" from 'search';

module 'estimated-correlations' {
  constraints:
    correlation(data 'x:0', data 'x:1', 0.802);
}
```

The constraints of a module count for a problem if the module declares one of its features or if
the OL module that specifies the problem imports it with `import "data" from
'estimated-correlations';` (see the
[Optimisation Language](/docs/user/dsl/optimisation-language/#constraints)). Imports of a module are found on the
search path, i.e. relative to the working folder, so a generated module is best written next to
the configuration files.

### Building Blocks

A building block is a group of search features that interact, i.e. the problem is not
separable in them. Unlike a correlation, it has no coefficient:

```text
constraints:
  'building-block'([data 'x:0', data 'x:7', data 'x:12']);
  'building-block'([data 'x:12', data 'x:20']);
```

A building block needs at least two features, none of them twice, and all of them search
features. A feature may belong to several building blocks (overlapping building blocks, as in
the second line). Building blocks may contain features of every type, and the model of a
structured feature counts as one value. The declaration comes
from `de.evoal.optimisation.constraint`. The term follows Harik and Goldberg (Learning
linkage, FOGA 4, 1997, section 2): the linkage of a building block is the probability that
crossover preserves it. The `linkage-crossover` of the evolutionary algorithm keeps building
blocks together, and the writer `linkage-statistics` measures how often recombination
preserves them (see the
[Optimisation Language](/docs/user/dsl/optimisation-language/#correlation-aware-operators)).

## Structured Data

Structured data holds a model, a tree of objects, instead of a single value; an optimiser can
search such models (see [Optimisers](/docs/user/optimisers/#random-initial-population-deevoaloptimisationcore)).
`data 'policy' of instance policy;` takes the classes of the model from the DL type `policy`
and its subtypes (see [Annotations of model attributes](/docs/user/dsl/definition-language/#annotations-of-model-attributes)).

The classes can also come from an existing Ecore metamodel (`.ecore` files). The annotation
`@EcoreType` of the module `de.evoal.core.ecore` names the files and the class of the root:

```text
import "definitions" from 'de.evoal.core.ecore';

module search {
  data:
    @EcoreType { files := [ "policy.ecore", "conditions.ecore" ]; root := "policy.ecore#//Policy"; }
    data 'policy' of instance 'ecore-model';
}
```

- `files` lists every `.ecore` file the models need. A relative file is looked up beside the
  DDL file first, then in the working directory. All files are loaded together: a class can
  extend or contain classes of another file, and an abstract class can hold every concrete
  subclass of all files. A file that a listed file refers to but that is not listed, and a
  reference that does not resolve, are errors.
- `root` is the class of the data as `<file>#//<class>` (`<file>#//<package>/<class>` in a
  subpackage), the file written as in `files`.
- The multiplicities and enums are the ones of the metamodel. A single-valued containment with
  lower bound 0 is optional; an attribute only if it also is `unsettable`. References to the
  container, derived, volatile, transient and unchangeable features are not searched. Of the other
  non-containment references, only the ones to data of the problem are supported, see below.
- Number boundaries come from the facets `minInclusive`, `maxInclusive`, `minExclusive` and
  `maxExclusive` of the attribute's data type (Ecore's extended metadata), also from its base
  types. Attributes of the types boolean, int and double (also restricted ones) and enums can be
  searched, strings only with the annotation of attribute names below, longs and floats not.
- A multi-valued attribute is unique by Ecore's default (`unique="true"`), and a search keeps its
  values distinct. The random population and `array-size-mutation` add only values that the array
  does not hold yet, and an array that holds every value of its type only loses elements. A value
  mutation onto a value that another element holds leaves the element unchanged, and the boundary
  handling of the evolutionary algorithm moves such a value to the nearest free value within the
  boundaries. A unique array needs at least as many different values as its minimum size: a search
  stops at its start with a message for an array whose minimum size exceeds the number of values
  of its type (two booleans, the literals of an enum, the whole numbers within the boundaries). An
  array whose boundaries follow data of the problem (`within-boundaries-of`, below) is counted
  within the boundaries of every data it can take them from, and the message names the data whose
  boundaries are too narrow. A real array whose boundaries allow only a few doubles stops the run
  after 1000 draws of values that it holds already. The arrays of DL types are never unique.
- The scale of an attribute is the annotation `https://evoal.de/v202704/models/core/scale` with
  the detail `scale` (e.g. `ordinal`); without it the attribute is nominal.
- A string attribute with the annotation
  `https://evoal.de/v202704/models/optimisation/attribute-name` and the detail `problem-data`
  takes the names of the attributes of a type that the problem gives, like an attribute with
  `@AttributeName` of a DL type (see
  [Attribute Names from the Problem Data](/docs/user/optimisers/#attribute-names-from-the-problem-data)).
  The comparison with a generated package (below) does not compare annotations: a package
  generated before the annotation was added to the `.ecore` file lacks it, and the attribute is
  an undrawable string again. Generate the package anew after adding the annotation.
- References to data of the problem have two annotations, the counterparts of `@OneOf` and
  `@WithinBoundariesOf` of a DL type (see
  [References to Data of the Problem](/docs/user/optimisers/#references-to-data-of-the-problem)).
  They name an attribute as a text, `<full name of the DL type>.<attribute>`:

  | Annotation | Where | Detail |
  |---|---|---|
  | `https://evoal.de/v202704/models/optimisation/one-of` | a single-valued reference of the type `ecore::EStructuralFeature` without containment | `values`, e.g. `formulas.signal-problem.signals` |
  | `https://evoal.de/v202704/models/optimisation/within-boundaries-of` | an int or double attribute | `feature`, e.g. `formulas.signal-problem.time`, or `self.signal` for the reference `signal` of the same class |

  Such a reference is optional only if it has the lower bound 0 and is `unsettable`. The editor does
  not read `.ecore` files, so a mistake in these annotations stops the run at its start.
- An annotation of an attribute or reference whose source starts with `https://evoal.de/` but is
  unknown is probably misspelled. EvoAl ignores it and logs a warning, which you see with the
  logging level `warn` (`--logging warn` or `EVOAL_LOGGING=warn`).
- A plugin that brings generated Java code for the metamodel registers its packages; a listed
  file with the namespace URI of such a package is then only compared with it, and the models
  consist of the generated classes.

The writer [`model-xmi`](/docs/user/dsl/optimisation-language/#documentation) writes the found models as XMI
files of the metamodel, which other EMF tools can read.

## Documentation Comments

You can document individual dimensions using documentation comments (`/** ... */`), placed
directly before the dimension declaration or its annotations:

```text
/**
 * The x-coordinate of the input data.
 */
@LowerBoundary { 'boundary' := -32768.0; 'inclusive' := true; }
@UpperBoundary { 'boundary' :=  32768.0; 'inclusive' := true; }
quotient real data 'x:0';
```

The editor will provide give you this documentation as a tooltip, whenever you hover of the usage
of a data entry.

## A Complete Example

The following example shows a complete DDL file describing input and output dimensions for the
Ackley function, including boundary constraints on the input dimensions:

```text
import "definitions" from 'de.evoal.core.constraints';

module ackley {
  data:
    /**
     * Input dimension for the Ackley function.
     */
    @LowerBoundary { 'boundary' := -32768.0; 'inclusive' := true; }
    @UpperBoundary { 'boundary' :=  32768.0; 'inclusive' := true; }
    quotient real data 'x:0';

    /**
     * Output dimension for the Ackley function.
     */
    quotient real data 'y:0';
}
```
