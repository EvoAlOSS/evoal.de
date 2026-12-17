---
title: "Extending EvoAl"
permalink: /docs/developer/extending-evoal/
---

How to extend EvoAl with a plugin of your own.

* [Custom Main](/docs/developer/extending-evoal/custom-main/): an application of your own that EvoAl starts.
* [Definitions](/docs/developer/extending-evoal/definitions/): the DL types that configure your extension.
* [Optimisation Algorithm](/docs/developer/extending-evoal/optimisation-algorithm/): an optimisation algorithm on EvoAl's step model.
* [Problem Data](/docs/developer/extending-evoal/problem-data/): a type of data that a problem gives with `given`, and its provider.

## Runs outside a release

From EvoAl 2027.4.0 on, a run reads its configuration files with the Node.js and the `evoal-lang`
of the release. A run outside a release, e.g. in the tests of a plugin or from an IDE, needs the
environment variable `EVOAL_LANG_HOME` instead. It names a folder with `node/` and
`language-server/`, e.g. a release of EvoAl, whose Node.js and `evoal-lang` then read the
configuration files.
