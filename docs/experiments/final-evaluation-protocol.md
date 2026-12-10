# Final Genetic Engine Experimental Evaluation

## 1. Purpose

This experimental evaluation assesses the Genetic Planner v1.0 optimization engine in terms of feasibility, solution quality, execution time, scalability, constraint difficulty and reproducibility.

The evaluation complements the initial genetic engine experiment conducted during development. It does not replace the existing functional and regression tests.

The experiment evaluates the current implementation without introducing changes to production code.

## 2. Research Questions

- **RQ1 — Feasibility:** How frequently does the genetic algorithm find feasible schedules for problems with known feasible solutions?
- **RQ2 — Solution quality:** What solution quality is achieved under the different genetic algorithm presets?
- **RQ3 — Scalability:** How does execution time change between academic instances of different sizes?
- **RQ4 — Constraint difficulty:** How does increasing availability and preference restrictions affect optimization results?
- **RQ5 — Quality-performance trade-off:** What trade-off exists between solution quality and execution time for FAST, BALANCED and EXHAUSTIVE?
- **RQ6 — Infeasible problems:** How does the engine behave when no feasible solution exists?
- **RQ7 — Reproducibility:** How variable are the results across random seeds, and can identical configurations reproduce the same schedule?

## 3. Experimental Datasets

All experimental instances are synthetic and reproducible.

| Dataset | Activities | Resources | Locations | Time slots | Expected feasibility |
|---|---:|---:|---:|---:|---|
| D0 — Trivial | 2 | 2 | 0 | 3 | Feasible |
| D1 — Small | 6 | 3 | 0 | 4 | Feasible |
| D2 — Medium Academic | 30 | 12 | 5 | 25 | Feasible |
| D3 — Large Academic | 60 | 23 | 8 | 40 | Feasible |
| D4 — High Constraints Academic | 30 | 12 | 5 | 25 | Feasible |
| D5 — Infeasible | 2 | 1 | 0 | 1 | Infeasible |

D0 is used exclusively for JVM warm-up and basic engine verification.

D1 reuses the existing SmallFeasibleDataset and has a known optimal fitness of zero.

D2, D3 and D4 are generated using AcademicSchedulingTemplate and AcademicExperimentDataset.

D5 reuses the existing InfeasibleDataset. Both activities require the same resource and must be assigned to the same time slot. Each activity has an individual assignment candidate, but no combination satisfies the HARD no-overlap constraint. The only possible schedule has an expected fitness of 1000.

## 4. Academic Dataset Construction

Academic instances are generated using a fixed construction seed of 2026.

Each lesson requires one predefined teacher and one predefined student group. Group sizes and classroom capacities vary.

A feasible reference schedule is constructed before generating availability constraints. Resource availability always preserves the reference assignments.

Reference schedules are validated through the production constraint evaluator and independent checks covering assignment completeness, resource conflicts, classroom conflicts, availability and capacity.

The reference schedule is not provided to the genetic algorithm.

### 4.1. Constraint Configuration

| Constraint | Type | Weight |
|---|---|---:|
| NoOverlap | HARD | 1000 |
| RequiredResource | HARD | 1000 |
| LocationCapacity | HARD | 1000 |
| Availability | HARD | 1000 |
| PreferredTimeSlot | SOFT | 10 |
| MaxConsecutive | SOFT | 5 |

The maximum desired number of consecutive assignments is three.

BalancedWorkload is excluded because resource assignments are predefined and workload distribution would remain constant throughout optimization.

### 4.2. Constraint Difficulty

D2 and D4 share the same academic entities, reference assignments, constraint types and weights.

D2 targets resource availability of 80% of teaching periods and five preferred periods per activity.

D4 targets resource availability of 40% of teaching periods and two preferred periods per activity.

Availability may exceed the target when necessary to preserve the feasible reference schedule.

The restricted availability and preference sets in D4 are subsets of the corresponding sets in D2.

## 5. Genetic Algorithm Configurations

The experiment uses the existing production presets without modification.

| Preset | Population | Generations | Mutation | Crossover | Elite |
|---|---:|---:|---:|---:|---:|
| FAST | 50 | 100 | 0.10 | 0.70 | 2 |
| BALANCED | 100 | 300 | 0.15 | 0.80 | 5 |
| EXHAUSTIVE | 250 | 1000 | 0.20 | 0.85 | 10 |

EXHAUSTIVE represents a larger genetic search budget. It does not perform exhaustive enumeration and does not guarantee global optimality.

## 6. Experimental Procedure

### 6.1. Dataset Validation

Before optimization:

1. Validate each planning problem.
2. Generate assignment candidates.
3. Verify that every activity has at least one candidate.
4. Validate known feasible reference schedules.
5. Verify the infeasibility of D5.
6. Record dataset dimensions and candidate counts.

### 6.2. Warm-up

Three FAST executions on D0 are performed before the measured campaign.

These executions are excluded from the experimental results.

This lightweight warm-up reduces some JVM initialization effects but does not guarantee complete elimination of JVM compilation and caching effects.

### 6.3. Reproducibility Check

D2 is optimized twice using FAST and seed 42.

The resulting assignments, fitness, feasibility and penalties are compared.

Execution time is not expected to be identical.

These executions are excluded from the measured campaign.

### 6.4. Pilot

The pilot consists of one execution per dataset and preset combination, using seed 42.

Total measured pilot executions: 5 × 3 × 1 = 15.

The pilot is used to validate the experimental infrastructure and estimate campaign duration.

Pilot results are stored separately and excluded from the final descriptive statistics.

### 6.5. Final Campaign

Following successful pilot execution, the final campaign size was increased from five to ten seeds per dataset and preset combination.

The decision was based on the observed execution time and available computational budget, rather than on solution quality.

The final campaign uses the following predefined seeds:

42, 101, 202, 303, 404, 505, 606, 707, 808, 909.

The total number of measured executions is:

5 datasets × 3 presets × 10 seeds = 150 executions.

All executions are sequential.

Execution order is pseudo-randomized using a fixed seed of 2027.

Dataset dimensions, construction parameters, constraint weights and genetic algorithm presets remain unchanged following the pilot.

Pilot, warm-up and reproducibility executions are excluded from the final descriptive statistics.

## 7. Evaluation Metrics

### 7.1. Solution Quality

- Feasibility.
- Fitness.
- Number of HARD violations.
- Weighted HARD penalty.
- Weighted SOFT penalty.

Feasibility is determined by the absence of HARD constraint violations, independently of the numerical fitness value.

### 7.2. Performance

- Engine execution time in milliseconds.
- External optimization wall-clock time in milliseconds.
- Number of generations executed.
- Total assignment candidates.
- Minimum and maximum candidates per activity.

Engine execution time includes candidate generation, engine preparation, evolution, decoding and final evaluation.

The experiment does not measure HTTP latency, database operations or frontend rendering.

### 7.3. Additional Academic Validity Metric

Classroom conflicts are counted independently as pairs of overlapping activities assigned to the same classroom.

This metric is observational and is not included in the genetic algorithm fitness.

The current NoOverlap constraint prevents resource conflicts but does not enforce classroom exclusivity.

Engine feasibility and classroom-conflict-free feasibility are therefore reported separately.

Classroom conflicts are not applicable to datasets without locations.

## 8. Analysis Method

Results will be grouped by dataset and genetic algorithm preset.

The analysis will report:

- Planned and completed executions.
- Technical failures.
- Feasibility rate among completed executions.
- Median, minimum and maximum fitness.
- Median, minimum and maximum execution time.
- HARD violations and penalties.
- SOFT penalties among feasible solutions.
- Classroom conflicts for academic datasets.

Fitness comparisons will primarily be performed within the same dataset.

Scalability analysis will focus on D2 and D3, which share the same academic construction strategy and constraint configuration.

Constraint difficulty will be assessed through D2 and D4.

No claims of statistical significance or asymptotic complexity will be made from this limited experimental sample.

## 9. Execution Environment

The execution environment will be recorded automatically by the experiment runner and supplemented with:

- CPU model.
- Physical RAM.
- Operating system.
- JVM version.
- Git revision.
- Execution date.
- Final campaign configuration.

The same hardware and software environment will be used throughout the final campaign.

## 10. Reproduction

Run dataset validation:

`.\gradlew.bat :backend:test --tests "*AcademicExperimentDatasetTest"`

Run the pilot:

`.\gradlew.bat :backend:finalGeneticExperiment -PexperimentMode=pilot`

Run the final campaign with ten seeds:

`.\gradlew.bat :backend:finalGeneticExperiment -PexperimentMode=full -PexperimentSeeds=10`

Existing output files must be archived before repeating an experiment.

## 11. Threats to Validity

The experimental datasets are synthetic and may not represent every real-world academic scheduling problem.

The number of datasets and random seeds is limited.

The genetic algorithm presets differ in multiple parameters, preventing causal attribution to individual parameters.

JVM warm-up, garbage collection and operating system activity may influence execution times.

The academic template uses predefined resource assignments, limiting the optimization decisions explored by the experiment.

Classroom exclusivity is not currently enforced by the optimization engine.

The experiment does not compare the genetic algorithm against alternative metaheuristics or exact optimization methods.

Memory consumption and convergence history are not directly measured.

The results provide descriptive evidence for the evaluated instances and configurations, rather than a guarantee of global optimality or general performance.

## 12. Experimental Status and Pilot Validation

### 12.1. Pilot Results

The pilot was successfully executed on December 10, 2026.

All 15 planned executions completed without technical errors.

Dataset validation, assignment candidate generation, reference schedule validation and the reproducibility check completed successfully.

The measured pilot campaign duration was 72,806 milliseconds.

The estimated execution time for the final campaign was approximately:

- Five seeds per combination: 6.07 minutes.
- Ten seeds per combination: 12.13 minutes.

The pilot confirmed the expected behavior of the datasets with known optimal fitness and known infeasibility.

### 12.2. Execution Environment

| Component | Configuration |
|---|---|
| CPU | Intel Core i5-9600K @ 3.70 GHz |
| Physical cores | 6 |
| Logical processors | 6 |
| System-reported physical RAM | 15.85 GiB |
| Operating system | Windows 10 Home |
| OS version | 10.0.19045 |
| Architecture | 64-bit |
| Java | Oracle JDK 25.0.4.1 LTS |
| JVM | Java HotSpot 64-Bit Server VM |
| Gradle | 9.7.0 |
| Kotlin | 2.4.0 |
| Jenetics | 9.1.0 |

Base Git revision:

`2d4d799a5add96076d69fad99585d9398b05aae0`

The working tree contained uncommitted changes related to the experimental infrastructure.

### 12.3. Final Protocol

The final campaign consists of 150 measured executions.

No changes to production code, dataset dimensions, constraint configuration or genetic algorithm presets were required following the pilot.

Protocol status: frozen before final campaign execution.

Final experimental results: pending.

### 12.4. Final Campaign Completion

The final experimental campaign was successfully completed on December 10, 2026.

All 150 planned executions completed without technical errors. The total measured campaign duration was 702,473 milliseconds.

The complete backend regression test suite also passed successfully.

The experimental results revealed a limitation related to classroom exclusivity, which is not enforced by the current constraint model. This limitation was quantified using an independent observational metric.

Following the evaluation, the decision was made to preserve Genetic Planner v1.0 without introducing further production changes.

The collected results constitute the definitive experimental evaluation of the implemented constraint model. Classroom exclusivity is identified as a future enhancement.

**Protocol status:** Completed.

**Final campaign status:** Completed.

**Production version:** Genetic Planner v1.0.

