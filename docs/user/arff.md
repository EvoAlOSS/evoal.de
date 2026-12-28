---
title: "Attribute-Relation File Format (ARFF)"
permalink: /docs/user/arff/
---

ARFF (Attribute-Relation File Format) is the file format used by
[WEKA](https://ml.cms.waikato.ac.nz/weka/), a popular machine learning toolkit. EvoAl can
read and write ARFF files, making it possible to exchange data between EvoAl and WEKA.

The ARFF plugin provides three capabilities, which are often used together:

| What you want to do                                | Tools needed                                           |
| -------------------------------------------------- | ------------------------------------------------------ |
| Derive a DDL file from an ARFF file                | `evoal arff-to-ddl` (or `bin/evoal-arff-to-ddl.sh`)    |
| Convert an ARFF file to a JSON, CSV or ARFF file   | `evoal convert-arff` (or `bin/evoal-convert-arff.sh`)  |
| Use an ARFF file directly in EvoAl                 | A corresponding DDL file                               |

The example `core.arff-conversion` in the `examples` folder of a release uses all three.

## Generating a DDL File

Before EvoAl can work with your data, it needs a DDL file describing its structure (see the
[Data Description Language](/docs/user/dsl/data-definition-language/)). If you already have an
ARFF file, EvoAl can write a starting DDL file from the attribute declarations of the ARFF file.
The module is named after the relation of the ARFF file. A numeric attribute becomes
`cardinal real data`, a nominal attribute with the values `false` and `true` (in any case)
`nominal boolean data`, and another nominal or a string attribute `nominal string data`. To use a
nominal attribute as an [enum](/docs/user/dsl/data-definition-language/#enums), declare the enum in the
DDL file and replace the line by `data <name> of enum <enum>;`. A date
or relational attribute has no DDL type, and a name that contains `'` or `\` cannot be a DDL
name. The tool then stops with an error and writes no DDL file.

> **Note:** The scale types are not inferred from the data. Always review and adjust the
> generated DDL file before using it in your pipeline, e.g. `quotient` instead of `cardinal`.

```shell
evoal arff-to-ddl input.arff output.ddl [options] [-- EvoAl parameters]
```

From EvoAl 2027.4.0 on, the command `arff-to-ddl` of the launcher `evoal` runs the tool, with the
options of every run, e.g. `--folder <folder>` to run in another folder than the current one or
`--logging INFO` (see [Running EvoAl](/docs/user/running-evoal/#the-launcher-evoal)). The paths are
relative to the folder of the run. The older script, a wrapper of the command, takes the folder
as its first argument:

```shell
bin/evoal-arff-to-ddl.sh <folder> input.arff output.ddl [EvoAl parameters]
```

## Converting an ARFF File

EvoAl's native data format is JSON. You can convert an ARFF file to this format using the
following command. The DDL file is required to correctly interpret the structure of the ARFF
file during conversion: only the attributes it describes are converted. The extension of the
output file selects its format: `.json`, `.csv` or `.arff`.

```shell
evoal convert-arff input.arff specification.ddl output.json [options] [-- EvoAl parameters]
bin/evoal-convert-arff.sh <folder> input.arff specification.ddl output.json [EvoAl parameters]
```

The command `convert-arff` of `evoal` (from EvoAl 2027.4.0 on) and the older script take the
same options and paths as for the DDL file above. The DDL file is loaded with its imports and
checked like every configuration file. An error in it stops the conversion with exit code 3.
Both run the application `convert-arff`, formerly `convert-arff-to-json`.

A missing value (`?`) stays missing:

| Format | A missing value                       | Values that are not missing                      |
| ------ | ------------------------------------- | ------------------------------------------------ |
| JSON   | the feature has no entry in the row   | `0`, `false`, `""`                               |
| CSV    | an empty cell (`1.5,,lab`)            | `0`, `false`, and the quoted empty string `""`   |
| ARFF   | `?`                                   | `0`, `false`, `''`                               |

When EvoAl trains a model, a row with a missing value in a feature that the training uses is
left out, with a warning that gives the number of such rows. Which numbers and booleans a CSV
file may contain is described under [CSV](/docs/user/glossary/#csv) in the glossary.

Both tools record their run in `provenance/<output file name>` in the execution folder, with a
`citations.bib` that cites EvoAl and WEKA (see
[Provenance of a Run](/docs/user/provenance-of-a-run/)).

## Using an ARFF File Directly

Converting your ARFF file is optional. EvoAl can read ARFF files directly wherever a JSON file
would normally be expected, e.g. `learning from [ "data.arff" ]` in a learning task. You will
still need a corresponding DDL file describing the data structure. This approach is useful when
you want to avoid maintaining two copies of your data.

Every feature of the DDL file needs an attribute of its name in the ARFF file, otherwise reading
stops with an error that names the missing attributes. Attributes without a feature are
skipped. A numeric attribute fills a `real` or an `integer` feature (an integer feature only
with whole numbers), a nominal or string attribute a `string` feature or an enum, whose literals are
the values, and a nominal attribute with the values `false` and `true` a `boolean` feature. A value
that the enum does not have stops the run. A file that cannot be read, or a row
that does not fit the header, e.g. an undeclared nominal value, stops the run with the file and
the line named.

## Writing an ARFF File

Wherever EvoAl writes data to a file, a file name ending in `.arff` writes an ARFF file, e.g.
in the conversion above. The relation is named after the file. A real or integer feature
becomes a numeric attribute, a boolean feature a nominal attribute `{false,true}`, an enum a nominal
attribute with its literals, and a string feature a string attribute. A `nominal string` feature therefore becomes a string attribute
without its list of values. Features of other types, such as instances of an Ecore model,
cannot be written. A feature without a value is written as `?`. WEKA stores a missing value as
NaN, so a real value NaN is written as `?` as well. WEKA stores every number as a double, so a
whole number beyond 2^53 does not keep all its digits.

## Compressed Files

An ARFF file can be compressed with GZIP, e.g. `data.arff.gz`, for reading and writing, like
every data file of EvoAl. The extensions are case-insensitive, so `data.ARFF` is an ARFF file as
well.
