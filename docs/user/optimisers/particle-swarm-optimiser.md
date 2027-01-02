---
title: "Particle Swarm Optimiser (PSO)"
permalink: /docs/user/optimisers/particle-swarm-optimiser/
---

Particle swarm optimisation (PSO, Kennedy and Eberhart 1995, https://doi.org/10.1109/ICNN.1995.488968) moves a swarm of particles through
the search space. Every particle is a candidate with a velocity. It is drawn towards the best
position it has found itself and the best position of its neighbours. This page describes the
concepts. The configuration (swarms, movers, topologies, boundary handling, inertia) is in the section
[Particle Swarm Optimisation](/docs/user/dsl/optimisation-language/#particle-swarm-optimisation) of the
Optimisation Language.

## Search space

A particle's position is a candidate, its velocity has one component per search variable. The
movers add velocities to positions, so the search variables must be real-valued and of at least
cardinal scale. Every variable needs a lower and an upper boundary, which limit the positions
and the velocities. A configuration with other variables is rejected when it is loaded.

## One iteration

```mermaid
flowchart LR
  move[Move every particle] --> keep[Keep it within the boundaries]
  keep --> evaluate[Evaluate all particles]
  evaluate --> best[Update the personal bests]
  best --> move
```

The initial positions come from the `'initialisation'`, the initial velocities from the mover
([start velocity](#start-velocity)). In every iteration, the mover computes the new velocity of every particle from its velocity, its
personal best and the personal bests of its neighbours, and limits every component to a fraction
of the range of its variable. The new position is the old one plus the velocity. The boundary
handling keeps the position between the smallest and the largest valid position of its variable,
so never on an excluded bound. All particles move in parallel, and then all particles are evaluated
(also in parallel, see [Optimisers](/docs/user/optimisers/#running-a-search-in-parallel)). A particle
whose new position is better than its personal best keeps it as its new personal best. The best
personal best of the swarm is the result of the run (`bestSoFar` in the memory model).

## Memory model

The memory model records every particle in every iteration. A particle that moved is a
`mutation` of its individual of the previous iteration, a particle that kept its values an
`identity`. Every move also records the personal bests it used as relationships of the kind
`influence`, with the role as the property `role`:

| Mover | Influences |
|---|---|
| `inertia-weight-mover`, `constriction-factor-mover`, `attractive-repulsive-mover` | `personal-best` (the particle's own) and `neighbourhood-best` (the best personal best of its neighbours) |
| `fips-mover` | `neighbour` with the personal bests of all neighbours, each neighbour once |

The targets are the individuals whose positions became these personal bests, so they can belong
to any earlier iteration. By default a particle is a member of its own neighbourhood: the
neighbourhood best can be its own personal best, and the neighbours of FIPS include the particle
itself. With `'self-included' := false` of the topology, neither names the particle's own personal
best. In the repulsion phase of ARPSO the same personal bests repel the particle, and the memory
model records them with the same roles. A move that is undone because the evaluation budget ran
out has no influences. The steps of an iteration record no outputs, because the particles are the
state of the algorithm.

## Movers

For every variable, with the position x, the velocity v, the personal best p, the best personal
best g of the neighbours and uniform random numbers r1 and r2 in [0, 1), drawn for every variable:

| Mover | New velocity |
|---|---|
| `inertia-weight-mover` | w v + c1 r1 (p - x) + c2 r2 (g - x), the update of Kennedy and Eberhart (1995) with the inertia weight w of Shi and Eberhart (1998, https://doi.org/10.1109/ICEC.1998.699146), the "PSO with inertia" of Poli, Kennedy and Blackwell (2007, https://doi.org/10.1007/s11721-007-0002-0) |
| `constriction-factor-mover` | χ (v + c1 r1 (p - x) + c2 r2 (g - x)) with the constriction factor χ = 2 / \|2 - φ - √(φ² - 4φ)\| and φ = c1 + c2 > 4 (Clerc and Kennedy 2002, https://doi.org/10.1109/4235.985692). φ = 4.1 gives χ ≈ 0.7298 |
| `fips-mover` | χ (v + (φ / K) Σ_k r_k (p_k - x)) over the personal bests p_k of all K neighbours, χ as above with the given φ > 4 (fully informed particle swarm, Mendes, Kennedy and Neves 2004, https://doi.org/10.1109/TEVC.2004.826074) |
| `attractive-repulsive-mover` | w v + d (c1 r1 (p - x) + c2 r2 (g - x)) with d = 1 in the attraction phase and d = -1 in the repulsion phase, the attractive and repulsive PSO (ARPSO) of Riget and Vesterstrøm (2002, EVALife Technical Report 2002-02, University of Aarhus) |

Every mover limits every velocity component to [-δ (u - l), δ (u - l)] with the boundaries l and u
of its variable and δ = `'maximum-velocity-fraction'` in (0, 1], the velocity clamping of
Engelbrecht (2007, eq. 16.18, p. 304, https://doi.org/10.1002/9780470512517). The name is EvoAl's:
Engelbrecht gives only the symbol δ and calls the value problem-dependent, so it has no default.
1.0 is the full range, 0.5 the limit of Zhang and Xie (2003, https://doi.org/10.1109/ICSMC.2003.1244483)
and Zhang, Xie and Bi (2004, https://doi.org/10.1109/CEC.2004.1331185). The constriction factor and
FIPS need no limit in their sources. EvoAl limits their velocities as well, which Eberhart and Shi
(2000, p. 88, https://doi.org/10.1109/CEC.2000.870279) recommend for the constriction factor.

The inertia weight w of `inertia-weight-mover` and `attractive-repulsive-mover` falls linearly
from `'inertia-start'` to `'inertia-end'` within `'inertia-iterations'` moves and then stays at
`'inertia-end'`: w(k) = start + min(k, N) / N (end - start) for the move k, counted from 1. So
`'inertia-start'` is the weight before the first move, the first move uses w(1), and the move N is
the first with `'inertia-end'`. Eberhart and Shi (2000) let the weight fall from 0.9 at the beginning
of the run to 0.4 at its end. A falling inertia lets the swarm explore first and converge later.
Both weights are greater than -1. For a constant weight, -1 < w < 1 is necessary for a stable
swarm, and the stable region also depends on c1 + c2 (Trelea 2003,
https://doi.org/10.1016/S0020-0190(02)00447-7, Poli 2009 for c1 = c2,
https://doi.org/10.1109/TEVC.2008.2011744). At φ = 4 the constriction factor is 1 and
constricts nothing, so φ is greater than 4.

The `attractive-repulsive-swarm` measures the diversity of the swarm before every move: the mean
distance of the particles from their centre relative to the diagonal of the box that the
boundaries of the search variables span. Below `'diversity-low'` it switches the mover to
repulsion, above `'diversity-high'` back to attraction, so a swarm that has collapsed spreads out
again. Its particles move in parallel as in the `default-swarm`. The thresholds default to 0.000005
and 0.25, the values of Riget and Vesterstrøm (2002, p. 5), who took them from Ursem (2002,
https://doi.org/10.1007/3-540-45712-7_45) and found them reasonable in preliminary tests. The
diversity is at most 0.5 (Ursem 2002, p. 467). EvoAl concludes that both thresholds lie in
[0, 0.5), and `'diversity-low'` is less than `'diversity-high'`. A higher `'diversity-high'` would
never be reached, and the swarm would repel to the end of the run. The `attractive-repulsive-mover` and the `attractive-repulsive-swarm` require
each other.

## Start velocity

Every mover needs a `'velocity-initialisation'`, the velocity with which a particle starts. It has no
default, since the sources disagree and every choice changes the first moves. The values are the
three schemes of Helwig (2010, p. 16):

| Start velocity | Value for a variable with the boundaries l and u |
|---|---|
| `zero` | 0, recommended by Engelbrecht (2007, p. 297) |
| `uniform` | uniform in [-δ (u - l), δ (u - l)] with δ = `'maximum-velocity-fraction'` |
| `half-diff` | (z - x) / 2 with the start position x and a position z drawn uniformly within the boundaries |

Eberhart and Shi (2000), Clerc and Kennedy (2002) and Poli, Kennedy and Blackwell (2007) start with
random velocities. The start velocity is not limited, so `half-diff` can exceed the limit for
δ < 0.5. The velocity of the first move is limited as always.

## Boundary handling

Every mover needs a `'boundary-handling'`, which has no default, since every choice changes the
moves. Each boundary handling repairs the position and updates the velocity component, in the
terms of Helwig (2010, pp. 29-31, https://nbn-resolving.org/urn:nbn:de:bvb:29-opus-19334). The names
are EvoAl's own, as in the boundary handling of the evolutionary algorithm.

| Boundary handling | Position | Velocity |
|---|---|---|
| `wrap` | enters the range from the other side, the repair that Padhye, Deb and Mittal (2012, section 2.1.2, https://doi.org/10.1007/978-81-322-1038-2_25) call "Periodic", in the variant with the velocity unchanged. Helwig has no term for it | kept (Unmodified) |
| `bounce` | reflected at the boundary (Reflect) | negated (Invert) |
| `stick` | set to the largest or smallest valid position (Nearest) | set to 0 (Zero) |

`wrap` is not the Periodic mode of Zhang and Xie (2003, https://doi.org/10.1109/ICSMC.2003.1244483),
which evaluates the position mapped into the range and leaves the particle outside. No boundary
handling puts a position onto an excluded bound.

## Topologies

The topology decides which particles are the neighbours of a particle. It has no default, since
every topology changes the search and the literature agrees on none.
`'topology' := 'global-topology' {};` is the one of Kennedy and Eberhart (1995).

| Topology | Neighbours besides the particle itself |
|---|---|
| `global-topology` | all particles (gbest of Kennedy and Eberhart 1995) |
| `ring-topology` | the `'number-of-neighbours'` k nearest particles on a ring of all particles, k/2 on each side. k is even, at least 2 and smaller than the swarm (Kennedy and Mendes 2002, https://doi.org/10.1109/CEC.2002.1004493) |
| `wheel-topology` | the particle 0 has all particles as neighbours, every other particle the particle 0. Kennedy and Mendes (2002) call it "star", Engelbrecht (2007) calls it "wheel" and uses "star" for the global topology |
| `von-neumann-topology` | the particles to the left, to the right, above and below on a grid that wraps around at its edges, each once (Kennedy and Mendes 2002, Mendes, Kennedy and Neves 2004). The grid has as many rows as the largest divisor of the swarm size that is not larger than its square root, e.g., 4 rows of 5 particles for 20 particles |

A global topology spreads the best position fast and converges fast. A ring spreads it slowly
and keeps the swarm diverse for longer. For the `fips-mover` the global topology was among the worst
in the study of Mendes, Kennedy and Neves (2004, p. 210), so the ring or the von Neumann topology is
recommended.

Every topology has the attribute `'self-included'`. By default (`true`) the particle itself is one
of its neighbours, the usual definition (Clerc and Kennedy 2002, p. 58). With `false` it is not. The
movers with a neighbourhood best keep their term of the personal best then, and only g comes from
the other particles. In the `fips-mover` the personal best of the particle is no term of the move.
Mendes, Kennedy and Neves (2004) call these variants "U", Kennedy and Mendes (2002) "without self". A
swarm of one particle would have no neighbours, so it needs `true`.

## Examples

* [pso-basic](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.pso/src/main/examples/pso-basic): the inertia weight mover with a falling inertia
* [pso-topologies](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.pso/src/main/examples/pso-topologies): a global and a ring topology in one run
* [pso-arpso](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.pso/src/main/examples/pso-arpso): switching between attraction and repulsion

The README of the plugin
[de.evoal.optimisation.pso](https://github.com/EvoAlOSS/evoal-core/tree/develop/src/evoal/plugins/de.evoal.optimisation.pso)
gives the details and the literature.
