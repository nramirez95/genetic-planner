param(
    [string]$BaseUrl = 'http://localhost:8080/api/plannings',
    [switch]$KeepData
)

$ErrorActionPreference = 'Stop'
$script:ids = @()
$script:passedCases = 0
$script:cleanupFailures = 0

function Assert-True($condition, [string]$message) {
    if (-not $condition) {
        throw "FAIL: $message"
    }

    Write-Host "PASS: $message" -ForegroundColor Green
}

# --------------------------------------------------
# Optimization configurations
# --------------------------------------------------

$fast = @{
    populationSize = 50
    generationLimit = 100
    mutationProbability = 0.10
    crossoverProbability = 0.70
    eliteCount = 2
    randomSeed = $null
}

$balanced = @{
    populationSize = 100
    generationLimit = 300
    mutationProbability = 0.15
    crossoverProbability = 0.80
    eliteCount = 5
    randomSeed = $null
}

$exhaustive = @{
    populationSize = 250
    generationLimit = 1000
    mutationProbability = 0.20
    crossoverProbability = 0.85
    eliteCount = 10
    randomSeed = $null
}

$custom = @{
    populationSize = 200
    generationLimit = 500
    mutationProbability = 0.25
    crossoverProbability = 0.90
    eliteCount = 8
    randomSeed = 42
}

# --------------------------------------------------
# Academic planning fixture
# --------------------------------------------------

function New-Payload([string]$suffix) {
    return @{
        id = "optimization-$suffix-$([guid]::NewGuid())"
        name = "Optimization $suffix test"

        horizonStart = '2026-12-07T08:00'
        horizonEnd = '2026-12-11T18:00'

        teachers = @(
            @{
                id = 'teacher-1'
                name = 'Teacher A'
            },
            @{
                id = 'teacher-2'
                name = 'Teacher B'
            }
        )

        studentGroups = @(
            @{
                id = 'group-1'
                name = 'Group A'
                size = 25
            }
        )

        lessons = @(
            @{
                id = 'lesson-1'
                name = 'Mathematics'
                teacherIds = @('teacher-1')
                studentGroupIds = @('group-1')
                allowedTeachingPeriodIds = $null
                allowedClassroomIds = $null
                requiredCapacity = 25
            },
            @{
                id = 'lesson-2'
                name = 'Physics'
                teacherIds = @('teacher-2')
                studentGroupIds = @('group-1')
                allowedTeachingPeriodIds = $null
                allowedClassroomIds = $null
                requiredCapacity = 25
            }
        )

        classrooms = @(
            @{
                id = 'classroom-1'
                name = 'Classroom A'
                capacity = 30
            }
        )

        teachingPeriods = @(
            @{
                id = 'period-1'
                start = '2026-12-07T09:00'
                end = '2026-12-07T10:00'
                label = 'Monday morning'
            },
            @{
                id = 'period-2'
                start = '2026-12-07T10:00'
                end = '2026-12-07T11:00'
                label = 'Monday late morning'
            }
        )

        constraints = @(
            @{
                id = 'academic-no-overlap'
                name = 'No overlapping assignments'
                key = 'NO_OVERLAP'
                weight = 1000
            },
            @{
                id = 'academic-required-resource'
                name = 'Required academic resources'
                key = 'REQUIRED_RESOURCE'
                weight = 1000
            },
            @{
                id = 'academic-location-capacity'
                name = 'Classroom capacity'
                key = 'LOCATION_CAPACITY'
                weight = 1000
            }
        )
    }
}

# --------------------------------------------------
# HTTP operations
# --------------------------------------------------

function Create-Planning($payload) {
    Invoke-WebRequest `
        -Uri "$BaseUrl/from-template/academic" `
        -Method Post `
        -ContentType 'application/json' `
        -Body ($payload | ConvertTo-Json -Depth 20) `
        -UseBasicParsing
}

function Get-Planning([string]$id) {
    $response = Invoke-WebRequest `
        -Uri "$BaseUrl/$id" `
        -Method Get `
        -UseBasicParsing

    Assert-True `
        ($response.StatusCode -eq 200) `
        "Planning retrieved (HTTP 200)"

    return ($response.Content | ConvertFrom-Json)
}

# --------------------------------------------------
# Configuration assertions
# --------------------------------------------------

function Assert-Configuration(
    $actual,
    $expected,
    [string]$context
) {
    Assert-True `
        ($null -ne $actual) `
        "$context contains optimization configuration"

    $fields = @(
        'populationSize',
        'generationLimit',
        'mutationProbability',
        'crossoverProbability',
        'eliteCount',
        'randomSeed'
    )

    foreach ($field in $fields) {
        Assert-True `
            ($null -ne $actual.PSObject.Properties[$field]) `
            "$context contains $field"

        $actualValue = $actual.$field
        $expectedValue = $expected[$field]

        if ($null -eq $expectedValue) {
            $matches = $null -eq $actualValue
        }
        elseif ($null -eq $actualValue) {
            $matches = $false
        }
        elseif (
            $field -eq 'mutationProbability' -or
            $field -eq 'crossoverProbability'
        ) {
            $matches = [Math]::Abs(
                [double]$actualValue -
                [double]$expectedValue
            ) -lt 0.000000001
        }
        else {
            $matches = $actualValue -eq $expectedValue
        }

        Assert-True `
            $matches `
            "$context preserves $field (expected: $expectedValue, actual: $actualValue)"
    }
}

# --------------------------------------------------
# Valid configurations
# --------------------------------------------------

function Test-ValidConfiguration(
    [string]$name,
    $configuration
) {
    Write-Host "`n--- $name ---" -ForegroundColor Cyan

    $payload = New-Payload $name
    $payload.optimizationConfiguration = $configuration

    $script:ids += $payload.id

    $response = Create-Planning $payload

    Assert-True `
        ($response.StatusCode -eq 201) `
        "$name created (HTTP 201)"

    $created = $response.Content | ConvertFrom-Json

    Assert-Configuration `
        $created.optimizationConfiguration `
        $configuration `
        'POST response'

    $stored = Get-Planning $payload.id

    Assert-Configuration `
        $stored.optimizationConfiguration `
        $configuration `
        'GET response'

    $script:passedCases++
}

# --------------------------------------------------
# Invalid configurations
# --------------------------------------------------

function Test-InvalidConfiguration(
    [string]$name,
    $configuration
) {
    Write-Host "`n--- $name ---" -ForegroundColor Cyan

    $payload = New-Payload $name
    $payload.optimizationConfiguration = $configuration

    $script:ids += $payload.id

    $status = 0

    try {
        $response = Create-Planning $payload
        $status = [int]$response.StatusCode
    }
    catch {
        if ($_.Exception.Response) {
            $status = [int]$_.Exception.Response.StatusCode
        }
        else {
            throw
        }
    }

    Assert-True `
        ($status -eq 400) `
        "$name rejected (HTTP 400, actual: $status)"

    # Rejected requests must not create a planning.

    $getStatus = 0

    try {
        $response = Invoke-WebRequest `
            -Uri "$BaseUrl/$($payload.id)" `
            -Method Get `
            -UseBasicParsing

        $getStatus = [int]$response.StatusCode
    }
    catch {
        if ($_.Exception.Response) {
            $getStatus = [int]$_.Exception.Response.StatusCode
        }
        else {
            throw
        }
    }

    Assert-True `
        ($getStatus -eq 404) `
        'Rejected planning was not persisted'

    $script:passedCases++
}

# --------------------------------------------------
# Execute smoke tests
# --------------------------------------------------

try {
    Test-ValidConfiguration 'fast' $fast
    Test-ValidConfiguration 'balanced' $balanced
    Test-ValidConfiguration 'exhaustive' $exhaustive
    Test-ValidConfiguration 'custom' $custom

    $zeroSeed = $balanced.Clone()
    $zeroSeed.randomSeed = 0

    Test-ValidConfiguration 'zero-seed' $zeroSeed

    $negativeSeed = $balanced.Clone()
    $negativeSeed.randomSeed = -42

    Test-ValidConfiguration 'negative-seed' $negativeSeed

    $zeroParameters = $balanced.Clone()
    $zeroParameters.mutationProbability = 0
    $zeroParameters.crossoverProbability = 0
    $zeroParameters.eliteCount = 0

    Test-ValidConfiguration `
        'zero-parameters' `
        $zeroParameters

    $minimumPopulation = $balanced.Clone()
    $minimumPopulation.populationSize = 1
    $minimumPopulation.eliteCount = 0

    Test-ValidConfiguration `
        'minimum-population' `
        $minimumPopulation

    # Invalid population size

    $invalid = $balanced.Clone()
    $invalid.populationSize = 0

    Test-InvalidConfiguration 'invalid-population' $invalid

    # Invalid generation limit

    $invalid = $balanced.Clone()
    $invalid.generationLimit = 0

    Test-InvalidConfiguration 'invalid-generations' $invalid

    # Invalid mutation probability

    $invalid = $balanced.Clone()
    $invalid.mutationProbability = 1.5

    Test-InvalidConfiguration 'invalid-mutation' $invalid

    # Invalid crossover probability

    $invalid = $balanced.Clone()
    $invalid.crossoverProbability = -0.1

    Test-InvalidConfiguration 'invalid-crossover' $invalid

    # Invalid negative elite count

    $invalid = $balanced.Clone()
    $invalid.eliteCount = -1

    Test-InvalidConfiguration 'negative-elite' $invalid

    # Elite count equal to population size

    $invalid = $balanced.Clone()
    $invalid.eliteCount = $invalid.populationSize

    Test-InvalidConfiguration 'equal-elite' $invalid

    # Elite count greater than population size

    $invalid = $balanced.Clone()
    $invalid.eliteCount = $invalid.populationSize + 1

    Test-InvalidConfiguration 'excessive-elite' $invalid

    # Omitted optimization configuration

    Write-Host "`n--- omitted-configuration ---" `
        -ForegroundColor Cyan

    $payload = New-Payload 'omitted-configuration'

    $script:ids += $payload.id

    $response = Create-Planning $payload

    Assert-True `
        ($response.StatusCode -eq 201) `
        'Planning without explicit configuration created'

    $stored = Get-Planning $payload.id

    Assert-True `
        ($null -ne $stored.PSObject.Properties['optimizationConfiguration']) `
        'Response contains optimizationConfiguration property'

    Assert-True `
        ($null -eq $stored.optimizationConfiguration) `
        'Omitted optimization configuration remains null'

    $script:passedCases++

    Write-Host "`nAutomated cases passed: $script:passedCases" `
        -ForegroundColor Green
}
finally {
    Write-Host "`n--- Cleanup ---" -ForegroundColor Cyan

    if ($KeepData) {
        Write-Host 'Test IDs retained:'

        $script:ids | ForEach-Object {
            Write-Host $_
        }
    }
    else {
        foreach ($id in $script:ids) {
            try {
                $response = Invoke-WebRequest `
                    -Uri "$BaseUrl/$id" `
                    -Method Delete `
                    -UseBasicParsing

                Assert-True `
                    ($response.StatusCode -eq 204) `
                    "Deleted $id"
            }
            catch {
                if (
                    $_.Exception.Response -and
                    [int]$_.Exception.Response.StatusCode -eq 404
                ) {
                    Write-Host "Not found: $id"
                }
                else {
                    $script:cleanupFailures++

                    Write-Warning "Cleanup failed for ${id}: $_"
                }
            }
        }
    }
}

Assert-True `
    ($script:cleanupFailures -eq 0) `
    'Cleanup completed without errors'

Write-Host "`nOptimization smoke test completed." `
    -ForegroundColor Green