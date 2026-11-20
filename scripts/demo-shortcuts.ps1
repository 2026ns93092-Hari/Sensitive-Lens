$script:SensitiveLensDemoRoot = Split-Path -Parent $PSScriptRoot
$script:SensitiveLensQwenReport = Join-Path $script:SensitiveLensDemoRoot 'Part-1B\evidence\local-model\reports\run-ece34447-cf9f-4bda-b12b-7487bab9f351.json'

function global:prompt {
  'PS Sensitive Lens Demo: '
}

function demo-1a {
  $occupied = @(Get-NetTCPConnection -State Listen -ErrorAction Stop | Where-Object { $_.LocalPort -in @(3000, 5173) })
  if ($occupied.Count -gt 0) {
    throw 'Port 3000 or 5173 is already in use. Stop the existing server before starting Part 1A.'
  }

  $serverScript = Join-Path $script:SensitiveLensDemoRoot 'scripts\demo-part1a-server.ps1'
  $process = Start-Process -FilePath (Join-Path $PSHOME 'powershell.exe') `
    -ArgumentList @('-NoExit', '-File', "`"$serverScript`"") -PassThru
  Write-Host 'Starting the servers in a separate PowerShell window...'
  $deadline = (Get-Date).AddSeconds(60)
  do {
    if ($process.HasExited) {
      throw 'The Part 1A server window closed during startup.'
    }
    $listeners = @(Get-NetTCPConnection -State Listen -ErrorAction Stop | Where-Object { $_.LocalPort -in @(3000, 5173) })
    if (($listeners.LocalPort -contains 3000) -and ($listeners.LocalPort -contains 5173)) {
      break
    }
    Start-Sleep -Seconds 1
  } while ((Get-Date) -lt $deadline)
  if (-not (($listeners.LocalPort -contains 3000) -and ($listeners.LocalPort -contains 5173))) {
    throw 'Servers did not become ready within 60 seconds. Check the separate server window for errors.'
  }
  $frontend = Invoke-WebRequest -Uri 'http://127.0.0.1:5173/' -UseBasicParsing -TimeoutSec 5
  if ($frontend.StatusCode -ne 200) {
    throw 'The Part 1A frontend did not return a successful response.'
  }
  try {
    Invoke-WebRequest -Uri 'http://127.0.0.1:3000/' -UseBasicParsing -TimeoutSec 5 | Out-Null
  } catch [System.Net.WebException] {
    if ($null -eq $_.Exception.Response -or [int]$_.Exception.Response.StatusCode -ne 404) {
      throw
    }
  }

  $answer = Read-Host 'Servers are ready. Press Enter to open the UI, or type Q to stop the guided steps'
  if ($answer -eq 'q') {
    Write-Host 'The servers are still running. Press Ctrl+C in the separate server window to stop them.'
    return
  }
  Start-Process 'http://127.0.0.1:5173'
  Write-Host 'SPECIFICATION: create and lock a draft in the UI with actual approvals.'
  Write-Host 'Keep all eight patterns selected; copy the locked specification ID from the screen.'
  $specificationId = Read-Host 'Paste the locked specification ID here, or type Q to stop'
  if ($specificationId -eq 'q') {
    Write-Host 'The servers are still running. Press Ctrl+C in the separate server window to stop them.'
    return
  }
  $parsedId = [Guid]::Empty
  if (-not [Guid]::TryParse($specificationId.Trim(), [ref]$parsedId)) {
    throw 'Invalid specification ID. Run demo-1a again after stopping the server window, or use start-generation.ps1 with a valid ID.'
  }

  $generationScript = Join-Path $script:SensitiveLensDemoRoot 'scripts\start-generation.ps1'
  $runId = $null
  while (-not $runId) {
    try {
      $runId = & $generationScript -SpecificationId $parsedId -PassThru -NarrationOnly
    } catch {
      if ($_.Exception.Message -notlike '*still a draft*') {
        throw
      }
      Write-Host 'This specification is still a draft. Return to the UI, complete the actual reviewer approvals, and lock it.'
      $answer = Read-Host 'After locking this specification, press Enter to retry or type Q to cancel'
      if ($answer -eq 'q') {
        Write-Host 'Generation was not started. The servers are still running; press Ctrl+C in the separate server window to stop them.'
        return
      }
    }
  }
  Write-Host "RUN MONITOR: open the Run monitor tab, paste run ID $runId, and select Load run."
  $answer = Read-Host 'Press Enter after reviewing the run, or type Q to stop'
  if ($answer -eq 'q') {
    Write-Host 'The servers are still running. Press Ctrl+C in the separate server window to stop them.'
    return
  }
  Write-Host "EXPORT: open the Export tab, paste run ID $runId, and select Export releasable records."
  Write-Host 'When finished, press Ctrl+C in the separate server window to stop both servers.'
}

function Get-DemoQwenReport {
  $reportsDirectory = Join-Path $script:SensitiveLensDemoRoot 'Part-1B\evidence\local-model\reports'
  if (-not (Test-Path -LiteralPath $reportsDirectory -PathType Container)) {
    throw 'Qwen evaluation report directory not found: Sensitive Lens Demo\Part-1B\evidence\local-model\reports'
  }
  $reports = Get-ChildItem -LiteralPath $reportsDirectory -Filter 'run-*.json' -File -ErrorAction Stop |
    Sort-Object LastWriteTimeUtc -Descending
  foreach ($reportFile in $reports) {
    $report = Get-Content -LiteralPath $reportFile.FullName -Raw | ConvertFrom-Json
    if ($report.kind -ne 'evaluation' -or $report.mode -ne 'local-model') {
      continue
    }
    if (-not $report.execution.specificationId -or $null -eq $report.score) {
      throw "The latest saved Qwen evaluation report is invalid: Sensitive Lens Demo\Part-1B\evidence\local-model\reports\$($reportFile.Name)"
    }
    $script:SensitiveLensQwenReport = $reportFile.FullName
    return $report
  }
  throw 'No saved full Qwen evaluation report found in Sensitive Lens Demo\Part-1B\evidence\local-model\reports'
}

function demo-qwen {
  Write-Host 'Prerequisite: an HC-025/T09 Part 1B specification must already be locked with three distinct actual reviewer approvals.'
  Write-Host 'The lock process is shown in demo-1a; demo-qwen reuses the Part 1B lock and does not create or lock a specification.'
  $report = Get-DemoQwenReport
  $reportsDirectory = Join-Path $script:SensitiveLensDemoRoot 'Part-1B\evidence\local-model\reports'
  $existingReports = @{}
  Get-ChildItem -LiteralPath $reportsDirectory -Filter 'run-*.json' -File -ErrorAction Stop |
    ForEach-Object { $existingReports[$_.FullName] = $true }
  $oldAi = [Environment]::GetEnvironmentVariable('AI_ENABLED', 'Process')
  $oldQwen = [Environment]::GetEnvironmentVariable('PART_1B_QWEN_ENABLED', 'Process')
  try {
    $env:AI_ENABLED = 'true'
    $env:PART_1B_QWEN_ENABLED = 'true'
    Write-Host 'Part 1B - Qwen: running all 15 reviewed synthetic evaluations against local Qwen using the existing locked specification.'
    & npm.cmd run local --prefix (Join-Path $script:SensitiveLensDemoRoot 'Part-1B') -- eval --spec $report.execution.specificationId 2>&1 |
      Tee-Object -Variable qwenOutput
    $exitCode = $LASTEXITCODE
    $newReports = @(Get-ChildItem -LiteralPath $reportsDirectory -Filter 'run-*.json' -File -ErrorAction Stop |
      Where-Object { -not $existingReports.ContainsKey($_.FullName) })
    $savedReport = $null
    if ($newReports.Count -eq 1) {
      $script:SensitiveLensQwenReport = $newReports[0].FullName
      $savedReport = Get-DemoQwenReport
      if ($savedReport.kind -ne 'evaluation') {
        throw "The new report is not a full evaluation: $script:SensitiveLensQwenReport"
      }
      Write-Host "Latest Qwen evaluation report: Sensitive Lens Demo\Part-1B\evidence\local-model\reports\$($newReports[0].Name)"
      Write-Host "Recorded score: $($savedReport.score.passedCount)/$($savedReport.score.total); required: $($savedReport.score.required); human verdict: $($savedReport.humanVerdict)"
    } elseif ($newReports.Count -gt 1) {
      Write-Warning 'More than one report appeared during this run. Use the report path printed by the CLI to identify this evaluation.'
      $savedReport = Get-DemoQwenReport
      Write-Host "Latest saved evaluation: Sensitive Lens Demo\Part-1B\evidence\local-model\reports\$([IO.Path]::GetFileName($script:SensitiveLensQwenReport))"
    } else {
      Write-Warning 'No new evaluation report was saved. Earlier reports remain unchanged.'
    }
    if ($savedReport) {
      if (-not $savedReport.complete) {
        Write-Warning "The evaluation report was saved, but the run is incomplete. Inspect the report for the stopping reason. Exit code: $exitCode."
      } elseif (-not $savedReport.score.passed) {
        if ($savedReport.observedModel -eq $savedReport.requestedModel) {
          Write-Warning "The report confirms Qwen returned model output, but the evaluation scored $($savedReport.score.passedCount)/$($savedReport.score.total); required $($savedReport.score.required). Exit code $exitCode means the score did not meet the threshold, not that Ollama or Qwen failed to launch."
        } else {
          Write-Warning "The evaluation scored $($savedReport.score.passedCount)/$($savedReport.score.total); required $($savedReport.score.required). The report does not confirm a Qwen response; inspect per-case errors to determine whether Ollama or Qwen launched."
        }
      } elseif ($exitCode -ne 0) {
        Write-Warning "The report records a passing score, but the command returned exit code $exitCode. Check the CLI output."
      }
    } elseif ($exitCode -ne 0) {
      Write-Warning "No evaluation report was saved and the command returned exit code $exitCode. The evaluation could not complete; see the error above."
    }
  } finally {
    [Environment]::SetEnvironmentVariable('AI_ENABLED', $oldAi, 'Process')
    [Environment]::SetEnvironmentVariable('PART_1B_QWEN_ENABLED', $oldQwen, 'Process')
  }
}

function demo-results {
  $report = Get-DemoQwenReport
  $completedAtLocal = [DateTimeOffset]::Parse($report.completedAt).ToLocalTime()
  Write-Host 'Part 1B - Qwen results: displaying the latest saved full local-model evaluation.'
  Write-Host "SAVED REAL QWEN EVALUATION - $($report.requestedModel)"
  Write-Host "Run: $($report.runId); completed (local time): $($completedAtLocal.ToString('yyyy-MM-dd HH:mm:ss zzz'))"
  Write-Host "Handled as expected: $($report.score.passedCount)/$($report.score.total); required: $($report.score.required)"
  Write-Host "Automated pass: $($report.score.passed); human verdict: $($report.humanVerdict)"
  Write-Host "Report: Sensitive Lens Demo\Part-1B\evidence\local-model\reports\$([IO.Path]::GetFileName($script:SensitiveLensQwenReport))"
}

function demo-mock {
  $evidence = Join-Path $script:SensitiveLensDemoRoot 'Part-1B\evidence'
  Write-Host 'Part 1B - Mock: comparing the preserved initial and final 15-case mock runs without rerunning them.'
  foreach ($phase in @('initial', 'final')) {
    $path = Join-Path $evidence "$phase-generation\eval-results.json"
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) {
      throw "Saved mock report not found: $path"
    }
    $report = Get-Content -LiteralPath $path -Raw | ConvertFrom-Json
    if ($report.mode -ne 'local-mock' -or $report.phase -ne $phase) {
      throw "Invalid $phase mock report: $path"
    }
    Write-Host "HISTORICAL MOCK $phase - handled as expected: $($report.passed)/$($report.total); calibrated: $($report.calibrated)"
  }
  Write-Host 'These are mock results, not Qwen outputs. The mock settings changed between runs.'
  Write-Host 'Details and pending human verdict: Sensitive Lens Demo\Part-1B\evidence\harness-log.md'
}

Write-Host 'Demo shortcuts ready: demo-1a, demo-qwen, demo-results, demo-mock'
