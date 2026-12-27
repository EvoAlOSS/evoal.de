---
title: "Blackboard"
permalink: /docs/developer/documentation/blackboard/
---

EvoAl uses a central blackboard in combination with CDI to exchange data between different parts of EvoAl. Every plugin is allowed to add any information to the blackboard. The implementation can be found in `de.evoal.core.api.board.Blackboard`. It maps strings to arbitrary objects. Whenever a new value is set in the blackboard, it fires a CDI event of type `de.evoal.core.api.board.BlackboardEntry` containing the entry's name. `de.evoal.core.api.board.CoreBlackboardEntries` contains the names of the entries of EvoAl's core.

# Setting entries using the command line

A parameter of the form `-B<key>=<value>` binds the string `<value>` to the entry `<key>`, e.g. `-Bcore:main=heuristic-search` selects the application. The command line can set only `core:main` and the entries that a field with `@Commandline` of an installed plugin declares (see [Custom Main](/docs/developer/extending-evoal/custom-main/)). Entries that a plugin binds while it runs need no declaration, e.g. `core:applied-overrides`, the list of the overrides that the application applied to its configuration file, which the record of the run lists.

EvoAl checks all parameters before it binds any of them. A parameter of another form, an unknown key, an unknown level of `core:logging`, and a missing or unknown application end EvoAl with exit code 2 and a message on standard error. For an unknown key, the message proposes the closest known keys. A key given twice keeps its last value, unless its `@Commandline` is `repeatable`: then the entry holds the list of all of its values in the order of the command line, e.g. `core:override` (see [Custom Main](/docs/developer/extending-evoal/custom-main/#overrides-of-the-configuration-file)). EvoAl sets the logging level of `core:logging` before it binds the entries, so that binding them is logged at the chosen level.

# Injecting blackboard bindings

You can access blackboard values using two different mechanisms. First of all, you can request a reference to the blackboard by using the inject annotation:

```java
import jakarta.inject.Inject;

import de.evoal.core.api.board.Blackboard;
import de.evoal.core.api.board.CoreBlackboardEntries;

class Example {
    @Inject
    private Blackboard board;

    public void someMethod() {
        String nameOfMain = board.get(CoreBlackboardEntries.MAIN);

        // do something
    }
}
```

Since you are not interested in the blackboard most of the time, you can directly ask CDI for a binding stored in the blackboard:
```java
import jakarta.inject.Inject;

import de.evoal.core.api.board.CoreBlackboardEntries;
import de.evoal.core.api.cdi.BlackboardValue;

class Example {
    @Inject @BlackboardValue(CoreBlackboardEntries.MAIN)
    private String nameOfMain;
}
```

# Injecting configuration values

Components that are configured by the optimisation configuration can inject a value of it
directly. `entry` names the blackboard entry that holds the configuration, `access` the path of
attributes from its root:

```java
import jakarta.inject.Inject;
import de.evoal.core.api.cdi.ConfigurationValue;
import de.evoal.optimisation.api.board.OptimisationBlackboardEntries;

class Example {
    @Inject
    @ConfigurationValue(entry = OptimisationBlackboardEntries.OPTIMISATION_CONFIGURATION,
                        access = "algorithm.size-of-population")
    private int sizeOfPopulation;
}
```

An optional attribute without a value and without a default injects `null`, and the log gets a
warning that names the attribute, the DL type of its configuration and the path. A primitive injection point (`int`,
`double`, `boolean`) cannot hold `null`, so a missing value there stops the run with a message
that names the attribute and the component instead of injecting 0 or `false`. Use a wrapper
type such as `Integer` for a value that may be missing. A required attribute without a value
is always an error. The data of the problem (`given` in the OL file) is injected the same way,
see [Problem Data](/docs/developer/extending-evoal/problem-data/):

```java
@Inject
@ConfigurationValue(entry = OptimisationBlackboardEntries.OPTIMISATION_CONFIGURATION,
                    access = "problem.problemData")
private Configuration problemData; // null if the problem gives no data
```

A component that gets its configuration as an `EObject` (e.g. in `init`) reads its attributes
with `AttributeHelper.lookup` instead, which treats a missing value the same way, see
[Definitions](/docs/developer/extending-evoal/definitions/).

# Listening for changes

As long as you write a CDI component, you can easily listen to a change in the blackboard by using the correct method signature:

```java
public void listener(@Observes BlackboardEntry entry) {
    // entry.getLabel() names the changed entry, e.g. "core:search-path"
}
```

You can choose the method's name as you want to. The important part is the method's parameter and the `void` type. As it is a method that is called by the CDI runtime, you can ask for any injectable value as a parameter.

# Remark

To avoid collisions between different plugins, you are encouraged to prefix your entries with a custom plugin name followed by a colon. Following this rule, all entries created by EvoAl are starting with `core:`, e.g., `core:main`.
