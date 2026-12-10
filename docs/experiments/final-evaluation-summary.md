# Final evaluation — Genetic Planner v1.0

150 measured runs, 10 seeds per dataset/preset, zero technical failures. Campaign duration: 702473 ms. Pilot excluded. Regression passed. All 15 repeated pilot configurations matched recorded quality metrics.

## Results

Engine feasibility (D1–D4): FAST 16/40, BALANCED 30/40, EXHAUSTIVE 39/40. D5: all 30 runs infeasible as expected, fitness 1000. D1: all 30 runs fitness zero.

D2 and D3: BALANCED and EXHAUSTIVE both 10/10 feasible; median feasible soft penalty falls from 70 to 10 and 360 to 50 respectively. D4: only EXHAUSTIVE finds feasible results (9/10). Median engine time increases 2.52–2.62 times from D2 to D3.

## Critical limitation

Of 90 academic runs, 55 are engine-feasible and only one is both engine-feasible and free of classroom conflicts (D4, EXHAUSTIVE, seed 303, fitness 255). D2 zero-fitness runs (seeds 202 and 606) have 2 and 7 classroom conflicts respectively. Classroom exclusivity is absent from the objective. These results must not be interpreted as fully valid academic schedules.

## Scope

Synthetic instances, ten seeds, descriptive statistics only; no external baseline, no asymptotic complexity claims. Timing excludes web and database latency. Git revision of experimental working tree remains to be recorded. Preserve v1.0 results if a corrected version is evaluated separately.

Statistics CSV: feasible and strict are counts, ms is median engine milliseconds, fitness is median total fitness, soft_feasible is median soft penalty among engine-feasible runs. Strict and room statistics are not applicable to D1/D5; blank strict counts are used in the exported table.

## Final Evaluation Decision

The experimental evaluation is considered complete for Genetic Planner v1.0.

The results demonstrate the engine's ability to optimize scheduling problems according to the implemented constraint model, while also identifying limitations in the representation of real-world academic scheduling requirements.

In particular, classroom exclusivity is not currently enforced by the optimization engine. Of the 55 academic schedules classified as feasible by the engine, 54 contained at least one classroom conflict.

This finding does not invalidate the optimization results with respect to the implemented objective function. However, it limits the practical applicability of the generated academic schedules.

The current implementation and all experimental results will be preserved without modification.

The introduction of a dedicated HARD location exclusivity constraint, together with its integration into the academic scheduling template and a subsequent comparative experimental evaluation, is proposed as future work.