---
title: "Credits and Licences"
permalink: /docs/user/credits-and-licences/
---

EvoAl builds on many open-source libraries, for instance Xtext for its languages, Weld for
connecting its components, Smile for machine learning and Weka for ARFF files. Every EvoAl
installation can tell you which libraries it contains, under which licence, what EvoAl uses
them for and how to cite them. An EvoAl release also contains the licence texts and notices
that the licences of the libraries require.

## Listing the libraries
Run the following command in your EvoAl installation:

```shell
bash bin/evoal-credits.sh
```

It first shows the version of EvoAl and how to cite EvoAl (and every installed plugin that
asks for a citation). Then it lists every library of the installation, sorted by name. An
entry looks like this:

```
  weka-stable 3.8.6 (nz.ac.waikato.cms.weka:weka-stable)
      Licence:  GPL-3.0-or-later (https://spdx.org/licenses/GPL-3.0-or-later.html)
      Project:  http://www.cs.waikato.ac.nz/ml/weka/
      Used by:  core.arff: Weka: reads ARFF files and extracts their data definitions.
      Cite:     Eibe Frank, Mark A. Hall, Ian H. Witten. The WEKA Workbench. ...
```

- **Licence** is the licence under which EvoAl uses the library, as an
  [SPDX identifier](https://spdx.org/licenses/) with a link to its text. If a library offers
  several licences, it is the one EvoAl has chosen.
- **Used by** names the part of EvoAl that ships the library (`core` or a plugin) and what it
  is used for. A library that several plugins use appears once, with all of them.
- **Cite** appears if the authors of the library ask to be cited.
- **Contains** appears if the jar of the library also contains the code of another library,
  which is then not shipped as a jar of its own. EvoAl's Xtext jar, for example, contains
  Xtext util, because the Java module system does not accept the two original jars side by
  side. The contained library is used under its own licence, which is part of the release.
- **Bundles** appears if the library contains native code with a licence of its own.

If the installation has the language server and `evoal-lang` (`language-server/`), the list then
names the npm packages that they bundle, each with its version, its licence and the file of its
licence and notices in `language-server/licenses/`. If it has Node.js (`node/`), which runs them,
the list ends with Node.js, its version, its licence (MIT) and its licence file `node/LICENSE`.

The list is collected from the files of the installation itself. Therefore, it always
matches the installed version and also contains the libraries of plugins that you have
installed yourself.

The switches `--credits`, `--praise` and `--licenses` do the same when EvoAl is started
directly; `bin/evoal-print-help.sh` lists them.

## Citing EvoAl and the libraries
If you publish results that you obtained with EvoAl, please cite EvoAl and the libraries
whose authors ask for a citation. The following command writes all these citations as
BibTeX, EvoAl's first:

```shell
bash bin/evoal-credits.sh bibtex > evoal-citations.bib
```

The repository and the release also contain the file `CITATION.cff`, which describes how to
cite EvoAl in the [Citation File Format](https://citation-file-format.github.io/).

The literature of the methods that a search, training or pipeline run used is in its
`citations.bib` (see [Provenance of a Run](/docs/user/provenance-of-a-run/#literature)).

## Licence files of a release
Every EvoAl release contains the following files next to the folders `bin`, `modules` and
`plugins`. They are generated from the same data as the list above.

| File | Content |
|---|---|
| `LICENSE.md` | The licence of EvoAl's own code, the Apache License 2.0. |
| `CITATION.cff` | How to cite EvoAl. |
| `licenses/` | The text of every licence of the release, one file per SPDX identifier. |
| `NOTICE` | EvoAl's notice and the notices that the libraries ship (e.g. those of the Apache projects). |
| `sbom.json` | A [CycloneDX](https://cyclonedx.org/) software bill of materials of the release: every EvoAl module and library with version, licence and hashes, including the libraries inside another library's jar. |
| `language-server/licenses/` | One file for each npm package that the language server and `evoal-lang` bundle, with its name, version, licence and the texts of its licence and notice files. |
| `language-server/sbom.json` | The CycloneDX bill of materials of these npm packages. |
| `node/LICENSE` | The licence of Node.js, which runs the language server and `evoal-lang`, with the licences and notices of the libraries that Node.js contains. |
| `node/sbom.json` | The CycloneDX bill of materials of Node.js. |

`licenses/`, `NOTICE` and `sbom.json` of the release also cover the npm packages of the
language server and `evoal-lang` and Node.js. `NOTICE` names each package with its licence and
its file in `language-server/licenses/`, and Node.js with its licence and `node/LICENSE`.

Some libraries of the release, e.g. Smile and Weka, are licensed under the GNU General
Public License. `NOTICE` names them. As a consequence, the release as a whole is distributed
under the terms of the GNU General Public License, while EvoAl's own code remains available
under the Apache License 2.0.

## Credits of your own plugin
A plugin provides the credits of the libraries it ships in two files next to its classes,
`META-INF/evoal/credits.json` and `META-INF/evoal/credits.bib`; the build adds an SBOM and
checks that every shipped library is described. `credits.bib` also holds the sources of the
plugin's DL types (`@Literature`). The
[plugin template](https://github.com/EvoAlOSS/evoal-template)
explains the format in its README, section *Credits of your plugin*.
