# Genetic Planner — User Journey and Application Structure

## 1. Purpose

This document defines the main user journey and application structure of **Genetic Planner**.

The objective is to provide a simple guided workflow that allows users to define a planning problem, configure its constraints, generate an optimized schedule, and review the resulting solution without requiring knowledge of genetic algorithms.

The application follows the main flow:

```text
Dashboard
    ↓
New Planning
    ↓
Choose Template
    ↓
Configure Problem
    ↓
Configure Constraints
    ↓
Review
    ↓
Generate
    ↓
Results
```

The same workflow is shared by all planning scenarios. Templates adapt terminology, default values, forms, and constraints without changing the underlying application structure.

---

## 2. UX Principles

The application should follow the following principles:

### Guided configuration

Planning problems can contain many entities and constraints. The application should guide the user through the configuration instead of presenting all options at once.

### Domain-friendly terminology

Users should interact with concepts familiar to their planning scenario.

For example, the Academic template may display:

```text
Teachers
Student Groups
Classes
Classrooms
Teaching Periods
```

while internally these concepts are mapped to:

```text
Resources
Activities
Locations
TimeSlots
```

The Work Shift template may display:

```text
Employees
Work Assignments
Workplaces
Shifts
```

The generic domain model remains hidden from users when domain-specific terminology improves usability.

### Progressive disclosure

Advanced options should only be displayed when necessary.

The default workflow should allow a schedule to be generated without requiring the user to understand genetic algorithm parameters.

### Early validation

Configuration errors should be detected as early as possible instead of waiting until schedule generation.

### Explainable results

The application should not only show the generated schedule but also provide information about its quality, especially hard and soft constraint violations.

---

# 3. Happy Path

The main happy path is:

```text
Dashboard
    │
    ▼
New Planning
    │
    ▼
Choose Template
    │
    ▼
Configure Problem
    │
    ▼
Configure Constraints
    │
    ▼
Review
    │
    ▼
Generate
    │
    ▼
Results
```

The expected user actions are:

1. User opens the application.
2. User selects **New Planning**.
3. User selects a planning template.
4. User enters the planning problem information.
5. User configures hard and soft constraints.
6. User reviews the complete configuration.
7. User starts schedule generation.
8. Genetic Planner executes the optimization process.
9. User receives the generated schedule.
10. User reviews the schedule and its quality information.

---

# 4. Step 1 — Dashboard

## Purpose

Provide the entry point to Genetic Planner and allow
users to create, manage and revisit planning problems.

## Information displayed

The Dashboard contains:

- Application name and short description.
- New Planning primary action.
- Persisted planning problems.
- Actions for opening and deleting planning problems.
- Access to previously generated optimization results.

Example:

    Genetic Planner

    Dashboard

    Generate optimized schedules using genetic algorithms.

                              [ + New Planning ]

    Computer Science Timetable
    Academic Scheduling

    [ Open ] [ View results ] [ Delete ]

## Access to Persisted Results

The View results action is available when the planning
has a persisted optimization result.

Result availability is independent of feasibility.

Both feasible and infeasible results can be inspected.

Users can also access the persisted result from the
Planning Details page.

Opening an existing result does not execute the
Genetic Engine again.

Updating a planning configuration invalidates its
previous optimization result.

## Dashboard States

The Dashboard distinguishes between:

- Loading persisted planning problems.
- No planning problems available.
- Successfully retrieved planning problems.
- Planning retrieval failure.

When retrieval fails, the user receives an understandable
error message and an explicit retry action.

An empty planning list is not considered an error.

## Planning Deletion

Deleting a planning requires explicit user confirmation.

While deletion is in progress, conflicting dialog actions
are disabled.

If deletion is confirmed, the Dashboard is updated and
a success notification is displayed.

If the deletion outcome is uncertain, the application
provides an explicit status verification action.

The deletion recovery workflow is described in
[Planning Deletion Error](#1610-planning-deletion-error).

---

# 5. Step 2 — New Planning / Choose Template

## Purpose

Allow the user to select the type of planning problem.

## Templates

Initially:

### Academic Scheduling

Priority:

```text
MUST
```

Used to generate academic timetables.

### Work Shift Scheduling

Priority:

```text
SHOULD
```

Used to generate employee work schedules.

The architecture should allow additional templates in the future.

## Information displayed

Each template should show:

* Template name.
* Short description.
* Main concepts involved.
* Example use case.

Example:

```text
┌──────────────────────┐
│ Academic Scheduling  │
│                      │
│ Create optimized     │
│ academic timetables. │
│                      │
│ Teachers             │
│ Student groups       │
│ Classes              │
│ Classrooms           │
│                      │
│      [ Select ]      │
└──────────────────────┘
```

```text
┌──────────────────────┐
│ Work Shift           │
│ Scheduling           │
│                      │
│ Generate employee    │
│ work schedules.      │
│                      │
│ Employees            │
│ Work assignments     │
│ Shifts               │
│ Workplaces           │
│                      │
│      [ Select ]      │
└──────────────────────┘
```

---

# 6. Step 3 — Configure Problem

## Purpose

Collect the information required to create the `PlanningProblem`.

The exact terminology and fields depend on the selected template.

The configuration should be divided into manageable sections rather than displaying one large form.

---

## 6.1 Academic Scheduling Configuration

The Academic template should guide the user through the following information.

### General Information

* Planning name.
* Start date.
* End date.

Example:

```text
Planning name: First Semester Schedule
Start date:    14/09/2026
End date:      18/09/2026
```

### Teachers

For each teacher:

* Name.
* Identifier.
* Optional metadata.

Example:

```text
Ana López
Pedro García
Laura Martín
```

Internally:

```text
ResourceType = TEACHER
```

### Student Groups

For each group:

* Name.
* Identifier.

Example:

```text
1A
1B
2A
```

Internally:

```text
ResourceType = STUDENT_GROUP
```

### Classrooms

For each classroom:

* Name.
* Capacity, when relevant.

Example:

```text
Classroom 101
Classroom 102
Laboratory
```

Internally:

```text
Location
```

### Teaching Periods

The user defines the available scheduling periods.

Example:

```text
Monday    09:00 – 10:00
Monday    10:00 – 11:00
Monday    11:00 – 12:00

Tuesday   09:00 – 10:00
...
```

Internally:

```text
TimeSlot
```

### Classes / Activities

The user defines the activities that must be scheduled.

For each activity:

* Name.
* Teacher requirement.
* Student group.
* Allowed classrooms, when applicable.
* Allowed teaching periods, when applicable.

Example:

```text
Mathematics — 1A — Ana
English     — 1A — Pedro
Physics     — 2A — Laura
```

Repeated lessons are represented internally as independent atomic activities.

---

# 7. Academic Happy Path

The complete Academic flow is:

```text
Dashboard
    ↓
New Planning
    ↓
Academic Scheduling
    ↓
General Information
    ↓
Teachers
    ↓
Student Groups
    ↓
Classrooms
    ↓
Teaching Periods
    ↓
Classes
    ↓
Constraints
    ↓
Review
    ↓
Generate
    ↓
Academic Timetable
```

Example scenario:

```text
Teachers
    Ana
    Pedro

Student Groups
    1A

Classrooms
    Classroom 101
    Classroom 102

Teaching Periods
    Monday 09:00
    Monday 10:00
    Tuesday 09:00
    Tuesday 10:00

Classes
    Mathematics 1A — Ana
    Mathematics 1A — Ana
    English 1A — Pedro
    English 1A — Pedro
```

The template transforms this configuration into the generic `PlanningProblem`.

---

# 8. Work Shift Scheduling Configuration

The Work Shift template uses the same application workflow but adapts its terminology.

## General Information

* Planning name.
* Start date.
* End date.

Example:

```text
Planning name: Reception Weekly Schedule
Start date:    14/09/2026
End date:      20/09/2026
```

## Employees

For each employee:

* Name.
* Identifier.
* Optional metadata.

Internally:

```text
ResourceType = EMPLOYEE
```

## Workplaces

Optional locations where work assignments occur.

Examples:

```text
Reception
Support Desk
Office
```

Internally:

```text
Location
```

## Shifts / Time Periods

Available work periods.

Examples:

```text
Monday Morning     08:00 – 14:00
Monday Afternoon   14:00 – 20:00
Tuesday Morning    08:00 – 14:00
Tuesday Afternoon  14:00 – 20:00
```

Internally:

```text
TimeSlot
```

## Work Assignments

The activities that need to be covered.

Examples:

```text
Monday Morning Reception
Monday Afternoon Reception
Tuesday Morning Reception
Tuesday Afternoon Reception
```

Internally:

```text
Activity
```

Each activity defines the required employee resources and optional workplace.

---

# 9. Work Shift Happy Path

The Work Shift flow is:

```text
Dashboard
    ↓
New Planning
    ↓
Work Shift Scheduling
    ↓
General Information
    ↓
Employees
    ↓
Workplaces
    ↓
Shifts
    ↓
Work Assignments
    ↓
Constraints
    ↓
Review
    ↓
Generate
    ↓
Work Schedule
```

Example:

```text
Employees
    Ana
    Laura
    Pedro

Workplaces
    Reception

Shifts
    Monday Morning
    Monday Afternoon
    Tuesday Morning
    Tuesday Afternoon

Work Assignments
    Monday Morning Reception
    Monday Afternoon Reception
    Tuesday Morning Reception
    Tuesday Afternoon Reception
```

Again, the template transforms these concepts into the same generic `PlanningProblem` used by the Academic template.

---

# 10. Step 4 — Configure Constraints

## Purpose

Allow the user to define the rules that the generated schedule should respect.

Constraints are divided into:

```text
Hard Constraints
Soft Constraints
```

The UI should clearly explain the difference.

### Hard Constraints

Rules that should not be violated.

Examples:

```text
✓ Avoid resource overlaps
✓ Respect resource availability
✓ Respect required resources
✓ Maximum assignments
```

### Soft Constraints

Preferences that improve schedule quality but may be violated if necessary.

Examples:

```text
○ Prefer morning periods
○ Minimize consecutive assignments
○ Balance workload
```

Templates should provide sensible default constraints so the user does not need to configure every rule manually.

For each constraint, the interface should show:

* Name.
* Short description.
* Hard or Soft classification.
* Affected entity or entities.
* Configuration parameters, when necessary.
* Weight or importance for configurable soft constraints, when exposed to the user.

Advanced weighting options may remain hidden in the MVP unless required.

---

# 11. Step 5 — Review

## Purpose

Allow the user to verify the planning problem before executing the Genetic Engine.

The Review page should summarize the complete configuration.

Example for Academic Scheduling:

```text
Academic Schedule

Planning Horizon
14/09/2026 — 18/09/2026

Resources
2 Teachers
1 Student Group

Activities
4 Classes

Time Slots
20 available periods

Locations
2 Classrooms

Constraints
4 Hard Constraints
2 Soft Constraints
```

The page should provide access to each configuration section for corrections.

Example:

```text
Teachers          2      [Edit]
Student Groups    1      [Edit]
Classes           4      [Edit]
Time Slots       20      [Edit]
Classrooms        2      [Edit]
Constraints       6      [Edit]
```

The main action is:

```text
[ Generate Schedule ]
```

## Complete Configuration Validation

The Review step validates the complete wizard configuration
before allowing schedule generation.

Validation includes:

- Required configuration information.
- Planning horizon consistency.
- Resource and activity configuration.
- Teaching periods and locations.
- Entity reference consistency.
- Constraint parameters.
- Optimization parameters.

Validation issues are grouped by configuration section.

The user can navigate directly to the affected section,
correct the configuration and return to Review.

Previously entered information is preserved while
navigating between configuration steps.

Complete frontend validation is performed again before
submitting the generation request.

The backend independently validates the planning structure
before persistence and its generation readiness before
executing the Genetic Engine.

A valid configuration does not guarantee that a feasible
schedule will be found.
---

# 12. Step 6 — Generate

## Purpose

Execute the Genetic Engine.

The user should not need to configure genetic algorithm parameters in the normal workflow.

The application should use a predefined optimization configuration, such as:

```text
Balanced
```

Advanced configurations such as:

```text
Fast
Balanced
Exhaustive
```

may be exposed as an optional setting.

## Information displayed during generation

The UI should communicate that optimization is in progress.

Example:

```text
Generating schedule...

Optimizing assignments and constraints.

[ Progress indicator ]
```

Technical details such as chromosome representation, crossover, mutation, or Jenetics internals should not be required for normal users.

### Implemented Generation Workflow

The generation workflow first persists the validated planning
configuration and then requests initial schedule generation.

The generation dialog distinguishes between:

- Saving the planning configuration.
- Generating the schedule.
- Checking the server state.
- Recovering an interrupted operation.

An indeterminate progress indicator is displayed during active
operations.

Repeated submissions and accidental dialog dismissal are prevented.

Successful generation automatically opens the Results page.

The optimization result is retrieved from the backend rather than
being maintained exclusively in frontend state.

---

# 13. Step 7 — Results

## Purpose

Present the generated schedule and allow users to
understand its quality, feasibility and assignments.

The Results interface is independent of the selected
planning template.

It combines an optimization summary with graphical
and tabular schedule representations.

## 13.1 Solution Quality

The optimization summary displays:

- Feasibility.
- Fitness.
- HARD constraint violations.
- SOFT constraint violations.
- SOFT penalty.
- Execution time.
- Executed generations.
- Assignment count.

The displayed values originate from the persisted
optimization result.

An infeasible schedule is clearly identified and
remains available for inspection.

## 13.2 Schedule Visualization

The Results interface provides three complementary views:

### Calendar

The calendar provides Month, Week and Day views.

Assignments are displayed according to their assigned
time slots.

The calendar initially opens at the earliest assignment.

Activities use deterministic colors to support
visual identification.

### Table

The table provides a chronological representation
of the generated assignments.

It displays activity, date, time, resources and
location information.

The table provides an alternative when calendar
space limits the visibility of individual assignments.

### Constraint Details

Constraint evaluations are separated into HARD and
SOFT categories.

Users can inspect individual constraint evaluations,
violation counts, weights and penalties.

Violation messages display readable entity names
when they can be resolved unambiguously.

## 13.3 Assignment Inspection

Selecting an assignment from Calendar or Table opens
the Assignment Details dialog.

The dialog displays:

- Activity name and type.
- Start and end date-time.
- Duration.
- Assigned resources.
- Assigned location.

Closing the dialog returns the user to the
corresponding Results view.

## 13.4 Result Actions

The current Results implementation supports:

- Changing the schedule visualization.
- Navigating between calendar dates.
- Inspecting individual assignments.
- Expanding constraint evaluation details.
- Retrying failed result retrieval.
- Returning to the Dashboard.

Explicit regeneration, manual assignment editing
and export are outside the current implementation.

## 13.5 Revisiting Results

Previously generated results can be accessed through
the Dashboard or Planning Details page.

Refreshing the Results page retrieves the existing
persisted optimization result.

Viewing or retrieving a result does not execute
optimization again.

If the result no longer exists, the interface
communicates its unavailability.

---

# 14. Main Navigation

The application should use a simple global navigation structure.

Recommended primary navigation:

```text
Genetic Planner

Dashboard
New Planning
```

Additional sections such as saved planning problems or history should only be introduced if persistence is implemented.

During planning configuration, a stepper should show the current workflow:

```text
Template
   ↓
Problem
   ↓
Constraints
   ↓
Review
   ↓
Generate
```

A visual representation could be:

```text
[1 Template] ── [2 Problem] ── [3 Constraints] ── [4 Review]
```

The current step should be visually identifiable.

---

# 15. Navigation Rules

The following navigation rules apply:

### Forward navigation

The user may continue to the next step when the minimum required information for the current step is valid.

### Back navigation

The user may return to previous configuration steps without losing previously entered information.

### Review navigation

The Review page should provide direct access to editable configuration sections.

### Results navigation

Users can access Results through:

- Successful completion of schedule generation.
- The Dashboard, when a persisted result exists.
- Planning Details, when a persisted result exists.
- Direct navigation to the Results route.

The Results route is:

    /planning/:id/results

Users can switch between Calendar, Table and
Constraint Details without executing optimization.

From Results, users can return to the Dashboard.

Previously generated results remain available until
the corresponding planning configuration is updated
or deleted.

Browser refresh and retrieval retries do not
generate a new schedule.

### Browser navigation

When technically feasible, browser Back/Forward navigation should not unexpectedly destroy the current planning configuration.

---

# 16. Validation and Main Error Scenarios

Validation should occur as early as possible throughout
the planning configuration workflow.

The frontend provides immediate validation feedback,
while the backend remains authoritative.

The application distinguishes between:

- Configuration validation errors.
- Invalid entity references.
- Planning generation readiness problems.
- Infeasible optimization results.
- Request and communication errors.
- Conflicting planning operations.
- Uncertain operation outcomes.
- Unexpected application errors.

Structural validation, generation validation and schedule
feasibility represent different concepts.

A structurally valid planning may be incomplete and
therefore not ready for optimization.

An infeasible optimization result is a valid execution
outcome and must not be treated as an application failure.

---

## 16.1 Missing Required Information

Example:

```text
No activities have been defined.
```

The application should:

* Identify the affected section.
* Explain what information is missing.
* Prevent generation.
* Provide a direct way to return to the relevant configuration step.

Example:

```text
At least one class is required before generating a schedule.

[ Go to Classes ]
```

---

## 16.2 Invalid Planning Horizon

Example:

```text
End date is earlier than start date.
```

The application should display the validation error close to the affected fields and prevent progression until corrected.

---

## 16.3 Invalid References

Example:

An Activity references a Teacher or Location that has been removed.

The application should detect the invalid reference and request that the activity be corrected.

Example:

```text
Mathematics 1A references teacher "Ana", which is no longer available.

[ Edit Activity ]
```

Invalid references may also affect resource requirements,
allowed teaching periods, classrooms and constraint
configuration.

References invalidated by changes to previously completed
wizard steps are detected during complete configuration
validation.

Invalid references are identified so that the user can
remove or correct them.

The backend independently validates entity references
before persisting the planning configuration.

An invalid update does not replace the previously
persisted configuration or invalidate its existing
optimization result.

---

## 16.4 No Valid Time Slots

An activity may have no valid TimeSlot candidates.

Example:

```text
Mathematics 1A cannot be assigned to any available teaching period.
```

Generation must be prevented when no valid assignment
candidates are available.

This condition is checked during generation validation,
before executing the Genetic Engine.

---

## 16.5 Impossible Resource Requirement

Example:

An activity requires one resource of type `TEACHER`, but no valid teacher is available.

The user should receive a domain-friendly message:

```text
Mathematics 1A requires a teacher, but no eligible teacher is available.
```

The UI should avoid exposing internal model terminology unless useful.

---

## 16.6 Conflicting Constraints

The configuration may be structurally valid but impossible to satisfy because of conflicting hard constraints.

Example:

```text
Teacher Ana must teach Mathematics on Monday morning,
but Ana is unavailable during all Monday morning periods.
```

When the conflict can be detected before optimization, the application should report it before generation.

When it cannot be determined beforehand, the Genetic Engine may return a solution containing hard violations.

---

## 16.7 No Feasible Schedule Found

The Genetic Engine may fail to find a schedule satisfying all hard constraints within the configured optimization limits.

The application should not simply display:

```text
Generation failed.
```

Instead, it should explain:

```text
No fully feasible schedule was found.

Best solution:
3 hard constraint violations
2 soft constraint violations
```

The infeasible optimization result is persisted and
displayed through the Results interface.

The user can inspect:

- The feasibility warning.
- The optimization summary.
- The generated assignments.
- HARD and SOFT constraint evaluations.
- Individual constraint violation details.

The user can return to the Dashboard to inspect the
corresponding planning configuration.

An infeasible result does not trigger an automatic
generation retry.

Explicit regeneration and manual assignment editing
are outside the current implementation.

---

## 16.8 Generation Error

A generation workflow may be interrupted during planning
persistence, optimization or communication with the backend.

The interface distinguishes between known failures and operations
whose outcomes cannot be determined.

### Known Failure

The user is informed that the operation could not complete.

Available actions:

- Back to review.
- Try again.

The wizard configuration remains available for correction.

### Uncertain Outcome or Operation Conflict

The backend may still be processing the operation or may have
completed it before the response was lost.

Available actions:

- Check server status.
- Exit to dashboard.

The frontend does not automatically repeat uncertain operations.

If the backend reports an active operation, the user can check
its status again.

If generation has completed, the persisted result is retrieved.

If the planning configuration cannot be verified, the interface
avoids automatically overwriting it.

Leaving the wizard requires explicit confirmation.

Technical stack traces are not displayed to the user.

## 16.9 Result Retrieval Error

A persisted optimization result may temporarily be unavailable
because of a communication or backend failure.

The Results page provides an explicit retry action.

Retrying result retrieval does not trigger a new optimization.

The user may also return to the Dashboard.

## 16.10 Planning Deletion Error

Planning deletion may fail because of an operation
conflict, communication failure or unexpected server error.

### Confirmed Deletion

A successful deletion or an HTTP 404 response to the
deletion request is considered a completed operation.

The Dashboard is updated and a success notification
is displayed.

### Operation Conflict

If another operation is active for the same planning,
the user receives a conflict message.

The user may explicitly retry deletion later.

### Uncertain Deletion Outcome

A network failure, timeout or unexpected server failure
may prevent the application from determining whether
the planning was deleted.

The user is offered the following action:

```text
[ Check status ]
```

The application checks whether the planning still exists.

| Verification result | Available behavior |
|---|---|
| Planning exists | Allow an explicit deletion retry |
| Planning no longer exists | Complete deletion |
| Verification fails | Keep Check status available |

The application does not automatically repeat an
uncertain deletion request.

Status verification represents the observed server state
at the time of the request.

It does not guarantee that no concurrent operation
remains active.

### Deletion Recovery Flow

```mermaid
flowchart TD
    A[Delete planning] --> B[Confirmation]
    B --> C[Deletion request]
    C --> D{Request outcome}

    D -->|204 or 404| E[Update Dashboard]
    D -->|409| F[Conflict message]
    D -->|Uncertain| G[Check status]
    D -->|Other confirmed failure| K[Display error]

    G --> H{Verification result}

    H -->|Planning exists| I[Allow explicit retry]
    H -->|Planning not found| E
    H -->|Verification failed| G

    I -->|User retries| C
    F -->|User retries| C

    E --> J[Success notification]
```
## 16.11 Planning Retrieval Error

Planning retrieval may fail when accessing the Dashboard
or Planning Details page.

The application distinguishes between:

- Loading planning information.
- An empty planning collection.
- A planning that no longer exists.
- A communication or backend failure.

When a requested planning does not exist, the interface
communicates that the planning is unavailable.

A missing planning is not presented as a connection error.

When retrieval fails because of a communication or
backend failure, the user is offered an explicit retry
action.

The user may also return to the Dashboard when accessing
an individual planning.

Communication failures must not leave the interface
in an indefinite loading state.

## 16.12 Unexpected Application Error

An unexpected frontend rendering failure may prevent
the normal application interface from being displayed.

An application-level Error Boundary provides a safe
fallback interface.

The fallback:

- Communicates that an unexpected error occurred.
- Provides recovery actions.
- Avoids displaying technical exception details.
- Avoids exposing stack traces.

Unexpected backend failures are also represented by
safe user-facing messages.

Technical diagnostic information is intended for
development and backend logging, not for the normal
user interface.

The application must not expose internal implementation
details when reporting unexpected failures.

---

# 17. Error Handling Principles

Error messages should:

* Explain what happened.
* Use terminology appropriate to the selected template.
* Identify the affected entity or configuration section when possible.
* Explain how the user can resolve the problem.
* Avoid exposing internal implementation details.
* Preserve entered configuration whenever possible.

The preferred pattern is:

```text
What happened
      +
Where the problem is
      +
How to correct it
```

For example:

```text
English 1A has no available teacher.

Add an eligible teacher or modify the activity requirements.

[ Edit English 1A ]
```
## Recovery Principles

The following principles apply to application error
handling and operation recovery:

- Functional validation messages should remain
  understandable and actionable.
- Unexpected technical errors should use safe,
  generic messages.
- Loading, empty and error states should be clearly
  distinguishable.
- Missing entities should not be confused with
  communication failures.
- Uncertain mutation outcomes should be verified
  before repeating the operation.
- Recovery actions should not automatically execute
  additional planning mutations.
- Actions that conflict with an active operation
  should remain disabled.
- Infeasible schedules should remain available
  for inspection.

Frontend validation improves usability but does not
replace backend validation.

The technical implementation of these principles
is described in:

[Validation and Error Handling](../architecture/validation-and-error-handling.md)

---

# 18. Template Independence

Although Academic Scheduling and Work Shift Scheduling present different terminology, both follow the same application journey:

```text
Template
   │
   ▼
Domain-specific configuration
   │
   ▼
Generic PlanningProblem
   │
   ▼
Constraints
   │
   ▼
Genetic Engine
   │
   ▼
Schedule
   │
   ▼
Domain-specific visualization
```

The frontend may therefore adapt labels and forms while preserving the same underlying application structure.

For example:

| Generic Concept | Academic                | Work Shift      |
| --------------- | ----------------------- | --------------- |
| Resource        | Teacher / Student Group | Employee        |
| Activity        | Class                   | Work Assignment |
| TimeSlot        | Teaching Period         | Shift           |
| Location        | Classroom               | Workplace       |
| Schedule        | Timetable               | Work Schedule   |

This separation supports the core product principle:

> **Genericity in the model and genetic engine; specificity in templates and UX.**

---

# 19. Application Structure

The resulting high-level application structure is:

```text
Genetic Planner
│
├── Dashboard
│
├── New Planning
│   │
│   ├── Template Selection
│   │
│   ├── Problem Configuration
│   │   │
│   │   ├── General Information
│   │   ├── Resources
│   │   ├── Locations
│   │   ├── Time Slots
│   │   └── Activities
│   │
│   ├── Constraint Configuration
│   ├── Review
│   └── Generate
│
└── Results
    │
    ├── Schedule
    ├── Solution Quality
    ├── Constraint Violations
    └── Result Actions
```

Templates customize the contents of the Problem Configuration and Results sections without modifying this overall structure.

---

# 20. User Journey Summary

The main journey can be summarized as:

```text
                         ┌───────────────────┐
                         │     Dashboard     │
                         └─────────┬─────────┘
                                   │
                                   ▼
                         ┌───────────────────┐
                         │   New Planning    │
                         └─────────┬─────────┘
                                   │
                                   ▼
                         ┌───────────────────┐
                         │  Choose Template  │
                         └─────────┬─────────┘
                                   │
                      ┌────────────┴────────────┐
                      │                         │
                      ▼                         ▼
             Academic Scheduling       Work Shift Scheduling
                      │                         │
                      └────────────┬────────────┘
                                   │
                                   ▼
                         Configure Problem
                                   │
                                   ▼
                       Configure Constraints
                                   │
                                   ▼
                                Review
                                   │
                             validation
                              ┌────┴────┐
                         invalid       valid
                            │             │
                            │             ▼
                            │          Generate
                            │             │
                            └── edit ◄────┤
                                          ▼
                                        Results
                                          │
                            ┌─────────────┼─────────────┐
                            ▼             ▼             ▼
                          Edit       Generate Again   Dashboard
```
