---
title: "EvoAl"
permalink: /
layout: splash
classes: wide
excerpt: "Describe your data, your problem and your algorithm in a few readable files.
  EvoAl checks the configuration against your data and runs it: evolutionary algorithms,
  particle swarms, CMA-ES, surrogate models and data generation without writing code."
header:
  overlay_color: "#164c99"
  landscape: true
  actions:
    - label: "Get started"
      url: "/pages/quickstart"
    - label: "See the examples"
      url: "/pages/examples"

feature_row:
  - title: "Languages, not code"
    excerpt: "Five small domain-specific languages describe the whole workflow: data, problem,
      algorithm, training of surrogate models and generation of data. Standard workflows need
      no programming."
    url: "/pages/features#five-languages-one-workflow"
    btn_label: "The languages"
    btn_class: "btn--primary"
  - title: "Checked before it runs"
    excerpt: "Every algorithm and operator states what it needs, for example bounds for the
      variables it changes. EvoAl checks your configuration against your data before the
      search starts, not after hours of computation."
    url: "/pages/features#checked-configurations"
    btn_label: "How it works"
    btn_class: "btn--primary"
  - title: "Reproducible by design"
    excerpt: "The configuration names every component of a run, and a seed repeats a run
      exactly. Each run stores its configuration, its environment and the literature of the
      methods it used, ready for an artifact evaluation."
    url: "/pages/features#reproducible-runs"
    btn_label: "What a run records"
    btn_class: "btn--primary"

persona_row:
  - title: "For applied researchers"
    image_path: "/assets/images/applied.png"
    alt: "Applied researcher pictogram."
    excerpt: "You know your domain, not every detail of evolutionary computation. Describe your
      data and your goal, and EvoAl finds good solutions or learns a surrogate of your
      experiment or simulation."
    url: "/pages/quickstart"
    btn_label: "Quickstart"
    btn_class: "btn--inverse"
  - title: "For optimisation researchers"
    image_path: "/assets/images/optimisation.png"
    alt: "Optimisation researcher pictogram."
    excerpt: "Compare algorithms on benchmark functions with repeated runs, fixed seeds and
      statistics per iteration. Combine optimisers with surrogates, constraint handling and
      noisy evaluations."
    url: "/pages/features"
    btn_label: "Features"
    btn_class: "btn--inverse"
  - title: "For contributors"
    image_path: "/assets/images/contributor.png"
    alt: "EvoAl contributor pictogram."
    excerpt: "Add an operator, an algorithm or a fitness function as a plugin. EvoAl extends
      its languages with your components, and users only copy your plugin into their
      installation."
    url: "https://gitlab.informatik.uni-bremen.de/evoal/source/evoal-template"
    btn_label: "Plugin template"
    btn_class: "btn--inverse"
---

{% include feature_row %}

## Describe it, run it

This is the complete optimisation of the example `ea-basic`. It searches the minimum of the
Rastrigin function in five variables, a standard benchmark with a local minimum at every
integer point. A second file, `search.ddl`, declares the five variables with their bounds.

```evoal
module 'search' {
  specify problem 'rastrigin' {
    search for data 'x:0', data 'x:1', data 'x:2', data 'x:3', data 'x:4'

    map with 'benchmark-function' {
      'benchmarks' := [
        'benchmark-configuration' {
          function := rastrigin {};
          reads := [data 'x:0', data 'x:1', data 'x:2', data 'x:3', data 'x:4'];
          writes := [data 'y:0'];
        }
      ];
    }

    and minimise data 'y:0'

    document ['candidates-per-iteration' {}, 'best-candidate-per-iteration' {}].
  }

  configure 'evolutionary-algorithm' for 'rastrigin' {
    'size-of-population' := 40;
    'number-of-offspring' := 40;
    'initialisation' := 'random-population' {};

    genotype := genotype {
      chromosomes := [
        'double-chromosome' {
          features := [data 'x:0', data 'x:1', data 'x:2', data 'x:3', data 'x:4'];
          recombination := [ 'sbx-crossover' { probability := 0.9; } ];
          mutation := [ 'polynomial-mutation' {} ];
        }
      ];
    };

    'parent-selection' := 'tournament-selection' { size := 3; };
    replacement := 'plus-replacement' {
      selection := 'elite-selection' {
        count := 2;
        rest := 'tournament-selection' { size := 2; };
      };
    };

    'comparator' := 'numeric-comparator' {};
    'optimisation-function' := 'problem-function' {};
    'stopping-criteria' := [ 'iteration-count' { 'maximum-iterations' := 100; } ];
  }
}
```

One command runs it: `EVOAL_SEED=42 bash 01-run-search.sh`. The best value falls from 52 to
0.0098 within 100 generations, and the population gathers around the optimum at the origin.

![Best value per generation on a logarithmic scale, falling from 52 to 0.0098, and the population of two variables in generations 0, 3, 6 and 100, which gathers around the origin.](/assets/images/ea-basic-convergence.svg){: .align-center}

Besides the results, the run writes `citations.bib` with the literature of the methods it
used and a folder `provenance` with the configuration and the environment of the run.
Exchange the evolutionary algorithm for CMA-ES, a particle swarm or simulated annealing by
changing the `configure` block. The problem stays the same.

<a href="/pages/quickstart" class="btn btn--primary btn--large">Run it yourself in five minutes</a>

## Who EvoAl is for

{% include feature_row id="persona_row" %}

## News

<ul class="news">
{% for item in site.data.news limit: 5 %}
  <li><span class="news__date">{{ item.date }}</span> <span class="news__text">{{ item.text | markdownify | remove: '<p>' | remove: '</p>' | strip }}</span></li>
{% endfor %}
</ul>

## Open source and citable

EvoAl is open-source research software under the
[Apache License 2.0](https://gitlab.informatik.uni-bremen.de/evoal/source/evoal-core/-/blob/develop/LICENSE.md).
It is developed at the University of Bremen, the DFKI and the Hamburg University of Technology,
and it is the basis of [several publications](/pages/publications). If you use EvoAl in your
research, please [cite it](/pages/publications#how-to-cite-evoal).
