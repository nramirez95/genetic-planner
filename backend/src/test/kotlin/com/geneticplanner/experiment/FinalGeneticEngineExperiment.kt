package com.geneticplanner.experiment

import com.geneticplanner.dataset.AcademicExperimentDataset
import com.geneticplanner.dataset.InfeasibleDataset
import com.geneticplanner.dataset.SmallFeasibleDataset
import com.geneticplanner.dataset.TrivialDataset
import com.geneticplanner.domain.Assignment
import com.geneticplanner.domain.PlanningProblem
import com.geneticplanner.domain.Schedule
import com.geneticplanner.domain.candidate.AssignmentCandidateGenerator
import com.geneticplanner.domain.constraint.ConstraintType
import com.geneticplanner.domain.evaluation.ConstraintEvaluator
import com.geneticplanner.domain.validation.ProblemValidator
import com.geneticplanner.genetic.JeneticsEngine
import com.geneticplanner.genetic.OptimizationResult
import com.geneticplanner.genetic.config.GeneticAlgorithmPreset
import java.nio.file.Files
import java.nio.file.Path
import java.nio.file.StandardOpenOption
import java.time.Instant
import kotlin.random.Random

object FinalGeneticEngineExperiment {

    private const val DATASET_VERSION = "1.0"
    private const val EXECUTION_ORDER_SEED = 2027

    private val baseSeeds = listOf(
        42L, 101L, 202L, 303L, 404L,
        505L, 606L, 707L, 808L, 909L
    )

    private val engine = JeneticsEngine()

    private val validator = ProblemValidator()

    private val candidateGenerator =
        AssignmentCandidateGenerator()

    private data class Dataset(
        val id: String,
        val problem: PlanningProblem,
        val expectedFeasible: Boolean,
        val witness: Schedule? = null,
        val knownOptimalFitness: Double? = null
    )

    private data class PreparedDataset(
        val dataset: Dataset,
        val candidateCount: Long,
        val minCandidates: Int,
        val maxCandidates: Int
    )

    private data class ExperimentRun(
        val prepared: PreparedDataset,
        val preset: GeneticAlgorithmPreset,
        val seed: Long
    )

    private data class RunOutcome(
        val successful: Boolean,
        val wallTimeMillis: Long
    )

    private val csvHeader = listOf(
        "datasetId",
        "datasetVersion",
        "problemId",
        "expectedFeasible",
        "knownOptimalFitness",
        "activities",
        "resources",
        "locations",
        "timeSlots",
        "hardConstraints",
        "softConstraints",
        "candidateCount",
        "minCandidates",
        "maxCandidates",
        "preset",
        "populationSize",
        "generationLimit",
        "mutationProbability",
        "crossoverProbability",
        "eliteCount",
        "seed",
        "runOrder",
        "status",
        "feasible",
        "fitness",
        "hardViolations",
        "hardPenalty",
        "softPenalty",
        "roomConflicts",
        "generationsExecuted",
        "executionTimeMillis",
        "wallTimeMillis",
        "error"
    )

    @JvmStatic
    fun main(args: Array<String>) {

        val mode = args.getOrNull(0) ?: "pilot"

        require(mode in setOf("pilot", "full")) {
            "Supported modes: pilot, full"
        }

        val seedCount =
            args.getOrNull(1)?.toInt() ?: 5

        require(seedCount in setOf(5, 10)) {
            "Supported seed counts: 5 or 10"
        }

        val outputDirectory = Path.of(
            args.getOrNull(2) ?: "docs/experiments"
        )

        Files.createDirectories(outputDirectory)

        val outputFile = outputDirectory.resolve(
            if (mode == "pilot") {
                "final-evaluation-pilot.csv"
            } else {
                "final-evaluation-results.csv"
            }
        )

        val environmentFile = outputDirectory.resolve(
            "final-evaluation-$mode-environment.txt"
        )

        require(!Files.exists(outputFile)) {
            "Output already exists: $outputFile. " +
                    "Archive the previous results before running again."
        }

        println("=== GENETIC PLANNER EXPERIMENT ===")
        println("Mode: $mode")
        println("Output: ${outputFile.toAbsolutePath()}")

        val datasets = createDatasets()
            .map(::prepareDataset)

        val seeds =
            if (mode == "pilot") {
                listOf(baseSeeds.first())
            } else {
                baseSeeds.take(seedCount)
            }

        writeEnvironment(
            environmentFile,
            mode,
            seeds
        )

        warmUp()

        verifyReproducibility(datasets)

        val runs = datasets.flatMap { dataset ->

            GeneticAlgorithmPreset.entries.flatMap { preset ->

                seeds.map { seed ->
                    ExperimentRun(
                        prepared = dataset,
                        preset = preset,
                        seed = seed
                    )
                }
            }
        }.shuffled(
            Random(EXECUTION_ORDER_SEED)
        )

        Files.writeString(
            outputFile,
            csvLine(csvHeader) + System.lineSeparator(),
            StandardOpenOption.CREATE_NEW,
            StandardOpenOption.WRITE
        )

        println()
        println("Planned runs: ${runs.size}")

        val campaignStart = System.nanoTime()

        var completed = 0
        var failed = 0

        runs.forEachIndexed { index, run ->

            val outcome = executeRun(
                run = run,
                runOrder = index + 1,
                totalRuns = runs.size,
                outputFile = outputFile
            )

            if (outcome.successful) {
                completed++
            } else {
                failed++
            }
        }

        val campaignMillis =
            (System.nanoTime() - campaignStart) / 1_000_000

        println()
        println("=== EXPERIMENT COMPLETED ===")
        println("Planned: ${runs.size}")
        println("Completed: $completed")
        println("Failed: $failed")
        println("Campaign time: $campaignMillis ms")
        println("Results: ${outputFile.toAbsolutePath()}")

        if (mode == "pilot" && failed == 0) {

            println()
            println("Estimated campaign duration:")
            println(
                "5 seeds: approximately " +
                        "${campaignMillis * 5 / 60_000.0} minutes"
            )
            println(
                "10 seeds: approximately " +
                        "${campaignMillis * 10 / 60_000.0} minutes"
            )
        }

        check(failed == 0) {
            "$failed experimental runs failed. Review the CSV."
        }
    }

    private fun createDatasets(): List<Dataset> {

        val smallProblem =
            SmallFeasibleDataset.create()

        /*
         * Known zero-fitness reference solution for D1.
         */
        val smallWitness = Schedule(
            planningProblemId = smallProblem.id,
            assignments = smallProblem.activities
                .mapIndexed { index, activity ->

                    val slotId =
                        "slot-${index / 2 + 1}"

                    val resourceId =
                        "worker-${index % 2 + 1}"

                    Assignment(
                        activityId = activity.id,
                        timeSlotId = slotId,
                        resourceAssignments = mapOf(
                            activity.resourceRequirements.single().id to
                                    listOf(resourceId)
                        )
                    )
                }
        )

        val small = Dataset(
            id = "D1",
            problem = smallProblem,
            expectedFeasible = true,
            witness = smallWitness,
            knownOptimalFitness =
                SmallFeasibleDataset.OPTIMAL_FITNESS
        )

        val academic = AcademicExperimentDataset
            .Scenario.entries.map { scenario ->

                val instance =
                    AcademicExperimentDataset.create(scenario)

                Dataset(
                    id = instance.datasetId,
                    problem = instance.problem,
                    expectedFeasible = true,
                    witness = instance.witness
                )
            }

        val infeasible = Dataset(
            id = "D5",
            problem = InfeasibleDataset.create(),
            expectedFeasible = false,
            knownOptimalFitness = 1000.0
        )

        return listOf(small) +
                academic +
                listOf(infeasible)
    }

    private fun prepareDataset(
        dataset: Dataset
    ): PreparedDataset {

        val problem = dataset.problem

        val validation = validator.validate(problem)

        check(validation.isValid) {
            "${dataset.id}: ${validation.errors}"
        }

        val candidates =
            candidateGenerator.generate(problem)

        check(!candidates.hasMissingOptions) {
            "${dataset.id}: missing assignment candidates"
        }

        val optionsByActivity =
            candidates.candidatesByActivity
                .associateBy { it.activityId }

        val counts = candidates.candidatesByActivity
            .map { it.options.size }

        dataset.witness?.let { witness ->

            check(
                witness.assignments.map { it.activityId }.sorted() ==
                        problem.activities.map { it.id }.sorted()
            ) {
                "${dataset.id}: incomplete witness"
            }

            witness.assignments.forEach { assignment ->

                val options = optionsByActivity
                    .getValue(assignment.activityId)
                    .options

                check(
                    options.any {
                        it.timeSlotId == assignment.timeSlotId &&
                                it.locationId == assignment.locationId &&
                                it.resourceAssignments ==
                                assignment.resourceAssignments
                    }
                ) {
                    "${dataset.id}: invalid witness candidate"
                }
            }

            val evaluation =
                ConstraintEvaluator(problem.constraints)
                    .evaluate(witness)

            check(evaluation.feasible) {
                "${dataset.id}: witness is not feasible"
            }

            check(countRoomConflicts(problem, witness) == 0) {
                "${dataset.id}: witness has classroom conflicts"
            }

            dataset.knownOptimalFitness?.let { optimum ->

                check(evaluation.fitness == optimum) {
                    "${dataset.id}: unexpected witness fitness"
                }
            }
        }

        /*
         * D5 must have exactly two activities with a single
         * candidate each, sharing the same resource and period.
         */
        if (dataset.id == "D5") {

            check(counts == listOf(1, 1)) {
                "D5 no longer matches the expected infeasible fixture"
            }

            val assignments =
                candidates.candidatesByActivity.map { activity ->

                    val option = activity.options.single()

                    Assignment(
                        activityId = option.activityId,
                        timeSlotId = option.timeSlotId,
                        resourceAssignments = option.resourceAssignments,
                        locationId = option.locationId
                    )
                }

            val onlySchedule = Schedule(
                planningProblemId = problem.id,
                assignments = assignments
            )

            val evaluation =
                ConstraintEvaluator(problem.constraints)
                    .evaluate(onlySchedule)

            check(!evaluation.feasible)

            check(
                evaluation.fitness ==
                        dataset.knownOptimalFitness
            )
        }

        val prepared = PreparedDataset(
            dataset = dataset,
            candidateCount = counts.sumOf { it.toLong() },
            minCandidates = counts.minOrNull() ?: 0,
            maxCandidates = counts.maxOrNull() ?: 0
        )

        println(
            "${dataset.id}: " +
                    "${problem.activities.size} activities, " +
                    "${prepared.candidateCount} candidates, " +
                    "expected feasible=${dataset.expectedFeasible}"
        )

        return prepared
    }

    private fun warmUp() {

        println()
        println("Warming up JVM...")

        val problem = TrivialDataset.create()

        val config = GeneticAlgorithmPreset.FAST
            .toConfig()
            .copy(randomSeed = 42L)

        repeat(3) {

            val result = engine.optimize(
                problem,
                config
            )

            check(result.feasible)

            check(
                result.fitness ==
                        TrivialDataset.OPTIMAL_FITNESS
            )
        }

        println("Warm-up completed.")
    }

    private fun verifyReproducibility(
        datasets: List<PreparedDataset>
    ) {

        println()
        println("Checking reproducibility...")

        val problem = datasets
            .first { it.dataset.id == "D2" }
            .dataset.problem

        val config = GeneticAlgorithmPreset.FAST
            .toConfig()
            .copy(randomSeed = 42L)

        val first = engine.optimize(problem, config)

        val second = engine.optimize(problem, config)

        check(first.randomSeed == second.randomSeed)

        check(first.fitness == second.fitness)

        check(first.feasible == second.feasible)

        check(first.hardPenalty == second.hardPenalty)

        check(first.softPenalty == second.softPenalty)

        check(first.schedule == second.schedule) {
            "Identical seeds produced different schedules"
        }

        println("Reproducibility check passed.")
        println("Seed: ${first.randomSeed}")
        println("Fitness: ${first.fitness}")
        println("Feasible: ${first.feasible}")
    }

    private fun executeRun(
        run: ExperimentRun,
        runOrder: Int,
        totalRuns: Int,
        outputFile: Path
    ): RunOutcome {

        val prepared = run.prepared

        val dataset = prepared.dataset

        val problem = dataset.problem

        val config = run.preset.toConfig()
            .copy(randomSeed = run.seed)

        print(
            "[$runOrder/$totalRuns] " +
                    "${dataset.id} / ${run.preset.name} / " +
                    "seed=${run.seed} ... "
        )

        val prefix = listOf(
            dataset.id,
            DATASET_VERSION,
            problem.id,
            dataset.expectedFeasible,
            dataset.knownOptimalFitness,
            problem.activities.size,
            problem.resources.size,
            problem.locations.size,
            problem.timeSlots.size,
            problem.constraints.count {
                it.type == ConstraintType.HARD
            },
            problem.constraints.count {
                it.type == ConstraintType.SOFT
            },
            prepared.candidateCount,
            prepared.minCandidates,
            prepared.maxCandidates,
            run.preset.name,
            config.populationSize,
            config.generationLimit,
            config.mutationProbability,
            config.crossoverProbability,
            config.eliteCount,
            run.seed,
            runOrder
        )

        val start = System.nanoTime()

        val result: OptimizationResult

        try {

            result = engine.optimize(
                problem,
                config
            )

        } catch (exception: Exception) {

            val elapsed =
                (System.nanoTime() - start) / 1_000_000

            val row = prefix +
                    listOf("ERROR") +
                    List(8) { null } +
                    listOf(
                        elapsed,
                        "${exception.javaClass.simpleName}: " +
                                exception.message
                    )

            appendRow(outputFile, row)

            println("ERROR (${elapsed} ms)")

            return RunOutcome(
                successful = false,
                wallTimeMillis = elapsed
            )
        }

        val elapsed =
            (System.nanoTime() - start) / 1_000_000

        val hardViolations = result.constraintResults
            .filter { it.type == ConstraintType.HARD }
            .sumOf { it.violations }

        val roomConflicts =
            if (problem.locations.isEmpty()) {
                null
            } else {
                countRoomConflicts(
                    problem,
                    result.schedule
                )
            }

        val row = prefix + listOf(
            "OK",
            result.feasible,
            result.fitness,
            hardViolations,
            result.hardPenalty,
            result.softPenalty,
            roomConflicts,
            result.generationsExecuted,
            result.executionTime.toMillis(),
            elapsed,
            null
        )

        appendRow(outputFile, row)

        println(
            "fitness=${result.fitness}, " +
                    "feasible=${result.feasible}, " +
                    "hard=$hardViolations, " +
                    "time=${result.executionTime.toMillis()} ms"
        )

        return RunOutcome(
            successful = true,
            wallTimeMillis = elapsed
        )
    }

    private fun countRoomConflicts(
        problem: PlanningProblem,
        schedule: Schedule
    ): Int {

        val slots = problem.timeSlots
            .associateBy { it.id }

        var conflicts = 0

        schedule.assignments.forEachIndexed { index, first ->

            if (first.locationId == null) {
                return@forEachIndexed
            }

            val firstSlot =
                slots.getValue(first.timeSlotId)

            schedule.assignments.drop(index + 1)
                .forEach { second ->

                    if (first.locationId == second.locationId) {

                        val secondSlot =
                            slots.getValue(second.timeSlotId)

                        val overlaps =
                            firstSlot.start < secondSlot.end &&
                                    secondSlot.start < firstSlot.end

                        if (overlaps) {
                            conflicts++
                        }
                    }
                }
        }

        return conflicts
    }

    private fun appendRow(
        outputFile: Path,
        values: List<Any?>
    ) {

        check(values.size == csvHeader.size) {
            "Unexpected CSV column count: ${values.size}"
        }

        Files.writeString(
            outputFile,
            csvLine(values) + System.lineSeparator(),
            StandardOpenOption.APPEND
        )
    }

    private fun csvLine(
        values: List<Any?>
    ): String = values.joinToString(",") { value ->

        val text = value?.toString() ?: ""

        "\"" + text.replace("\"", "\"\"") + "\""
    }

    private fun writeEnvironment(
        file: Path,
        mode: String,
        seeds: List<Long>
    ) {

        val runtime = Runtime.getRuntime()

        val content = """
            Genetic Planner experimental evaluation

            Date: ${Instant.now()}
            Mode: $mode
            Dataset version: $DATASET_VERSION
            Construction seed: ${AcademicExperimentDataset.CONSTRUCTION_SEED}
            Execution order seed: $EXECUTION_ORDER_SEED
            Optimization seeds: ${seeds.joinToString(", ")}

            OS: ${System.getProperty("os.name")}
            OS version: ${System.getProperty("os.version")}
            Architecture: ${System.getProperty("os.arch")}

            Java version: ${System.getProperty("java.version")}
            Java vendor: ${System.getProperty("java.vendor")}
            JVM: ${System.getProperty("java.vm.name")}

            Available processors: ${runtime.availableProcessors()}
            Maximum JVM heap (MiB): ${runtime.maxMemory() / 1024 / 1024}

            Execution strategy: sequential
            Warm-up: 3 FAST runs on D0
            Reproducibility: 2 FAST runs on D2, seed 42

            CPU model: pending manual recording
            Physical RAM: pending manual recording
            Git revision: pending manual recording
        """.trimIndent()

        Files.writeString(
            file,
            content + System.lineSeparator(),
            StandardOpenOption.CREATE_NEW,
            StandardOpenOption.WRITE
        )
    }
}