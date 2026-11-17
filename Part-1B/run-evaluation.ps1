param(
  [ValidateSet("initial", "final", "both")]
  [string]$Phase = "final"
)

$ErrorActionPreference = "Stop"

$originalAiEnabled = [Environment]::GetEnvironmentVariable("AI_ENABLED", "Process")
$originalUseMockAi = [Environment]::GetEnvironmentVariable("USE_MOCK_AI", "Process")
$originalMockCalibrated = [Environment]::GetEnvironmentVariable("MOCK_CALIBRATED", "Process")

function Invoke-Part1BNpm {
  param(
    [Parameter(Mandatory = $true)]
    [string]$WorkingDirectory,

    [Parameter(Mandatory = $true)]
    [string[]]$Arguments
  )

  Push-Location -LiteralPath $WorkingDirectory
  try {
    & npm @Arguments
    if ($LASTEXITCODE -ne 0) {
      throw "npm $($Arguments -join ' ') failed with exit code $LASTEXITCODE."
    }
  } finally {
    Pop-Location
  }
}

function Set-ProcessEnvironmentVariable {
  param(
    [Parameter(Mandatory = $true)]
    [string]$Name,

    [AllowNull()]
    [string]$Value
  )

  if ($null -eq $Value) {
    Remove-Item -Path "Env:$Name" -ErrorAction SilentlyContinue
  } else {
    Set-Item -Path "Env:$Name" -Value $Value
  }
}

function Invoke-EvaluationPhase {
  param(
    [Parameter(Mandatory = $true)]
    [ValidateSet("initial", "final")]
    [string]$EvaluationPhase
  )

  $env:MOCK_CALIBRATED = if ($EvaluationPhase -eq "initial") { "false" } else { "true" }
  Write-Host "Running Part 1B $EvaluationPhase evaluation..."
  Invoke-Part1BNpm -WorkingDirectory $PSScriptRoot -Arguments @("run", "eval", "--", "--phase", $EvaluationPhase)
}

try {
  $env:AI_ENABLED = "true"
  $env:USE_MOCK_AI = "true"

  switch ($Phase) {
    "initial" {
      Invoke-EvaluationPhase -EvaluationPhase "initial"
    }
    "final" {
      Invoke-EvaluationPhase -EvaluationPhase "final"
    }
    "both" {
      Invoke-EvaluationPhase -EvaluationPhase "initial"
      Invoke-EvaluationPhase -EvaluationPhase "final"
    }
  }
} finally {
  Set-ProcessEnvironmentVariable -Name "AI_ENABLED" -Value $originalAiEnabled
  Set-ProcessEnvironmentVariable -Name "USE_MOCK_AI" -Value $originalUseMockAi
  Set-ProcessEnvironmentVariable -Name "MOCK_CALIBRATED" -Value $originalMockCalibrated
}
