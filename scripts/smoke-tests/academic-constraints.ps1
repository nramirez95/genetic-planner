param([string]$BaseUrl = 'http://localhost:8080/api/plannings', [switch]$KeepData)
$ErrorActionPreference = 'Stop'
$ids = @()
function Assert-True($condition, [string]$message) {
    if (-not $condition) { throw "FAIL: $message" }
    Write-Host "PASS: $message" -ForegroundColor Green
}
function New-Payload([string]$suffix) {
    $id = "gp57-$suffix-$([guid]::NewGuid())"
    return @{
        id = $id; name = "GP-57 $suffix test"
        horizonStart = '2026-12-07T08:00'; horizonEnd = '2026-12-11T18:00'
        teachers = @(@{id='teacher-1';name='Teacher A'}, @{id='teacher-2';name='Teacher B'})
        studentGroups = @(@{id='group-1';name='Group A';size=25})
        lessons = @(
            @{id='lesson-1';name='Mathematics';teacherIds=@('teacher-1');studentGroupIds=@('group-1');allowedTeachingPeriodIds=$null;allowedClassroomIds=$null;requiredCapacity=25},
            @{id='lesson-2';name='Physics';teacherIds=@('teacher-2');studentGroupIds=@('group-1');allowedTeachingPeriodIds=$null;allowedClassroomIds=$null;requiredCapacity=25}
        )
        classrooms = @(@{id='classroom-1';name='Classroom A';capacity=30})
        teachingPeriods = @(
            @{id='period-1';start='2026-12-07T09:00';end='2026-12-07T10:00';label='Monday morning'},
            @{id='period-2';start='2026-12-07T10:00';end='2026-12-07T11:00';label='Monday late morning'}
        )
        constraints = @(
            @{id='academic-no-overlap';name='No overlapping assignments';key='NO_OVERLAP';weight=1000},
            @{id='academic-required-resource';name='Required academic resources';key='REQUIRED_RESOURCE';weight=1000},
            @{id='academic-location-capacity';name='Classroom capacity';key='LOCATION_CAPACITY';weight=1000},
            @{id='academic-availability';name='Resource availability';key='AVAILABILITY';weight=1500;availableTimeSlotIdsByResourceId=@{'teacher-1'=@('period-1');'teacher-2'=@('period-2')}},
            @{id='academic-preferred-time-slot';name='Preferred teaching periods';key='PREFERRED_TIME_SLOT';weight=15;preferredTimeSlotIdsByActivityId=@{'lesson-1'=@('period-1');'lesson-2'=@('period-2')}},
            @{id='academic-max-consecutive';name='Maximum consecutive lessons';key='MAX_CONSECUTIVE';weight=10;maxConsecutive=3},
            @{id='academic-balanced-workload';name='Balanced teacher workload';key='BALANCED_WORKLOAD';weight=20;resourceIds=@('teacher-1','teacher-2');allowedDifference=0}
        )
    }
}
function Create-Planning($payload) {
    Invoke-WebRequest -Uri "$BaseUrl/from-template/academic" -Method Post -ContentType 'application/json' -Body ($payload | ConvertTo-Json -Depth 20) -UseBasicParsing
}
function Get-Planning($id) {
    $response = Invoke-WebRequest -Uri "$BaseUrl/$id" -Method Get -UseBasicParsing
    Assert-True ($response.StatusCode -eq 200) "GET $id returned HTTP 200"
    return ($response.Content | ConvertFrom-Json)
}
try {
    $payload = New-Payload 'custom'
    $ids += $payload.id
    $response = Create-Planning $payload
    Assert-True ($response.StatusCode -eq 201) 'Custom planning created (HTTP 201)'
    $stored = Get-Planning $payload.id
    Assert-True (@($stored.constraints).Count -eq 7) 'Seven constraints retrieved'
    foreach ($expected in $payload.constraints) {
        $matches = @($stored.constraints | Where-Object { $_.id -eq $expected.id })
        Assert-True ($matches.Count -eq 1) "Constraint $($expected.id) retrieved"
        Assert-True ($matches[0].weight -eq $expected.weight) "Weight preserved for $($expected.id)"
    }
    Write-Host 'Stored constraint parameters (review against payload):'
    $stored.constraints | ConvertTo-Json -Depth 20
    $empty = New-Payload 'empty'
    $ids += $empty.id
    $empty.constraints = @()
    $response = Create-Planning $empty
    Assert-True ($response.StatusCode -eq 201) 'Empty planning created'
    $stored = Get-Planning $empty.id
    Assert-True (($null -ne $stored.constraints) -and (@($stored.constraints).Count -eq 0)) 'Explicit empty constraints preserved'
    $default = New-Payload 'default'
    $ids += $default.id
    $default.Remove('constraints')
    $response = Create-Planning $default
    Assert-True ($response.StatusCode -eq 201) 'Default planning created'
    $stored = Get-Planning $default.id
    Assert-True (@($stored.constraints).Count -eq 3) 'Three default constraints retrieved'
    $stored.constraints | ConvertTo-Json -Depth 20
    $invalid = New-Payload 'invalid'
    $ids += $invalid.id
    $invalid.constraints = @(@{id='invalid-constraint';name='Invalid constraint';key='NO_OVERLAP';weight=0})
    $status = 0
    try { $response = Create-Planning $invalid; $status = [int]$response.StatusCode }
    catch { if ($_.Exception.Response) { $status = [int]$_.Exception.Response.StatusCode } else { throw } }
    Assert-True ($status -eq 400) 'Invalid weight rejected (HTTP 400)'
    Write-Host 'Automated checks passed. Review printed parameters manually.' -ForegroundColor Green
}
finally {
    if ($KeepData) { Write-Host 'Test IDs retained:'; $ids | ForEach-Object { Write-Host $_ } }
    else {
        foreach ($id in $ids) {
            try {
                $response = Invoke-WebRequest -Uri "$BaseUrl/$id" -Method Delete -UseBasicParsing
                Assert-True ($response.StatusCode -eq 204) "Deleted $id"
            } catch {
                if ($_.Exception.Response -and [int]$_.Exception.Response.StatusCode -eq 404) { Write-Host "Not found: $id" }
                else { Write-Warning "Cleanup failed for ${id}: $_" }
            }
        }
    }
}
