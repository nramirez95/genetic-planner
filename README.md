# Genetic Planner

Genetic Planner is a web-based planning and scheduling
application based on genetic algorithms.

The application automatically generates and optimizes
schedules by assigning activities to time slots, resources
and locations, considering mandatory constraints and
preferences such as resource availability, workload balance,
continuity and preferred time slots.

The system is designed around a generic planning model,
allowing the same optimization engine to be reused across
different scheduling domains.

Academic Scheduling is the primary functional scenario
implemented in the MVP. The template-based architecture
provides a foundation for extending the application to
other domains, such as work-shift scheduling.

This project has been developed as a Final Degree Project
(TFG) for the Degree in Information Technology Engineering
at the National Distance Education University (UNED).

## Project Status

**Current version: MVP v1.0**

The first functional MVP is complete.

Genetic Planner provides an end-to-end academic scheduling
workflow, including planning configuration, validation,
genetic optimization, persistent storage and interactive
visualization of optimization results.

The main completed development areas are:

- Project foundation and generic planning domain.
- Genetic Engine implementation.
- Backend application services and REST API.
- Database persistence and schema migrations.
- Frontend application and user experience.
- Academic Scheduling configuration workflow.
- Schedule generation and operation recovery.
- Optimization results visualization.
- Validation and error handling.
- Automated testing and technical documentation.

Further work focuses on experimental evaluation, academic
documentation and potential extensions of the application.

---

## Features

### Planning Management

- Dashboard displaying persisted planning problems.
- Creation of new planning problems using planning templates.
- Access to existing planning configurations.
- Planning deletion with explicit confirmation.
- Access to previously generated optimization results.
- Persistent storage of planning configurations and results.
- Loading, empty and error states.
- Recovery actions for uncertain operation outcomes.

### Academic Scheduling

The Academic Scheduling template provides a domain-specific
configuration workflow based on the generic planning model.

Users can configure:

- Planning name and scheduling horizon.
- Teachers.
- Student groups and group sizes.
- Academic activities and classes.
- Teaching periods.
- Classrooms and classroom capacities.
- Resource requirements.
- Allowed teaching periods and classrooms.
- Hard and soft constraints.
- Genetic algorithm optimization parameters.

Teaching periods can be configured individually or generated
using recurring scheduling patterns.

Classroom capacity requirements can be derived from the
configured student groups and explicit activity capacity
requirements.

The template translates academic concepts into the generic
planning model consumed by the Genetic Engine.

### Planning Configuration Wizard

The application provides a guided configuration workflow
organized into seven steps:

1. Basics.
2. Resources.
3. Activities.
4. Time Slots and Locations.
5. Constraints.
6. Optimization.
7. Review.

The wizard provides:

- Step-by-step configuration.
- Immediate validation feedback.
- Preservation of configuration data between steps.
- Detection of invalid entity references.
- Complete configuration validation.
- Configuration summary before schedule generation.
- Direct navigation to sections requiring corrections.

### Genetic Optimization

- Generic planning domain model.
- Generic Schedule and Assignment model.
- Assignment candidate generation.
- Jenetics genotype encoding and decoding.
- Configurable genetic algorithm.
- Weighted penalty-based fitness evaluation.
- Hard and soft constraint evaluation.
- Configurable optimization presets.
- Optional random seeds for reproducible execution.
- Optimization execution statistics.
- Feasibility assessment.
- Detailed constraint evaluation results.

### Schedule Generation

- Integration between the frontend, application services
  and Genetic Engine.
- Planning configuration persistence before optimization.
- Generation progress feedback.
- Prevention of duplicate generation requests.
- Idempotent initial schedule generation.
- Coordination of conflicting planning operations.
- Explicit recovery after communication failures.
- Generation status verification.
- Persistent storage of optimization results.

An infeasible optimization result is considered a valid
execution outcome and remains available for inspection.

### Results Visualization

Generated schedules can be inspected through complementary
visualization modes:

- Interactive calendar.
- Chronological assignment table.
- Detailed constraint evaluation.

The calendar supports:

- Monthly, weekly and daily views.
- Navigation between scheduling periods.
- Consistent activity colors.
- Assignment details.

The assignment table provides access to:

- Activity information.
- Assigned teaching periods.
- Assigned resources.
- Assigned locations.
- Detailed assignment information.

The optimization summary includes:

- Schedule feasibility.
- Fitness value.
- Number of HARD constraint violations.
- SOFT constraint penalty.
- Execution time.
- Number of executed generations.
- Number of generated assignments.

Constraint evaluation details include:

- Constraint type.
- Constraint weight.
- Number of violations.
- Raw penalty.
- Weighted penalty.
- Individual violation details.
- Related planning entities, when available.

Persisted results can be accessed without executing the
Genetic Engine again.

### Validation and Error Handling

- Frontend form validation using React Hook Form and Zod.
- Complete wizard configuration validation.
- Backend structural validation.
- Backend generation readiness validation.
- Entity reference consistency validation.
- Structured API validation errors.
- Safe handling of unexpected backend errors.
- Explicit handling of missing planning problems.
- Controlled query retries.
- Recovery from communication failures.
- Verification of uncertain deletion outcomes.
- Application-level Error Boundary.

The application distinguishes between invalid configurations,
infeasible optimization results and unexpected technical
failures.

Technical exception details and stack traces are not intended
to be exposed through the normal user interface.

---

## Supported Constraints

Genetic Planner distinguishes between HARD and SOFT
constraints.

HARD constraints represent mandatory scheduling requirements.
A schedule is considered feasible when no HARD constraint
violations are present.

SOFT constraints represent preferences that the optimization
process attempts to satisfy.

### HARD Constraints

| Constraint | Description |
|---|---|
| `NO_OVERLAP` | Prevents overlapping assignments involving the same resource. |
| `AVAILABILITY` | Ensures resources are assigned according to their configured availability. |
| `REQUIRED_RESOURCE` | Ensures activities receive their required resources. |
| `LOCATION_CAPACITY` | Ensures assigned locations satisfy activity capacity requirements. |

### SOFT Constraints

| Constraint | Description |
|---|---|
| `PREFERRED_TIME_SLOT` | Encourages assignments to preferred time slots. |
| `MAX_CONSECUTIVE` | Penalizes assignments exceeding the configured consecutive assignment limit. |
| `BALANCED_WORKLOAD` | Encourages a balanced number of assignments among selected resources. |

Constraints contribute to the optimization fitness through
weighted penalties.

The optimization process minimizes the total weighted penalty.

Schedule feasibility is evaluated independently from the
numerical fitness value, according to the presence or absence
of HARD constraint violations.

Detailed information about the constraint model is available
in the [Constraint Catalogue](docs/architecture/constraint-catalogue.md).

---

## Optimization Configuration

Genetic Planner provides three predefined optimization presets.

| Parameter | FAST | BALANCED | EXHAUSTIVE |
|---|---:|---:|---:|
| Population size | 50 | 100 | 250 |
| Generations | 100 | 300 | 1000 |
| Mutation probability | 0.10 | 0.15 | 0.20 |
| Crossover probability | 0.70 | 0.80 | 0.85 |
| Elite count | 2 | 5 | 10 |

### FAST

Designed for quick schedule generation and initial exploration
of planning configurations.

### BALANCED

Designed to provide a compromise between computational cost
and optimization effort.

### EXHAUSTIVE

Designed to provide a larger search budget when additional
optimization effort is acceptable.

Despite its name, EXHAUSTIVE does not perform an exhaustive
enumeration of the search space and does not guarantee
a globally optimal solution.

### Custom Configuration

Users can customize the genetic algorithm parameters instead
of relying exclusively on predefined presets.

An optional random seed can be specified to support
reproducible optimization experiments under equivalent
execution conditions.

Further information is available in the
[Genetic Algorithm documentation](docs/algorithm/genetic-algorithm.md).

---

## Architecture

Genetic Planner follows a client-server architecture with
a pragmatic layered modular-monolith backend.

```text
Frontend
├── Application Shell and Navigation
├── Dashboard
├── Planning Configuration Wizard
├── Planning Details
├── Schedule Results
└── API Integration
         │
         │ REST API
         ▼
Backend
├── API
├── Application
├── Domain
├── Template
├── Genetic Engine
└── Infrastructure
    ├── Configuration
    └── Persistence
         │
         ▼
     PostgreSQL
```

The main architectural principle is to keep the planning
domain and Genetic Engine independent from specific
scheduling scenarios.

### Domain Independence

Planning templates provide domain-specific terminology,
configuration and default values.

Template-specific information is transformed into the same
generic `PlanningProblem` consumed by the Genetic Engine.

```text
Domain-specific configuration
             │
             ▼
      Planning Template
             │
             ▼
      PlanningProblem
             │
             ▼
      ProblemValidator
             │
             ▼
       Genetic Engine
             │
             ▼
     OptimizationResult
```

The domain layer does not depend on Spring, JPA or Jenetics.

Framework-specific, application orchestration and persistence
concerns are kept outside the core domain.

### Genetic Engine

The Genetic Engine follows a generic optimization pipeline:

```text
PlanningProblem
       │
       ▼
ProblemValidator
       │
       ▼
AssignmentCandidateGenerator
       │
       ▼
ScheduleGenotypeCodec
       │
       ▼
Jenetics Engine
       │
       ▼
Schedule
       │
       ▼
ConstraintEvaluator
       │
       ▼
OptimizationResult
```

During genetic evolution, candidate schedules are evaluated
using the configured constraints and weighted fitness
function.

The Genetic Engine is responsible for:

- Generating assignment candidates.
- Encoding and decoding candidate schedules.
- Evaluating candidate solutions.
- Executing genetic evolution.
- Selecting the best solution found.
- Producing optimization statistics and constraint evaluations.

The engine remains independent from the Academic Scheduling
template and the frontend application.

### Application Layer

The application layer coordinates the main system use cases:

- Planning creation and retrieval.
- Planning configuration updates.
- Planning deletion.
- Template-based configuration.
- Schedule generation.
- Generation status verification.
- Optimization result retrieval.
- Coordination of conflicting planning operations.

Planning configuration updates invalidate previously
generated optimization results when the update is successful.

Invalid configuration updates preserve the previously
persisted configuration and its associated result.

### Persistence

PostgreSQL provides persistent storage for:

- Planning problems.
- Resource types and resources.
- Activities and resource requirements.
- Time slots.
- Locations.
- Constraints.
- Optimization configurations.
- Optimization results.

The persistence model uses contextual entity identity,
allowing domain identifiers to be reused across independent
planning problems.

Database schema evolution is managed through Flyway
migrations.

Persistence concerns are separated from the generic
planning domain.

### Frontend

The frontend is organized around application pages,
feature-specific components, reusable UI components,
validation schemas and API integration.

React Router provides application navigation.

React Hook Form and Zod manage form state and validation.

TanStack Query manages remote application state, queries,
mutations and cache synchronization.

Axios provides HTTP communication with the backend.

Material UI provides the main UI component foundation,
while FullCalendar provides schedule visualization.

The frontend presents optimization results produced by the
backend without independently recalculating fitness or
constraint evaluations.

Further architectural information is available in the
[Architecture documentation](docs/architecture/architecture.md).

---

## Technologies

### Backend

- Kotlin 2.4.0
- Java 25 LTS
- Spring Boot 4.1.1
- Spring Web MVC
- Spring Boot Actuator
- Spring Data JPA
- Jakarta Bean Validation
- Hibernate
- PostgreSQL 18
- Flyway
- Gradle 9.7.0**

### Genetic Algorithm

- Jenetics 9.1.0

### Frontend

| Technology | Declared version |
|---|---|
| React | ^19.3.1 |
| TypeScript | ~6.0.0 |
| Vite | ^8.3.5 |
| Material UI | ^9.5.0 |
| FullCalendar | 6.1.22 |
| React Router | ^8.5.1 |
| React Hook Form | ^7.91.0 |
| Zod | ^4.6.7 |
| TanStack Query | ^5.105.0 |
| Axios | ^1.21.0 |

Additional frontend technologies include Emotion and
CSS Modules.

Frontend dependency versions are declared in `package.json`.
Exact dependency resolution is maintained in
`package-lock.json`.

### Testing and Quality

- JUnit
- Spring Boot Test
- MockMvc
- Vitest
- React Testing Library
- jsdom
- ESLint

### Development and Infrastructure

- Docker
- Docker Compose
- Git
- GitHub
- GitHub Projects
- IntelliJ IDEA
- PlantUML

---

## Getting Started

### Requirements

Before running the project, install:

- JDK 25.
- Node.js compatible with the frontend dependencies.
- npm.
- Docker with Docker Compose support.
- Git.

The Gradle Wrapper is included in the repository, so a
separate Gradle installation is not required.

### Clone the Repository

```bash
git clone <repository-url>
cd genetic-planner
```

### Start PostgreSQL

The development database runs in Docker.

From the project root:

```bash
docker compose up -d
```

Check that the container is running and healthy:

```bash
docker compose ps
```

The default development database configuration is:

```text
Database: genetic_planner
Host: localhost
Port: 5432
User: genetic_planner
Password: genetic_planner
```

JDBC URL:

```text
jdbc:postgresql://localhost:5432/genetic_planner
```
The backend uses the `development` Spring profile by default.

The database connection can be customized through the
following environment variables:

| Environment variable | Default value |
|---|---|
| DATABASE_URL | jdbc:postgresql://localhost:5432/genetic_planner |
| DATABASE_USER | genetic_planner |
| DATABASE_PASSWORD | genetic_planner |

These default credentials are intended exclusively for
local development.

Database schema migrations are applied through Flyway
when the backend starts.

Hibernate validates the database schema rather than
automatically creating or updating it.

### Install Frontend Dependencies

From the project root:

```bash
cd frontend
npm ci
```

The frontend dependency lockfile ensures consistent
dependency resolution.

The frontend uses relative API URLs through a shared
Axios client.

During local development, the Vite development server
forwards requests to `/api` to the backend at:

```text
http://localhost:8080
```

The development proxy is configured in:

```text
frontend/vite.config.ts
```

The default frontend and backend configuration allows
the application to run locally without requiring
additional environment configuration.

For alternative development backend addresses, the Vite
proxy configuration must be adjusted accordingly.

---

## Running Genetic Planner

The backend and frontend must be running simultaneously
to use the web application.

### 1. Start the Backend

From the project root:

#### Windows

```powershell
.\gradlew.bat :backend:bootRun
```

#### Linux / macOS

```bash
./gradlew :backend:bootRun
```

The backend is available at:

```text
http://localhost:8080
```

### 2. Start the Frontend

Open a separate terminal and navigate to the frontend
directory:

```bash
cd frontend
npm run dev
```

The frontend is available at the default Vite development
address:

```text
http://localhost:5173
```

If the default port is already in use, use the address
displayed by Vite.

### 3. Open the Application

Open the frontend address in a web browser.

The Dashboard is the entry point of the application.

To generate an academic schedule:

1. Create a new planning.
2. Select the Academic Scheduling template.
3. Configure the planning information.
4. Define resources and activities.
5. Configure teaching periods and classrooms.
6. Configure constraints.
7. Select or customize the optimization configuration.
8. Review the complete planning configuration.
9. Generate the schedule.
10. Inspect the optimization results.

Generated results remain available through the Dashboard
after the generation process completes.

---

## Health Checks

Genetic Planner provides a simple application health
endpoint:

```text
GET http://localhost:8080/health
```

Expected response:

```json
{
  "status": "UP",
  "application": "genetic-planner"
}
```

Spring Boot Actuator also provides:

```text
GET http://localhost:8080/actuator/health
```

These endpoints can be used to verify backend availability
during local development.

The custom `/health` endpoint provides a basic application
availability check.

The Spring Boot Actuator health endpoint provides
framework-managed health information, including configured
health indicators.

---

## Testing

Genetic Planner includes automated backend and frontend
tests, complemented by manual end-to-end validation.

### Backend Tests

Backend tests cover:

- Generic domain model.
- Planning problem validation.
- Assignment candidate generation.
- Constraint evaluation.
- Fitness calculation.
- Genotype encoding and decoding.
- Genetic optimization.
- Planning templates.
- Application services.
- Persistence and entity identity.
- REST API behavior.
- Planning operation coordination.
- Schedule generation.
- Error handling.

#### Test Database

Database integration tests use a dedicated PostgreSQL
database to isolate test data from development data.

The test database configuration is defined in:

```text
backend/src/test/resources/application-test.yml
```

Default configuration:

| Property | Value |
|---|---|
| Database | genetic_planner_test |
| Host | localhost |
| Port | 5432 |
| Username | genetic_planner |
| Password | genetic_planner |

Before running the integration tests, ensure that
PostgreSQL is running:

```bash
docker compose up -d
```

If the test database does not already exist, create it:

```bash
docker compose exec postgres psql -U genetic_planner -d postgres -c "CREATE DATABASE genetic_planner_test;"
```

This initialization is only required once for each
new PostgreSQL data volume.

Flyway applies the required database migrations when
the test application context starts.

The development and test databases remain independent.

#### Running Backend Tests

From the project root:

Windows:

```powershell
.\gradlew.bat :backend:test
```

Linux / macOS:

```bash
./gradlew :backend:test
```

The standard regression test suite does not execute
the extended experimental evaluation.

#### Windows

From the project root:

```powershell
.\gradlew.bat :backend:test
```

#### Linux / macOS

```bash
./gradlew :backend:test
```

### Frontend Tests

Frontend tests cover:

- API integration.
- Planning configuration schemas.
- Form and wizard validation.
- Planning request mapping.
- Schedule generation workflows.
- Optimization configuration.
- Results formatting and visualization utilities.
- Error interpretation.
- Operation recovery.
- Application components.

From the frontend directory:

```bash
npm run test
```

### Frontend Static Analysis

```bash
npm run lint
```

### Manual Validation

Manual validation complements automated tests and covers
the complete application workflow, including:

- Planning creation and configuration.
- Feasible and infeasible schedule generation.
- Results visualization.
- Persisted result retrieval.
- Invalid configuration handling.
- Backend unavailability.
- Network failures.
- Generation recovery.
- Planning deletion and recovery.

### Additional Validation Scripts

The repository includes supplementary validation scripts
for database migrations and API smoke testing.

#### Database Migration Validation

Located in:

`scripts/migration-tests/`

These scripts support the validation of the V4 persistence
migration, including:

- Preparation of representative V3 data.
- Capture of pre-migration information.
- Verification of migrated data.
- Verification of database integrity.
- Cleanup of migration test data.

The migration validation procedure is documented in:

[Migration Tests](scripts/migration-tests/README.md)

#### API Smoke Tests

Located in:

`scripts/smoke-tests/`

The available PowerShell scripts are:

| Script | Purpose |
|---|---|
| `academic-constraints.ps1` | Academic constraint configuration smoke testing. |
| `academic-optimization.ps1` | Academic optimization configuration smoke testing. |

These scripts complement automated regression tests and
manual end-to-end application validation.

---

## Building the Application

### Build the Backend

From the project root:

#### Windows

```powershell
.\gradlew.bat :backend:build
```

#### Linux / macOS

```bash
./gradlew :backend:build
```

### Build the Frontend

From the frontend directory:

```bash
npm run build
```

The generated frontend production assets are available in:

```text
frontend/dist/
```

### Preview the Frontend Build

```bash
npm run preview
```

This command provides a local preview of the generated
frontend production assets.

The backend must remain available for frontend operations
that require the REST API.

The frontend uses relative API URLs. A production deployment
must therefore provide appropriate routing for `/api`
requests to the backend.

The frontend production build and backend build are separate
artifacts.

A complete production deployment configuration is outside
the current MVP scope.

---

## Stopping the Application

Stop the frontend and backend processes using `Ctrl+C`
in their respective terminals.

To stop the development database:

```bash
docker compose down
```

To also remove the development database volume:

```bash
docker compose down -v
```

**Warning:** Removing the database volume permanently deletes
the planning configurations and optimization results stored
in that volume.

---

## Experimental Evaluation

Experimental evaluation is an important part of the project
and complements functional software validation.

The repository includes:

- The original Jenetics proof of concept.
- Sample planning datasets.
- Feasible and infeasible planning scenarios.
- An initial Genetic Engine experiment.
- Initial optimization preset comparisons.
- Experimental results and supporting documentation.

### Initial Genetic Engine Experiment

The initial experiment compares the FAST, BALANCED and
EXHAUSTIVE optimization presets using a controlled planning
dataset and a reproducible random seed.

The experiment source is located under:

```text
backend/src/test/kotlin/com/geneticplanner/experiment/
```

The initial methodology and results are documented in:

- [Initial Genetic Engine Experiment](docs/experiments/initial-genetic-engine-experiment.md)
- [Initial Genetic Engine Results](docs/experiments/initial-genetic-engine-results.csv)

### Extended Experimental Evaluation

The extended experimental evaluation investigates:

- Ability to find feasible schedules.
- Optimization quality.
- HARD constraint violations.
- SOFT constraint penalties.
- Execution time.
- Performance across different problem sizes.
- Comparison of optimization presets.
- Variability across random seeds.
- Reproducibility.
- Behavior in controlled infeasible scenarios.

A dedicated Gradle task is provided to execute the
experimental evaluation independently from the standard
automated regression test suite.

The experimental runner is implemented in:

```text
com.geneticplanner.experiment.FinalGeneticEngineExperiment
```

The experiment task uses the backend test runtime
classpath and Java 25.

#### Pilot Experiment

Windows:

```powershell
.\gradlew.bat :backend:finalGeneticExperiment
```

Linux / macOS:

```bash
./gradlew :backend:finalGeneticExperiment
```

The default execution mode is `pilot`.

#### Experiment Configuration

The experimental task supports the following Gradle
properties:

| Property | Default value |
|---|---|
| experimentMode | pilot |
| experimentSeeds | 5 |

For example:

```powershell
.\gradlew.bat :backend:finalGeneticExperiment -PexperimentMode=pilot -PexperimentSeeds=5
```

Experimental output is directed to:

```text
docs/experiments/
```

The experimental evaluation is intentionally excluded
from the standard regression test suite.

Experimental methodology, datasets, execution conditions,
results and analysis are maintained separately from the
functional application implementation.

---

## Project Structure

```text
genetic-planner/
├── app/
│   └── Initial Jenetics proof of concept
│
├── backend/
│   ├── build.gradle.kts
│   └── src/
│       ├── main/
│       │   ├── kotlin/
│       │   │   └── com/geneticplanner/
│       │   │       ├── api/
│       │   │       ├── application/
│       │   │       ├── config/
│       │   │       ├── domain/
│       │   │       ├── genetic/
│       │   │       ├── persistence/
│       │   │       └── template/
│       │   └── resources/
│       └── test/
│           ├── kotlin/
│           └── resources/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── features/
│   │   ├── pages/
│   │   ├── test/
│   │   ├── theme/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── .env.example
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.ts
│
├── docs/
│   ├── requirements/
│   ├── architecture/
│   ├── algorithm/
│   ├── development/
│   ├── experiments/
│   ├── ux/
│   └── diagrams/
│
├── scripts/
│   ├── migration-tests/
│   │   ├── README.md
│   │   ├── v4-capture-v3.sql
│   │   ├── v4-cleanup.sql
│   │   ├── v4-seed-v3.sql
│   │   ├── v4-verify-integrity.sql
│   │   └── v4-verify-migration.sql
│   └── smoke-tests/
│       ├── academic-constraints.ps1
│       └── academic-optimization.ps1
│
├── gradle/
├── build.gradle.kts
├── settings.gradle.kts
├── docker-compose.yml
├── gradlew
├── gradlew.bat
└── README.md
```

The `app` module contains the original Jenetics proof of
concept used to validate the selected genetic algorithm
technology and Java/Kotlin baseline.

The production Genetic Engine is implemented in the
`backend` module.

The proof-of-concept module is retained as a historical
technical validation artifact.

The `frontend` module contains the functional web
application.

The `docs` directory contains the technical documentation
and experimental evidence supporting the project.

The `scripts` directory contains supplementary database
migration validation and API smoke testing utilities.

Generated build artifacts and IDE-specific directories
are omitted from this overview.

---

## Documentation

Detailed project documentation is maintained under
[`docs/`](docs/).

### Requirements and Scope

- [Requirements](docs/requirements/requirements.md)
- [Project Scope](docs/requirements/scope.md)

### Architecture and Domain Model

- [Application Architecture](docs/architecture/architecture.md)
- [Domain Model](docs/architecture/domain-model.md)
- [Planning Templates](docs/architecture/planning-templates.md)
- [Persistence Identity](docs/architecture/persistence-identity.md)

### Constraints and Evaluation

- [Constraint Model](docs/architecture/constraints.md)
- [Constraint Catalogue](docs/architecture/constraint-catalogue.md)
- [Constraint Evaluation](docs/architecture/constraint-evaluation.md)

### Genetic Algorithm

- [Chromosome Representation](docs/algorithm/chromosome.md)
- [Fitness Strategy](docs/algorithm/fitness.md)
- [Genetic Algorithm](docs/algorithm/genetic-algorithm.md)

### Application Workflows

- [Schedule Generation](docs/architecture/schedule-generation.md)
- [Results Visualization](docs/architecture/results-visualization.md)
- [Validation and Error Handling](docs/architecture/validation-and-error-handling.md)

### Frontend and User Experience

- [Frontend Strategy](docs/ux/frontend-strategy.md)
- [Frontend Alternatives](docs/ux/frontend-alternatives.md)
- [Design System](docs/ux/design-system.md)
- [User Flow](docs/ux/user-flow.md)
- [Wireframes](docs/ux/wireframes.md)

### Experimental Evaluation

- [Jenetics Proof of Concept](docs/experiments/jenetics-poc.md)
- [Initial Genetic Engine Experiment](docs/experiments/initial-genetic-engine-experiment.md)
- [Initial Experimental Results](docs/experiments/initial-genetic-engine-results.csv)

### Development

- [Development Workflow](docs/development/workflow.md)

### Diagrams

Architecture, domain, persistence, algorithm and UX diagrams
are maintained as PlantUML source files under:

[`docs/diagrams/`](docs/diagrams/)

The repository documentation serves both as technical
development documentation and as supporting material for
the final TFG report.

---

## Current Limitations

The current MVP deliberately focuses on the core planning
and optimization workflow.

Its main limitations include:

- Academic Scheduling is the primary complete web-based
  scheduling scenario.
- The genetic algorithm does not guarantee globally optimal
  solutions.
- A feasible solution may not be found within the configured
  optimization budget, even when one exists.
- Schedule generation is performed synchronously through
  the backend.
- Operation coordination is designed for a single backend
  application instance.
- Generation status is not implemented as a persistent
  background job system.
- Client-side timeouts do not cancel backend optimization.
- Generated schedules are read-only in the results interface.
- Explicit schedule regeneration is not currently exposed
  through the results interface.
- User authentication and authorization are outside the
  current MVP scope.
- The provided infrastructure is intended primarily for
  local development and academic evaluation.

These limitations define the scope of the current
implementation and provide opportunities for future work.

---

## Future Work

Potential extensions of Genetic Planner include:

### Planning Domains

- Work Shift Scheduling.
- Additional domain-specific planning templates.
- Extended support for different scheduling scenarios.

### Optimization

- Additional constraint types.
- Alternative fitness strategies.
- Adaptive genetic algorithm configurations.
- Alternative optimization algorithms.
- Extended performance and scalability evaluation.

### User Experience

- Manual schedule adjustments.
- Explicit schedule regeneration.
- Comparison of alternative optimization results.
- Schedule export.
- Additional configuration assistance.

### Architecture and Infrastructure

- Asynchronous optimization jobs.
- Persistent generation progress tracking.
- Optimization cancellation.
- Distributed operation coordination.
- User authentication and authorization.
- Production deployment infrastructure.

These extensions are not required to complete the current
functional MVP.

---

## Development Methodology

Development is organized using GitHub Issues and
GitHub Projects, following a lightweight Kanban workflow.

The project follows an incremental development approach
based on:

- Defined requirements and project scope.
- Architectural and technical design.
- Development tasks with acceptance criteria.
- Incremental implementation.
- Automated testing.
- Manual functional validation.
- Regression testing.
- Continuous technical documentation.

Technical decisions, implementation details and experimental
evidence are maintained alongside the source code.

---

## Academic Context

Genetic Planner has been developed as a Final Degree Project
(TFG) for the Degree in Information Technology Engineering
at the National Distance Education University (UNED).

The project explores the application of genetic algorithms
to planning and scheduling problems through the design and
implementation of a generic, configurable and extensible
software tool.

The academic evaluation considers both the software
engineering process and the experimental assessment of
the implemented optimization approach.

---

## License

This project has been developed as an academic Final Degree
Project (TFG) at UNED.

License terms have not yet been defined.