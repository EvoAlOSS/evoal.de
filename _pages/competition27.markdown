---
title: "Explainable Bio-inspired Ride-Sharing Optimisation for Sustainable Traffic Organisation"
permalink: /pages/competition27
date: 2026-12-16T13:00:00+02:00
author: Bernhard Berger
author_profile: false
toc: true
toc_sticky: true
layout: single
sidebar:
  nav: "competition27"
---
[![Ride-sharing on a city map with ant trails, a particle swarm and explanations](/assets/images/banner-competition27.jpg){: .full}](/pages/competition27)

**This is a proposal for a GECCO'27 competition. It has not been accepted yet.**
{: .notice--warning}

## Updates
We announce all updates on this page and on our Discord server.

* **2026-12-16** Preliminary competition page is online.

## Important Dates
All deadlines are 23:59 (AOE).

| Event | Date |
|---|---|
| Competition opens: material and training scenarios online | 15 January 2027 |
| Leaderboard with automatic evaluation online | 15 February 2027 |
| Deadline for 2-page abstracts | to be announced |
| Notification for 2-page abstracts | to be announced |
| Final version of 2-page abstracts, code publicly available | to be announced |
| Submission deadline for competition entries | 31 May 2027 |
| Announcement of results at the conference | 30 June 2027 |

## Motivation
Optimisation is central to real-world logistical challenges such as resource allocation and
scheduling. While techniques for static optimisation have been studied for several decades, today’s
fast-paced world demands online and dynamic algorithms that can adapt to changing conditions while
still delivering near-optimal solutions. In contrast to offline algorithms, which have full
knowledge of the input in advance, online algorithms receive input sequentially over time. Decisions
must be made incrementally, with no or incomplete knowledge of the future.

On-demand ride-sharing services are an example of online, real-time optimisation challenges
that are subject to dynamic changes in the environment. Platforms such as Uber and Lyft have
developed mobile applications that connect customers with drivers, removing the need for kerbside
hailing and complementing public transport options to offer customers a comfortable, affordable, and
convenient means of travel. With the option of ride-sharing, these benefits are retained while also
allowing a more sustainable means of transport.

Ride-sharing services employ a fleet of drivers to serve dynamically arising customer requests.
These requests are not known in advance by the fleet operator, but users expect quick service. At
the same time, businesses must strike a balance between customer satisfaction, minimising
operational costs to maximise profits, and prioritising sustainability. This problem is NP-hard and
inherently very complex, especially in real-world scenarios, where hundreds of requests must be
coordinated quickly.

In our challenge, we supply the participants with a ‘plug-and-play’ setup environment for the
ride-sharing problem. Participants are requested to develop their own bio-inspired optimisation
algorithm for solving the challenge, for example a genetic algorithm (GA), an evolution strategy
(ES), particle swarm optimisation (PSO), ant colony optimisation (ACO) or genetic programming (GP).
If you are unsure whether your algorithm is suitable, feel free to contact the organisers.
Algorithms can be easily implemented within the setup environment by extending existing interfaces,
which abstract away from the fine details of the simulation and define core functionalities an
algorithm must provide. This allows participants to focus on the optimisation logic without getting
bogged down by the details of the simulation itself.

## Explainability
As explainability is a rising concern both in research and in the real world, our simulation will
request explanations for the optimiser's decisions while it runs. For example, the operator may ask
why the optimiser declined a profitable request, or a customer may ask why she is served later than
expected or why her group has to be split up.

## Scenarios and Leaderboard
There is a single track: ride-sharing in a dynamic environment. Vehicles may pick up several
customers at once, and the simulation changes traffic conditions while it runs, such as traffic jams
and spontaneous road closures, which affect driving times during optimisation.

We provide training scenarios from four different cities and areas, so that participants can test
their optimisers. From 15 February 2027, participants can also submit their optimiser to a
leaderboard. The leaderboard evaluates the three metrics throughput, pickup wait time and
CO<sub>2</sub> emissions automatically and checks that explanations are present, but not their
quality. Its test scenarios come from the same four cities and areas and are drawn from the same
scenario descriptions as the final judging scenarios, but they are not identical to them.

## Submission Process
For submission, please prepare a Docker container that we can build and run to evaluate your
optimiser. Entries whose container does not build or run are not ranked. We will publish the details
on the container together with the material. The submission itself can be done by mail. Please send
us a mail containing all necessary links to <tt>xrideopt</tt> at <tt>informatik.uni-bremen.de</tt>.
With your final submission, please include a short description of your optimiser and of how it
derives explanations, so that we understand what your entry does (unless you submit a 2-page abstract, see next paragraph).

Optionally, you can publish your entry as a 2-page abstract in the GECCO'27 Companion proceedings.
We encourage you to describe your algorithm, your techniques for deriving explanations, and
preliminary results from the leaderboard. Abstracts are submitted through the GECCO submission
system. For the deadlines, see [Important Dates](#important-dates).

## Dissemination
To take part in the competition, you do not have to make your code open source. You share it with us
in your Docker container, and we run it to compute the metrics, which is sufficient for
reproducibility. We nevertheless encourage you to make your code as openly available as possible,
for example on [Zenodo](https://zenodo.org). We will not publish your code in any way, and we will
use LLMs neither on your code nor to rate your explanations.

If you submit a 2-page abstract to the GECCO'27 Companion proceedings, your code must be openly
available, in line with GECCO's push towards open science and reproducibility. For the review,
submitting the code for evaluation is sufficient. Upon acceptance, you must make it publicly
available with the final version of your abstract.

We will invite all participants to contribute to a journal or conference publication about the
results of the competition.

## Prizes
We will award the prize money sponsored by ACM and are currently looking for additional
sponsors to increase the prize money and will update this page as soon as new sponsors join.

## Evaluation Environment
We provide participants with a simulation framework that visualises their algorithm's behaviour. It
additionally allows participants to 'play around' a bit before testing on the provided training
scenarios. A video demonstrating the simulation environment will follow.

## Judging
Optimisers are scored on service quality (throughput and journey time), operating cost
(CO<sub>2</sub> emissions) and the quality of their explanations. Entries are judged and ranked as
follows:

1. The submitted Docker container must be functional and runnable.
2. We run each submission on ten testing scenarios from each of four different cities and areas, 40
   scenarios in total.
3. The three metrics throughput, journey time and operating cost are averaged over the
   10 scenarios and then normalised based on the cities. Each makes up 20% of the final score, 60% together.
4. Three experts per submission judge the quality of the explanations against a set of rating
   criteria that we publish in advance, without the help of LLMs. This makes up the remaining 40% of
   the final score.
5. Entries are ranked by their final score. Entries with the same score share a place.

The simulation reports further metrics, such as journey time, driven distance and operational cost,
to help you analyse and improve your optimiser. They do not count towards the score.

The simulation considers a fixed operational period of **24 hours**. Any request that is not fully
fulfilled by the end of this 24-hour period is automatically considered unsuccessful, modelling the
operational constraints of a typical ride-sharing operator.

More details on the metrics will follow on a separate page.


## How to get started
After the competition start, we will add links to the detailed documentation, the Docker 
containers, and the training scenarios. On 15. February, we will link the leaderboard to
a GitLab project, which we will link here once it is published. We will provide a text tutorial and
a video that shows how to implement a simple optimiser in Java and in Python, to help participants
get started and ease troubleshooting. We will release them on this page once the competition is
accepted. Additionally, we'll hold an online Q&A session at the start of the competition.
Participants can contact us via our Discord server or the mailing list if they encounter any
problems.

## Acknowledgements
The challenge is supported by the DFG-funded
[Research Training Group CAUSE](https://rtg-cause.github.io). The prize money is sponsored by
[ACM SIGEVO](https://sig.sigevo.org/HomePage).
