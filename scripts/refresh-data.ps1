[CmdletBinding()]
param(
    [string]$ProjectRoot = (Split-Path -Parent $PSScriptRoot)
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Get-PacCommandName {
    & pac advisor ask help *> $null
    if ($LASTEXITCODE -eq 0) {
        return 'advisor'
    }

    & pac goviq ask help *> $null
    if ($LASTEXITCODE -eq 0) {
        return 'goviq'
    }

    throw 'Neither "pac advisor ask" nor "pac goviq ask" is available in the current PAC CLI installation.'
}

function Get-JsonPayload {
    param(
        [Parameter(Mandatory = $true)]
        [string]$Text
    )

    $fenced = [regex]::Match($Text, '```json\s*(?<json>\{[\s\S]*\})\s*```', [System.Text.RegularExpressions.RegexOptions]::IgnoreCase)
    if ($fenced.Success) {
        return $fenced.Groups['json'].Value
    }

    $loose = [regex]::Match($Text, '(?<json>\{[\s\S]*\})')
    if ($loose.Success) {
        return $loose.Groups['json'].Value
    }

    throw "Could not find JSON in PAC output.`n$Text"
}

function Invoke-PacAskJson {
    param(
        [Parameter(Mandatory = $true)]
        [string]$CommandName,

        [Parameter(Mandatory = $true)]
        [string]$Question
    )

    $output = (& pac $CommandName ask --raw --question $Question 2>&1 | Out-String).Trim()
    if ($LASTEXITCODE -ne 0) {
        throw "PAC ask command failed.`n$output"
    }

    $jsonText = Get-JsonPayload -Text $output
    return $jsonText | ConvertFrom-Json -Depth 100
}

function Get-LeafCount {
    param(
        [AllowNull()]
        $Value
    )

    if ($null -eq $Value) {
        return 1
    }

    if ($Value -is [string] -or $Value -is [ValueType]) {
        return 1
    }

    if ($Value -is [System.Collections.IEnumerable] -and -not ($Value -is [pscustomobject])) {
        $count = 0
        foreach ($item in $Value) {
            $count += Get-LeafCount -Value $item
        }
        return $count
    }

    $leafCount = 0
    foreach ($property in $Value.PSObject.Properties) {
        $leafCount += Get-LeafCount -Value $property.Value
    }
    return $leafCount
}

$commandName = Get-PacCommandName

$questions = @(
    @{
        Key = 'summary'
        Question = 'Return only a JSON object called summary with these numeric fields for my tenant: total_resources, apps, flows, agents, environments, environment_groups, connectors, makers, orphaned, quarantined, all_resources, all_info. Also include tenant_name as a string. No prose outside the JSON.'
    },
    @{
        Key = 'resourceComposition'
        Question = 'Return only a JSON object named resource_composition with arrays labels, counts, and percentages for Apps, Flows, and Agents. No prose outside the JSON.'
    },
    @{
        Key = 'adoptionOverTime'
        Question = 'Return only a JSON object with adoption_over_time containing years, new_resource_counts, and cumulative_counts for apps plus flows plus agents created per calendar year. No prose outside the JSON.'
    },
    @{
        Key = 'topMakers'
        Question = 'Return only a JSON object with a top_makers array. Each item must have name, resource_count, and subtitle. Rank the top 5 makers by owned or created resources across apps, flows, and agents. No prose outside the JSON.'
    },
    @{
        Key = 'flowStatus'
        Question = 'Return only a JSON object with a flow_status array. Each item must have status, count, and percentage for activated, deactivated, suspended, and unknown flows in the tenant. No prose outside the JSON.'
    },
    @{
        Key = 'topEnvironments'
        Question = 'Return only a JSON object with a top_environments array. Each item must have name and total_resources, for the top 8 environments ranked by total apps plus flows plus agents. No prose outside the JSON.'
    },
    @{
        Key = 'topConnectors'
        Question = 'Return only a JSON object with a top_connectors array. Each item must have name and usage_count, for the top 8 connectors used across apps and flows. No prose outside the JSON.'
    },
    @{
        Key = 'environmentsByType'
        Question = 'Return only a JSON object with an environments_by_type array. Each item must have type, count, and percentage for all environment types in the tenant. No prose outside the JSON.'
    },
    @{
        Key = 'premiumVsStandard'
        Question = 'Return only a JSON object with premium_vs_standard containing premium_count, standard_count, premium_percentage, and standard_percentage across apps and flows. No prose outside the JSON.'
    }
)

$results = @{}
foreach ($query in $questions) {
    Write-Host "Running $($query.Key) using pac $commandName ask..."
    $results[$query.Key] = Invoke-PacAskJson -CommandName $commandName -Question $query.Question
}

$summary = $results.summary.summary
$resourceComposition = $results.resourceComposition.resource_composition
$adoptionOverTime = $results.adoptionOverTime.adoption_over_time
$topMakers = @($results.topMakers.top_makers)
$flowStatus = @($results.flowStatus.flow_status)
$topEnvironments = @($results.topEnvironments.top_environments)
$topConnectors = @($results.topConnectors.top_connectors)
$environmentsByType = @($results.environmentsByType.environments_by_type)
$premiumVsStandard = $results.premiumVsStandard.premium_vs_standard

$report = [pscustomobject]@{
    generatedAt = (Get-Date).ToString('o')
    commandName = $commandName
    summary = [pscustomobject]@{
        tenant_name = $summary.tenant_name
        total_resources = [int]$summary.total_resources
        apps = [int]$summary.apps
        flows = [int]$summary.flows
        agents = [int]$summary.agents
        environments = [int]$summary.environments
        environment_groups = [int]$summary.environment_groups
        connectors = [int]$summary.connectors
        makers = [int]$summary.makers
        orphaned = [int]$summary.orphaned
        quarantined = [int]$summary.quarantined
        all_resources = [int]$summary.all_resources
        all_info = [int]$summary.all_info
    }
    resourceComposition = [pscustomobject]@{
        labels = @($resourceComposition.labels)
        counts = @($resourceComposition.counts | ForEach-Object { [int]$_ })
        percentages = @($resourceComposition.percentages | ForEach-Object { [double]$_ })
    }
    adoptionOverTime = [pscustomobject]@{
        years = @($adoptionOverTime.years | ForEach-Object { [int]$_ })
        new_resource_counts = @($adoptionOverTime.new_resource_counts | ForEach-Object { [int]$_ })
        cumulative_counts = @($adoptionOverTime.cumulative_counts | ForEach-Object { [int]$_ })
    }
    topMakers = $topMakers
    flowStatus = $flowStatus
    topEnvironments = $topEnvironments
    topConnectors = $topConnectors
    environmentsByType = $environmentsByType
    premiumVsStandard = $premiumVsStandard
}

$report | Add-Member -NotePropertyName metadata -NotePropertyValue ([pscustomobject]@{
    fields_loaded = Get-LeafCount -Value $report
})

$jsonPath = Join-Path $ProjectRoot 'public\report-data.json'
$jsonDirectory = Split-Path -Parent $jsonPath
if (-not (Test-Path -LiteralPath $jsonDirectory)) {
    New-Item -ItemType Directory -Path $jsonDirectory -Force | Out-Null
}

$json = $report | ConvertTo-Json -Depth 100
Set-Content -Path $jsonPath -Value $json -Encoding UTF8

Write-Host "Saved report data to $jsonPath"
