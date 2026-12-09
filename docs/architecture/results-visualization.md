# Genetic Planner — Results Visualization

## 1. Purpose

The Results interface allows users to inspect and understand
the outcome of genetic optimization.

The interface combines schedule visualization, assignment
information and constraint evaluation results.

Its responsibilities are:

- Retrieve persisted optimization results.
- Communicate schedule feasibility.
- Display optimization quality metrics.
- Provide graphical and tabular schedule representations.
- Explain constraint violations.
- Allow users to revisit previously generated results.

The Results interface does not execute optimization or
evaluate constraints.

## 2. Architectural Principles

The visualization layer follows the existing application
architecture and preserves the separation between
presentation, application services and the Genetic Engine.

The main principles are:

- Persisted results are the source of truth.
- Visualization is independent of the planning template.
- Constraint penalties are calculated exclusively by the backend.
- Viewing an existing result does not trigger optimization.
- Presentation transformations do not modify persisted data.
- Technical identifiers remain available for traceability.

## 3. Access to Results

The Results page is accessible through:

- Successful completion of schedule generation.
- The Dashboard.
- The Planning Details page.
- Direct navigation to the Results route.

The route is:

    /planning/:id/results

Existing results can be retrieved without reconfiguring
the planning problem or executing the Genetic Engine again.

Both feasible and infeasible results remain accessible.

## 4. Result Availability

Planning responses expose a hasResult property indicating
whether a persisted optimization result exists.

The Dashboard uses this information to determine whether
the View results action is available.

Result availability is independent of schedule feasibility.

For planning collections, result availability is retrieved
in batches, avoiding an additional result lookup for each
planning.

Updating a planning configuration invalidates its previous
optimization result.

Deleting a planning also removes its associated result.

## 5. Result Retrieval

The frontend retrieves the optimization result through:

    GET /api/plannings/{id}/result

TanStack Query manages result retrieval and server state.

The Results interface handles:

- Loading states.
- Successful retrieval.
- Missing results.
- Communication failures.
- Explicit retrieval retries.

Retrying result retrieval does not execute optimization.

## 6. Results Interface Structure

The Results page contains:

    Results
    ├── Planning information
    ├── Feasibility status
    ├── Optimization summary
    └── Schedule visualization
        ├── Calendar
        ├── Table
        └── Constraint details

Calendar and Table share an assignment details dialog.

All visualization components consume the same persisted
optimization result.

## 7. Optimization Summary

The summary communicates the quality and characteristics
of the generated schedule.

Displayed information includes:

- Feasibility.
- Fitness.
- HARD constraint violations.
- SOFT constraint violations.
- SOFT penalty.
- Execution time.
- Executed generations.
- Assignment count.

Violation counts and weighted penalties represent different
measurements and must not be interpreted interchangeably.

Feasibility is determined by the backend evaluation of
HARD constraints.

An infeasible result remains available for inspection and
is accompanied by a clear warning.

## 8. Calendar Visualization

FullCalendar is used to represent assignments temporally.

Supported views are:

- Month.
- Week.
- Day.

The initial calendar date is derived from the earliest
assignment.

The visible time range adapts to the assigned time slots.

Each calendar event represents an assignment and may display:

- Activity name.
- Assigned resources.
- Assigned location.
- Start and end time.

The amount of visible information depends on the selected
view and available space.

Calendar events are read-only.

Dragging, resizing or manually modifying assignments is
not supported by the current implementation.

### 8.1 Activity Identification

Activities receive deterministic colors derived from their
identifiers.

The same activity retains its color across calendar views
and the assignment details dialog.

The color palette is finite. Different activities may
therefore receive the same color.

Color is not the only mechanism used to identify activities.

### 8.2 Simultaneous Assignments

Assignments occurring at the same time are displayed
without intentionally overlapping their event cards.

When several assignments share a time interval, the
available horizontal space may limit visible information.

The daily view, assignment table and assignment details
dialog provide alternative access to complete information.

## 9. Assignment Table

The table provides an alternative representation of the
generated schedule.

Assignments are displayed in chronological order.

The table includes activity, scheduling, resource and
location information.

The table complements the calendar by providing a more
precise representation when graphical space is limited.

Both representations use the same assignment data.

## 10. Assignment Details

Users can inspect individual assignments from either
Calendar or Table.

The shared assignment details dialog displays:

- Activity name and type.
- Start date and time.
- End date and time.
- Assignment duration.
- Time slot label, when available.
- Assigned resources and their types.
- Assigned location and its type, when available.

The dialog uses the activity color to maintain visual
continuity with the calendar.

Entity types are formatted for readability without changing
their underlying domain values.

The dialog remains independent of Academic or Work Shift
specific terminology.

## 11. Constraint Breakdown

Constraint evaluations are separated into:

- HARD constraints.
- SOFT constraints.

Each section displays aggregate evaluation information.

Individual constraint evaluations can be expanded to
inspect:

- Violation count.
- Constraint weight.
- Raw penalty.
- Weighted penalty.
- Individual violation details.
- Related entities.

The interface distinguishes satisfied constraints from
constraints containing violations.

Empty constraint categories are explicitly identified.

All evaluation values originate from the persisted backend
result. The frontend does not recalculate fitness or
constraint penalties.

## 12. Entity Name Resolution

Constraint violation details may contain technical entity
identifiers.

The frontend builds an entity index from the enriched
assignment data.

The index includes:

- Activities.
- Resources.
- Locations.
- Time slots.

Known identifiers can be resolved to readable entity names.

Message substitution is restricted to known related entity
identifiers enclosed in single quotation marks.

Related entities are displayed using readable names when
available, while retaining the original identifiers for
traceability.

Unknown or ambiguous identifiers are preserved.

This transformation affects presentation only and does
not modify the persisted optimization result.

## 13. Date and Time Representation

Schedule dates and times preserve the local date-time
semantics of the planning domain.

Formatting does not intentionally convert assignments
between geographical time zones.

Assignment duration is derived from the difference between
the start and end date-time values.

Assignments spanning multiple dates retain both dates in
their detailed representation.

## 14. Accessibility and Visual Consistency

The Results interface follows the Genetic Planner design
system.

The implementation includes:

- Keyboard-accessible navigation.
- Visible keyboard focus indicators.
- Textual identification of feasibility.
- Textual identification of constraint violations.
- Alternative tabular schedule representation.
- Accessible assignment details dialogs.
- Readable entity names.
- Responsive layout adaptations.

FullCalendar styles are customized locally to maintain
consistency with Material UI components.

Default calendar button focus shadows are replaced with
explicit keyboard focus outlines.

## 15. Testing Strategy

Automated tests cover:

- Result availability.
- REST endpoint integration.
- Calendar event transformation.
- Calendar date and time range calculation.
- Deterministic activity colors.
- Assignment ordering and formatting.
- Assignment details.
- Constraint breakdown.
- Entity name resolution.
- Unknown and ambiguous identifiers.

Manual validation covers:

- Feasible and infeasible results.
- Calendar navigation and supported views.
- Simultaneous assignments.
- Table visualization.
- Assignment details from both representations.
- Constraint violation explanations.
- Access to persisted results.
- Keyboard navigation and focus behavior.
- Result retrieval after browser reload.

Backend tests, frontend tests, production build and
linting were successfully executed during GP-60 validation.

## 16. Current Limitations

The current implementation deliberately prioritizes
readability and simplicity.

Known limitations include:

- Limited horizontal space for simultaneous calendar events.
- Possible color collisions between different activities.
- Entity resolution limited to available assignment data.
- Message substitution dependent on the current identifier
  representation.
- No manual assignment editing.
- No advanced schedule filtering.
- No comparison between optimization executions.
- No schedule export functionality.

The frontend bundle size may also benefit from future
code splitting.

These limitations do not prevent the current visualization
requirements from being satisfied.

## 17. Related Documentation

- [Application Architecture](architecture.md)
- [Schedule Generation](schedule-generation.md)
- [Constraint Evaluation](constraint-evaluation.md)
- [Frontend Architecture](../diagrams/frontend-architecture.puml)
- [Results Wireframe](../diagrams/wireframes/results.puml)
- [User Journey](../ux/user-flow.md)
- [Design System](../ux/design-system.md)
- [Results Visualization](results-visualization.md)

## 18. Summary

Results visualization transforms persisted optimization
outcomes into understandable scheduling information.

The implementation combines graphical visualization,
precise assignment inspection and constraint explanations
without introducing optimization responsibilities into
the frontend.

The same visualization architecture can support different
planning templates through the generic optimization
result model.