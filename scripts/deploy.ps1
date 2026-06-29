[CmdletBinding()]
param(
    [string]$ProjectRoot = (Split-Path -Parent $PSScriptRoot)
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Invoke-Step {
    param(
        [Parameter(Mandatory = $true)]
        [string]$Name,

        [Parameter(Mandatory = $true)]
        [scriptblock]$Action
    )

    Write-Host ''
    Write-Host "==> $Name"
    & $Action
}

function Get-PlayUrl {
    param(
        [Parameter(Mandatory = $true)]
        [string]$Text
    )

    $preferredMatches = [regex]::Matches($Text, 'https?://[^\s''"<>]*play[^\s''"<>]*', [System.Text.RegularExpressions.RegexOptions]::IgnoreCase)
    if ($preferredMatches.Count -gt 0) {
        return $preferredMatches[$preferredMatches.Count - 1].Value.TrimEnd('.', ',', ';', ')', ']')
    }

    $allMatches = [regex]::Matches($Text, 'https?://[^\s''"<>]+')
    if ($allMatches.Count -gt 0) {
        return $allMatches[$allMatches.Count - 1].Value.TrimEnd('.', ',', ';', ')', ']')
    }

    return $null
}

Push-Location $ProjectRoot
try {
    Invoke-Step -Name 'Refreshing tenant data' -Action {
        & pwsh -NoLogo -NoProfile -File (Join-Path $ProjectRoot 'scripts\refresh-data.ps1') -ProjectRoot $ProjectRoot
        if ($LASTEXITCODE -ne 0) {
            throw 'Data refresh failed.'
        }
    }

    Invoke-Step -Name 'Building app' -Action {
        & npm run build
        if ($LASTEXITCODE -ne 0) {
            throw 'Build failed.'
        }
    }

    $deployLines = $null
    Invoke-Step -Name 'Deploying app' -Action {
        & npx ms app deploy 2>&1 | Tee-Object -Variable deployLines | Out-Host
        if ($LASTEXITCODE -ne 0) {
            throw 'Deployment failed.'
        }
    }

    $deployText = (($deployLines | ForEach-Object { $_.ToString() }) -join [Environment]::NewLine).Trim()
    $playUrl = Get-PlayUrl -Text $deployText
    if (-not $playUrl) {
        throw 'Deployment completed, but no Play URL was found in the deploy output.'
    }

    Write-Host ''
    Write-Host "Play URL: $playUrl"
}
finally {
    Pop-Location
}
