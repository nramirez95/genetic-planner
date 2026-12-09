# Genetic Planner — Validation and Error Handling

## 1. Purpose

This document describes the validation and error handling architecture implemented in Genetic Planner.

Its objectives are to:

- Prevent invalid planning configurations.
- Detect inconsistent entity references.
- Protect persisted planning data.
- Prevent invalid problems from reaching the Genetic Engine.
- Provide understandable and actionable feedback.
- Support recovery from communication and execution failures.
- Prevent exposure of internal implementation details.

The backend remains the authoritative source of validation.

## 2. Architectural Overview

Validation is distributed across several architectural layers.

| Layer | Responsibility |
|---|---|
| Frontend | Form validation, immediate feedback and configuration consistency |
| REST API | Request format, DTO validation and input conversion |
| Application | Operation validation and persistence integrity |
| Domain | PlanningProblem structural and generation validation |
| Genetic Engine | Schedule optimization and constraint evaluation |
| Presentation | Error messages, operation states and recovery actions |

Each layer validates the information for which it is responsible.

Frontend validation improves usability but does not replace backend validation.

## 3. Validation Lifecycle

The complete validation lifecycle is represented below:

```text
User Input
    |
    v
React Hook Form + Zod
    |
    v
Complete Wizard Validation
    |
    v
REST API Request
    |
    v
Request and Configuration Validation
    |
    v
PlanningProblem Structural Validation
    |
    v
Planning Persistence
    |
    v
PlanningProblem Generation Validation
    |
    v
Genetic Engine
    |
    v
Constraint Evaluation
    |
    v
Optimization Result
```

Invalid input is rejected before progressing to the next relevant operation.

## 4. Frontend Validation

### 4.1 Form Management

React Hook Form manages the planning wizard form state.

Zod schemas define the validation rules associated with the different configuration sections.

Validation includes:

- Required fields.
- Numeric ranges.
- Date and time consistency.
- Collection requirements.
- Optimization parameters.
- Constraint configuration.
- Entity reference consistency.

Form values remain available when navigating between wizard steps.

### 4.2 Step Validation

Individual wizard steps are validated before progressing through the configuration workflow.

Validation errors are associated with the corresponding form fields whenever possible.

Collection-level errors are displayed when the problem cannot be associated with an individual field.

### 4.3 Complete Wizard Validation

The Review step performs validation of the complete planning configuration.

This validation detects inconsistencies that may have been introduced by changes to previously completed steps.

The user can navigate directly to the affected configuration section and correct the problem.

Complete validation is performed again before requesting schedule generation.

## 5. Entity Reference Validation

Planning entities are interconnected through domain identifiers.

References must resolve within the corresponding planning configuration.

Reference validation covers relationships involving:

- Resource types.
- Resources.
- Activities.
- Resource requirements.
- Time slots.
- Locations.
- Constraint parameters.

Removing or modifying an entity may invalidate references in other configuration sections.

The frontend identifies invalid references and provides feedback so that the user can correct them.

The backend independently validates the resulting PlanningProblem.

Invalid references must not be silently accepted by persistence operations.

## 6. Backend Request Validation

The REST API validates incoming requests before executing the corresponding application operation.

Validation includes:

- Request body format.
- Required DTO properties.
- Supported parameter values.
- Numeric restrictions.
- Configuration consistency.
- Path and body identifier consistency.

Jakarta Bean Validation annotations provide declarative DTO validation.

Explicit configuration validation is used when a rule cannot be expressed adequately through DTO annotations.

Malformed requests are rejected with an appropriate HTTP error response.

## 7. PlanningProblem Validation

ProblemValidator is responsible for validating the generic planning domain model.

Two validation levels are distinguished.

### 7.1 Structural Validation

Structural validation determines whether a PlanningProblem contains consistent configuration data.

It checks structural rules such as identifier uniqueness, entity references and domain consistency.

Structural validation is performed before creating or updating persisted planning configurations.

A structurally valid planning problem may be incomplete.

This allows the persistence layer to store planning configurations independently of their readiness for optimization.

### 7.2 Generation Validation

Generation validation determines whether a PlanningProblem can be processed by the Genetic Engine.

It includes structural validation and additional requirements associated with schedule generation.

These requirements include the existence of activities and the availability of valid assignment candidates.

Generation validation is performed before executing optimization.

An invalid problem is rejected without invoking the Genetic Engine.

### 7.3 Validation and Feasibility

PlanningProblem validity and schedule feasibility represent different concepts.

| State | Meaning |
|---|---|
| Structurally invalid | The configuration contains inconsistent data |
| Structurally valid but incomplete | The configuration may be persisted but is not ready for optimization |
| Valid for generation | The problem can be processed by the Genetic Engine |
| Feasible result | The generated schedule satisfies all HARD constraints |
| Infeasible result | The generated schedule violates one or more HARD constraints |

A valid planning problem does not guarantee that a feasible schedule exists or will be found.

An infeasible optimization result is a valid execution outcome and must not be treated as an application failure.

## 8. Persistence Integrity

PlanningService performs structural validation before modifying persisted planning data.

Validation is applied to both the generic planning operations and complete planning configuration operations.

The operation coordinator and transaction boundaries described in the schedule generation architecture remain applicable.

An invalid update must preserve:

- The previously persisted PlanningProblem.
- The existing optimization configuration.
- The existing optimization result.

A rejected validation operation must release the corresponding planning operation lock.

A successful planning update invalidates the previously generated result.

## 9. Exception Classification

Exceptions are classified according to their functional meaning.

### 9.1 Configuration Exceptions

InvalidConfigurationException represents an explicitly identified configuration validation failure.

The shared validation functions are:

- requireConfiguration
- requireConfigurationNotNull

These functions identify validation failures whose messages are suitable for inclusion in a functional API response.

InvalidConfigurationException is independent of Spring and extends IllegalArgumentException.

### 9.2 Planning Validation Exceptions

InvalidPlanningProblemException represents a PlanningProblem rejected by ProblemValidator.

It contains the structured validation result associated with the rejected problem.

### 9.3 Application Exceptions

Application-specific exceptions represent known operation failures, including:

- PlanningNotFoundException.
- PlanningAlreadyExistsException.
- PlanningOperationConflictException.
- OptimizationResultNotFoundException.
- ScheduleGenerationException.

### 9.4 Unexpected Exceptions

Unexpected exceptions represent internal implementation or infrastructure failures.

A generic IllegalArgumentException is not automatically considered a functional configuration error.

Internal precondition failures must not expose implementation details through the REST API.

Unexpected exceptions are logged on the backend and represented by safe error responses.

## 10. REST API Error Contract

ApiExceptionHandler centralizes REST exception handling.

### 10.1 Standard Error Response

The standard error response contains:

```json
{
  "status": 400,
  "error": "Bad Request",
  "message": "Invalid configuration."
}
```

The message describes the functional problem when it is safe to expose this information.

### 10.2 Structured Planning Validation Response

PlanningProblem validation failures additionally include structured validation issues.

```json
{
  "status": 400,
  "error": "Bad Request",
  "message": "Planning contains invalid configuration data.",
  "errors": [
    {
      "code": "UNKNOWN_RESOURCE",
      "message": "The configuration references an unknown resource.",
      "entityType": "Constraint",
      "entityId": "availability-1",
      "field": null
    }
  ]
}
```

The example illustrates the response structure. Actual issue values depend on the validation rule that produced the error.

Each issue contains:

| Property | Description |
|---|---|
| code | Machine-readable validation error code |
| message | Human-readable description |
| entityType | Affected entity category, when available |
| entityId | Affected entity identifier, when available |
| field | Affected configuration field, when available |

### 10.3 HTTP Status Policy

| HTTP status | Meaning |
|---|---|
| 400 | Invalid request or configuration |
| 404 | Requested planning, result or resource does not exist |
| 405 | Unsupported HTTP method |
| 409 | Duplicate planning or conflicting operation |
| 415 | Unsupported request content type |
| 500 | Unexpected internal or generation failure |

Framework-generated HTTP error statuses and relevant response headers are preserved.

### 10.4 Error Information Protection

Internal exception messages, stack traces and infrastructure details must not be exposed through unexpected error responses.

Technical diagnostic information is retained in backend logs.

Functional configuration errors may expose explicitly defined validation messages.

## 11. Frontend API Error Handling

The frontend provides a shared API error parser in:

```text
src/api/errors/apiError.ts
```

The parseApiError function normalizes communication failures into an ApiFailure representation.

This representation contains:

- HTTP status, when available.
- Functional message, when available.
- Structured validation issues.
- Timeout indicator.
- Unknown outcome indicator.

The parser validates the structure of the received error payload before accessing its properties.

Functional messages are accepted only for supported client error statuses.

Unexpected server errors and unrecognized error objects are not displayed directly to the user.

Feature-specific components remain responsible for selecting the appropriate message and recovery action.

## 12. Operation Outcome Classification

A communication failure does not necessarily mean that the backend operation failed.

The frontend distinguishes between confirmed failures and uncertain operation outcomes.

Uncertain outcomes include:

- Network failures.
- Request timeouts.
- HTTP 408 responses.
- HTTP 5xx responses.
- Unrecognized error objects.

An uncertain outcome must not trigger an automatic repetition of a planning mutation.

Recovery behavior depends on the operation being performed.

## 13. Schedule Generation Recovery

Schedule generation uses the recovery workflow described in schedule-generation.md.

Known validation failures allow the user to return to Review and correct the configuration.

Uncertain persistence or generation outcomes require explicit server status verification.

Operation conflicts also require verification before continuing the generation workflow.

The frontend preserves the wizard configuration while recovery is available.

The shared API error parser provides normalized failure information without replacing the generation-specific recovery logic.

## 14. Planning Deletion Recovery

Planning deletion requires explicit user confirmation.

While a deletion or status verification request is active, conflicting dialog actions are disabled.

### 14.1 Confirmed Outcomes

A successful deletion completes the operation.

An HTTP 404 response to the deletion request is also treated as completion because the requested planning no longer exists.

An HTTP 409 response indicates a conflicting operation. The user is informed and may explicitly retry later.

### 14.2 Uncertain Outcomes

A network failure, timeout or unexpected server failure may leave the deletion outcome uncertain.

The user is offered a Check status action instead of an immediate deletion retry.

The status check retrieves the planning by its identifier.

| Status check result | Recovery behavior |
|---|---|
| Planning exists | Allow an explicit deletion retry |
| HTTP 404 | Complete deletion |
| Other failure | Keep status verification available |

No additional deletion request is automatically executed during status verification.

### 14.3 Query Cache Consistency

After confirmed deletion, the frontend:

- Removes the planning from the cached planning list.
- Removes the cached planning details.
- Removes the cached optimization result.
- Invalidates the planning list query.
- Displays a successful deletion notification.

The status check represents an observation of the current persisted state.

It does not guarantee that no concurrent operation remains active.

## 15. User Interface States

The application distinguishes between the following presentation states:

| State | Presentation |
|---|---|
| Loading | Progress indicator or loading feedback |
| Empty | Contextual empty-state message |
| Validation error | Field-level or configuration-level feedback |
| Request error | Understandable error message and recovery action |
| Operation conflict | Conflict message and appropriate retry behavior |
| Uncertain outcome | Warning and explicit status verification |
| Unexpected rendering failure | Safe application fallback |
| Infeasible schedule | Result warning and constraint evaluation details |

Empty states are not treated as server failures.

An infeasible optimization result remains accessible through the Results interface.

Technical exceptions are not rendered directly as user-facing error messages.

## 16. Testing Strategy

### 16.1 Backend Testing

Backend validation and error handling tests cover:

- DTO and configuration validation.
- Structural and generation validation.
- Invalid entity references.
- Explicit configuration exceptions.
- Safe unexpected exception responses.
- Preservation of framework HTTP error statuses.
- Planning operation conflicts.
- Persistence integrity after rejected