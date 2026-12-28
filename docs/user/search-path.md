---
title: "Search Path"
permalink: /docs/user/search-path/
---

As EvoAl uses a domain-specific language that supports an import mechanism, it must find the files that are used. The editor and the command line look up the files slightly differently.

## Visual Studio Code search path
The Visual Studio Code extension for EvoAl 2027.4.0 and later finds the files of the workspace folder and all built-in definitions of your EvoAl installation. Its settings add more folders, see [Settings](/docs/user/installation/#settings).

## Command-line search path
Things are a little easier when working at the command line. EvoAl will find all built-in definitions automatically as they are contained in the program code. If your files are split over several locations on your disk, you can specify an additional search path by specifying the option `--search-path <folder>` of [`evoal`](/docs/user/running-evoal/#the-launcher-evoal), once per folder, or the parameter `-Bcore:search-path=...`. In the parameter, you can add a list of paths that are separated by the OS-specific path separator (`;` on Windows, and `:` on MacOS and Linux). A relative path is relative to the execution folder. From EvoAl 2027.4.0 on, an entry that is missing or no folder is left out with a warning on standard error.

EvoAl looks for an imported file first in the execution folder, then in the folders of the search path in their order, and then among the built-in definitions. It reads every file once, also if several files import it or files import each other. If an imported file cannot be found or read, EvoAl stops and names the file and the file that imports it.
