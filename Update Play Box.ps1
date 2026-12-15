param([string]$Root,[string]$Sha,[int]$ParentPid,[int]$Port=8080,[switch]$SelfTest)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression,System.IO.Compression.FileSystem
function Allowed([string]$relative){
  if($relative -notmatch '^[A-Za-z0-9_. ()&/-]+$' -or $relative -match '(^|/)\.{1,2}(/|$)' -or $relative -match '(^|/)[^/]*[. ](/|$)'){return $false}
  $parts=$relative.Split('/')
  if($parts[0] -in @('voice','data') -or $relative -match '^assets/branding(/|$)'){return $false}
  if($relative -cin @('pages/admin/device-manager.html','pages/admin/voice-studio.html')){return $true}
  if($parts.Count -gt 1 -and $parts[0] -notin @('dialogue','games','assets','avatars','cosmetics','dev-tools')){return $false}
  if($parts | Where-Object {$_ -match '^(?:\.|private-voices$|voice samples$|voice-models$|chatterbox-models$|logo$|node_modules$|launcher-logs$)'} ){return $false}
  if($relative -match '(?i)(private|history|pack-usage|profiles|statistics|player-data|savegame|secrets|credential)'){return $false}
  if($parts.Count -eq 1){return $relative -match '(?i)\.(js|cjs|mjs|html|css|ps1|bat|xaml|py)$' -or $relative -cin @('README.md','LAN-TESTING.md','package.json','package-lock.json')}
  return $relative -match '(?i)\.(js|cjs|mjs|html|css|json|png|jpg|jpeg|webp|svg|ico|wav|mp3|ogg|woff2|txt|md)$'
}
function SafePath([string]$base,[string]$relative){
  $full=[IO.Path]::GetFullPath((Join-Path $base ($relative.Replace('/','\'))))
  $prefix=[IO.Path]::GetFullPath($base).TrimEnd('\')+'\'
  if(-not $full.StartsWith($prefix,[StringComparison]::OrdinalIgnoreCase)){throw "Unsafe path: $relative"}
  return $full
}
function Guard-Destination([string]$base,[string]$relative){
  $cursor=$base
  foreach($part in $relative.Split('/')){
    $cursor=Join-Path $cursor $part
    if(Test-Path -LiteralPath $cursor){
      $item=Get-Item -LiteralPath $cursor -Force
      if($item.Attributes -band [IO.FileAttributes]::ReparsePoint){throw "Refusing linked path: $relative"}
    }
  }
}
function Stage-Zip([string]$zip,[string]$stage){
  $archive=[IO.Compression.ZipFile]::OpenRead($zip)
  $seen=[Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
  $files=[Collections.Generic.List[string]]::new();$total=0L
  try{
    foreach($entry in $archive.Entries){
      $n=$entry.FullName
      if($n.Contains('\') -or $n.StartsWith('/') -or $n -match '(^|/)\.\.?(/|$)' -or $n.Contains(':')){throw 'Unsafe ZIP entry.'}
      if($n.EndsWith('/')){continue}
      $slash=$n.IndexOf('/');if($slash -lt 1){throw 'Unexpected GitHub ZIP structure.'}
      $relative=$n.Substring($slash+1)
      if(-not (Allowed $relative)){continue}
      if(-not $seen.Add($relative)){throw "Duplicate archive path: $relative"}
      $total+=$entry.Length
      if($entry.Length -gt 64MB -or $total -gt 256MB -or $files.Count -gt 5000){throw 'Update exceeds extraction limits.'}
      $dest=SafePath $stage $relative
      [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($dest))
      [IO.Compression.ZipFileExtensions]::ExtractToFile($entry,$dest,$false)
      $files.Add($relative)
    }
  }finally{$archive.Dispose()}
  return $files.ToArray()
}
function Apply-Files([string]$root,[string]$stage,[string]$backup,[string[]]$files){
  $records=[Collections.Generic.List[object]]::new()
  foreach($relative in $files){
    Guard-Destination $root $relative
    $dest=SafePath $root $relative
    $exists=Test-Path -LiteralPath $dest -PathType Leaf
    if((Test-Path -LiteralPath $dest) -and -not $exists){throw "Destination is not a file: $relative"}
    if($exists){$copy=SafePath $backup $relative;[void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($copy));Copy-Item -LiteralPath $dest -Destination $copy}
    $records.Add([pscustomobject]@{path=$relative;existed=$exists})
  }
  ConvertTo-Json -InputObject @($records.ToArray()) -Depth 3 | Set-Content -LiteralPath (Join-Path $backup 'rollback.json') -Encoding UTF8
  try{
    foreach($record in $records){$dest=SafePath $root $record.path;[void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($dest));Copy-Item -LiteralPath (SafePath $stage $record.path) -Destination $dest -Force}
  }catch{
    Restore-Files $root $backup
    throw
  }
}
function Restore-Files([string]$root,[string]$backup){
  $records=ConvertFrom-Json -InputObject (Get-Content -LiteralPath (Join-Path $backup 'rollback.json') -Raw)
  foreach($record in $records){
    $dest=SafePath $root $record.path
    if($record.existed){Copy-Item -LiteralPath (SafePath $backup $record.path) -Destination $dest -Force}
    elseif(Test-Path -LiteralPath $dest -PathType Leaf){Remove-Item -LiteralPath $dest -Force}
  }
}
if($SelfTest){
  $tmp=Join-Path ([IO.Path]::GetTempPath()) ('PAV-update-test-'+[Guid]::NewGuid().ToString('N'))
  try{
    $r=Join-Path $tmp 'root';$s=Join-Path $tmp 'stage';$b=Join-Path $tmp 'backup'
    foreach($p in @($r,$s,$b)){[void][IO.Directory]::CreateDirectory($p)}
    foreach($p in @('voice/samples/a.wav','data/games/sheep/pack.json','assets/branding/APP.png','private-voices/a.wav','Logo/APP.ico','survey-private-packs.json','lan-history.json','../server.js','Voice Samples/a.wav')){if(Allowed $p){throw "Protected path accepted: $p"}}
    foreach($p in @('pages/admin/voice-studio.html','server.js','dialogue/fortunes.js','assets/game/board.png','Update Play Box.ps1')){if(-not (Allowed $p)){throw "Source path rejected: $p"}}
    Set-Content -LiteralPath (Join-Path $r 'server.js') -Value 'old'
    Set-Content -LiteralPath (Join-Path $s 'server.js') -Value 'new'
    Set-Content -LiteralPath (Join-Path $s 'new.js') -Value 'added'
    Apply-Files $r $s $b @('server.js','new.js')
    if((Get-Content (Join-Path $r 'server.js')) -ne 'new'){throw 'Copy test failed'}
    Restore-Files $r $b
    if((Get-Content (Join-Path $r 'server.js')) -ne 'old' -or (Test-Path (Join-Path $r 'new.js'))){throw 'Rollback test failed'}
    $zipSource=Join-Path $tmp 'zip-source';$zipRoot=Join-Path $zipSource 'Park-Ave-Play-Box-test';$extract=Join-Path $tmp 'extract'
    [void][IO.Directory]::CreateDirectory((Join-Path $zipRoot 'private-voices'));[void][IO.Directory]::CreateDirectory($extract)
    Set-Content -LiteralPath (Join-Path $zipRoot 'server.js') -Value 'valid'
    Set-Content -LiteralPath (Join-Path $zipRoot 'private-voices/secret.wav') -Value 'protected'
    $zip=Join-Path $tmp 'fixture.zip'
    # Windows .NET Framework can emit backslash separators with CreateFromDirectory.
    # Model GitHub's actual forward-slash ZIP format without relaxing extraction guards.
    $fixture=[IO.Compression.ZipFile]::Open($zip,[IO.Compression.ZipArchiveMode]::Create)
    try{
      [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($fixture,(Join-Path $zipRoot 'server.js'),'Park-Ave-Play-Box-test/server.js')
      [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($fixture,(Join-Path $zipRoot 'private-voices/secret.wav'),'Park-Ave-Play-Box-test/private-voices/secret.wav')
    }finally{$fixture.Dispose()}
    $staged=@(Stage-Zip $zip $extract)
    if($staged.Count -ne 1 -or $staged[0] -ne 'server.js' -or (Test-Path (Join-Path $extract 'private-voices'))){throw 'ZIP staging protection failed'}
    Write-Output 'Updater ZIP staging, protected paths and rollback test passed.'
  }finally{Remove-Item -LiteralPath $tmp -Recurse -Force -ErrorAction SilentlyContinue}
  return
}
if($Sha -notmatch '^[a-f0-9]{40}$' -or -not (Test-Path -LiteralPath (Join-Path $Root 'launcher.xaml'))){throw 'Invalid update request.'}
$Root=[IO.Path]::GetFullPath($Root)
Guard-Destination $Root '.playbox-installed.json'
Add-Type -AssemblyName System.Windows.Forms,System.Drawing
$form=New-Object Windows.Forms.Form
$form.Text='Park Ave Play Box | Updating';$form.Size=[Drawing.Size]::new(440,140);$form.StartPosition='CenterScreen';$form.ControlBox=$false
$label=New-Object Windows.Forms.Label;$label.Dock='Fill';$label.TextAlign='MiddleCenter';$label.Font=[Drawing.Font]::new('Segoe UI',11);$form.Controls.Add($label);$form.Show()
function Progress-Text($message){$label.Text=$message;[Windows.Forms.Application]::DoEvents()}
$work=Join-Path ([IO.Path]::GetTempPath()) ('PAV-stage-'+[Guid]::NewGuid().ToString('N'))
$backup=$null;$applied=$false;$marker=Join-Path $Root '.playbox-installed.json'
try{
  Progress-Text 'Waiting for launcher and server to close...'
  $parent=Get-Process -Id $ParentPid -ErrorAction SilentlyContinue
  if($parent -and -not $parent.WaitForExit(15000)){throw 'Launcher did not close.'}
  $probe=[Net.Sockets.TcpListener]::new([Net.IPAddress]::Any,$Port)
  try{$probe.ExclusiveAddressUse=$true;$probe.Start()}finally{$probe.Stop()}
  [void][IO.Directory]::CreateDirectory($work)
  $stage=Join-Path $work 'stage';[void][IO.Directory]::CreateDirectory($stage)
  Progress-Text 'Downloading the verified LAN build...'
  $zip=Join-Path $work 'update.zip'
  [Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
  Invoke-WebRequest -UseBasicParsing -Uri "https://codeload.github.com/philiphughes86-del/Park-Ave-Play-Box/zip/$Sha" -OutFile $zip -TimeoutSec 90
  if((Get-Item -LiteralPath $zip).Length -gt 256MB){throw 'Update download too large.'}
  Progress-Text 'Checking the downloaded application...'
  $files=@(Stage-Zip $zip $stage)
  foreach($required in @('server.js','index.html','lan-client.js','launcher.xaml','Play Box Launcher.ps1','Update Play Box.ps1','launcher-server.js','launcher.test.js')){if($required -notin $files){throw "Update missing $required"}}
  $node=(Get-Command node.exe -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
  Push-Location $stage
  try{
    foreach($p in $files | Where-Object {$_ -match '\.(js|cjs|mjs)$'}){& $node --check $p;if($LASTEXITCODE -ne 0){throw "Syntax check failed: $p"}}
    & $node --test launcher.test.js
    if($LASTEXITCODE -ne 0){throw 'Staged server startup test failed.'}
    foreach($p in $files | Where-Object {$_ -match '\.ps1$'}){$tokens=$null;$errors=$null;[void][Management.Automation.Language.Parser]::ParseFile((Join-Path $stage $p),[ref]$tokens,[ref]$errors);if($errors.Count){throw "PowerShell syntax check failed: $p"}}
    [xml]$null=Get-Content -LiteralPath (Join-Path $stage 'launcher.xaml') -Raw
  }finally{Pop-Location}
  Progress-Text 'Backing up and installing application files...'
  $backupRoot=Join-Path $Root '.playbox-updates'
  Guard-Destination $Root '.playbox-updates'
  $backup=Join-Path $backupRoot ((Get-Date -Format 'yyyyMMdd-HHmmss')+'-'+$Sha.Substring(0,8)+'-'+[Guid]::NewGuid().ToString('N').Substring(0,6))
  [void][IO.Directory]::CreateDirectory($backup)
  if(Test-Path -LiteralPath $marker){Copy-Item -LiteralPath $marker -Destination (Join-Path $backup 'previous-version.json')}
  # Capture the prior local component hashes before replacing source files.
  $inventory=Join-Path $Root 'launcher-inventory.js';if(Test-Path -LiteralPath $inventory){& $node $inventory $Root | Out-Null}
  Apply-Files $Root $stage $backup $files
  $applied=$true
  @{sha=$Sha;installed=(Get-Date).ToString('o')} | ConvertTo-Json | Set-Content -LiteralPath $marker -Encoding UTF8
  Progress-Text 'Update installed. Reopening Play Box...'
  Start-Process -FilePath (Join-Path $PSHOME 'powershell.exe') -ArgumentList ('-NoProfile -STA -WindowStyle Hidden -ExecutionPolicy Bypass -File "'+(Join-Path $Root 'Play Box Launcher.ps1')+'"') -WindowStyle Hidden
}catch{
  $message=$_.Exception.Message
  if($applied -and $backup){
    try{Restore-Files $Root $backup;$old=Join-Path $backup 'previous-version.json';if(Test-Path -LiteralPath $old){Copy-Item -LiteralPath $old -Destination $marker -Force}else{Remove-Item -LiteralPath $marker -Force -ErrorAction SilentlyContinue}}catch{$message+="; rollback failed: $($_.Exception.Message). Backup: $backup"}
  }
  # Resume the old application automatically after a clean rollback/download failure.
  if($message -notmatch 'rollback failed'){
    try{Start-Process -FilePath (Join-Path $PSHOME 'powershell.exe') -ArgumentList ('-NoProfile -STA -WindowStyle Hidden -ExecutionPolicy Bypass -File "'+(Join-Path $Root 'Play Box Launcher.ps1')+'"') -WindowStyle Hidden}catch{$message+="; could not reopen launcher: $($_.Exception.Message)"}
  }
  [void][Windows.Forms.MessageBox]::Show("Update not completed: $message.",'Play Box update')
}finally{
  $form.Close();$form.Dispose()
  Remove-Item -LiteralPath $work -Recurse -Force -ErrorAction SilentlyContinue
}
