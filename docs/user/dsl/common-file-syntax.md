---
title: "Common File Syntax"
permalink: /docs/user/dsl/common-file-syntax/
---

All domain-specific languages (DSLs) in EvoAl share a common syntax and base concepts. This document
explains that syntax and those concepts for users new to EvoAl.

> **What is EvoAl?**
> EvoAl is a tool that uses domain-specific languages (DSLs) to describe data, definitions,
> optimisation problems, and surrogate models. Each DSL follows the same basic rules described here.

## Fundamentals

Every EvoAl file is organized as a module. Understanding modules is the first step to working with
any DSL.

Each DSL file corresponds to exactly one module. A module has a unique name, allowing it to be
referenced from other modules. The following example declares the module `com.example`. Everything
between the curly braces belongs to this module. In this example, the function `helloWorld` belongs
to the module `com.example`.

To use the contents of another module, you must `import` it. The example below imports everything
from a definitions file containing the module `com.example.foo`. The name of the imported module is
written in one pair of single quotes. Since it is just an example, the imported contents are not
used.

```text
import "definitions" from 'com.example.foo';

module com.example {
  // Declares a function named helloWorld that returns nothing (void)
  def void helloWorld();
}
```

Before EvoAl 2027.4.0, the quotes were optional. Now an import without them is a syntax error.

<details markdown="1">
<summary>Why do we need modules?</summary>

When a computer parses a file, it has to assign a meaning to every character sequence it reads.
Often, we as humans use
the same name to mean different things depending on the context. This ambiguity is problematic for
computers, since they cannot guess the intended context. Modules solve this by adding context to a
name, allowing the computer to distinguish between two things with the same name as long as they
belong to different modules. For example, the function `helloWorld` is part of the module
`com.example`, and its full, unique name is `com.example.helloWorld`.
</details>

## Names

Everything in a DSL file needs a name so EvoAl can identify it. A name must start with a lower- or
upper-case letter or an underscore, and can then continue with any of those characters or digits.
The rule for valid names can be written as the regular expression `[a-zA-Z_][a-zA-Z0-9_]*`, which
means:

- **First character:** a letter (`a`–`z` or `A`–`Z`) or an underscore (`_`)
- **Remaining characters:** any letter, digit (`0`–`9`), or underscore

Some examples:

| Name       | Valid? | Reason                            |
| ---------- | ------ | --------------------------------- |
| `myVar`    | Yes    | Starts with a letter              |
| `_count`   | Yes    | Starts with an underscore         |
| `value1`   | Yes    | Digit is allowed after first char |
| `1stValue` | No     | Cannot start with a digit         |

If you need more expressive names, EvoAl allows any character sequence as long as you enclose it in
single quotes. For example, `'my special name'` is a valid name in EvoAl.

A keyword of the language, e.g. `data` or `type`, needs the quotes as well to be a name. Every
language reserves only the words it uses: `configure` is a keyword of the Optimisation Language, but
a name in the Definition Language. All languages can define [constants](#constants), so `const` and
the names of the types (`integer`, `real`, `string`, `boolean`, `void`, `array`, `enum`, `literal` and
`expression`) are keywords of all languages, as `self` is.

Before EvoAl 2027.4.0, the languages had other keywords: `value` and `tree` were reserved as well, in
the Definition Language also `cardinal` and `quotient`, and `integer` was a name there. `^data` was
another way to write the name `'data'`. Quoted names (`'value'`) work everywhere.

## Numbers and Arithmetic

Wherever a value is expected, you can write an expression instead of a single number, e.g.
`'probability' := 1 / 30;`. A few rules:

- **`/` always divides as reals:** `1 / 5` is 0.2, also between two integers. An integer attribute
  accepts an integral result (`10 / 2` is 5). Where an integer is expected, the fraction of a
  division of integers is cut, so `7 / 2` is 3 there, and only the value of the whole expression
  is cut: `1 / 2 * 4` is 2. Any other result that is not whole, e.g. of `7.0 / 2`, is an error.
  Before EvoAl 2027.4.0, an integer attribute rejects `7 / 2` with an error.
- **`-` is an operator and a sign:** numbers have no sign of their own, so `4-1` and `4 - 1` are both
  3, `-4` is a negative number, and `4 - -3` is 7. The sign of an exponent belongs to the number:
  `1.0e-4`.
- **Operators may repeat:** `10 - 3 - 2` is 5, `2 * 5 * 4` is 40, and `- - 4` is 4.
- **`^` is the power:** `2^3` is 8 and `2^3^2` is 2^9 = 512. A sign belongs to the base, so `-2^2`
  is 4. EvoAl before 2027.4.0 does not know `^` directly before a name, so `a^b` is an error there,
  but `a ^ b` works everywhere.
- **Array elements are expressions:** `[-1.0, 2 * 3, 1 / 2]`.
- **Exponents:** `e` and `E` both start an exponent, so `1e-7` and `1E-7` are 0.0000001, and `1E7`
  is 10000000.
- **SI prefixes:** an SI prefix after a number scales it, directly or after a space: `100µ` and
  `100 µ` are 0.0001, `2.5k` is 2500, and `5M` is 5000000. A whole result stays an integer.

  | Prefix | `Q`  | `R`  | `Y`  | `Z`  | `E`  | `P`  | `T`  | `G` | `M` | `k` | `h` | `da` |
  |--------|------|------|------|------|------|------|------|-----|-----|-----|-----|------|
  | Factor | 10³⁰ | 10²⁷ | 10²⁴ | 10²¹ | 10¹⁸ | 10¹⁵ | 10¹² | 10⁹ | 10⁶ | 10³ | 10² | 10¹  |

  | Prefix | `d`  | `c`  | `m`  | `µ`  | `n`  | `p`   | `f`   | `a`   | `z`   | `y`   | `r`   | `q`   |
  |--------|------|------|------|------|------|-------|-------|-------|-------|-------|-------|-------|
  | Factor | 10⁻¹ | 10⁻² | 10⁻³ | 10⁻⁶ | 10⁻⁹ | 10⁻¹² | 10⁻¹⁵ | 10⁻¹⁸ | 10⁻²¹ | 10⁻²⁴ | 10⁻²⁷ | 10⁻³⁰ |

  Micro may be written with the micro sign `µ` or the Greek letter `μ`. Exa needs a space
  (`2 E`), since `2E` starts an exponent. Any other name after a number is an error, e.g.
  `100 kg`.
- **Single letters are names:** the prefixes are no keywords, so `k`, `c` or `E` can name a type,
  a data or a loop variable without quotes. Quoted names (`'k'`) work everywhere.

Before EvoAl 2027.4.0, only `e` started an exponent: `1E-7` was read as 1 exa minus 7 without an
error, and the prefix letters were keywords that had to be quoted as names. Write exponents with
`e` and quote single-letter names if your files have to work with older releases.

## Logic and Comparison

Conditions, such as the `'expression'` of a constraint, combine comparisons with `AND`, `OR`, `XOR`
and `!`:

- **The operands must be boolean:** a comparison, `exists(...)` or `true`/`false`. Anything else,
  e.g. `1 AND 0`, or an operand without a value, is an error.
- **`AND` and `OR` stop at the operand that decides the result:** in `!exists(path "a") OR
  self.'a' > 0` the second operand is only read when `a` has a value.
- **`XOR` is true for an odd number of true operands:** `true XOR false` is true, and
  `true XOR true XOR true` is true as well.
- **`=` and `!=` compare numbers by value:** `1 = 1.0` is true, also between an integer and a real.
  `NaN` equals nothing, not even itself. Other values, e.g. strings, are equal if they are the same.

Before EvoAl 2027.4.0, `XOR` gave the opposite result, `1 = 1.0` was false, and an operand that
is not boolean counted as true if it had any value.

## Constants

A constant gives a value a name, so that a number, a reference to data or a whole configuration
block is written once and used in many places. It has a type, a name and a value:

```text
module 'search' {
  const real limit := 5.12;
  const real width := 2 * limit;

  data:
    // ...
}
```

Every language can define constants. In a Definition Language file, they can stand anywhere in the
module. In all other files, they stand directly after `module … {`, before everything else.

The type is one of the [types](/docs/user/dsl/definition-language/#types) of the Definition Language,
e.g. in an Optimisation Language file:

```text
const integer generations := 100;
const array real rates := [0.9, 1 / 2];
const string group := "budget";
const enum 'check-reaction' reaction := 'check-reaction.replace';
const data objective := data 'y:0';
const array data variables := [data 'x:0', data 'x:1'];
const instance mutation noise := 'gaussian-mutation' { sigma := 0.5; };
```

A Definition Language file cannot define a constant for data, since it cannot import data.

### Using a Constant

A file knows its own constants and those of the modules that it imports itself. A Data Definition
Language file can so define a limit once, and the Optimisation Language file that imports it uses the
same limit for its algorithm.

If the module and an imported one have a constant of the same name, the name means the one of the
module. The full name, i.e. the module and the constant, still finds the imported one:

```text
import "data" from 'ranges';

module 'search' {
  const real limit := 1.0;
  const real sum := limit + ranges.limit;   // 1.0 plus the limit of ranges.ddl
}
```

A part of the full name that is a keyword needs quotes, e.g. `'search'.limit` in an Optimisation
Language file.

A constant with an instance, e.g. `noise` above, works as if its value was written in each place that
uses it. Two chromosomes that use `noise` have a mutation of their own each. EvoAl checks the instance
in each of these places, and the message names the constant:

```text
In the constant 'noise': 'gaussian-mutation' requires path "(..)+[double-chromosome] | (..)+[model-chromosome]" to select something, but it selects nothing.
```

An instance in the default value of an attribute is not checked in the places that use the default.

### Names of Constants

A constant that cannot be named is an error when EvoAl loads the file:

- Two constants of a module have the same name.
- A constant has the name of a [pipeline](/docs/user/dsl/generator-language/#pipelines) of its module.
  Every Machine Learning Language module has the pipelines `'validation'` and `'preparation'`, also
  without these sections.
- A constant has the same full name as an imported one. This happens if the modules have the same
  name, e.g. `search` in `search.ol` and `search.ddl`, and both define `limit`.
- An imported constant has the same full name as a pipeline of the module.
- Two imported modules have a constant with the same full name.

A pipeline has no value, so it cannot be the value of a constant or an attribute.

Before EvoAl 2027.4.0, only the Definition Language has constants.

## File Layout

EvoAl derives the expected file location from a module's name. For example, the module `com.example`
is expected to be stored at `com/example.dl`. In other words, dots in the module name correspond to
directory separators, and the last part of the name becomes the file name.

EvoAl checks this rule for every file it loads, the configuration file included: a module
`'search'` has to be stored in `search.ol`, not in `search-ring.ol`. If the names do not match,
EvoAl stops before the run and shows the file and the line, for example:

```text
search-ring.ol:11:8: error: The filename is expected to be 'search.ol'.
```

Note that the `"definitions"` part of the import statement determines which file ending EvoAl
appends when looking up the corresponding file.

<details markdown="1">
<summary>Import categories and file endings</summary>

The following import categories exist and map to these file endings. EvoAl stops with an error for
any other category:

| Category     | File Ending |
| ------------ | ----------- |
| data         | .ddl        |
| definitions  | .dl         |
| optimisation | .ol         |

</details>

# Search Path

EvoAl uses a search path to locate modules. It looks for a module in the working folder, then in the
folders of the search path, then in the jars of EvoAl and its plugins. To make
additional modules available, such as your own data or optimisation files, configure the search path
using the following parameter:

```text
-Bcore:search-path=<your/path/here>
```

You can specify multiple paths by separating them with your operating system's path separator
(`:` on macOS/Linux, `;` on Windows). From EvoAl 2027.4.0 on, the launcher `evoal` takes one folder
per option instead, e.g. `evoal run search.ol --output output --search-path lib --search-path shared`
(see [Running EvoAl](/docs/user/running-evoal/#the-launcher-evoal)).

[Search Path](/docs/user/search-path/) describes the search path of the editor.

## Comments and Documentation

All DSLs support single-line and multi-line comments. Comments are ignored by EvoAl when parsing
your file and are intended for human readers.

- **Single-line comments** start with `//`. Everything from that point to the end of the line is ignored.
- **Multi-line comments** start with `/*` and end with `*/`. Everything in between is ignored, even if it spans multiple lines.

```text
// This is a single-line comment

/*
  This is a multi-line comment.
  It can span multiple lines.
*/
```
