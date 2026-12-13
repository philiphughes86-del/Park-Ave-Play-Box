param([switch]$NoAutoStart,[switch]$SelfTest)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName PresentationFramework,PresentationCore,WindowsBase
$script:appRoot=$PSScriptRoot
$script:serverPort=8080
if($env:PORT -match '^\d+$' -and [long]$env:PORT -ge 1 -and [long]$env:PORT -le 65535){$script:serverPort=[int]$env:PORT}
if($SelfTest){
  $listener=[Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback,0)
  $listener.Start();$script:serverPort=$listener.LocalEndpoint.Port;$listener.Stop()
}
$script:baseUrl="http://127.0.0.1:$script:serverPort"
$sha=[Security.Cryptography.SHA256]::Create()
$mutexKey=[BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($script:appRoot.ToLowerInvariant()))).Replace('-','').Substring(0,24)
$sha.Dispose()
$mutex=[Threading.Mutex]::new($false,"Local\ParkAvePlayBox-$mutexKey")
$ownsMutex=$false
try{$ownsMutex=$mutex.WaitOne(0)}catch [Threading.AbandonedMutexException]{$ownsMutex=$true}
if(-not $ownsMutex){[void][Windows.MessageBox]::Show('Play Box Launcher is already open.','Park Ave Play Box');$mutex.Dispose();return}
$script:serverProcess=$null
$script:ownerToken=$null
$script:serverState=$null
$script:starting=$false
$script:stopping=$false
$script:startedAt=[DateTime]::MinValue
$script:busy=$false
$script:restartPending=$false
$script:closing=$false
$script:updateSha=$null
$script:checkedDevelopment=$false
$script:updateTestClicks=0
$script:updateProbe=$null
$script:probeHandle=$null
$script:nextProbe=[DateTime]::MinValue
$script:lastProbe=[DateTime]::MinValue
$script:updateCheckState='unknown'
$script:manualUpdateRequested=$false
$script:updateCheckDetail=''
$script:updateTitle=''
$script:updateNotes=''
$script:verificationReport=''
$script:verificationUrl=''
$script:verificationSummary=''
$script:checkNowTestClicks=0
$script:updateTimer=$null
$script:inventoryAt=[DateTime]::MinValue
$script:inventoryKey=''
$script:inventoryData=$null
$script:inventoryTab='games'
$script:inventoryLiveKey=''
$script:availableSha=$null
$script:githubQuota=@{auth='Not checked';remaining='';limit='';reset=''}
$script:autoArmed=$false
$script:automaticInstall=$false
$script:autoRetryAt=[DateTime]::MinValue
$script:remoteRequestId=''
$script:remoteInstallId=''
$script:remoteAllowed=$false
$script:operatingMode='Games Night'
$script:logDirectory=Join-Path $script:appRoot 'launcher-logs'
$script:stdoutPath=Join-Path $script:logDirectory 'server.log'
$script:stderrPath=Join-Path $script:logDirectory 'server-error.log'
$script:joinUrls=@()
$script:joinIndex=0
$script:renderedQR=''
$script:lastStatusError=''
$script:window=$null
$script:pollTimer=$null
try{
  $reader=[Xml.XmlReader]::Create((Join-Path $script:appRoot 'launcher.xaml'))
  try{$script:window=[Windows.Markup.XamlReader]::Load($reader)}finally{$reader.Dispose()}
  $script:windowPreferences=Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) ('ParkAvePlayBox\launcher-'+$mutexKey+'.json')
  if(-not $SelfTest){try{if(Test-Path -LiteralPath $script:windowPreferences){$size=Get-Content -Raw -LiteralPath $script:windowPreferences | ConvertFrom-Json;$area=[Windows.SystemParameters]::WorkArea;if($size.Width -ge $script:window.MinWidth -and $size.Height -ge $script:window.MinHeight){$script:window.Width=[Math]::Min([double]$size.Width,[Math]::Max($script:window.MinWidth,$area.Width));$script:window.Height=[Math]::Min([double]$size.Height,[Math]::Max($script:window.MinHeight,$area.Height))};if($size.Maximized){$script:window.WindowState='Maximized'}}}catch{}}
  $script:ui=@{}
  foreach($name in @('ModePill','ServerValue','ServerDetail','DeviceValue','DeviceDetail','DevicesButton','AddressValue','CopyAddress','NextAddress','AddressCount','JoinQR','QrLabel','StartButton','RestartButton','StopButton','EndAllButton','ActivityDetail','LobbyButton','StudioButton','SamplesButton','DataButton','NightRadio','DevRadio','ModeDetail','LogsButton','UpdateButton','Notice','BuildDetail','InventoryList','InventoryRefresh','InventoryHint','GamesTab','SystemsTab','ServerTab','InventorySummary','UpdateDot','UpdateStatus','UpdateLast','UpdateNext','UpdateProgress','CheckNowButton','VerificationSummary','VerificationButton','GitHubAuth','GitHubQuota','AutoInstall','RemoteUpdates')){
    $control=$script:window.FindName($name);if(-not $control){throw "Launcher control missing: $name"};$script:ui[$name]=$control
  }
  if(-not $SelfTest){try{if(Test-Path -LiteralPath $script:windowPreferences){$prefs=Get-Content -Raw -LiteralPath $script:windowPreferences|ConvertFrom-Json;$script:remoteAllowed=($prefs.RemoteUpdates -eq $true);$script:ui.RemoteUpdates.IsChecked=$script:remoteAllowed}}catch{}}
  function Read-BrandImage([string]$filename){
    $p=Join-Path $script:appRoot ('Logo\'+$filename)
    if(-not (Test-Path -LiteralPath $p -PathType Leaf)){return $null}
    try{$stream=[IO.File]::OpenRead($p);try{$frame=[Windows.Media.Imaging.BitmapFrame]::Create($stream,[Windows.Media.Imaging.BitmapCreateOptions]::PreservePixelFormat,[Windows.Media.Imaging.BitmapCacheOption]::OnLoad);$frame.Freeze();return $frame}finally{$stream.Dispose()}}catch{return $null}
  }
  $logo=Read-BrandImage 'PAPB.png'
  if(-not $logo){$logo=Read-BrandImage 'APP.png'}
  if($logo){$script:window.FindName('BrandLogo').Source=$logo;$script:window.FindName('BrandLogo').Visibility='Visible';$script:window.FindName('BrandFallback').Visibility='Collapsed'}
  $appIcon=Read-BrandImage 'APP.ico'
  if(-not $appIcon){$appIcon=Read-BrandImage 'APP.png'}
  if($appIcon){$script:window.Icon=$appIcon}
  function Show-Notice([string]$message){$script:ui.Notice.Text=$message}
  function Install-BrandedShortcut{
    $shortcutPath=Join-Path $script:appRoot 'Park Ave Play Box.lnk'
    $shell=New-Object -ComObject WScript.Shell
    try{
      $link=$shell.CreateShortcut($shortcutPath)
      try{
        $link.TargetPath=Join-Path $PSHOME 'powershell.exe'
        $link.Arguments='-NoProfile -STA -WindowStyle Hidden -ExecutionPolicy Bypass -File "'+(Join-Path $script:appRoot 'Play Box Launcher.ps1')+'"'
        $link.WorkingDirectory=$script:appRoot
        $link.Description='Park Ave Play Box - local server control centre'
        $iconPath=Join-Path $script:appRoot 'Logo\APP.ico'
        if(Test-Path -LiteralPath $iconPath -PathType Leaf){$link.IconLocation="$iconPath,0"}
        $link.Save()
      }finally{[void][Runtime.InteropServices.Marshal]::ReleaseComObject($link)}
    }finally{[void][Runtime.InteropServices.Marshal]::ReleaseComObject($shell)}
  }
  try{Install-BrandedShortcut}catch{Show-Notice "Shortcut could not be created: $($_.Exception.Message)"}
  function Test-ServerPortFree{
    $probe=[Net.Sockets.TcpListener]::new([Net.IPAddress]::Any,$script:serverPort)
    try{$probe.ExclusiveAddressUse=$true;$probe.Start();return $true}catch [Net.Sockets.SocketException]{return $false}finally{$probe.Stop()}
  }
  function Brush([string]$colour){return [Windows.Media.BrushConverter]::new().ConvertFromString($colour)}
  function Read-Status{
    try{$s=Invoke-RestMethod -Uri "$script:baseUrl/admin/server/status" -TimeoutSec 3;if($s.app -eq 'Park Ave Play Box' -and $s.instance){$script:lastStatusError='';return $s};$script:lastStatusError='Unexpected response on configured port.'}catch{$script:lastStatusError=$_.Exception.Message}
    return $null
  }
  function Is-OwnServer{
    if(-not $script:serverState -or -not $script:serverProcess -or -not $script:ownerToken){return $false}
    try{return (-not $script:serverProcess.HasExited -and [int]$script:serverState.pid -eq $script:serverProcess.Id -and $script:serverState.managed)}catch{return $false}
  }
  function Set-UpdateIndicator([string]$revision){
    $script:availableSha=$revision
    $script:ui.UpdateButton.Content=if($revision){'Update ready'}else{'Updates'}
    $script:ui.UpdateButton.Background=Brush $(if($revision){'#21764D'}else{'#26364F'})
    $script:ui.UpdateButton.BorderBrush=Brush $(if($revision){'#57C88C'}else{'#3C506E'})
    $script:ui.UpdateButton.ToolTip=if($revision){@("Update Ready $([char]0x2014) $($script:updateTitle)","$($script:updateNotes)","Build revision: $revision","Verified; click to install when safe.") -join "`r`n"}else{'Check and install verified LAN updates'}
  }
  $script:githubCooldownUntil=[DateTime]::MinValue
  function Get-UpdateInterval{
    if($script:operatingMode -eq 'Development'){return 180}
    return 300
  }
  $script:queryUpdate={
    param($root)
    $ErrorActionPreference='Stop'
    $quota=@{auth='Not checked';remaining='';limit='';reset=''}
    $headers=@{}
    function Read-Quota($response){try{foreach($pair in @(@('remaining','X-RateLimit-Remaining'),@('limit','X-RateLimit-Limit'),@('reset','X-RateLimit-Reset'))){$val=[string]$response.Headers[$pair[1]];if($val -match '^\d+
      [Net.ServicePointManager]::SecurityProtocol=[Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
      $headers=@{'User-Agent'='Park-Ave-Play-Box-Launcher';Accept='application/vnd.github+json'}
      # Optional read-only token encrypted for the current Windows user with DPAPI.
      $tokenFile=Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'ParkAvePlayBox\github-token.dpapi'
      if(Test-Path -LiteralPath $tokenFile){
        $quota.auth='Token not yet verified'
        try{$secret=(Get-Content -LiteralPath $tokenFile -Raw).Trim()|ConvertTo-SecureString;$credential=[System.Management.Automation.PSCredential]::new('github',$secret);$headers.Authorization='Bearer '+$credential.GetNetworkCredential().Password;$secret.Dispose();$credential=$null}
        catch{$quota.auth='Token unreadable';return (With-Quota @{status='error';sha='';detail='Cannot read the locally encrypted GitHub token. Recreate it for this Windows user.'})}
      }
      $api='https://api.github.com/repos/philiphughes86-del/Park-Ave-Play-Box'
      $branch=Get-GitHubJson "$api/branches/multiplayer-lan"
      $sha=[string]$branch.commit.sha
      if($sha -notmatch '^[a-f0-9]{40}$'){throw 'Invalid LAN revision'}
      $installed='';$marker=Join-Path $root '.playbox-installed.json'
      if(Test-Path -LiteralPath $marker){try{$installed=(Get-Content -LiteralPath $marker -Raw|ConvertFrom-Json).sha}catch{}}
      if($installed -eq $sha){return (With-Quota @{status='current';sha=$sha})}
      $runs=Get-GitHubJson "$api/actions/workflows/lan-tests.yml/runs?branch=multiplayer-lan&head_sha=$sha&event=push&per_page=10"
      $matching=@($runs.workflow_runs|Where-Object {$_.head_sha -eq $sha})
      $passed=@($matching|Where-Object {$_.status -eq 'completed' -and $_.conclusion -eq 'success'})
      $active=@($matching|Where-Object {$_.status -ne 'completed'})
      $status=if($passed.Count){'available'}elseif($active.Count -or -not $matching.Count){'pending'}else{'failed'}
      $run=if($passed.Count){$passed[0]}elseif($active.Count){$active[0]}elseif($matching.Count){$matching[0]}else{$null}
      $message=[string]$branch.commit.commit.message
      $parts=$message -split '\r?\n',2
      $title=if($parts[0].Trim()){$parts[0].Trim()}else{'LAN update'}
      $notes=if($parts.Count -gt 1){$parts[1].Trim()}else{'No additional release notes supplied for this revision.'}
      $result=@{status=$status;sha=$sha;title=$title;notes=$notes;summary='Waiting for GitHub verification run';report="Revision: $sha`r`nNo workflow run reported yet."}
      if(-not $run){return (With-Quota $result)}
      $result.url="https://github.com/philiphughes86-del/Park-Ave-Play-Box/actions/runs/$($run.id)"
      $result.summary="Verification: $($run.status) / $($run.conclusion)"
      $lines=@("Revision: $sha","Workflow run: $($run.id) (attempt $($run.run_attempt))","Status: $($run.status) / $($run.conclusion)","Run: $($result.url)")
      try{
        $start=[DateTimeOffset]::Parse([string]$run.run_started_at)
        $end=if($run.status -eq 'completed'){[DateTimeOffset]::Parse([string]$run.updated_at)}else{[DateTimeOffset]::UtcNow}
        $lines+="Elapsed at last check: $([Math]::Max(0,[int](($end-$start).TotalSeconds))) seconds"
      }catch{}
      # A successful workflow is already authoritative. Save diagnostic calls for pending/failed builds.
      if($status -eq 'available'){$result.report=$lines -join "`r`n";return (With-Quota $result)}
      # Diagnostic API failures must not change the verified-install gate.
      try{
        $jobData=Get-GitHubJson "$api/actions/runs/$($run.id)/jobs?per_page=100&filter=latest"
        $jobs=@($jobData.jobs|Where-Object {$_})
        $steps=@($jobs|ForEach-Object {$_.steps}|Where-Object {$_ -and $_.name -notmatch '^Post Run |^Set up job$|^Complete job$'})
        $done=@($steps|Where-Object {$_.status -eq 'completed'}).Count
        $failed=@($steps|Where-Object {$_.conclusion -in @('failure','timed_out','action_required','cancelled')})
        $running=@($steps|Where-Object {$_.status -eq 'in_progress'})
        $failedJobs=@($jobs|Where-Object {$_.conclusion -in @('failure','timed_out','action_required','cancelled')})
        if($failed.Count){$result.summary="Failed: $($failed[0].name)"}
        elseif($failedJobs.Count){$result.summary="Failed: $($failedJobs[0].name) ($($failedJobs[0].conclusion))"}
        elseif($running.Count){$result.summary="$done/$($steps.Count) reported steps complete - $($running[0].name)"}
        elseif($steps.Count){$result.summary="$done/$($steps.Count) reported steps complete"}
        $lines+=@('',$result.summary)
        foreach($job in $jobs){
          $lines+=@('',"JOB: $($job.name) [$($job.status) / $($job.conclusion)]","Job log: $($result.url)/job/$($job.id)")
          foreach($step in @($job.steps|Where-Object {$_})){
            $state=if($step.conclusion){$step.conclusion}else{$step.status}
            $lines+="  [$state] $($step.name)"
          }
          if($job.conclusion -eq 'failure' -and $job.check_run_url -match '^https://api\.github\.com/repos/philiphughes86-del/Park-Ave-Play-Box/check-runs/\d+$'){
            try{
              $annotations=Get-GitHubJson "$($job.check_run_url)/annotations?per_page=10"
              foreach($annotation in @($annotations|Where-Object {$_.annotation_level -eq 'failure'})){
                $lines+="  Error: $($annotation.message)"
                if($annotation.path){$lines+="  Location: $($annotation.path):$($annotation.start_line)"}
              }
            }catch{$lines+='  Detailed annotations unavailable; open the job log above.'}
          }
        }
        if($status -eq 'failed'){$lines+=@('','Open the GitHub job log for complete test output and assertion details.')}
      }catch{$lines+=@('',"Step details unavailable: $($_.Exception.Message)",'Open the GitHub run for details.')}
      $result.report=$lines -join "`r`n"
      return (With-Quota $result)
    }catch{
      $response=$_.Exception.Response
      $code=0
      if($response){Read-Quota $response;try{$code=[int]$response.StatusCode}catch{}}
      if($code -eq 401){$quota.auth='Authentication rejected';return (With-Quota @{status='error';sha='';detail='GitHub authentication rejected. Replace or remove the locally encrypted token.'})}
      if($code -in @(403,429)){
        $until=[DateTime]::UtcNow.AddMinutes(5)
        try{
          $remaining=[string]$response.Headers['X-RateLimit-Remaining']
          $reset=[long]0
          if($remaining -eq '0' -and [long]::TryParse([string]$response.Headers['X-RateLimit-Reset'],[ref]$reset)){
            $until=[DateTimeOffset]::FromUnixTimeSeconds($reset).UtcDateTime.AddSeconds(5)
          }
          $retry=[int]0
          if([int]::TryParse([string]$response.Headers['Retry-After'],[ref]$retry)){
            $retryAt=[DateTime]::UtcNow.AddSeconds([Math]::Max(60,$retry)+5)
            if($retryAt -gt $until){$until=$retryAt}
          }
        }catch{}
        if($until -lt [DateTime]::UtcNow.AddSeconds(60)){$until=[DateTime]::UtcNow.AddSeconds(60)}
        return (With-Quota @{status='limited';sha='';detail="GitHub HTTP $code. Automatic retry after $($until.ToLocalTime().ToString('HH:mm:ss')).";retryUtc=$until})
      }
      return (With-Quota @{status='error';sha='';detail=$_.Exception.Message})
    }
  }
  function Render-UpdateCheck{
    $now=[DateTime]::UtcNow
    $colour='#9DAEC9';$label='Not checked yet'
    switch($script:updateCheckState){
      'checking' {$label='Checking GitHub...'}
      'current' {$label='Up to date';$colour='#81E1B0'}
      'available' {$label=if($script:updateTitle){"Update Ready $([char]0x2014) $($script:updateTitle)"}else{'Update available'};$colour='#81E1B0'}
      'pending' {$label='Awaiting verification';$colour='#F4C779'}
      'failed' {$label='Build failed verification';$colour='#FF9292'}
      'limited' {$label='GitHub cooldown';$colour='#F4C779'}
      'error' {$label='Could not check GitHub';$colour='#F4C779'}
    }
    $q=$script:githubQuota
    $script:ui.GitHubAuth.Text='GitHub: '+$q.auth
    $script:ui.GitHubAuth.Foreground=Brush $(if($q.auth -eq 'Authenticated'){'#81E1B0'}elseif($q.auth -eq 'Not checked'){'#9DAEC9'}else{'#F4C779'})
    $reset='';try{if($q.reset){$reset=' | resets '+[DateTimeOffset]::FromUnixTimeSeconds([long]$q.reset).ToLocalTime().ToString('HH:mm')}}catch{}
    $script:ui.GitHubQuota.Text=if($q.limit){"API: $($q.remaining) / $($q.limit)$reset"}else{'API allowance: --'}
    $script:ui.VerificationSummary.Text=if($script:verificationSummary){$script:verificationSummary}else{'No verification report yet'}
    $script:ui.VerificationSummary.ToolTip=$script:verificationReport
    $script:ui.VerificationButton.IsEnabled=[bool]$script:verificationReport
    $script:ui.UpdateStatus.Text=$label
    $script:ui.UpdateStatus.Foreground=Brush $colour
    $script:ui.UpdateDot.Fill=Brush $colour
    $script:ui.UpdateStatus.ToolTip=if($script:updateCheckState -eq 'available'){$script:ui.UpdateButton.ToolTip}elseif($script:updateCheckDetail){$script:updateCheckDetail}else{$label}
    $script:ui.UpdateLast.Text=if($script:lastProbe -eq [DateTime]::MinValue){'Last checked: --'}else{'Last checked: '+$script:lastProbe.ToLocalTime().ToString('HH:mm:ss')}
    $interval=Get-UpdateInterval
    $paused=$script:busy -or $script:stopping -or $script:updateSha -or $script:closing
    if($script:updateCheckState -eq 'checking'){$script:ui.UpdateNext.Text='Next check: after result';$script:ui.UpdateProgress.Value=0}
    elseif(-not $script:autoArmed -and -not $script:remoteRequestId -and $script:updateCheckState -ne 'limited' -and $now -ge $script:githubCooldownUntil -and ($script:updateCheckState -ne 'pending' -or -not $script:verificationReport)){$script:ui.UpdateNext.Text='Automatic checks off';$script:ui.UpdateProgress.Value=0}
    elseif($paused){$script:ui.UpdateNext.Text='Manual checks temporarily paused';$script:ui.UpdateProgress.Value=0}
    else{
      $left=0
      if($script:nextProbe -gt $now){$left=[int][Math]::Ceiling(($script:nextProbe-$now).TotalSeconds)}
      $script:ui.UpdateNext.Text=if($left -eq 0){'Next check: due now'}else{('Next check in: {0:00}m {1:00}s' -f [int][Math]::Floor($left/60),($left%60))}
      $script:ui.UpdateProgress.Value=[Math]::Max(0,[Math]::Min(100,[double](100*(1-$left/$interval))))
    }
    $script:ui.CheckNowButton.IsEnabled=(-not $paused -and -not $script:updateProbe -and $script:updateCheckState -ne 'checking' -and $now -ge $script:githubCooldownUntil)
  }
  function Complete-UpdateCheck($result){
    $status=[string]$result.status;$sha=[string]$result.sha
    if($status -notin @('current','available','pending','failed','limited','error')){$status='error'}
    if($status -eq 'available' -and $sha -notmatch '^[a-f0-9]{40}$'){$status='error'}
    $script:updateCheckState=$status
    if($result.quota){$script:githubQuota=$result.quota}
    $script:updateTitle=[string]$result.title
    $script:updateNotes=[string]$result.notes
    $script:verificationReport=[string]$result.report
    $script:verificationSummary=[string]$result.summary
    $script:verificationUrl=[string]$result.url
    $script:updateCheckDetail=if($result.detail){[string]$result.detail}elseif($sha){"GitHub revision: $sha"}else{''}
    $script:lastProbe=[DateTime]::UtcNow
    $script:nextProbe=$script:lastProbe.AddSeconds((Get-UpdateInterval))
    if($status -eq 'limited'){
      $script:githubCooldownUntil=if($result.retryUtc){[DateTime]$result.retryUtc}else{$script:lastProbe.AddMinutes(5)}
      $script:nextProbe=$script:githubCooldownUntil
    }else{$script:githubCooldownUntil=[DateTime]::MinValue}
    Set-UpdateIndicator $(if($status -eq 'available'){$sha}else{''})
    Render-UpdateCheck
  }
  function Show-VerificationReport{
    if(-not $script:verificationReport){return}
    $dialog=[Windows.Window]::new();$dialog.Title='Play Box - build verification'
    $dialog.Owner=$script:window;$dialog.WindowStartupLocation='CenterOwner';$dialog.Width=770;$dialog.Height=530
    $dialog.MinWidth=460;$dialog.MinHeight=300;$dialog.Background=Brush '#101522';$dialog.Foreground=Brush '#F1F5FC'
    $panel=[Windows.Controls.DockPanel]::new();$panel.Margin=[Windows.Thickness]::new(12)
    $buttons=[Windows.Controls.StackPanel]::new();$buttons.Orientation='Horizontal'
    [Windows.Controls.DockPanel]::SetDock($buttons,'Bottom')
    $snapshot=$script:verificationReport;$url=$script:verificationUrl
    $copy=[Windows.Controls.Button]::new();$copy.Content='Copy error / report';$copy.Padding=[Windows.Thickness]::new(12,6,12,6);$copy.Margin=[Windows.Thickness]::new(0,8,8,0)
    $copy.Add_Click(({try{[Windows.Clipboard]::SetText($snapshot);$copy.Content='Copied'}catch{[void][Windows.MessageBox]::Show($_.Exception.Message,'Copy failed')}}).GetNewClosure())
    $open=[Windows.Controls.Button]::new();$open.Content='Open GitHub logs';$open.Padding=$copy.Padding;$open.Margin=$copy.Margin
    $open.IsEnabled=$url -match '^https://github\.com/philiphughes86-del/Park-Ave-Play-Box/actions/runs/\d+$'
    $open.Add_Click(({try{if($url -match '^https://github\.com/philiphughes86-del/Park-Ave-Play-Box/actions/runs/\d+$'){Start-Process $url}}catch{[void][Windows.MessageBox]::Show($_.Exception.Message,'Cannot open log')}}).GetNewClosure())
    $close=[Windows.Controls.Button]::new();$close.Content='Close';$close.Padding=$copy.Padding;$close.Margin=$copy.Margin;$close.Add_Click(({$dialog.Close()}).GetNewClosure())
    [void]$buttons.Children.Add($copy);[void]$buttons.Children.Add($open);[void]$buttons.Children.Add($close)
    [void]$panel.Children.Add($buttons)
    $report=[Windows.Controls.TextBox]::new();$report.Text=$snapshot;$report.IsReadOnly=$true
    $report.TextWrapping='Wrap';$report.AcceptsReturn=$true;$report.VerticalScrollBarVisibility='Auto'
    $report.Background=Brush '#1A2233';$report.Foreground=Brush '#F1F5FC';$report.Padding=[Windows.Thickness]::new(10)
    [void]$panel.Children.Add($report);$dialog.Content=$panel
    [void]$dialog.ShowDialog()
  }
  function Set-OperatingMode([string]$mode){
    $script:operatingMode=$mode
    $script:nextProbe=if($script:lastProbe -eq [DateTime]::MinValue){[DateTime]::MinValue}else{$script:lastProbe.AddSeconds((Get-UpdateInterval))}
    if($script:githubCooldownUntil -gt $script:nextProbe){$script:nextProbe=$script:githubCooldownUntil}
    Update-Controls;Render-UpdateCheck
    if(-not $SelfTest){Refresh-UpdateIndicator}
  }
  function Request-UpdateCheck{
    if($SelfTest){$script:checkNowTestClicks++;$script:nextProbe=[DateTime]::MinValue;Render-UpdateCheck;return}
    if($script:updateProbe -or $script:busy -or $script:stopping -or $script:updateSha -or [DateTime]::UtcNow -lt $script:githubCooldownUntil){return}
    $script:nextProbe=[DateTime]::MinValue
    $script:manualUpdateRequested=$true
    Refresh-UpdateIndicator
  }
  function Refresh-UpdateIndicator{
    if($SelfTest){return}
    if($script:updateProbe){
      if(-not $script:probeHandle.IsCompleted){Render-UpdateCheck;return}
      $result=$null
      try{$items=@($script:updateProbe.EndInvoke($script:probeHandle));if($items.Count){$result=$items[-1]}}
      catch{$result=@{status='error';detail=$_.Exception.Message}}
      finally{$script:updateProbe.Dispose();$script:updateProbe=$null;$script:probeHandle=$null}
      if(-not $result){$result=@{status='error';detail='No response from update check'}}
      Complete-UpdateCheck $result
    }
    if(Try-AutoInstall){return}
    $watching=$script:autoArmed -or [bool]$script:remoteRequestId -or ($script:updateCheckState -eq 'limited') -or ($script:updateCheckState -eq 'pending' -and [bool]$script:verificationReport)
    if((-not $script:manualUpdateRequested -and -not $watching) -or $script:busy -or $script:stopping -or $script:updateSha -or $script:closing -or [DateTime]::UtcNow -lt $script:nextProbe -or [DateTime]::UtcNow -lt $script:githubCooldownUntil){Render-UpdateCheck;return}
    $script:manualUpdateRequested=$false
    try{
      $script:updateCheckState='checking'
      $script:updateProbe=[PowerShell]::Create()
      [void]$script:updateProbe.AddScript($script:queryUpdate.ToString()).AddArgument($script:appRoot)
      $script:probeHandle=$script:updateProbe.BeginInvoke()
    }catch{if($script:updateProbe){$script:updateProbe.Dispose()};$script:updateProbe=$null;$script:probeHandle=$null;Complete-UpdateCheck @{status='error';detail=$_.Exception.Message}}
    Render-UpdateCheck
  }
  function Render-Inventory{
    $s=$script:serverState;$data=$script:inventoryData
    foreach($pair in @(@('games','GamesTab'),@('systems','SystemsTab'),@('server','ServerTab'))){
      $selected=$script:inventoryTab -eq $pair[0]
      $script:ui[$pair[1]].Background=Brush $(if($selected){'#4779D4'}else{'#26364F'})
    }
    $script:ui.InventoryList.Columns[4].Visibility=if($script:inventoryTab -eq 'games'){'Visible'}else{'Collapsed'}
    if(-not $data){$script:ui.InventorySummary.Text='Awaiting local status';return}
    $rows=@(foreach($c in $data.components){
      $g=$data.games|Where-Object {$_.id -eq $c.id}|Select-Object -First 1
      $group=if($c.id -in @('launcher','server')){'server'}elseif($g -or $c.id -in @('fortunes','stupidity','sheep','avalie','dicebluff')){'games'}else{'systems'}
      if($group -ne $script:inventoryTab){continue}
      $short=if($c.revision){$c.revision.Substring(0,8)}else{'Unknown'}
      $version=if($g){[string]$g.version}elseif($c.version){[string]$c.version}else{'Unknown'}
      if($c.revision){$version="$version / $short"}
      $health='#81E1B0';$status='Installed';$voice='Not applicable';$voiceColour='#9DAEC9'
      if(@($c.missing|Where-Object {$_}).Count){$health='#FF9292';$status='Missing files'}
      elseif($c.id -eq 'server'){
        if($s){$status=if(Is-OwnServer){'Running'}else{'External server'};if(-not (Is-OwnServer)){$health='#F4C779'}}
        else{$health='#FF9292';$status='Stopped'}
      }elseif($c.id -eq 'launcher'){$status='Running'}
      elseif($c.id -eq 'voice'){
        if(-not $s){$health='#F4C779';$status='Not verified'}
        elseif($s.generating){$status='Generating'}
        elseif($s.chatterboxInstalled -or $s.voiceInstalled){$status='Installed'}
        else{$health='#F4C779';$status='Playback only'}
      }elseif($g){if($s){$status='Available'}else{$status='Offline';$health='#F4C779'}}
      elseif($group -eq 'games'){$health='#F4C779';$status='Not registered'}
      if($g){
        $v=$g.voice
        if(-not $v.scriptAvailable){$voice='No script';$voiceColour='#F4C779'}
        elseif($v.published){$voice="Published ($($v.ready)/$($v.total))";$voiceColour='#81E1B0'}
        elseif(-not $v.assigned){$voice='Choose presenter';$voiceColour='#F4C779'}
        elseif($v.total -gt 0 -and $v.ready -eq $v.total){$voice="Ready to publish ($($v.ready)/$($v.total))";$voiceColour='#F4C779'}
        elseif($v.ready -eq 0){$voice="Not generated (0/$($v.total))";$voiceColour='#F4C779'}
        else{$voice="Generating required: $($v.ready)/$($v.total)";$voiceColour='#F4C779'}
        if(-not $s){$voiceColour='#9DAEC9';$voice="Last known: $voice"}
      }
      $date=if($c.updated){[DateTimeOffset]::Parse($c.updated).ToLocalTime().ToString('dd MMM yyyy')}else{'Unknown'}
      [pscustomobject]@{Name=$c.name;Version=$version;Updated=$date;Status=$status;HealthColour=$health;HealthBrush=(Brush $health);Voice=$voice;VoiceColour=$voiceColour;VoiceBrush=(Brush $voiceColour)}
    })
    $script:ui.InventoryList.ItemsSource=$rows
    $good=@($rows|Where-Object {$_.HealthColour -eq '#81E1B0'}).Count
    $warn=@($rows|Where-Object {$_.HealthColour -eq '#F4C779'}).Count
    $bad=@($rows|Where-Object {$_.HealthColour -eq '#FF9292'}).Count
    $script:ui.InventorySummary.Text="$good OK  |  $warn attention  |  $bad issue"
  }
  function Select-InventoryTab([string]$tab){
    $script:inventoryTab=$tab;Render-Inventory
  }
  function Refresh-Inventory([switch]$Force){
    $s=$script:serverState
    $liveKey=if($s){"$($s.pid)/$($s.generating)/$($s.device)/$($s.chatterboxInstalled)/$($s.voiceInstalled)"}else{'offline'}
    if($liveKey -ne $script:inventoryLiveKey){$script:inventoryLiveKey=$liveKey;Render-Inventory}
    if(-not $s){$script:inventoryAt=[DateTime]::MinValue;$script:ui.InventoryHint.Text='Server offline. Last known inventory retained; start server to refresh.';return}
    if($s.matchActive -or $s.generating){$script:ui.InventoryHint.Text='Live game or voice generation active; inventory refresh deferred.';return}
    if(-not $Force -and [DateTime]::UtcNow -lt $script:inventoryAt){return}
    $script:inventoryAt=[DateTime]::UtcNow.AddMinutes(2)
    try{
      $data=Invoke-RestMethod -Uri "$script:baseUrl/admin/server/inventory" -TimeoutSec 6
      $script:inventoryData=$data
      Render-Inventory
      $marker=Join-Path $script:appRoot '.playbox-installed.json';$detail='Installed build: manual / unknown revision'
      if(Test-Path -LiteralPath $marker){try{$m=Get-Content -LiteralPath $marker -Raw|ConvertFrom-Json;if($m.sha -match '^[a-f0-9]{40}$'){$detail="Installed GitHub build: $($m.sha.Substring(0,8))"}}catch{}}
      $script:ui.BuildDetail.Text=$detail
      $script:ui.InventoryHint.Text='Green = available / installed / published. Amber = attention. Red = stopped or missing. Voice counts are local file checks.'
    }catch{$script:ui.InventoryHint.Text="Inventory unavailable: $($_.Exception.Message)"}
  }
  function Update-Controls{
    $s=$script:serverState;$own=Is-OwnServer;$blocked=[bool]($s -and ($s.matchActive -or $s.generating))
    $script:ui.StartButton.IsEnabled=(-not $script:updateSha -and -not $s -and -not $script:starting -and -not $script:busy -and -not $script:restartPending -and -not $script:serverProcess)
    $script:ui.EndAllButton.IsEnabled=(-not $script:busy -and -not $script:updateSha)
    $script:ui.UpdateButton.IsEnabled=(-not $script:busy -and -not $script:starting -and -not $script:stopping -and -not $script:updateSha -and (-not $s -and -not $script:serverProcess -or $own -and -not $s.generating -and (-not $s.matchActive -or $script:operatingMode -eq 'Development')))
    $script:ui.StopButton.IsEnabled=($own -and -not $blocked -and -not $script:busy -and -not $script:stopping)
    $script:ui.RestartButton.IsEnabled=($script:ui.StopButton.IsEnabled -and $script:operatingMode -eq 'Development')
    $script:ui.LobbyButton.IsEnabled=($null -ne $s -and -not $script:stopping)
    $script:ui.DevicesButton.IsEnabled=($null -ne $s -and -not $script:stopping)
    $script:ui.StudioButton.IsEnabled=($null -ne $s -and -not $blocked -and -not $script:stopping)
    $script:ui.CopyAddress.IsEnabled=($script:joinUrls.Count -gt 0)
    $script:ui.NextAddress.IsEnabled=($script:joinUrls.Count -gt 1)
    $script:ui.ModePill.Text=$script:operatingMode.ToUpperInvariant()
    $script:ui.ModeDetail.Text=if($script:operatingMode -eq 'Games Night'){'Restart locked'}else{'Restart when idle'}
  }
  function Render-Join{
    if($script:joinUrls.Count -eq 0){
      $script:ui.AddressValue.Text=if($script:serverState){'No private LAN address found'}else{'Waiting for server...'}
      $script:ui.AddressCount.Text='';$script:ui.JoinQR.Source=$null;$script:ui.QrLabel.Text='QR when online';$script:renderedQR='';return
    }
    $url=[string]$script:joinUrls[$script:joinIndex]
    $script:ui.AddressValue.Text=$url
    $script:ui.AddressCount.Text=('{0} / {1}' -f ($script:joinIndex+1),$script:joinUrls.Count)
    if($url -eq $script:renderedQR){return}
    $script:ui.JoinQR.Source=$null;$script:ui.QrLabel.Text='QR unavailable'
    $entry=@($script:serverState.qr | Where-Object {$_.url -eq $url}) | Select-Object -First 1
    if($entry -and $entry.matrix.Count -eq 25){
      $matrix=$entry.matrix;$path=[Text.StringBuilder]::new()
      for($y=0;$y -lt 25;$y++){for($x=0;$x -lt 25;$x++){if($matrix[$y][$x]){[void]$path.Append("M$($x+4),$($y+4) h1 v1 h-1 z ")}}}
      $drawing=[Windows.Media.DrawingGroup]::new()
      $background=[Windows.Media.GeometryDrawing]::new([Windows.Media.Brushes]::White,$null,[Windows.Media.RectangleGeometry]::new([Windows.Rect]::new(0,0,33,33)))
      $drawing.Children.Add($background)
      $drawing.Children.Add([Windows.Media.GeometryDrawing]::new([Windows.Media.Brushes]::Black,$null,[Windows.Media.Geometry]::Parse($path.ToString())))
      $image=[Windows.Media.DrawingImage]::new($drawing);$image.Freeze();$script:ui.JoinQR.Source=$image
      $script:ui.QrLabel.Text='Scan to join';$script:renderedQR=$url
    }
  }
  function Refresh-Status{
    if($script:busy){return}
    $script:serverState=Read-Status
    if($script:serverProcess -and $script:serverProcess.HasExited){
      $script:serverProcess.WaitForExit();$code=$script:serverProcess.ExitCode;$script:serverProcess.Dispose();$script:serverProcess=$null;$script:ownerToken=$null;$script:starting=$false;$script:stopping=$false
      if($script:updateSha){Begin-Update;return}
      if($script:restartPending){$script:restartPending=$false;Start-Server;return}
      $detail='';if(Test-Path -LiteralPath $script:stderrPath){$detail=(Get-Content -LiteralPath $script:stderrPath -Tail 8 | Where-Object {$_ -match 'Error:|EADDRINUSE|ENOENT|MODULE_NOT_FOUND'} | Select-Object -First 1)}
      Show-Notice $(if($code -eq 0){'Server stopped safely.'}elseif($detail){"Startup error: $detail"}else{"Server exited (code $code). Open logs for details."})
    }
    $s=$script:serverState
    if($s){
      $script:starting=$false
      $own=Is-OwnServer
      $script:ui.ServerValue.Text=if($script:stopping){'Stopping'}else{'Running'}
      $script:ui.ServerValue.Foreground=Brush $(if($script:stopping){'#F4C779'}else{'#81E1B0'})
      $script:ui.ServerDetail.Text=if($own){"Managed by this launcher / port $script:serverPort"}else{'External server / read-only'}
      $script:ui.DeviceValue.Text=[string]([int]$s.players+[int]$s.displays)
      $script:ui.DeviceDetail.Text="$($s.players) players/controllers  /  $($s.displays) displays"
      $script:ui.ActivityDetail.Text=if($s.matchActive){'Match active - shutdown locked'}elseif($s.generating){'Voice generation active - shutdown locked'}else{'Lobby idle - safe to stop'}
      $urls=@($s.lan | Where-Object {$_})
      if(($script:joinUrls -join '|') -ne ($urls -join '|')){$script:joinUrls=$urls;$script:joinIndex=0;$script:renderedQR=''}
      if(-not $own){Show-Notice 'External server detected. Use END ALL to stop it, then Start to take control.'}
    }else{
      $script:joinUrls=@();$script:joinIndex=0
      $script:ui.ServerValue.Text=if($script:stopping){'Stopping'}elseif($script:starting){'Starting'}elseif($script:serverProcess){'No response'}else{'Stopped'}
      $script:ui.ServerValue.Foreground=Brush '#F4C779'
      $script:ui.ServerDetail.Text=if($script:serverProcess -and -not $script:serverProcess.HasExited){'Process running; status request timed out. See Logs.'}else{'No active local status connection'}
      $script:ui.DeviceValue.Text='--';$script:ui.DeviceDetail.Text='Players and displays'
      $script:ui.ActivityDetail.Text='No active status connection'
      if($script:starting -and ([DateTime]::UtcNow-$script:startedAt).TotalSeconds -gt 20){$script:starting=$false;Show-Notice "Startup not responding: $script:lastStatusError. Open logs for details."}
    }
    Render-Join;Update-Controls
    Refresh-Inventory
    Sync-RemoteUpdate
  }
  function Start-Server{
    if($script:busy -or $script:serverProcess -or $script:closing -or $script:updateSha){return}
    if(Read-Status){Refresh-Status;return}
    if(-not (Test-ServerPortFree)){Show-Notice "Port $script:serverPort is still occupied. Wait for shutdown to complete, then press Start. END ALL only stops identified Play Box processes.";return}
    $script:busy=$true
    try{
      $node=Get-Command node.exe -CommandType Application -ErrorAction Stop | Select-Object -First 1
      $version=& $node.Source --version
      if($version -notmatch '^v(\d+)' -or [int]$Matches[1] -lt 22){throw 'Node.js 22 or newer is required.'}
      [void](New-Item -ItemType Directory -Path $script:logDirectory -Force)
      $script:ownerToken=[Guid]::NewGuid().ToString('N')+[Guid]::NewGuid().ToString('N')
      $psi=[Diagnostics.ProcessStartInfo]::new()
      $psi.FileName=$node.Source
      $psi.Arguments='"'+(Join-Path $script:appRoot 'launcher-server.js')+'"'
      $psi.WorkingDirectory=$script:appRoot
      $psi.UseShellExecute=$false
      $psi.CreateNoWindow=$true
      $psi.EnvironmentVariables['PAV_LAUNCHER_TOKEN']=$script:ownerToken
      $psi.EnvironmentVariables['PORT']=[string]$script:serverPort
      $script:serverProcess=[Diagnostics.Process]::Start($psi)
      if(-not $script:serverProcess){throw 'Node process could not be started.'}
      $null=$script:serverProcess.Handle
      $script:starting=$true;$script:startedAt=[DateTime]::UtcNow
      Show-Notice 'Starting Play Box. Existing voices, content and statistics stay in place.'
    }catch{Show-Notice "Startup failed: $($_.Exception.Message)";$script:ownerToken=$null}
    finally{$script:busy=$false;Update-Controls}
  }
  function Stop-Server([bool]$restart=$false){
    if($script:busy -or $script:stopping -or -not (Is-OwnServer)){return $false}
    if($restart -and $script:operatingMode -ne 'Development'){return $false}
    $script:busy=$true
    try{
      $headers=@{Authorization="Bearer $script:ownerToken"};if($script:updateSha){$headers["X-PAV-Update"]="1";if($script:automaticInstall){$headers["X-PAV-Idle-Update"]="1";if($script:remoteInstallId){$headers["X-PAV-Remote-Request"]=$script:remoteInstallId}}}
      $s=Invoke-RestMethod -Uri "$script:baseUrl/admin/server/stop" -Method Post -Headers $headers -TimeoutSec 3
      if(-not $s.stopping){throw 'Server did not confirm safe shutdown.'}
      $script:stopping=$true;$script:restartPending=$restart
      Show-Notice $(if($restart){'Restart requested. Connected clients will need to rejoin.'}else{'Safe shutdown requested.'})
      return $true
    }catch{Show-Notice "Stop refused: $($_.Exception.Message). Finish the match or generation first.";return $false}
    finally{$script:busy=$false;Update-Controls}
  }
  # Identify only this installation's absolute Node entry points, the managed child,
  # and a verified Play Box status PID listening on our configured port.
  function Find-PlayBoxServers{
    $nodes=@(Get-CimInstance Win32_Process -Filter "Name='node.exe'" -ErrorAction Stop)
    $entries=@('server.js','launcher-server.js') | ForEach-Object {[regex]::Escape((Join-Path $script:appRoot $_))}
    $pattern='(?i)(?:^|\s|")(?:(?:'+($entries -join '|')+'))(?:"|\s|$)'
    $reported=Read-Status
    $portOwners=@()
    if($reported){
      try{$portOwners=@(Get-NetTCPConnection -LocalPort $script:serverPort -State Listen -ErrorAction Stop | Select-Object -ExpandProperty OwningProcess)}catch{}
    }
    foreach($n in $nodes){
      $managed=$script:serverProcess -and -not $script:serverProcess.HasExited -and $n.ProcessId -eq $script:serverProcess.Id
      $absolute=$n.CommandLine -match $pattern
      $verified=$reported -and $n.ProcessId -eq [int]$reported.pid -and $portOwners -contains $n.ProcessId -and $n.CommandLine -match '(?i)(?:^|[\\/\s"])(?:launcher-server|server)\.js(?:"|\s|$)'
      if($managed -or $absolute -or $verified){$n}
    }
  }
  function End-AllServers([switch]$Confirmed){
    if($script:busy){return}
    try{$targets=@(Find-PlayBoxServers)}catch{Show-Notice "Cannot inspect server processes: $($_.Exception.Message)";return}
    if(-not $targets.Count){Show-Notice 'No identifiable Play Box servers found. Unrelated processes were left alone.';return}
    if(-not $Confirmed){
      $answer=[Windows.MessageBox]::Show("Force stop $($targets.Count) identified Play Box server(s) and their workers? Active games and unfinished voice generation will be interrupted. Saved audio and statistics are not deleted.",'Emergency shutdown',[Windows.MessageBoxButton]::YesNo,[Windows.MessageBoxImage]::Warning)
      if($answer -ne [Windows.MessageBoxResult]::Yes){return}
    }
    $script:busy=$true;$script:restartPending=$false;$script:closing=$false
    $ended=0;$failed=0
    try{
      foreach($target in $targets){
        # Revalidate PID and creation time immediately before terminating the tree.
        $current=Get-CimInstance Win32_Process -Filter "ProcessId=$($target.ProcessId)" -ErrorAction SilentlyContinue
        if(-not $current){$ended++;continue}
        if($current.CreationDate -ne $target.CreationDate -or $current.CommandLine -ne $target.CommandLine){$failed++;continue}
        $null=& "$env:SystemRoot\System32\taskkill.exe" /PID $target.ProcessId /T /F 2>&1
        if($LASTEXITCODE -eq 0){$ended++}else{$failed++}
      }
      $script:starting=$false;$script:stopping=$false
    }catch{Show-Notice "Emergency shutdown error: $($_.Exception.Message)";return}
    finally{$script:busy=$false}
    Refresh-Status
    if(Test-ServerPortFree){Show-Notice "Emergency shutdown: $ended stopped, $failed failed. Start to open a fresh server."}else{Show-Notice "Emergency shutdown: $ended stopped, $failed failed. Port $script:serverPort is still occupied; wait briefly before Start."}
  }
  function Sync-RemoteUpdate{
    if($SelfTest -or $script:busy -or $script:stopping -or -not (Is-OwnServer)){return}
    $info=$script:serverState.launcherUpdate
    if(-not $info){return}
    $remote=[bool]$script:remoteAllowed
    $label=[string]$script:ui.UpdateStatus.Text
    if($script:availableSha -and ($script:serverState.matchActive -or $script:serverState.generating)){$label='Verified update ready; waiting for idle server'}
    $id=if($remote -and $info.request){[string]$info.request.id}else{''}
    $clear=if($id -and $id -eq $script:remoteRequestId -and $script:updateCheckState -eq 'current' -and -not $script:updateProbe -and -not $script:manualUpdateRequested){$id}else{''}
    if($info.enabled -ne $remote -or $info.status -ne $label -or $clear){
      try{
        $headers=@{Authorization="Bearer $script:ownerToken";'X-PAV-Remote-Updates'=$(if($remote){'1'}else{'0'});'X-PAV-Update-Status'=[Uri]::EscapeDataString($label)}
        if($clear){$headers['X-PAV-Clear-Request']=$clear}
        $info=Invoke-RestMethod -Uri "$script:baseUrl/admin/server/update-control" -Method Post -Headers $headers -TimeoutSec 3
        $id=if($remote -and $info.request){[string]$info.request.id}else{''}
      }catch{return}
    }
    if($id -notmatch '^[a-f0-9]{24}
    if($script:busy -or -not $script:ui.UpdateButton.IsEnabled){return}
    if($SelfTest){$script:updateTestClicks++;Show-Notice 'Update button handler reached.';return}
    if($script:updateProbe){Show-Notice 'An update check is already running. See update status.';return}
    if([DateTime]::UtcNow -lt $script:githubCooldownUntil){Show-Notice $script:updateCheckDetail;return}
    Show-Notice 'Checking GitHub for updates...'
    $script:updateCheckState='checking';Render-UpdateCheck
    $script:busy=$true
    $approved=$false
    try{
      $result=& $script:queryUpdate $script:appRoot
      Complete-UpdateCheck $result
      $sha=[string]$result.sha
      if($result.status -eq 'current'){if(-not $Quiet){Show-Notice "Up to date ($($sha.Substring(0,8))).";[void][Windows.MessageBox]::Show('You are already running the latest LAN build.','Play Box updates')};return}
      if($result.status -ne 'available'){
        $message=switch($result.status){'pending'{'Latest LAN build is awaiting verification.'};'failed'{'Latest LAN build failed verification.'};default{"Could not check GitHub: $($result.detail)"}}
        Show-Notice $message
        if(-not $Quiet){[void][Windows.MessageBox]::Show("$message Your current installation has not been changed.",'Play Box updates')}
        return
      }
      if($Quiet){Show-Notice "Verified update $($sha.Substring(0,8)) available. Select Updates to install.";return}
      $reply=[Windows.MessageBox]::Show("Install verified LAN build $($sha.Substring(0,8))? The launcher will close, back up application files, update and reopen. Connected devices will reconnect automatically. If an active game cannot be safely resumed, everyone will return to the lobby. Your saved voices, logos, game data and AI installations will be kept.",'Play Box update',[Windows.MessageBoxButton]::YesNo)
      if($reply -eq [Windows.MessageBoxResult]::Yes){$script:updateSha=$sha;$approved=$true}
    }catch{if(-not $Quiet){Show-Notice "Update check failed: $($_.Exception.Message)";[void][Windows.MessageBox]::Show("Could not check GitHub: $($_.Exception.Message)",'Play Box updates')}}
    finally{$script:busy=$false;Update-Controls;Render-UpdateCheck}
    if($approved){
      $script:serverState=Read-Status
      if($script:serverState){
        if(-not (Is-OwnServer) -or ($script:serverState.matchActive -and $script:operatingMode -ne 'Development') -or $script:serverState.generating){$script:updateSha=$null;Show-Notice 'Update cancelled: server is external or in use.';Update-Controls;return}
        if(-not (Stop-Server $false)){$script:updateSha=$null;Update-Controls}
      }elseif($script:serverProcess -or -not (Test-ServerPortFree)){$script:updateSha=$null;Show-Notice 'Update cancelled: local server has not stopped.';Update-Controls}
      else{Begin-Update}
    }
  }
  function Begin-Update{
    if(-not $script:updateSha){return}
    try{
      $deadline=[DateTime]::UtcNow.AddSeconds(8);while(-not (Test-ServerPortFree) -and [DateTime]::UtcNow -lt $deadline){Start-Sleep -Milliseconds 200}
      if(-not (Test-ServerPortFree)){throw 'The configured server port is still occupied.'}
      $helper=Join-Path ([IO.Path]::GetTempPath()) ('PAV-update-'+[Guid]::NewGuid().ToString('N')+'.ps1')
      Copy-Item -LiteralPath (Join-Path $script:appRoot 'Update Play Box.ps1') -Destination $helper -ErrorAction Stop
      $arg='-NoProfile -STA -WindowStyle Hidden -ExecutionPolicy Bypass -File "'+$helper+'" -Root "'+$script:appRoot+'" -Sha '+$script:updateSha+' -ParentPid '+$PID+' -Port '+$script:serverPort
      Start-Process -FilePath (Join-Path $PSHOME 'powershell.exe') -ArgumentList $arg -WindowStyle Hidden
      $script:updateSha=$null;$script:window.Close()
    }catch{$script:updateSha=$null;Show-Notice "Cannot start update: $($_.Exception.Message)";Update-Controls}
  }
  function Open-Folder([string]$directory){
    try{[void](New-Item -ItemType Directory -Path $directory -Force);Start-Process explorer.exe -ArgumentList ('"'+$directory+'"')}catch{Show-Notice $_.Exception.Message}
  }
  $script:ui.AutoInstall.Add_Checked({$script:autoArmed=$true;$script:autoRetryAt=[DateTime]::MinValue;Request-UpdateCheck;Render-UpdateCheck})
  $script:ui.AutoInstall.Add_Unchecked({$script:autoArmed=$false;Render-UpdateCheck})
  $script:ui.RemoteUpdates.Add_Checked({$script:remoteAllowed=$true;Sync-RemoteUpdate})
  $script:ui.RemoteUpdates.Add_Unchecked({$script:remoteAllowed=$false;$script:remoteRequestId='';Sync-RemoteUpdate})
  $script:ui.UpdateButton.Add_Click({Check-Update})
  $script:ui.CheckNowButton.Add_Click({Request-UpdateCheck})
  $script:ui.VerificationButton.Add_Click({Show-VerificationReport})
  $script:ui.InventoryRefresh.Add_Click({Refresh-Inventory -Force})
  $script:ui.GamesTab.Add_Click({Select-InventoryTab 'games'})
  $script:ui.SystemsTab.Add_Click({Select-InventoryTab 'systems'})
  $script:ui.ServerTab.Add_Click({Select-InventoryTab 'server'})
  Select-InventoryTab 'games'
  $script:ui.EndAllButton.Add_Click({End-AllServers})
  $script:ui.StartButton.Add_Click({Start-Server})
  $script:ui.StopButton.Add_Click({[void](Stop-Server $false)})
  $script:ui.RestartButton.Add_Click({[void](Stop-Server $true)})
  $script:ui.LobbyButton.Add_Click({Start-Process "$script:baseUrl/tv"})
  $script:ui.DevicesButton.Add_Click({Start-Process "$script:baseUrl/admin/devices"})
  $script:ui.StudioButton.Add_Click({Start-Process "$script:baseUrl/admin/voices"})
  $script:ui.SamplesButton.Add_Click({$p=Join-Path $script:appRoot 'Voice Samples';if($env:PAV_VOICE_SAMPLES){$p=$env:PAV_VOICE_SAMPLES;if(-not [IO.Path]::IsPathRooted($p)){$p=Join-Path $script:appRoot $p}};Open-Folder $p})
  $script:ui.DataButton.Add_Click({Open-Folder $script:appRoot})
  $script:ui.LogsButton.Add_Click({
    $choice=[Windows.MessageBox]::Show("Export recent anonymised session diagnostics as a ZIP? Choose No to open the local logs folder (including raw console logs).",'Session logs',[Windows.MessageBoxButton]::YesNoCancel,[Windows.MessageBoxImage]::Question)
    if($choice -eq [Windows.MessageBoxResult]::No){Open-Folder $script:logDirectory;return}
    if($choice -ne [Windows.MessageBoxResult]::Yes){return}
    try{
      $files=@(Get-ChildItem -LiteralPath $script:logDirectory -Filter 'session-*.jsonl' -File | Select-Object -ExpandProperty FullName)
      if(-not $files.Count){Show-Notice 'No session diagnostic logs yet.';return}
      $save=[Microsoft.Win32.SaveFileDialog]::new();$save.Filter='ZIP archive (*.zip)|*.zip';$save.FileName='PlayBox-diagnostics-'+(Get-Date -Format 'yyyyMMdd-HHmmss')+'.zip';$save.AddExtension=$true;$save.DefaultExt='.zip'
      if($save.ShowDialog() -eq $true){Compress-Archive -LiteralPath $files -DestinationPath $save.FileName -Force;Show-Notice 'Session diagnostics exported. Share the ZIP only when you choose.'}
    }catch{Show-Notice ('Log export failed: '+$_.Exception.Message)}
  })
  $script:ui.CopyAddress.Add_Click({if($script:joinUrls.Count){try{[Windows.Clipboard]::SetText([string]$script:joinUrls[$script:joinIndex]);Show-Notice 'LAN address copied.'}catch{Show-Notice $_.Exception.Message}}})
  $script:ui.NextAddress.Add_Click({if($script:joinUrls.Count -gt 1){$script:joinIndex=($script:joinIndex+1)%$script:joinUrls.Count;Render-Join}})
  $script:ui.NightRadio.Add_Checked({Set-OperatingMode 'Games Night'})
  $script:ui.DevRadio.Add_Checked({Set-OperatingMode 'Development'})
  $script:window.Add_Closing({
    param($sender,$e)
    if(-not $SelfTest){try{[void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($script:windowPreferences));$bounds=$script:window.RestoreBounds;$w=if($bounds.Width -gt 0){$bounds.Width}else{$script:window.Width};$h=if($bounds.Height -gt 0){$bounds.Height}else{$script:window.Height};@{Width=$w;Height=$h;Maximized=($script:window.WindowState -eq 'Maximized');RemoteUpdates=$script:remoteAllowed} | ConvertTo-Json -Compress | Set-Content -LiteralPath $script:windowPreferences -Encoding UTF8}catch{}}
    if($script:serverProcess -and -not $script:serverProcess.HasExited){
      $e.Cancel=$true
      if($script:stopping){return}
      if(-not (Is-OwnServer)){Show-Notice 'Server is still starting or not responding. Check logs; launcher stays open.';return}
      if($script:serverState.matchActive -or $script:serverState.generating){Show-Notice 'Finish the active match or voice generation before closing.';return}
      $r=[Windows.MessageBox]::Show('Stop the server and close Play Box?','Park Ave Play Box',[Windows.MessageBoxButton]::YesNo)
      if($r -eq [Windows.MessageBoxResult]::Yes -and (Stop-Server $false)){$script:closing=$true}
    }
  })
  Update-Controls
  if($SelfTest){
    function Await-State([scriptblock]$predicate){
      $deadline=[DateTime]::UtcNow.AddSeconds(25)
      do{Refresh-Status;if(& $predicate){return};Start-Sleep -Milliseconds 300}while([DateTime]::UtcNow -lt $deadline)
      if(Test-Path -LiteralPath $script:stdoutPath){Get-Content -LiteralPath $script:stdoutPath -Tail 15 | Write-Host};if(Test-Path -LiteralPath $script:stderrPath){Get-Content -LiteralPath $script:stderrPath -Tail 15 | Write-Host};throw "Launcher smoke test timed out: $($script:ui.Notice.Text) | $script:lastStatusError"
    }
    if($script:window.MinWidth -ne 1000 -or $script:window.MinHeight -ne 680 -or -not $script:window.FindName('Dashboard')){throw 'Compact layout invalid'}
    if($script:operatingMode -ne 'Games Night' -or $script:ui.RestartButton.IsEnabled){throw 'Default mode invalid'}
    if(-not [IO.Path]::IsPathRooted($script:logDirectory)){throw 'Log path invalid'}
    if(-not (Test-Path -LiteralPath (Join-Path $script:appRoot 'Park Ave Play Box.lnk') -PathType Leaf)){throw 'Launcher shortcut was not created'}
    Start-Server;Await-State {Is-OwnServer}
    if($script:ui.ServerValue.Text -ne 'Running' -or -not $script:ui.StopButton.IsEnabled -or $script:ui.RestartButton.IsEnabled){throw 'Running controls invalid'}
    if(-not $script:ui.UpdateButton.IsEnabled){throw 'Update button should be available when lobby is idle'}
    $script:ui.UpdateButton.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:updateTestClicks -ne 1){throw 'Updates button click did not reach update handler'}
    Set-UpdateIndicator ('a'*40);if($script:ui.UpdateButton.Content -ne 'Update ready' -or $script:ui.UpdateButton.Background.Color.ToString() -ne '#FF21764D'){throw 'Update ready indicator failed'}
    Set-UpdateIndicator '';if($script:ui.UpdateButton.Content -ne 'Updates'){throw 'Update indicator did not clear'}
    Refresh-Inventory -Force;if($script:ui.InventoryList.Items.Count -ne 5 -or $script:ui.InventoryList.Columns[4].Visibility -ne 'Visible'){throw 'Game inventory missing rows'}
    $script:ui.SystemsTab.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:ui.InventoryList.Items.Count -ne 4 -or $script:ui.InventoryList.Columns[4].Visibility -ne 'Collapsed'){throw 'Systems inventory filter failed'}
    $script:ui.ServerTab.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:ui.InventoryList.Items.Count -ne 2 -or @($script:ui.InventoryList.ItemsSource|Where-Object {$_.Status -eq 'Running'}).Count -ne 2){throw 'Server inventory health failed'}
    $script:ui.GamesTab.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:ui.InventoryList.Items.Count -ne 5){throw 'Game inventory filter failed'}
    $script:lastProbe=[DateTime]::MinValue;$script:nextProbe=[DateTime]::MinValue
    Render-UpdateCheck
    if($script:ui.UpdateNext.Text -ne 'Automatic checks off'){throw 'Initial countdown sentinel failed'}
    $script:ui.DevRadio.IsChecked=$true
    if($script:operatingMode -ne 'Development' -or -not $script:ui.RestartButton.IsEnabled){throw 'Development mode failed'}
    if((Get-UpdateInterval) -ne 180){throw 'Development update interval invalid'}
    Complete-UpdateCheck @{status='pending';sha=('a'*40)}
    if($script:ui.UpdateStatus.Text -ne 'Awaiting verification' -or $script:ui.UpdateNext.Text -ne 'Automatic checks off' -or ($script:nextProbe-$script:lastProbe).TotalSeconds -ne 180){throw 'Pending result or countdown failed'}
    $retryAt=[DateTime]::UtcNow.AddMinutes(10)
    Complete-UpdateCheck @{status='limited';retryUtc=$retryAt;detail='HTTP 403'}
    if($script:ui.UpdateStatus.Text -ne 'GitHub cooldown' -or $script:ui.CheckNowButton.IsEnabled -or $script:nextProbe -ne $retryAt -or $script:ui.UpdateNext.Text -notlike 'Next check in:*'){throw 'Rate limit cooldown failed'}
    Complete-UpdateCheck @{status='pending';sha=('a'*40);summary='3/8 reported steps complete';report='Pending job'}
    if($script:ui.UpdateNext.Text -notlike 'Next check in:*' -or -not $script:ui.VerificationButton.IsEnabled -or $script:ui.VerificationSummary.Text -ne '3/8 reported steps complete'){throw 'Pending verification progress failed'}
    Complete-UpdateCheck @{status='failed';sha=('a'*40);summary='Failed: browser tests';report='ERR_ASSERTION';url='https://github.com/philiphughes86-del/Park-Ave-Play-Box/actions/runs/123'}
    if($script:ui.UpdateStatus.Text -ne 'Build failed verification' -or $script:availableSha -or -not $script:ui.VerificationButton.IsEnabled -or $script:ui.VerificationSummary.Text -ne 'Failed: browser tests' -or $script:verificationReport -ne 'ERR_ASSERTION'){throw 'Failed build report or install gate failed'}
    Complete-UpdateCheck @{status='available';sha=('a'*40);title='Sheep Farm Background';notes='Sheep v1.1.2; new farm artwork'}
    if($script:ui.UpdateStatus.Text -ne ("Update Ready $([char]0x2014) Sheep Farm Background") -or $script:ui.UpdateButton.Content -ne 'Update ready' -or $script:ui.UpdateStatus.ToolTip -notlike '*Sheep v1.1.2*' -or $script:ui.UpdateButton.ToolTip -notlike ('*'+('a'*40)+'*')){throw 'Available result or release notes failed'}
    $script:ui.NightRadio.IsChecked=$true
    if((Get-UpdateInterval) -ne 300 -or ($script:nextProbe-$script:lastProbe).TotalSeconds -ne 300){throw 'Games Night interval invalid'}
    $script:ui.CheckNowButton.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:checkNowTestClicks -ne 1 -or $script:ui.UpdateNext.Text -ne 'Automatic checks off'){throw 'Check now handler failed'}
    $script:ui.DevRadio.IsChecked=$true
    Complete-UpdateCheck @{status='current';sha=('a'*40);quota=@{auth='Authenticated';limit='5000';remaining='4998';reset=''}}
    if($script:ui.GitHubAuth.Text -ne 'GitHub: Authenticated' -or $script:ui.GitHubQuota.Text -notlike '*4998 / 5000*'){throw 'GitHub authentication or quota indicator failed'}
    if($script:ui.UpdateStatus.Text -ne 'Up to date' -or $script:ui.UpdateButton.Content -ne 'Updates'){throw 'Current build indicator failed'}
    $oldPid=$script:serverProcess.Id
    if(-not (Stop-Server $true)){throw 'Restart refused'}
    Await-State {(Is-OwnServer) -and $script:serverProcess.Id -ne $oldPid}
    if(-not (Stop-Server $false)){throw 'Stop refused'}
    Await-State {-not $script:serverProcess -and -not $script:serverState}
    if(-not $script:ui.StartButton.IsEnabled){throw 'Start control did not recover'}
    Start-Server;Await-State {Is-OwnServer}
    if(-not (@(Find-PlayBoxServers) | Where-Object {$_.ProcessId -eq $script:serverProcess.Id})){throw 'Managed process was not identified'}
    End-AllServers -Confirmed;Await-State {-not $script:serverProcess -and -not $script:serverState}
    Start-Server;Await-State {Is-OwnServer}
    if(-not (Stop-Server $false)){throw 'Stop after emergency restart refused'}
    Await-State {-not $script:serverProcess -and -not $script:serverState}
    Write-Output 'Launcher WPF construction, shortcut creation, auto-start, mode, restart, stop, emergency shutdown and fresh start smoke test passed.'
  }else{
    $script:pollTimer=[Windows.Threading.DispatcherTimer]::new();$script:pollTimer.Interval=[TimeSpan]::FromSeconds(2)
    $script:pollTimer.Add_Tick({try{Refresh-Status;if($script:closing -and -not $script:serverProcess){$script:window.Close()}}catch{Show-Notice $_.Exception.Message}})
    $script:updateTimer=[Windows.Threading.DispatcherTimer]::new();$script:updateTimer.Interval=[TimeSpan]::FromSeconds(1)
    $script:updateTimer.Add_Tick({try{Refresh-UpdateIndicator}catch{Show-Notice $_.Exception.Message}})
    $script:window.Add_ContentRendered({$script:pollTimer.Start();$script:updateTimer.Start();Refresh-Status;if(-not $NoAutoStart -and -not $script:serverState){Start-Server};Request-UpdateCheck})
    [void]$script:window.ShowDialog()
  }
}finally{
  if($script:pollTimer){$script:pollTimer.Stop()}
  if($script:updateTimer){$script:updateTimer.Stop()}
  if($script:updateProbe){try{$script:updateProbe.Stop()}catch{};$script:updateProbe.Dispose()}
  if($SelfTest -and $script:serverProcess -and -not $script:serverProcess.HasExited){$script:serverProcess.Kill();$script:serverProcess.WaitForExit()}
  $mutex.ReleaseMutex();$mutex.Dispose()
}
){$quota[$pair[0]]=$val}}}catch{}}
    function Get-GitHubJson([string]$uri){$response=Invoke-WebRequest -UseBasicParsing -Uri $uri -Headers $headers -TimeoutSec 6;Read-Quota $response;$quota.auth=if($headers.Authorization){if($quota.limit -eq '60'){'Token sent; check allowance'}else{'Authenticated'}}else{'Unauthenticated'};return ($response.Content|ConvertFrom-Json)}
    function With-Quota($data){$data.quota=$quota;return $data}
    try{
      [Net.ServicePointManager]::SecurityProtocol=[Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
      $headers=@{'User-Agent'='Park-Ave-Play-Box-Launcher';Accept='application/vnd.github+json'}
      # Optional read-only token encrypted for the current Windows user with DPAPI.
      $tokenFile=Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'ParkAvePlayBox\github-token.dpapi'
      if(Test-Path -LiteralPath $tokenFile){
        try{$secret=(Get-Content -LiteralPath $tokenFile -Raw).Trim()|ConvertTo-SecureString;$credential=[System.Management.Automation.PSCredential]::new('github',$secret);$headers.Authorization='Bearer '+$credential.GetNetworkCredential().Password;$secret.Dispose();$credential=$null}
        catch{return @{status='error';sha='';detail='Cannot read the locally encrypted GitHub token. Recreate it for this Windows user.'}}
      }
      $api='https://api.github.com/repos/philiphughes86-del/Park-Ave-Play-Box'
      $branch=Invoke-RestMethod -Uri "$api/branches/multiplayer-lan" -Headers $headers -TimeoutSec 6
      $sha=[string]$branch.commit.sha
      if($sha -notmatch '^[a-f0-9]{40}$'){throw 'Invalid LAN revision'}
      $installed='';$marker=Join-Path $root '.playbox-installed.json'
      if(Test-Path -LiteralPath $marker){try{$installed=(Get-Content -LiteralPath $marker -Raw|ConvertFrom-Json).sha}catch{}}
      if($installed -eq $sha){return @{status='current';sha=$sha}}
      $runs=Invoke-RestMethod -Uri "$api/actions/workflows/lan-tests.yml/runs?branch=multiplayer-lan&head_sha=$sha&event=push&per_page=10" -Headers $headers -TimeoutSec 6
      $matching=@($runs.workflow_runs|Where-Object {$_.head_sha -eq $sha})
      $passed=@($matching|Where-Object {$_.status -eq 'completed' -and $_.conclusion -eq 'success'})
      $active=@($matching|Where-Object {$_.status -ne 'completed'})
      $status=if($passed.Count){'available'}elseif($active.Count -or -not $matching.Count){'pending'}else{'failed'}
      $run=if($passed.Count){$passed[0]}elseif($active.Count){$active[0]}elseif($matching.Count){$matching[0]}else{$null}
      $message=[string]$branch.commit.commit.message
      $parts=$message -split '\r?\n',2
      $title=if($parts[0].Trim()){$parts[0].Trim()}else{'LAN update'}
      $notes=if($parts.Count -gt 1){$parts[1].Trim()}else{'No additional release notes supplied for this revision.'}
      $result=@{status=$status;sha=$sha;title=$title;notes=$notes;summary='Waiting for GitHub verification run';report="Revision: $sha`r`nNo workflow run reported yet."}
      if(-not $run){return $result}
      $result.url="https://github.com/philiphughes86-del/Park-Ave-Play-Box/actions/runs/$($run.id)"
      $result.summary="Verification: $($run.status) / $($run.conclusion)"
      $lines=@("Revision: $sha","Workflow run: $($run.id) (attempt $($run.run_attempt))","Status: $($run.status) / $($run.conclusion)","Run: $($result.url)")
      try{
        $start=[DateTimeOffset]::Parse([string]$run.run_started_at)
        $end=if($run.status -eq 'completed'){[DateTimeOffset]::Parse([string]$run.updated_at)}else{[DateTimeOffset]::UtcNow}
        $lines+="Elapsed at last check: $([Math]::Max(0,[int](($end-$start).TotalSeconds))) seconds"
      }catch{}
      # A successful workflow is already authoritative. Save diagnostic calls for pending/failed builds.
      if($status -eq 'available'){$result.report=$lines -join "`r`n";return $result}
      # Diagnostic API failures must not change the verified-install gate.
      try{
        $jobData=Invoke-RestMethod -Uri "$api/actions/runs/$($run.id)/jobs?per_page=100&filter=latest" -Headers $headers -TimeoutSec 6
        $jobs=@($jobData.jobs|Where-Object {$_})
        $steps=@($jobs|ForEach-Object {$_.steps}|Where-Object {$_ -and $_.name -notmatch '^Post Run |^Set up job$|^Complete job$'})
        $done=@($steps|Where-Object {$_.status -eq 'completed'}).Count
        $failed=@($steps|Where-Object {$_.conclusion -in @('failure','timed_out','action_required','cancelled')})
        $running=@($steps|Where-Object {$_.status -eq 'in_progress'})
        $failedJobs=@($jobs|Where-Object {$_.conclusion -in @('failure','timed_out','action_required','cancelled')})
        if($failed.Count){$result.summary="Failed: $($failed[0].name)"}
        elseif($failedJobs.Count){$result.summary="Failed: $($failedJobs[0].name) ($($failedJobs[0].conclusion))"}
        elseif($running.Count){$result.summary="$done/$($steps.Count) reported steps complete - $($running[0].name)"}
        elseif($steps.Count){$result.summary="$done/$($steps.Count) reported steps complete"}
        $lines+=@('',$result.summary)
        foreach($job in $jobs){
          $lines+=@('',"JOB: $($job.name) [$($job.status) / $($job.conclusion)]","Job log: $($result.url)/job/$($job.id)")
          foreach($step in @($job.steps|Where-Object {$_})){
            $state=if($step.conclusion){$step.conclusion}else{$step.status}
            $lines+="  [$state] $($step.name)"
          }
          if($job.conclusion -eq 'failure' -and $job.check_run_url -match '^https://api\.github\.com/repos/philiphughes86-del/Park-Ave-Play-Box/check-runs/\d+$'){
            try{
              $annotations=Invoke-RestMethod -Uri "$($job.check_run_url)/annotations?per_page=10" -Headers $headers -TimeoutSec 6
              foreach($annotation in @($annotations|Where-Object {$_.annotation_level -eq 'failure'})){
                $lines+="  Error: $($annotation.message)"
                if($annotation.path){$lines+="  Location: $($annotation.path):$($annotation.start_line)"}
              }
            }catch{$lines+='  Detailed annotations unavailable; open the job log above.'}
          }
        }
        if($status -eq 'failed'){$lines+=@('','Open the GitHub job log for complete test output and assertion details.')}
      }catch{$lines+=@('',"Step details unavailable: $($_.Exception.Message)",'Open the GitHub run for details.')}
      $result.report=$lines -join "`r`n"
      return $result
    }catch{
      $response=$_.Exception.Response
      $code=0
      if($response){try{$code=[int]$response.StatusCode}catch{}}
      if($code -eq 401){return @{status='error';sha='';detail='GitHub authentication rejected. Replace or remove the locally encrypted token.'}}
      if($code -in @(403,429)){
        $until=[DateTime]::UtcNow.AddMinutes(5)
        try{
          $remaining=[string]$response.Headers['X-RateLimit-Remaining']
          $reset=[long]0
          if($remaining -eq '0' -and [long]::TryParse([string]$response.Headers['X-RateLimit-Reset'],[ref]$reset)){
            $until=[DateTimeOffset]::FromUnixTimeSeconds($reset).UtcDateTime.AddSeconds(5)
          }
          $retry=[int]0
          if([int]::TryParse([string]$response.Headers['Retry-After'],[ref]$retry)){
            $retryAt=[DateTime]::UtcNow.AddSeconds([Math]::Max(60,$retry)+5)
            if($retryAt -gt $until){$until=$retryAt}
          }
        }catch{}
        if($until -lt [DateTime]::UtcNow.AddSeconds(60)){$until=[DateTime]::UtcNow.AddSeconds(60)}
        return @{status='limited';sha='';detail="GitHub HTTP $code. Automatic retry after $($until.ToLocalTime().ToString('HH:mm:ss')).";retryUtc=$until}
      }
      return @{status='error';sha='';detail=$_.Exception.Message}
    }
  }
  function Render-UpdateCheck{
    $now=[DateTime]::UtcNow
    $colour='#9DAEC9';$label='Not checked yet'
    switch($script:updateCheckState){
      'checking' {$label='Checking GitHub...'}
      'current' {$label='Up to date';$colour='#81E1B0'}
      'available' {$label=if($script:updateTitle){"Update Ready $([char]0x2014) $($script:updateTitle)"}else{'Update available'};$colour='#81E1B0'}
      'pending' {$label='Awaiting verification';$colour='#F4C779'}
      'failed' {$label='Build failed verification';$colour='#FF9292'}
      'limited' {$label='GitHub cooldown';$colour='#F4C779'}
      'error' {$label='Could not check GitHub';$colour='#F4C779'}
    }
    $script:ui.VerificationSummary.Text=if($script:verificationSummary){$script:verificationSummary}else{'No verification report yet'}
    $script:ui.VerificationSummary.ToolTip=$script:verificationReport
    $script:ui.VerificationButton.IsEnabled=[bool]$script:verificationReport
    $script:ui.UpdateStatus.Text=$label
    $script:ui.UpdateStatus.Foreground=Brush $colour
    $script:ui.UpdateDot.Fill=Brush $colour
    $script:ui.UpdateStatus.ToolTip=if($script:updateCheckState -eq 'available'){$script:ui.UpdateButton.ToolTip}elseif($script:updateCheckDetail){$script:updateCheckDetail}else{$label}
    $script:ui.UpdateLast.Text=if($script:lastProbe -eq [DateTime]::MinValue){'Last checked: --'}else{'Last checked: '+$script:lastProbe.ToLocalTime().ToString('HH:mm:ss')}
    $interval=Get-UpdateInterval
    $paused=$script:busy -or $script:stopping -or $script:updateSha -or $script:closing
    if($script:updateCheckState -eq 'checking'){$script:ui.UpdateNext.Text='Next check: after result';$script:ui.UpdateProgress.Value=0}
    elseif($script:updateCheckState -ne 'limited' -and $now -ge $script:githubCooldownUntil -and ($script:updateCheckState -ne 'pending' -or -not $script:verificationReport)){$script:ui.UpdateNext.Text='Automatic checks off';$script:ui.UpdateProgress.Value=0}
    elseif($paused){$script:ui.UpdateNext.Text='Manual checks temporarily paused';$script:ui.UpdateProgress.Value=0}
    else{
      $left=0
      if($script:nextProbe -gt $now){$left=[int][Math]::Ceiling(($script:nextProbe-$now).TotalSeconds)}
      $script:ui.UpdateNext.Text=if($left -eq 0){'Next check: due now'}else{('Next check in: {0:00}m {1:00}s' -f [int][Math]::Floor($left/60),($left%60))}
      $script:ui.UpdateProgress.Value=[Math]::Max(0,[Math]::Min(100,[double](100*(1-$left/$interval))))
    }
    $script:ui.CheckNowButton.IsEnabled=(-not $paused -and -not $script:updateProbe -and $script:updateCheckState -ne 'checking' -and $now -ge $script:githubCooldownUntil)
  }
  function Complete-UpdateCheck($result){
    $status=[string]$result.status;$sha=[string]$result.sha
    if($status -notin @('current','available','pending','failed','limited','error')){$status='error'}
    if($status -eq 'available' -and $sha -notmatch '^[a-f0-9]{40}$'){$status='error'}
    $script:updateCheckState=$status
    $script:updateTitle=[string]$result.title
    $script:updateNotes=[string]$result.notes
    $script:verificationReport=[string]$result.report
    $script:verificationSummary=[string]$result.summary
    $script:verificationUrl=[string]$result.url
    $script:updateCheckDetail=if($result.detail){[string]$result.detail}elseif($sha){"GitHub revision: $sha"}else{''}
    $script:lastProbe=[DateTime]::UtcNow
    $script:nextProbe=$script:lastProbe.AddSeconds((Get-UpdateInterval))
    if($status -eq 'limited'){
      $script:githubCooldownUntil=if($result.retryUtc){[DateTime]$result.retryUtc}else{$script:lastProbe.AddMinutes(5)}
      $script:nextProbe=$script:githubCooldownUntil
    }else{$script:githubCooldownUntil=[DateTime]::MinValue}
    Set-UpdateIndicator $(if($status -eq 'available'){$sha}else{''})
    Render-UpdateCheck
  }
  function Show-VerificationReport{
    if(-not $script:verificationReport){return}
    $dialog=[Windows.Window]::new();$dialog.Title='Play Box - build verification'
    $dialog.Owner=$script:window;$dialog.WindowStartupLocation='CenterOwner';$dialog.Width=770;$dialog.Height=530
    $dialog.MinWidth=460;$dialog.MinHeight=300;$dialog.Background=Brush '#101522';$dialog.Foreground=Brush '#F1F5FC'
    $panel=[Windows.Controls.DockPanel]::new();$panel.Margin=[Windows.Thickness]::new(12)
    $buttons=[Windows.Controls.StackPanel]::new();$buttons.Orientation='Horizontal'
    [Windows.Controls.DockPanel]::SetDock($buttons,'Bottom')
    $snapshot=$script:verificationReport;$url=$script:verificationUrl
    $copy=[Windows.Controls.Button]::new();$copy.Content='Copy error / report';$copy.Padding=[Windows.Thickness]::new(12,6,12,6);$copy.Margin=[Windows.Thickness]::new(0,8,8,0)
    $copy.Add_Click(({try{[Windows.Clipboard]::SetText($snapshot);$copy.Content='Copied'}catch{[void][Windows.MessageBox]::Show($_.Exception.Message,'Copy failed')}}).GetNewClosure())
    $open=[Windows.Controls.Button]::new();$open.Content='Open GitHub logs';$open.Padding=$copy.Padding;$open.Margin=$copy.Margin
    $open.IsEnabled=$url -match '^https://github\.com/philiphughes86-del/Park-Ave-Play-Box/actions/runs/\d+$'
    $open.Add_Click(({try{if($url -match '^https://github\.com/philiphughes86-del/Park-Ave-Play-Box/actions/runs/\d+$'){Start-Process $url}}catch{[void][Windows.MessageBox]::Show($_.Exception.Message,'Cannot open log')}}).GetNewClosure())
    $close=[Windows.Controls.Button]::new();$close.Content='Close';$close.Padding=$copy.Padding;$close.Margin=$copy.Margin;$close.Add_Click(({$dialog.Close()}).GetNewClosure())
    [void]$buttons.Children.Add($copy);[void]$buttons.Children.Add($open);[void]$buttons.Children.Add($close)
    [void]$panel.Children.Add($buttons)
    $report=[Windows.Controls.TextBox]::new();$report.Text=$snapshot;$report.IsReadOnly=$true
    $report.TextWrapping='Wrap';$report.AcceptsReturn=$true;$report.VerticalScrollBarVisibility='Auto'
    $report.Background=Brush '#1A2233';$report.Foreground=Brush '#F1F5FC';$report.Padding=[Windows.Thickness]::new(10)
    [void]$panel.Children.Add($report);$dialog.Content=$panel
    [void]$dialog.ShowDialog()
  }
  function Set-OperatingMode([string]$mode){
    $script:operatingMode=$mode
    $script:nextProbe=if($script:lastProbe -eq [DateTime]::MinValue){[DateTime]::MinValue}else{$script:lastProbe.AddSeconds((Get-UpdateInterval))}
    if($script:githubCooldownUntil -gt $script:nextProbe){$script:nextProbe=$script:githubCooldownUntil}
    Update-Controls;Render-UpdateCheck
    if(-not $SelfTest){Refresh-UpdateIndicator}
  }
  function Request-UpdateCheck{
    if($SelfTest){$script:checkNowTestClicks++;$script:nextProbe=[DateTime]::MinValue;Render-UpdateCheck;return}
    if($script:updateProbe -or $script:busy -or $script:stopping -or $script:updateSha -or [DateTime]::UtcNow -lt $script:githubCooldownUntil){return}
    $script:nextProbe=[DateTime]::MinValue
    $script:manualUpdateRequested=$true
    Refresh-UpdateIndicator
  }
  function Refresh-UpdateIndicator{
    if($SelfTest){return}
    if($script:updateProbe){
      if(-not $script:probeHandle.IsCompleted){Render-UpdateCheck;return}
      $result=$null
      try{$items=@($script:updateProbe.EndInvoke($script:probeHandle));if($items.Count){$result=$items[-1]}}
      catch{$result=@{status='error';detail=$_.Exception.Message}}
      finally{$script:updateProbe.Dispose();$script:updateProbe=$null;$script:probeHandle=$null}
      if(-not $result){$result=@{status='error';detail='No response from update check'}}
      Complete-UpdateCheck $result
    }
    $watching=($script:updateCheckState -eq 'limited') -or ($script:updateCheckState -eq 'pending' -and [bool]$script:verificationReport)
    if((-not $script:manualUpdateRequested -and -not $watching) -or $script:busy -or $script:stopping -or $script:updateSha -or $script:closing -or [DateTime]::UtcNow -lt $script:nextProbe -or [DateTime]::UtcNow -lt $script:githubCooldownUntil){Render-UpdateCheck;return}
    $script:manualUpdateRequested=$false
    try{
      $script:updateCheckState='checking'
      $script:updateProbe=[PowerShell]::Create()
      [void]$script:updateProbe.AddScript($script:queryUpdate.ToString()).AddArgument($script:appRoot)
      $script:probeHandle=$script:updateProbe.BeginInvoke()
    }catch{if($script:updateProbe){$script:updateProbe.Dispose()};$script:updateProbe=$null;$script:probeHandle=$null;Complete-UpdateCheck @{status='error';detail=$_.Exception.Message}}
    Render-UpdateCheck
  }
  function Render-Inventory{
    $s=$script:serverState;$data=$script:inventoryData
    foreach($pair in @(@('games','GamesTab'),@('systems','SystemsTab'),@('server','ServerTab'))){
      $selected=$script:inventoryTab -eq $pair[0]
      $script:ui[$pair[1]].Background=Brush $(if($selected){'#4779D4'}else{'#26364F'})
    }
    $script:ui.InventoryList.Columns[4].Visibility=if($script:inventoryTab -eq 'games'){'Visible'}else{'Collapsed'}
    if(-not $data){$script:ui.InventorySummary.Text='Awaiting local status';return}
    $rows=@(foreach($c in $data.components){
      $g=$data.games|Where-Object {$_.id -eq $c.id}|Select-Object -First 1
      $group=if($c.id -in @('launcher','server')){'server'}elseif($g -or $c.id -in @('fortunes','stupidity','sheep','avalie','dicebluff')){'games'}else{'systems'}
      if($group -ne $script:inventoryTab){continue}
      $short=if($c.revision){$c.revision.Substring(0,8)}else{'Unknown'}
      $version=if($g){[string]$g.version}elseif($c.version){[string]$c.version}else{'Unknown'}
      if($c.revision){$version="$version / $short"}
      $health='#81E1B0';$status='Installed';$voice='Not applicable';$voiceColour='#9DAEC9'
      if(@($c.missing|Where-Object {$_}).Count){$health='#FF9292';$status='Missing files'}
      elseif($c.id -eq 'server'){
        if($s){$status=if(Is-OwnServer){'Running'}else{'External server'};if(-not (Is-OwnServer)){$health='#F4C779'}}
        else{$health='#FF9292';$status='Stopped'}
      }elseif($c.id -eq 'launcher'){$status='Running'}
      elseif($c.id -eq 'voice'){
        if(-not $s){$health='#F4C779';$status='Not verified'}
        elseif($s.generating){$status='Generating'}
        elseif($s.chatterboxInstalled -or $s.voiceInstalled){$status='Installed'}
        else{$health='#F4C779';$status='Playback only'}
      }elseif($g){if($s){$status='Available'}else{$status='Offline';$health='#F4C779'}}
      elseif($group -eq 'games'){$health='#F4C779';$status='Not registered'}
      if($g){
        $v=$g.voice
        if(-not $v.scriptAvailable){$voice='No script';$voiceColour='#F4C779'}
        elseif($v.published){$voice="Published ($($v.ready)/$($v.total))";$voiceColour='#81E1B0'}
        elseif(-not $v.assigned){$voice='Choose presenter';$voiceColour='#F4C779'}
        elseif($v.total -gt 0 -and $v.ready -eq $v.total){$voice="Ready to publish ($($v.ready)/$($v.total))";$voiceColour='#F4C779'}
        elseif($v.ready -eq 0){$voice="Not generated (0/$($v.total))";$voiceColour='#F4C779'}
        else{$voice="Generating required: $($v.ready)/$($v.total)";$voiceColour='#F4C779'}
        if(-not $s){$voiceColour='#9DAEC9';$voice="Last known: $voice"}
      }
      $date=if($c.updated){[DateTimeOffset]::Parse($c.updated).ToLocalTime().ToString('dd MMM yyyy')}else{'Unknown'}
      [pscustomobject]@{Name=$c.name;Version=$version;Updated=$date;Status=$status;HealthColour=$health;HealthBrush=(Brush $health);Voice=$voice;VoiceColour=$voiceColour;VoiceBrush=(Brush $voiceColour)}
    })
    $script:ui.InventoryList.ItemsSource=$rows
    $good=@($rows|Where-Object {$_.HealthColour -eq '#81E1B0'}).Count
    $warn=@($rows|Where-Object {$_.HealthColour -eq '#F4C779'}).Count
    $bad=@($rows|Where-Object {$_.HealthColour -eq '#FF9292'}).Count
    $script:ui.InventorySummary.Text="$good OK  |  $warn attention  |  $bad issue"
  }
  function Select-InventoryTab([string]$tab){
    $script:inventoryTab=$tab;Render-Inventory
  }
  function Refresh-Inventory([switch]$Force){
    $s=$script:serverState
    $liveKey=if($s){"$($s.pid)/$($s.generating)/$($s.device)/$($s.chatterboxInstalled)/$($s.voiceInstalled)"}else{'offline'}
    if($liveKey -ne $script:inventoryLiveKey){$script:inventoryLiveKey=$liveKey;Render-Inventory}
    if(-not $s){$script:inventoryAt=[DateTime]::MinValue;$script:ui.InventoryHint.Text='Server offline. Last known inventory retained; start server to refresh.';return}
    if($s.matchActive -or $s.generating){$script:ui.InventoryHint.Text='Live game or voice generation active; inventory refresh deferred.';return}
    if(-not $Force -and [DateTime]::UtcNow -lt $script:inventoryAt){return}
    $script:inventoryAt=[DateTime]::UtcNow.AddMinutes(2)
    try{
      $data=Invoke-RestMethod -Uri "$script:baseUrl/admin/server/inventory" -TimeoutSec 6
      $script:inventoryData=$data
      Render-Inventory
      $marker=Join-Path $script:appRoot '.playbox-installed.json';$detail='Installed build: manual / unknown revision'
      if(Test-Path -LiteralPath $marker){try{$m=Get-Content -LiteralPath $marker -Raw|ConvertFrom-Json;if($m.sha -match '^[a-f0-9]{40}$'){$detail="Installed GitHub build: $($m.sha.Substring(0,8))"}}catch{}}
      $script:ui.BuildDetail.Text=$detail
      $script:ui.InventoryHint.Text='Green = available / installed / published. Amber = attention. Red = stopped or missing. Voice counts are local file checks.'
    }catch{$script:ui.InventoryHint.Text="Inventory unavailable: $($_.Exception.Message)"}
  }
  function Update-Controls{
    $s=$script:serverState;$own=Is-OwnServer;$blocked=[bool]($s -and ($s.matchActive -or $s.generating))
    $script:ui.StartButton.IsEnabled=(-not $script:updateSha -and -not $s -and -not $script:starting -and -not $script:busy -and -not $script:restartPending -and -not $script:serverProcess)
    $script:ui.EndAllButton.IsEnabled=(-not $script:busy -and -not $script:updateSha)
    $script:ui.UpdateButton.IsEnabled=(-not $script:busy -and -not $script:starting -and -not $script:stopping -and -not $script:updateSha -and (-not $s -and -not $script:serverProcess -or $own -and -not $s.generating -and (-not $s.matchActive -or $script:operatingMode -eq 'Development')))
    $script:ui.StopButton.IsEnabled=($own -and -not $blocked -and -not $script:busy -and -not $script:stopping)
    $script:ui.RestartButton.IsEnabled=($script:ui.StopButton.IsEnabled -and $script:operatingMode -eq 'Development')
    $script:ui.LobbyButton.IsEnabled=($null -ne $s -and -not $script:stopping)
    $script:ui.DevicesButton.IsEnabled=($null -ne $s -and -not $script:stopping)
    $script:ui.StudioButton.IsEnabled=($null -ne $s -and -not $blocked -and -not $script:stopping)
    $script:ui.CopyAddress.IsEnabled=($script:joinUrls.Count -gt 0)
    $script:ui.NextAddress.IsEnabled=($script:joinUrls.Count -gt 1)
    $script:ui.ModePill.Text=$script:operatingMode.ToUpperInvariant()
    $script:ui.ModeDetail.Text=if($script:operatingMode -eq 'Games Night'){'Restart locked'}else{'Restart when idle'}
  }
  function Render-Join{
    if($script:joinUrls.Count -eq 0){
      $script:ui.AddressValue.Text=if($script:serverState){'No private LAN address found'}else{'Waiting for server...'}
      $script:ui.AddressCount.Text='';$script:ui.JoinQR.Source=$null;$script:ui.QrLabel.Text='QR when online';$script:renderedQR='';return
    }
    $url=[string]$script:joinUrls[$script:joinIndex]
    $script:ui.AddressValue.Text=$url
    $script:ui.AddressCount.Text=('{0} / {1}' -f ($script:joinIndex+1),$script:joinUrls.Count)
    if($url -eq $script:renderedQR){return}
    $script:ui.JoinQR.Source=$null;$script:ui.QrLabel.Text='QR unavailable'
    $entry=@($script:serverState.qr | Where-Object {$_.url -eq $url}) | Select-Object -First 1
    if($entry -and $entry.matrix.Count -eq 25){
      $matrix=$entry.matrix;$path=[Text.StringBuilder]::new()
      for($y=0;$y -lt 25;$y++){for($x=0;$x -lt 25;$x++){if($matrix[$y][$x]){[void]$path.Append("M$($x+4),$($y+4) h1 v1 h-1 z ")}}}
      $drawing=[Windows.Media.DrawingGroup]::new()
      $background=[Windows.Media.GeometryDrawing]::new([Windows.Media.Brushes]::White,$null,[Windows.Media.RectangleGeometry]::new([Windows.Rect]::new(0,0,33,33)))
      $drawing.Children.Add($background)
      $drawing.Children.Add([Windows.Media.GeometryDrawing]::new([Windows.Media.Brushes]::Black,$null,[Windows.Media.Geometry]::Parse($path.ToString())))
      $image=[Windows.Media.DrawingImage]::new($drawing);$image.Freeze();$script:ui.JoinQR.Source=$image
      $script:ui.QrLabel.Text='Scan to join';$script:renderedQR=$url
    }
  }
  function Refresh-Status{
    if($script:busy){return}
    $script:serverState=Read-Status
    if($script:serverProcess -and $script:serverProcess.HasExited){
      $script:serverProcess.WaitForExit();$code=$script:serverProcess.ExitCode;$script:serverProcess.Dispose();$script:serverProcess=$null;$script:ownerToken=$null;$script:starting=$false;$script:stopping=$false
      if($script:updateSha){Begin-Update;return}
      if($script:restartPending){$script:restartPending=$false;Start-Server;return}
      $detail='';if(Test-Path -LiteralPath $script:stderrPath){$detail=(Get-Content -LiteralPath $script:stderrPath -Tail 8 | Where-Object {$_ -match 'Error:|EADDRINUSE|ENOENT|MODULE_NOT_FOUND'} | Select-Object -First 1)}
      Show-Notice $(if($code -eq 0){'Server stopped safely.'}elseif($detail){"Startup error: $detail"}else{"Server exited (code $code). Open logs for details."})
    }
    $s=$script:serverState
    if($s){
      $script:starting=$false
      $own=Is-OwnServer
      $script:ui.ServerValue.Text=if($script:stopping){'Stopping'}else{'Running'}
      $script:ui.ServerValue.Foreground=Brush $(if($script:stopping){'#F4C779'}else{'#81E1B0'})
      $script:ui.ServerDetail.Text=if($own){"Managed by this launcher / port $script:serverPort"}else{'External server / read-only'}
      $script:ui.DeviceValue.Text=[string]([int]$s.players+[int]$s.displays)
      $script:ui.DeviceDetail.Text="$($s.players) players/controllers  /  $($s.displays) displays"
      $script:ui.ActivityDetail.Text=if($s.matchActive){'Match active - shutdown locked'}elseif($s.generating){'Voice generation active - shutdown locked'}else{'Lobby idle - safe to stop'}
      $urls=@($s.lan | Where-Object {$_})
      if(($script:joinUrls -join '|') -ne ($urls -join '|')){$script:joinUrls=$urls;$script:joinIndex=0;$script:renderedQR=''}
      if(-not $own){Show-Notice 'External server detected. Use END ALL to stop it, then Start to take control.'}
    }else{
      $script:joinUrls=@();$script:joinIndex=0
      $script:ui.ServerValue.Text=if($script:stopping){'Stopping'}elseif($script:starting){'Starting'}elseif($script:serverProcess){'No response'}else{'Stopped'}
      $script:ui.ServerValue.Foreground=Brush '#F4C779'
      $script:ui.ServerDetail.Text=if($script:serverProcess -and -not $script:serverProcess.HasExited){'Process running; status request timed out. See Logs.'}else{'No active local status connection'}
      $script:ui.DeviceValue.Text='--';$script:ui.DeviceDetail.Text='Players and displays'
      $script:ui.ActivityDetail.Text='No active status connection'
      if($script:starting -and ([DateTime]::UtcNow-$script:startedAt).TotalSeconds -gt 20){$script:starting=$false;Show-Notice "Startup not responding: $script:lastStatusError. Open logs for details."}
    }
    Render-Join;Update-Controls
    Refresh-Inventory
  }
  function Start-Server{
    if($script:busy -or $script:serverProcess -or $script:closing -or $script:updateSha){return}
    if(Read-Status){Refresh-Status;return}
    if(-not (Test-ServerPortFree)){Show-Notice "Port $script:serverPort is still occupied. Wait for shutdown to complete, then press Start. END ALL only stops identified Play Box processes.";return}
    $script:busy=$true
    try{
      $node=Get-Command node.exe -CommandType Application -ErrorAction Stop | Select-Object -First 1
      $version=& $node.Source --version
      if($version -notmatch '^v(\d+)' -or [int]$Matches[1] -lt 22){throw 'Node.js 22 or newer is required.'}
      [void](New-Item -ItemType Directory -Path $script:logDirectory -Force)
      $script:ownerToken=[Guid]::NewGuid().ToString('N')+[Guid]::NewGuid().ToString('N')
      $psi=[Diagnostics.ProcessStartInfo]::new()
      $psi.FileName=$node.Source
      $psi.Arguments='"'+(Join-Path $script:appRoot 'launcher-server.js')+'"'
      $psi.WorkingDirectory=$script:appRoot
      $psi.UseShellExecute=$false
      $psi.CreateNoWindow=$true
      $psi.EnvironmentVariables['PAV_LAUNCHER_TOKEN']=$script:ownerToken
      $psi.EnvironmentVariables['PORT']=[string]$script:serverPort
      $script:serverProcess=[Diagnostics.Process]::Start($psi)
      if(-not $script:serverProcess){throw 'Node process could not be started.'}
      $null=$script:serverProcess.Handle
      $script:starting=$true;$script:startedAt=[DateTime]::UtcNow
      Show-Notice 'Starting Play Box. Existing voices, content and statistics stay in place.'
    }catch{Show-Notice "Startup failed: $($_.Exception.Message)";$script:ownerToken=$null}
    finally{$script:busy=$false;Update-Controls}
  }
  function Stop-Server([bool]$restart=$false){
    if($script:busy -or $script:stopping -or -not (Is-OwnServer)){return $false}
    if($restart -and $script:operatingMode -ne 'Development'){return $false}
    $script:busy=$true
    try{
      $headers=@{Authorization="Bearer $script:ownerToken"};if($script:updateSha){$headers["X-PAV-Update"]="1"}
      $s=Invoke-RestMethod -Uri "$script:baseUrl/admin/server/stop" -Method Post -Headers $headers -TimeoutSec 3
      if(-not $s.stopping){throw 'Server did not confirm safe shutdown.'}
      $script:stopping=$true;$script:restartPending=$restart
      Show-Notice $(if($restart){'Restart requested. Connected clients will need to rejoin.'}else{'Safe shutdown requested.'})
      return $true
    }catch{Show-Notice "Stop refused: $($_.Exception.Message). Finish the match or generation first.";return $false}
    finally{$script:busy=$false;Update-Controls}
  }
  # Identify only this installation's absolute Node entry points, the managed child,
  # and a verified Play Box status PID listening on our configured port.
  function Find-PlayBoxServers{
    $nodes=@(Get-CimInstance Win32_Process -Filter "Name='node.exe'" -ErrorAction Stop)
    $entries=@('server.js','launcher-server.js') | ForEach-Object {[regex]::Escape((Join-Path $script:appRoot $_))}
    $pattern='(?i)(?:^|\s|")(?:(?:'+($entries -join '|')+'))(?:"|\s|$)'
    $reported=Read-Status
    $portOwners=@()
    if($reported){
      try{$portOwners=@(Get-NetTCPConnection -LocalPort $script:serverPort -State Listen -ErrorAction Stop | Select-Object -ExpandProperty OwningProcess)}catch{}
    }
    foreach($n in $nodes){
      $managed=$script:serverProcess -and -not $script:serverProcess.HasExited -and $n.ProcessId -eq $script:serverProcess.Id
      $absolute=$n.CommandLine -match $pattern
      $verified=$reported -and $n.ProcessId -eq [int]$reported.pid -and $portOwners -contains $n.ProcessId -and $n.CommandLine -match '(?i)(?:^|[\\/\s"])(?:launcher-server|server)\.js(?:"|\s|$)'
      if($managed -or $absolute -or $verified){$n}
    }
  }
  function End-AllServers([switch]$Confirmed){
    if($script:busy){return}
    try{$targets=@(Find-PlayBoxServers)}catch{Show-Notice "Cannot inspect server processes: $($_.Exception.Message)";return}
    if(-not $targets.Count){Show-Notice 'No identifiable Play Box servers found. Unrelated processes were left alone.';return}
    if(-not $Confirmed){
      $answer=[Windows.MessageBox]::Show("Force stop $($targets.Count) identified Play Box server(s) and their workers? Active games and unfinished voice generation will be interrupted. Saved audio and statistics are not deleted.",'Emergency shutdown',[Windows.MessageBoxButton]::YesNo,[Windows.MessageBoxImage]::Warning)
      if($answer -ne [Windows.MessageBoxResult]::Yes){return}
    }
    $script:busy=$true;$script:restartPending=$false;$script:closing=$false
    $ended=0;$failed=0
    try{
      foreach($target in $targets){
        # Revalidate PID and creation time immediately before terminating the tree.
        $current=Get-CimInstance Win32_Process -Filter "ProcessId=$($target.ProcessId)" -ErrorAction SilentlyContinue
        if(-not $current){$ended++;continue}
        if($current.CreationDate -ne $target.CreationDate -or $current.CommandLine -ne $target.CommandLine){$failed++;continue}
        $null=& "$env:SystemRoot\System32\taskkill.exe" /PID $target.ProcessId /T /F 2>&1
        if($LASTEXITCODE -eq 0){$ended++}else{$failed++}
      }
      $script:starting=$false;$script:stopping=$false
    }catch{Show-Notice "Emergency shutdown error: $($_.Exception.Message)";return}
    finally{$script:busy=$false}
    Refresh-Status
    if(Test-ServerPortFree){Show-Notice "Emergency shutdown: $ended stopped, $failed failed. Start to open a fresh server."}else{Show-Notice "Emergency shutdown: $ended stopped, $failed failed. Port $script:serverPort is still occupied; wait briefly before Start."}
  }
  function Check-Update([switch]$Quiet){
    if($script:busy -or -not $script:ui.UpdateButton.IsEnabled){return}
    if($SelfTest){$script:updateTestClicks++;Show-Notice 'Update button handler reached.';return}
    if($script:updateProbe){Show-Notice 'An update check is already running. See update status.';return}
    if([DateTime]::UtcNow -lt $script:githubCooldownUntil){Show-Notice $script:updateCheckDetail;return}
    Show-Notice 'Checking GitHub for updates...'
    $script:updateCheckState='checking';Render-UpdateCheck
    $script:busy=$true
    $approved=$false
    try{
      $result=& $script:queryUpdate $script:appRoot
      Complete-UpdateCheck $result
      $sha=[string]$result.sha
      if($result.status -eq 'current'){if(-not $Quiet){Show-Notice "Up to date ($($sha.Substring(0,8))).";[void][Windows.MessageBox]::Show('You are already running the latest LAN build.','Play Box updates')};return}
      if($result.status -ne 'available'){
        $message=switch($result.status){'pending'{'Latest LAN build is awaiting verification.'};'failed'{'Latest LAN build failed verification.'};default{"Could not check GitHub: $($result.detail)"}}
        Show-Notice $message
        if(-not $Quiet){[void][Windows.MessageBox]::Show("$message Your current installation has not been changed.",'Play Box updates')}
        return
      }
      if($Quiet){Show-Notice "Verified update $($sha.Substring(0,8)) available. Select Updates to install.";return}
      $reply=[Windows.MessageBox]::Show("Install verified LAN build $($sha.Substring(0,8))? The launcher will close, back up application files, update and reopen. Connected devices will reconnect automatically. If an active game cannot be safely resumed, everyone will return to the lobby. Your saved voices, logos, game data and AI installations will be kept.",'Play Box update',[Windows.MessageBoxButton]::YesNo)
      if($reply -eq [Windows.MessageBoxResult]::Yes){$script:updateSha=$sha;$approved=$true}
    }catch{if(-not $Quiet){Show-Notice "Update check failed: $($_.Exception.Message)";[void][Windows.MessageBox]::Show("Could not check GitHub: $($_.Exception.Message)",'Play Box updates')}}
    finally{$script:busy=$false;Update-Controls;Render-UpdateCheck}
    if($approved){
      $script:serverState=Read-Status
      if($script:serverState){
        if(-not (Is-OwnServer) -or ($script:serverState.matchActive -and $script:operatingMode -ne 'Development') -or $script:serverState.generating){$script:updateSha=$null;Show-Notice 'Update cancelled: server is external or in use.';Update-Controls;return}
        if(-not (Stop-Server $false)){$script:updateSha=$null;Update-Controls}
      }elseif($script:serverProcess -or -not (Test-ServerPortFree)){$script:updateSha=$null;Show-Notice 'Update cancelled: local server has not stopped.';Update-Controls}
      else{Begin-Update}
    }
  }
  function Begin-Update{
    if(-not $script:updateSha){return}
    try{
      $deadline=[DateTime]::UtcNow.AddSeconds(8);while(-not (Test-ServerPortFree) -and [DateTime]::UtcNow -lt $deadline){Start-Sleep -Milliseconds 200}
      if(-not (Test-ServerPortFree)){throw 'The configured server port is still occupied.'}
      $helper=Join-Path ([IO.Path]::GetTempPath()) ('PAV-update-'+[Guid]::NewGuid().ToString('N')+'.ps1')
      Copy-Item -LiteralPath (Join-Path $script:appRoot 'Update Play Box.ps1') -Destination $helper -ErrorAction Stop
      $arg='-NoProfile -STA -WindowStyle Hidden -ExecutionPolicy Bypass -File "'+$helper+'" -Root "'+$script:appRoot+'" -Sha '+$script:updateSha+' -ParentPid '+$PID+' -Port '+$script:serverPort
      Start-Process -FilePath (Join-Path $PSHOME 'powershell.exe') -ArgumentList $arg -WindowStyle Hidden
      $script:updateSha=$null;$script:window.Close()
    }catch{$script:updateSha=$null;Show-Notice "Cannot start update: $($_.Exception.Message)";Update-Controls}
  }
  function Open-Folder([string]$directory){
    try{[void](New-Item -ItemType Directory -Path $directory -Force);Start-Process explorer.exe -ArgumentList ('"'+$directory+'"')}catch{Show-Notice $_.Exception.Message}
  }
  $script:ui.UpdateButton.Add_Click({Check-Update})
  $script:ui.CheckNowButton.Add_Click({Request-UpdateCheck})
  $script:ui.VerificationButton.Add_Click({Show-VerificationReport})
  $script:ui.InventoryRefresh.Add_Click({Refresh-Inventory -Force})
  $script:ui.GamesTab.Add_Click({Select-InventoryTab 'games'})
  $script:ui.SystemsTab.Add_Click({Select-InventoryTab 'systems'})
  $script:ui.ServerTab.Add_Click({Select-InventoryTab 'server'})
  Select-InventoryTab 'games'
  $script:ui.EndAllButton.Add_Click({End-AllServers})
  $script:ui.StartButton.Add_Click({Start-Server})
  $script:ui.StopButton.Add_Click({[void](Stop-Server $false)})
  $script:ui.RestartButton.Add_Click({[void](Stop-Server $true)})
  $script:ui.LobbyButton.Add_Click({Start-Process "$script:baseUrl/tv"})
  $script:ui.DevicesButton.Add_Click({Start-Process "$script:baseUrl/admin/devices"})
  $script:ui.StudioButton.Add_Click({Start-Process "$script:baseUrl/admin/voices"})
  $script:ui.SamplesButton.Add_Click({$p=Join-Path $script:appRoot 'Voice Samples';if($env:PAV_VOICE_SAMPLES){$p=$env:PAV_VOICE_SAMPLES;if(-not [IO.Path]::IsPathRooted($p)){$p=Join-Path $script:appRoot $p}};Open-Folder $p})
  $script:ui.DataButton.Add_Click({Open-Folder $script:appRoot})
  $script:ui.LogsButton.Add_Click({
    $choice=[Windows.MessageBox]::Show("Export recent anonymised session diagnostics as a ZIP? Choose No to open the local logs folder (including raw console logs).",'Session logs',[Windows.MessageBoxButton]::YesNoCancel,[Windows.MessageBoxImage]::Question)
    if($choice -eq [Windows.MessageBoxResult]::No){Open-Folder $script:logDirectory;return}
    if($choice -ne [Windows.MessageBoxResult]::Yes){return}
    try{
      $files=@(Get-ChildItem -LiteralPath $script:logDirectory -Filter 'session-*.jsonl' -File | Select-Object -ExpandProperty FullName)
      if(-not $files.Count){Show-Notice 'No session diagnostic logs yet.';return}
      $save=[Microsoft.Win32.SaveFileDialog]::new();$save.Filter='ZIP archive (*.zip)|*.zip';$save.FileName='PlayBox-diagnostics-'+(Get-Date -Format 'yyyyMMdd-HHmmss')+'.zip';$save.AddExtension=$true;$save.DefaultExt='.zip'
      if($save.ShowDialog() -eq $true){Compress-Archive -LiteralPath $files -DestinationPath $save.FileName -Force;Show-Notice 'Session diagnostics exported. Share the ZIP only when you choose.'}
    }catch{Show-Notice ('Log export failed: '+$_.Exception.Message)}
  })
  $script:ui.CopyAddress.Add_Click({if($script:joinUrls.Count){try{[Windows.Clipboard]::SetText([string]$script:joinUrls[$script:joinIndex]);Show-Notice 'LAN address copied.'}catch{Show-Notice $_.Exception.Message}}})
  $script:ui.NextAddress.Add_Click({if($script:joinUrls.Count -gt 1){$script:joinIndex=($script:joinIndex+1)%$script:joinUrls.Count;Render-Join}})
  $script:ui.NightRadio.Add_Checked({Set-OperatingMode 'Games Night'})
  $script:ui.DevRadio.Add_Checked({Set-OperatingMode 'Development'})
  $script:window.Add_Closing({
    param($sender,$e)
    if(-not $SelfTest){try{[void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($script:windowPreferences));$bounds=$script:window.RestoreBounds;$w=if($bounds.Width -gt 0){$bounds.Width}else{$script:window.Width};$h=if($bounds.Height -gt 0){$bounds.Height}else{$script:window.Height};@{Width=$w;Height=$h;Maximized=($script:window.WindowState -eq 'Maximized')} | ConvertTo-Json -Compress | Set-Content -LiteralPath $script:windowPreferences -Encoding UTF8}catch{}}
    if($script:serverProcess -and -not $script:serverProcess.HasExited){
      $e.Cancel=$true
      if($script:stopping){return}
      if(-not (Is-OwnServer)){Show-Notice 'Server is still starting or not responding. Check logs; launcher stays open.';return}
      if($script:serverState.matchActive -or $script:serverState.generating){Show-Notice 'Finish the active match or voice generation before closing.';return}
      $r=[Windows.MessageBox]::Show('Stop the server and close Play Box?','Park Ave Play Box',[Windows.MessageBoxButton]::YesNo)
      if($r -eq [Windows.MessageBoxResult]::Yes -and (Stop-Server $false)){$script:closing=$true}
    }
  })
  Update-Controls
  if($SelfTest){
    function Await-State([scriptblock]$predicate){
      $deadline=[DateTime]::UtcNow.AddSeconds(25)
      do{Refresh-Status;if(& $predicate){return};Start-Sleep -Milliseconds 300}while([DateTime]::UtcNow -lt $deadline)
      if(Test-Path -LiteralPath $script:stdoutPath){Get-Content -LiteralPath $script:stdoutPath -Tail 15 | Write-Host};if(Test-Path -LiteralPath $script:stderrPath){Get-Content -LiteralPath $script:stderrPath -Tail 15 | Write-Host};throw "Launcher smoke test timed out: $($script:ui.Notice.Text) | $script:lastStatusError"
    }
    if($script:window.MinWidth -ne 1000 -or $script:window.MinHeight -ne 680 -or -not $script:window.FindName('Dashboard')){throw 'Compact layout invalid'}
    if($script:operatingMode -ne 'Games Night' -or $script:ui.RestartButton.IsEnabled){throw 'Default mode invalid'}
    if(-not [IO.Path]::IsPathRooted($script:logDirectory)){throw 'Log path invalid'}
    if(-not (Test-Path -LiteralPath (Join-Path $script:appRoot 'Park Ave Play Box.lnk') -PathType Leaf)){throw 'Launcher shortcut was not created'}
    Start-Server;Await-State {Is-OwnServer}
    if($script:ui.ServerValue.Text -ne 'Running' -or -not $script:ui.StopButton.IsEnabled -or $script:ui.RestartButton.IsEnabled){throw 'Running controls invalid'}
    if(-not $script:ui.UpdateButton.IsEnabled){throw 'Update button should be available when lobby is idle'}
    $script:ui.UpdateButton.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:updateTestClicks -ne 1){throw 'Updates button click did not reach update handler'}
    Set-UpdateIndicator ('a'*40);if($script:ui.UpdateButton.Content -ne 'Update ready' -or $script:ui.UpdateButton.Background.Color.ToString() -ne '#FF21764D'){throw 'Update ready indicator failed'}
    Set-UpdateIndicator '';if($script:ui.UpdateButton.Content -ne 'Updates'){throw 'Update indicator did not clear'}
    Refresh-Inventory -Force;if($script:ui.InventoryList.Items.Count -ne 5 -or $script:ui.InventoryList.Columns[4].Visibility -ne 'Visible'){throw 'Game inventory missing rows'}
    $script:ui.SystemsTab.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:ui.InventoryList.Items.Count -ne 4 -or $script:ui.InventoryList.Columns[4].Visibility -ne 'Collapsed'){throw 'Systems inventory filter failed'}
    $script:ui.ServerTab.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:ui.InventoryList.Items.Count -ne 2 -or @($script:ui.InventoryList.ItemsSource|Where-Object {$_.Status -eq 'Running'}).Count -ne 2){throw 'Server inventory health failed'}
    $script:ui.GamesTab.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:ui.InventoryList.Items.Count -ne 5){throw 'Game inventory filter failed'}
    $script:lastProbe=[DateTime]::MinValue;$script:nextProbe=[DateTime]::MinValue
    Render-UpdateCheck
    if($script:ui.UpdateNext.Text -ne 'Automatic checks off'){throw 'Initial countdown sentinel failed'}
    $script:ui.DevRadio.IsChecked=$true
    if($script:operatingMode -ne 'Development' -or -not $script:ui.RestartButton.IsEnabled){throw 'Development mode failed'}
    if((Get-UpdateInterval) -ne 180){throw 'Development update interval invalid'}
    Complete-UpdateCheck @{status='pending';sha=('a'*40)}
    if($script:ui.UpdateStatus.Text -ne 'Awaiting verification' -or $script:ui.UpdateNext.Text -ne 'Automatic checks off' -or ($script:nextProbe-$script:lastProbe).TotalSeconds -ne 180){throw 'Pending result or countdown failed'}
    $retryAt=[DateTime]::UtcNow.AddMinutes(10)
    Complete-UpdateCheck @{status='limited';retryUtc=$retryAt;detail='HTTP 403'}
    if($script:ui.UpdateStatus.Text -ne 'GitHub cooldown' -or $script:ui.CheckNowButton.IsEnabled -or $script:nextProbe -ne $retryAt -or $script:ui.UpdateNext.Text -notlike 'Next check in:*'){throw 'Rate limit cooldown failed'}
    Complete-UpdateCheck @{status='pending';sha=('a'*40);summary='3/8 reported steps complete';report='Pending job'}
    if($script:ui.UpdateNext.Text -notlike 'Next check in:*' -or -not $script:ui.VerificationButton.IsEnabled -or $script:ui.VerificationSummary.Text -ne '3/8 reported steps complete'){throw 'Pending verification progress failed'}
    Complete-UpdateCheck @{status='failed';sha=('a'*40);summary='Failed: browser tests';report='ERR_ASSERTION';url='https://github.com/philiphughes86-del/Park-Ave-Play-Box/actions/runs/123'}
    if($script:ui.UpdateStatus.Text -ne 'Build failed verification' -or $script:availableSha -or -not $script:ui.VerificationButton.IsEnabled -or $script:ui.VerificationSummary.Text -ne 'Failed: browser tests' -or $script:verificationReport -ne 'ERR_ASSERTION'){throw 'Failed build report or install gate failed'}
    Complete-UpdateCheck @{status='available';sha=('a'*40);title='Sheep Farm Background';notes='Sheep v1.1.2; new farm artwork'}
    if($script:ui.UpdateStatus.Text -ne ("Update Ready $([char]0x2014) Sheep Farm Background") -or $script:ui.UpdateButton.Content -ne 'Update ready' -or $script:ui.UpdateStatus.ToolTip -notlike '*Sheep v1.1.2*' -or $script:ui.UpdateButton.ToolTip -notlike ('*'+('a'*40)+'*')){throw 'Available result or release notes failed'}
    $script:ui.NightRadio.IsChecked=$true
    if((Get-UpdateInterval) -ne 300 -or ($script:nextProbe-$script:lastProbe).TotalSeconds -ne 300){throw 'Games Night interval invalid'}
    $script:ui.CheckNowButton.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:checkNowTestClicks -ne 1 -or $script:ui.UpdateNext.Text -ne 'Automatic checks off'){throw 'Check now handler failed'}
    $script:ui.DevRadio.IsChecked=$true
    Complete-UpdateCheck @{status='current';sha=('a'*40)}
    if($script:ui.UpdateStatus.Text -ne 'Up to date' -or $script:ui.UpdateButton.Content -ne 'Updates'){throw 'Current build indicator failed'}
    $oldPid=$script:serverProcess.Id
    if(-not (Stop-Server $true)){throw 'Restart refused'}
    Await-State {(Is-OwnServer) -and $script:serverProcess.Id -ne $oldPid}
    if(-not (Stop-Server $false)){throw 'Stop refused'}
    Await-State {-not $script:serverProcess -and -not $script:serverState}
    if(-not $script:ui.StartButton.IsEnabled){throw 'Start control did not recover'}
    Start-Server;Await-State {Is-OwnServer}
    if(-not (@(Find-PlayBoxServers) | Where-Object {$_.ProcessId -eq $script:serverProcess.Id})){throw 'Managed process was not identified'}
    End-AllServers -Confirmed;Await-State {-not $script:serverProcess -and -not $script:serverState}
    Start-Server;Await-State {Is-OwnServer}
    if(-not (Stop-Server $false)){throw 'Stop after emergency restart refused'}
    Await-State {-not $script:serverProcess -and -not $script:serverState}
    Write-Output 'Launcher WPF construction, shortcut creation, auto-start, mode, restart, stop, emergency shutdown and fresh start smoke test passed.'
  }else{
    $script:pollTimer=[Windows.Threading.DispatcherTimer]::new();$script:pollTimer.Interval=[TimeSpan]::FromSeconds(2)
    $script:pollTimer.Add_Tick({try{Refresh-Status;if($script:closing -and -not $script:serverProcess){$script:window.Close()}}catch{Show-Notice $_.Exception.Message}})
    $script:updateTimer=[Windows.Threading.DispatcherTimer]::new();$script:updateTimer.Interval=[TimeSpan]::FromSeconds(1)
    $script:updateTimer.Add_Tick({try{Refresh-UpdateIndicator}catch{Show-Notice $_.Exception.Message}})
    $script:window.Add_ContentRendered({$script:pollTimer.Start();$script:updateTimer.Start();Refresh-Status;if(-not $NoAutoStart -and -not $script:serverState){Start-Server};Request-UpdateCheck})
    [void]$script:window.ShowDialog()
  }
}finally{
  if($script:pollTimer){$script:pollTimer.Stop()}
  if($script:updateTimer){$script:updateTimer.Stop()}
  if($script:updateProbe){try{$script:updateProbe.Stop()}catch{};$script:updateProbe.Dispose()}
  if($SelfTest -and $script:serverProcess -and -not $script:serverProcess.HasExited){$script:serverProcess.Kill();$script:serverProcess.WaitForExit()}
  $mutex.ReleaseMutex();$mutex.Dispose()
}
){$id=''}
    if($id -ne $script:remoteRequestId){
      $script:remoteRequestId=$id
      if($id){$script:manualUpdateRequested=$true;$script:nextProbe=[DateTime]::MinValue;$script:autoRetryAt=[DateTime]::MinValue}
    }
  }
  function Try-AutoInstall{
    if($SelfTest -or (-not $script:autoArmed -and -not $script:remoteRequestId) -or $script:busy -or $script:starting -or $script:stopping -or $script:closing -or $script:updateSha -or $script:updateProbe -or $script:manualUpdateRequested -or $script:updateCheckState -ne 'available' -or $script:availableSha -notmatch '^[a-f0-9]{40}
    if($script:busy -or -not $script:ui.UpdateButton.IsEnabled){return}
    if($SelfTest){$script:updateTestClicks++;Show-Notice 'Update button handler reached.';return}
    if($script:updateProbe){Show-Notice 'An update check is already running. See update status.';return}
    if([DateTime]::UtcNow -lt $script:githubCooldownUntil){Show-Notice $script:updateCheckDetail;return}
    Show-Notice 'Checking GitHub for updates...'
    $script:updateCheckState='checking';Render-UpdateCheck
    $script:busy=$true
    $approved=$false
    try{
      $result=& $script:queryUpdate $script:appRoot
      Complete-UpdateCheck $result
      $sha=[string]$result.sha
      if($result.status -eq 'current'){if(-not $Quiet){Show-Notice "Up to date ($($sha.Substring(0,8))).";[void][Windows.MessageBox]::Show('You are already running the latest LAN build.','Play Box updates')};return}
      if($result.status -ne 'available'){
        $message=switch($result.status){'pending'{'Latest LAN build is awaiting verification.'};'failed'{'Latest LAN build failed verification.'};default{"Could not check GitHub: $($result.detail)"}}
        Show-Notice $message
        if(-not $Quiet){[void][Windows.MessageBox]::Show("$message Your current installation has not been changed.",'Play Box updates')}
        return
      }
      if($Quiet){Show-Notice "Verified update $($sha.Substring(0,8)) available. Select Updates to install.";return}
      $reply=[Windows.MessageBox]::Show("Install verified LAN build $($sha.Substring(0,8))? The launcher will close, back up application files, update and reopen. Connected devices will reconnect automatically. If an active game cannot be safely resumed, everyone will return to the lobby. Your saved voices, logos, game data and AI installations will be kept.",'Play Box update',[Windows.MessageBoxButton]::YesNo)
      if($reply -eq [Windows.MessageBoxResult]::Yes){$script:updateSha=$sha;$approved=$true}
    }catch{if(-not $Quiet){Show-Notice "Update check failed: $($_.Exception.Message)";[void][Windows.MessageBox]::Show("Could not check GitHub: $($_.Exception.Message)",'Play Box updates')}}
    finally{$script:busy=$false;Update-Controls;Render-UpdateCheck}
    if($approved){
      $script:serverState=Read-Status
      if($script:serverState){
        if(-not (Is-OwnServer) -or ($script:serverState.matchActive -and $script:operatingMode -ne 'Development') -or $script:serverState.generating){$script:updateSha=$null;Show-Notice 'Update cancelled: server is external or in use.';Update-Controls;return}
        if(-not (Stop-Server $false)){$script:updateSha=$null;Update-Controls}
      }elseif($script:serverProcess -or -not (Test-ServerPortFree)){$script:updateSha=$null;Show-Notice 'Update cancelled: local server has not stopped.';Update-Controls}
      else{Begin-Update}
    }
  }
  function Begin-Update{
    if(-not $script:updateSha){return}
    try{
      $deadline=[DateTime]::UtcNow.AddSeconds(8);while(-not (Test-ServerPortFree) -and [DateTime]::UtcNow -lt $deadline){Start-Sleep -Milliseconds 200}
      if(-not (Test-ServerPortFree)){throw 'The configured server port is still occupied.'}
      $helper=Join-Path ([IO.Path]::GetTempPath()) ('PAV-update-'+[Guid]::NewGuid().ToString('N')+'.ps1')
      Copy-Item -LiteralPath (Join-Path $script:appRoot 'Update Play Box.ps1') -Destination $helper -ErrorAction Stop
      $arg='-NoProfile -STA -WindowStyle Hidden -ExecutionPolicy Bypass -File "'+$helper+'" -Root "'+$script:appRoot+'" -Sha '+$script:updateSha+' -ParentPid '+$PID+' -Port '+$script:serverPort
      Start-Process -FilePath (Join-Path $PSHOME 'powershell.exe') -ArgumentList $arg -WindowStyle Hidden
      $script:updateSha=$null;$script:window.Close()
    }catch{$script:updateSha=$null;Show-Notice "Cannot start update: $($_.Exception.Message)";Update-Controls}
  }
  function Open-Folder([string]$directory){
    try{[void](New-Item -ItemType Directory -Path $directory -Force);Start-Process explorer.exe -ArgumentList ('"'+$directory+'"')}catch{Show-Notice $_.Exception.Message}
  }
  $script:ui.UpdateButton.Add_Click({Check-Update})
  $script:ui.CheckNowButton.Add_Click({Request-UpdateCheck})
  $script:ui.VerificationButton.Add_Click({Show-VerificationReport})
  $script:ui.InventoryRefresh.Add_Click({Refresh-Inventory -Force})
  $script:ui.GamesTab.Add_Click({Select-InventoryTab 'games'})
  $script:ui.SystemsTab.Add_Click({Select-InventoryTab 'systems'})
  $script:ui.ServerTab.Add_Click({Select-InventoryTab 'server'})
  Select-InventoryTab 'games'
  $script:ui.EndAllButton.Add_Click({End-AllServers})
  $script:ui.StartButton.Add_Click({Start-Server})
  $script:ui.StopButton.Add_Click({[void](Stop-Server $false)})
  $script:ui.RestartButton.Add_Click({[void](Stop-Server $true)})
  $script:ui.LobbyButton.Add_Click({Start-Process "$script:baseUrl/tv"})
  $script:ui.DevicesButton.Add_Click({Start-Process "$script:baseUrl/admin/devices"})
  $script:ui.StudioButton.Add_Click({Start-Process "$script:baseUrl/admin/voices"})
  $script:ui.SamplesButton.Add_Click({$p=Join-Path $script:appRoot 'Voice Samples';if($env:PAV_VOICE_SAMPLES){$p=$env:PAV_VOICE_SAMPLES;if(-not [IO.Path]::IsPathRooted($p)){$p=Join-Path $script:appRoot $p}};Open-Folder $p})
  $script:ui.DataButton.Add_Click({Open-Folder $script:appRoot})
  $script:ui.LogsButton.Add_Click({
    $choice=[Windows.MessageBox]::Show("Export recent anonymised session diagnostics as a ZIP? Choose No to open the local logs folder (including raw console logs).",'Session logs',[Windows.MessageBoxButton]::YesNoCancel,[Windows.MessageBoxImage]::Question)
    if($choice -eq [Windows.MessageBoxResult]::No){Open-Folder $script:logDirectory;return}
    if($choice -ne [Windows.MessageBoxResult]::Yes){return}
    try{
      $files=@(Get-ChildItem -LiteralPath $script:logDirectory -Filter 'session-*.jsonl' -File | Select-Object -ExpandProperty FullName)
      if(-not $files.Count){Show-Notice 'No session diagnostic logs yet.';return}
      $save=[Microsoft.Win32.SaveFileDialog]::new();$save.Filter='ZIP archive (*.zip)|*.zip';$save.FileName='PlayBox-diagnostics-'+(Get-Date -Format 'yyyyMMdd-HHmmss')+'.zip';$save.AddExtension=$true;$save.DefaultExt='.zip'
      if($save.ShowDialog() -eq $true){Compress-Archive -LiteralPath $files -DestinationPath $save.FileName -Force;Show-Notice 'Session diagnostics exported. Share the ZIP only when you choose.'}
    }catch{Show-Notice ('Log export failed: '+$_.Exception.Message)}
  })
  $script:ui.CopyAddress.Add_Click({if($script:joinUrls.Count){try{[Windows.Clipboard]::SetText([string]$script:joinUrls[$script:joinIndex]);Show-Notice 'LAN address copied.'}catch{Show-Notice $_.Exception.Message}}})
  $script:ui.NextAddress.Add_Click({if($script:joinUrls.Count -gt 1){$script:joinIndex=($script:joinIndex+1)%$script:joinUrls.Count;Render-Join}})
  $script:ui.NightRadio.Add_Checked({Set-OperatingMode 'Games Night'})
  $script:ui.DevRadio.Add_Checked({Set-OperatingMode 'Development'})
  $script:window.Add_Closing({
    param($sender,$e)
    if(-not $SelfTest){try{[void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($script:windowPreferences));$bounds=$script:window.RestoreBounds;$w=if($bounds.Width -gt 0){$bounds.Width}else{$script:window.Width};$h=if($bounds.Height -gt 0){$bounds.Height}else{$script:window.Height};@{Width=$w;Height=$h;Maximized=($script:window.WindowState -eq 'Maximized')} | ConvertTo-Json -Compress | Set-Content -LiteralPath $script:windowPreferences -Encoding UTF8}catch{}}
    if($script:serverProcess -and -not $script:serverProcess.HasExited){
      $e.Cancel=$true
      if($script:stopping){return}
      if(-not (Is-OwnServer)){Show-Notice 'Server is still starting or not responding. Check logs; launcher stays open.';return}
      if($script:serverState.matchActive -or $script:serverState.generating){Show-Notice 'Finish the active match or voice generation before closing.';return}
      $r=[Windows.MessageBox]::Show('Stop the server and close Play Box?','Park Ave Play Box',[Windows.MessageBoxButton]::YesNo)
      if($r -eq [Windows.MessageBoxResult]::Yes -and (Stop-Server $false)){$script:closing=$true}
    }
  })
  Update-Controls
  if($SelfTest){
    function Await-State([scriptblock]$predicate){
      $deadline=[DateTime]::UtcNow.AddSeconds(25)
      do{Refresh-Status;if(& $predicate){return};Start-Sleep -Milliseconds 300}while([DateTime]::UtcNow -lt $deadline)
      if(Test-Path -LiteralPath $script:stdoutPath){Get-Content -LiteralPath $script:stdoutPath -Tail 15 | Write-Host};if(Test-Path -LiteralPath $script:stderrPath){Get-Content -LiteralPath $script:stderrPath -Tail 15 | Write-Host};throw "Launcher smoke test timed out: $($script:ui.Notice.Text) | $script:lastStatusError"
    }
    if($script:window.MinWidth -ne 1000 -or $script:window.MinHeight -ne 680 -or -not $script:window.FindName('Dashboard')){throw 'Compact layout invalid'}
    if($script:operatingMode -ne 'Games Night' -or $script:ui.RestartButton.IsEnabled){throw 'Default mode invalid'}
    if(-not [IO.Path]::IsPathRooted($script:logDirectory)){throw 'Log path invalid'}
    if(-not (Test-Path -LiteralPath (Join-Path $script:appRoot 'Park Ave Play Box.lnk') -PathType Leaf)){throw 'Launcher shortcut was not created'}
    Start-Server;Await-State {Is-OwnServer}
    if($script:ui.ServerValue.Text -ne 'Running' -or -not $script:ui.StopButton.IsEnabled -or $script:ui.RestartButton.IsEnabled){throw 'Running controls invalid'}
    if(-not $script:ui.UpdateButton.IsEnabled){throw 'Update button should be available when lobby is idle'}
    $script:ui.UpdateButton.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:updateTestClicks -ne 1){throw 'Updates button click did not reach update handler'}
    Set-UpdateIndicator ('a'*40);if($script:ui.UpdateButton.Content -ne 'Update ready' -or $script:ui.UpdateButton.Background.Color.ToString() -ne '#FF21764D'){throw 'Update ready indicator failed'}
    Set-UpdateIndicator '';if($script:ui.UpdateButton.Content -ne 'Updates'){throw 'Update indicator did not clear'}
    Refresh-Inventory -Force;if($script:ui.InventoryList.Items.Count -ne 5 -or $script:ui.InventoryList.Columns[4].Visibility -ne 'Visible'){throw 'Game inventory missing rows'}
    $script:ui.SystemsTab.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:ui.InventoryList.Items.Count -ne 4 -or $script:ui.InventoryList.Columns[4].Visibility -ne 'Collapsed'){throw 'Systems inventory filter failed'}
    $script:ui.ServerTab.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:ui.InventoryList.Items.Count -ne 2 -or @($script:ui.InventoryList.ItemsSource|Where-Object {$_.Status -eq 'Running'}).Count -ne 2){throw 'Server inventory health failed'}
    $script:ui.GamesTab.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:ui.InventoryList.Items.Count -ne 5){throw 'Game inventory filter failed'}
    $script:lastProbe=[DateTime]::MinValue;$script:nextProbe=[DateTime]::MinValue
    Render-UpdateCheck
    if($script:ui.UpdateNext.Text -ne 'Automatic checks off'){throw 'Initial countdown sentinel failed'}
    $script:ui.DevRadio.IsChecked=$true
    if($script:operatingMode -ne 'Development' -or -not $script:ui.RestartButton.IsEnabled){throw 'Development mode failed'}
    if((Get-UpdateInterval) -ne 180){throw 'Development update interval invalid'}
    Complete-UpdateCheck @{status='pending';sha=('a'*40)}
    if($script:ui.UpdateStatus.Text -ne 'Awaiting verification' -or $script:ui.UpdateNext.Text -ne 'Automatic checks off' -or ($script:nextProbe-$script:lastProbe).TotalSeconds -ne 180){throw 'Pending result or countdown failed'}
    $retryAt=[DateTime]::UtcNow.AddMinutes(10)
    Complete-UpdateCheck @{status='limited';retryUtc=$retryAt;detail='HTTP 403'}
    if($script:ui.UpdateStatus.Text -ne 'GitHub cooldown' -or $script:ui.CheckNowButton.IsEnabled -or $script:nextProbe -ne $retryAt -or $script:ui.UpdateNext.Text -notlike 'Next check in:*'){throw 'Rate limit cooldown failed'}
    Complete-UpdateCheck @{status='pending';sha=('a'*40);summary='3/8 reported steps complete';report='Pending job'}
    if($script:ui.UpdateNext.Text -notlike 'Next check in:*' -or -not $script:ui.VerificationButton.IsEnabled -or $script:ui.VerificationSummary.Text -ne '3/8 reported steps complete'){throw 'Pending verification progress failed'}
    Complete-UpdateCheck @{status='failed';sha=('a'*40);summary='Failed: browser tests';report='ERR_ASSERTION';url='https://github.com/philiphughes86-del/Park-Ave-Play-Box/actions/runs/123'}
    if($script:ui.UpdateStatus.Text -ne 'Build failed verification' -or $script:availableSha -or -not $script:ui.VerificationButton.IsEnabled -or $script:ui.VerificationSummary.Text -ne 'Failed: browser tests' -or $script:verificationReport -ne 'ERR_ASSERTION'){throw 'Failed build report or install gate failed'}
    Complete-UpdateCheck @{status='available';sha=('a'*40);title='Sheep Farm Background';notes='Sheep v1.1.2; new farm artwork'}
    if($script:ui.UpdateStatus.Text -ne ("Update Ready $([char]0x2014) Sheep Farm Background") -or $script:ui.UpdateButton.Content -ne 'Update ready' -or $script:ui.UpdateStatus.ToolTip -notlike '*Sheep v1.1.2*' -or $script:ui.UpdateButton.ToolTip -notlike ('*'+('a'*40)+'*')){throw 'Available result or release notes failed'}
    $script:ui.NightRadio.IsChecked=$true
    if((Get-UpdateInterval) -ne 300 -or ($script:nextProbe-$script:lastProbe).TotalSeconds -ne 300){throw 'Games Night interval invalid'}
    $script:ui.CheckNowButton.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:checkNowTestClicks -ne 1 -or $script:ui.UpdateNext.Text -ne 'Automatic checks off'){throw 'Check now handler failed'}
    $script:ui.DevRadio.IsChecked=$true
    Complete-UpdateCheck @{status='current';sha=('a'*40)}
    if($script:ui.UpdateStatus.Text -ne 'Up to date' -or $script:ui.UpdateButton.Content -ne 'Updates'){throw 'Current build indicator failed'}
    $oldPid=$script:serverProcess.Id
    if(-not (Stop-Server $true)){throw 'Restart refused'}
    Await-State {(Is-OwnServer) -and $script:serverProcess.Id -ne $oldPid}
    if(-not (Stop-Server $false)){throw 'Stop refused'}
    Await-State {-not $script:serverProcess -and -not $script:serverState}
    if(-not $script:ui.StartButton.IsEnabled){throw 'Start control did not recover'}
    Start-Server;Await-State {Is-OwnServer}
    if(-not (@(Find-PlayBoxServers) | Where-Object {$_.ProcessId -eq $script:serverProcess.Id})){throw 'Managed process was not identified'}
    End-AllServers -Confirmed;Await-State {-not $script:serverProcess -and -not $script:serverState}
    Start-Server;Await-State {Is-OwnServer}
    if(-not (Stop-Server $false)){throw 'Stop after emergency restart refused'}
    Await-State {-not $script:serverProcess -and -not $script:serverState}
    Write-Output 'Launcher WPF construction, shortcut creation, auto-start, mode, restart, stop, emergency shutdown and fresh start smoke test passed.'
  }else{
    $script:pollTimer=[Windows.Threading.DispatcherTimer]::new();$script:pollTimer.Interval=[TimeSpan]::FromSeconds(2)
    $script:pollTimer.Add_Tick({try{Refresh-Status;if($script:closing -and -not $script:serverProcess){$script:window.Close()}}catch{Show-Notice $_.Exception.Message}})
    $script:updateTimer=[Windows.Threading.DispatcherTimer]::new();$script:updateTimer.Interval=[TimeSpan]::FromSeconds(1)
    $script:updateTimer.Add_Tick({try{Refresh-UpdateIndicator}catch{Show-Notice $_.Exception.Message}})
    $script:window.Add_ContentRendered({$script:pollTimer.Start();$script:updateTimer.Start();Refresh-Status;if(-not $NoAutoStart -and -not $script:serverState){Start-Server};Request-UpdateCheck})
    [void]$script:window.ShowDialog()
  }
}finally{
  if($script:pollTimer){$script:pollTimer.Stop()}
  if($script:updateTimer){$script:updateTimer.Stop()}
  if($script:updateProbe){try{$script:updateProbe.Stop()}catch{};$script:updateProbe.Dispose()}
  if($SelfTest -and $script:serverProcess -and -not $script:serverProcess.HasExited){$script:serverProcess.Kill();$script:serverProcess.WaitForExit()}
  $mutex.ReleaseMutex();$mutex.Dispose()
}
){$quota[$pair[0]]=$val}}}catch{}}
    function Get-GitHubJson([string]$uri){$response=Invoke-WebRequest -UseBasicParsing -Uri $uri -Headers $headers -TimeoutSec 6;Read-Quota $response;$quota.auth=if($headers.Authorization){'Authenticated'}else{'Unauthenticated'};return ($response.Content|ConvertFrom-Json)}
    function With-Quota($data){$data.quota=$quota;return $data}
    try{
      [Net.ServicePointManager]::SecurityProtocol=[Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
      $headers=@{'User-Agent'='Park-Ave-Play-Box-Launcher';Accept='application/vnd.github+json'}
      # Optional read-only token encrypted for the current Windows user with DPAPI.
      $tokenFile=Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'ParkAvePlayBox\github-token.dpapi'
      if(Test-Path -LiteralPath $tokenFile){
        try{$secret=(Get-Content -LiteralPath $tokenFile -Raw).Trim()|ConvertTo-SecureString;$credential=[System.Management.Automation.PSCredential]::new('github',$secret);$headers.Authorization='Bearer '+$credential.GetNetworkCredential().Password;$secret.Dispose();$credential=$null}
        catch{return @{status='error';sha='';detail='Cannot read the locally encrypted GitHub token. Recreate it for this Windows user.'}}
      }
      $api='https://api.github.com/repos/philiphughes86-del/Park-Ave-Play-Box'
      $branch=Invoke-RestMethod -Uri "$api/branches/multiplayer-lan" -Headers $headers -TimeoutSec 6
      $sha=[string]$branch.commit.sha
      if($sha -notmatch '^[a-f0-9]{40}$'){throw 'Invalid LAN revision'}
      $installed='';$marker=Join-Path $root '.playbox-installed.json'
      if(Test-Path -LiteralPath $marker){try{$installed=(Get-Content -LiteralPath $marker -Raw|ConvertFrom-Json).sha}catch{}}
      if($installed -eq $sha){return @{status='current';sha=$sha}}
      $runs=Invoke-RestMethod -Uri "$api/actions/workflows/lan-tests.yml/runs?branch=multiplayer-lan&head_sha=$sha&event=push&per_page=10" -Headers $headers -TimeoutSec 6
      $matching=@($runs.workflow_runs|Where-Object {$_.head_sha -eq $sha})
      $passed=@($matching|Where-Object {$_.status -eq 'completed' -and $_.conclusion -eq 'success'})
      $active=@($matching|Where-Object {$_.status -ne 'completed'})
      $status=if($passed.Count){'available'}elseif($active.Count -or -not $matching.Count){'pending'}else{'failed'}
      $run=if($passed.Count){$passed[0]}elseif($active.Count){$active[0]}elseif($matching.Count){$matching[0]}else{$null}
      $message=[string]$branch.commit.commit.message
      $parts=$message -split '\r?\n',2
      $title=if($parts[0].Trim()){$parts[0].Trim()}else{'LAN update'}
      $notes=if($parts.Count -gt 1){$parts[1].Trim()}else{'No additional release notes supplied for this revision.'}
      $result=@{status=$status;sha=$sha;title=$title;notes=$notes;summary='Waiting for GitHub verification run';report="Revision: $sha`r`nNo workflow run reported yet."}
      if(-not $run){return $result}
      $result.url="https://github.com/philiphughes86-del/Park-Ave-Play-Box/actions/runs/$($run.id)"
      $result.summary="Verification: $($run.status) / $($run.conclusion)"
      $lines=@("Revision: $sha","Workflow run: $($run.id) (attempt $($run.run_attempt))","Status: $($run.status) / $($run.conclusion)","Run: $($result.url)")
      try{
        $start=[DateTimeOffset]::Parse([string]$run.run_started_at)
        $end=if($run.status -eq 'completed'){[DateTimeOffset]::Parse([string]$run.updated_at)}else{[DateTimeOffset]::UtcNow}
        $lines+="Elapsed at last check: $([Math]::Max(0,[int](($end-$start).TotalSeconds))) seconds"
      }catch{}
      # A successful workflow is already authoritative. Save diagnostic calls for pending/failed builds.
      if($status -eq 'available'){$result.report=$lines -join "`r`n";return $result}
      # Diagnostic API failures must not change the verified-install gate.
      try{
        $jobData=Invoke-RestMethod -Uri "$api/actions/runs/$($run.id)/jobs?per_page=100&filter=latest" -Headers $headers -TimeoutSec 6
        $jobs=@($jobData.jobs|Where-Object {$_})
        $steps=@($jobs|ForEach-Object {$_.steps}|Where-Object {$_ -and $_.name -notmatch '^Post Run |^Set up job$|^Complete job$'})
        $done=@($steps|Where-Object {$_.status -eq 'completed'}).Count
        $failed=@($steps|Where-Object {$_.conclusion -in @('failure','timed_out','action_required','cancelled')})
        $running=@($steps|Where-Object {$_.status -eq 'in_progress'})
        $failedJobs=@($jobs|Where-Object {$_.conclusion -in @('failure','timed_out','action_required','cancelled')})
        if($failed.Count){$result.summary="Failed: $($failed[0].name)"}
        elseif($failedJobs.Count){$result.summary="Failed: $($failedJobs[0].name) ($($failedJobs[0].conclusion))"}
        elseif($running.Count){$result.summary="$done/$($steps.Count) reported steps complete - $($running[0].name)"}
        elseif($steps.Count){$result.summary="$done/$($steps.Count) reported steps complete"}
        $lines+=@('',$result.summary)
        foreach($job in $jobs){
          $lines+=@('',"JOB: $($job.name) [$($job.status) / $($job.conclusion)]","Job log: $($result.url)/job/$($job.id)")
          foreach($step in @($job.steps|Where-Object {$_})){
            $state=if($step.conclusion){$step.conclusion}else{$step.status}
            $lines+="  [$state] $($step.name)"
          }
          if($job.conclusion -eq 'failure' -and $job.check_run_url -match '^https://api\.github\.com/repos/philiphughes86-del/Park-Ave-Play-Box/check-runs/\d+$'){
            try{
              $annotations=Invoke-RestMethod -Uri "$($job.check_run_url)/annotations?per_page=10" -Headers $headers -TimeoutSec 6
              foreach($annotation in @($annotations|Where-Object {$_.annotation_level -eq 'failure'})){
                $lines+="  Error: $($annotation.message)"
                if($annotation.path){$lines+="  Location: $($annotation.path):$($annotation.start_line)"}
              }
            }catch{$lines+='  Detailed annotations unavailable; open the job log above.'}
          }
        }
        if($status -eq 'failed'){$lines+=@('','Open the GitHub job log for complete test output and assertion details.')}
      }catch{$lines+=@('',"Step details unavailable: $($_.Exception.Message)",'Open the GitHub run for details.')}
      $result.report=$lines -join "`r`n"
      return $result
    }catch{
      $response=$_.Exception.Response
      $code=0
      if($response){try{$code=[int]$response.StatusCode}catch{}}
      if($code -eq 401){return @{status='error';sha='';detail='GitHub authentication rejected. Replace or remove the locally encrypted token.'}}
      if($code -in @(403,429)){
        $until=[DateTime]::UtcNow.AddMinutes(5)
        try{
          $remaining=[string]$response.Headers['X-RateLimit-Remaining']
          $reset=[long]0
          if($remaining -eq '0' -and [long]::TryParse([string]$response.Headers['X-RateLimit-Reset'],[ref]$reset)){
            $until=[DateTimeOffset]::FromUnixTimeSeconds($reset).UtcDateTime.AddSeconds(5)
          }
          $retry=[int]0
          if([int]::TryParse([string]$response.Headers['Retry-After'],[ref]$retry)){
            $retryAt=[DateTime]::UtcNow.AddSeconds([Math]::Max(60,$retry)+5)
            if($retryAt -gt $until){$until=$retryAt}
          }
        }catch{}
        if($until -lt [DateTime]::UtcNow.AddSeconds(60)){$until=[DateTime]::UtcNow.AddSeconds(60)}
        return @{status='limited';sha='';detail="GitHub HTTP $code. Automatic retry after $($until.ToLocalTime().ToString('HH:mm:ss')).";retryUtc=$until}
      }
      return @{status='error';sha='';detail=$_.Exception.Message}
    }
  }
  function Render-UpdateCheck{
    $now=[DateTime]::UtcNow
    $colour='#9DAEC9';$label='Not checked yet'
    switch($script:updateCheckState){
      'checking' {$label='Checking GitHub...'}
      'current' {$label='Up to date';$colour='#81E1B0'}
      'available' {$label=if($script:updateTitle){"Update Ready $([char]0x2014) $($script:updateTitle)"}else{'Update available'};$colour='#81E1B0'}
      'pending' {$label='Awaiting verification';$colour='#F4C779'}
      'failed' {$label='Build failed verification';$colour='#FF9292'}
      'limited' {$label='GitHub cooldown';$colour='#F4C779'}
      'error' {$label='Could not check GitHub';$colour='#F4C779'}
    }
    $script:ui.VerificationSummary.Text=if($script:verificationSummary){$script:verificationSummary}else{'No verification report yet'}
    $script:ui.VerificationSummary.ToolTip=$script:verificationReport
    $script:ui.VerificationButton.IsEnabled=[bool]$script:verificationReport
    $script:ui.UpdateStatus.Text=$label
    $script:ui.UpdateStatus.Foreground=Brush $colour
    $script:ui.UpdateDot.Fill=Brush $colour
    $script:ui.UpdateStatus.ToolTip=if($script:updateCheckState -eq 'available'){$script:ui.UpdateButton.ToolTip}elseif($script:updateCheckDetail){$script:updateCheckDetail}else{$label}
    $script:ui.UpdateLast.Text=if($script:lastProbe -eq [DateTime]::MinValue){'Last checked: --'}else{'Last checked: '+$script:lastProbe.ToLocalTime().ToString('HH:mm:ss')}
    $interval=Get-UpdateInterval
    $paused=$script:busy -or $script:stopping -or $script:updateSha -or $script:closing
    if($script:updateCheckState -eq 'checking'){$script:ui.UpdateNext.Text='Next check: after result';$script:ui.UpdateProgress.Value=0}
    elseif($script:updateCheckState -ne 'limited' -and $now -ge $script:githubCooldownUntil -and ($script:updateCheckState -ne 'pending' -or -not $script:verificationReport)){$script:ui.UpdateNext.Text='Automatic checks off';$script:ui.UpdateProgress.Value=0}
    elseif($paused){$script:ui.UpdateNext.Text='Manual checks temporarily paused';$script:ui.UpdateProgress.Value=0}
    else{
      $left=0
      if($script:nextProbe -gt $now){$left=[int][Math]::Ceiling(($script:nextProbe-$now).TotalSeconds)}
      $script:ui.UpdateNext.Text=if($left -eq 0){'Next check: due now'}else{('Next check in: {0:00}m {1:00}s' -f [int][Math]::Floor($left/60),($left%60))}
      $script:ui.UpdateProgress.Value=[Math]::Max(0,[Math]::Min(100,[double](100*(1-$left/$interval))))
    }
    $script:ui.CheckNowButton.IsEnabled=(-not $paused -and -not $script:updateProbe -and $script:updateCheckState -ne 'checking' -and $now -ge $script:githubCooldownUntil)
  }
  function Complete-UpdateCheck($result){
    $status=[string]$result.status;$sha=[string]$result.sha
    if($status -notin @('current','available','pending','failed','limited','error')){$status='error'}
    if($status -eq 'available' -and $sha -notmatch '^[a-f0-9]{40}$'){$status='error'}
    $script:updateCheckState=$status
    $script:updateTitle=[string]$result.title
    $script:updateNotes=[string]$result.notes
    $script:verificationReport=[string]$result.report
    $script:verificationSummary=[string]$result.summary
    $script:verificationUrl=[string]$result.url
    $script:updateCheckDetail=if($result.detail){[string]$result.detail}elseif($sha){"GitHub revision: $sha"}else{''}
    $script:lastProbe=[DateTime]::UtcNow
    $script:nextProbe=$script:lastProbe.AddSeconds((Get-UpdateInterval))
    if($status -eq 'limited'){
      $script:githubCooldownUntil=if($result.retryUtc){[DateTime]$result.retryUtc}else{$script:lastProbe.AddMinutes(5)}
      $script:nextProbe=$script:githubCooldownUntil
    }else{$script:githubCooldownUntil=[DateTime]::MinValue}
    Set-UpdateIndicator $(if($status -eq 'available'){$sha}else{''})
    Render-UpdateCheck
  }
  function Show-VerificationReport{
    if(-not $script:verificationReport){return}
    $dialog=[Windows.Window]::new();$dialog.Title='Play Box - build verification'
    $dialog.Owner=$script:window;$dialog.WindowStartupLocation='CenterOwner';$dialog.Width=770;$dialog.Height=530
    $dialog.MinWidth=460;$dialog.MinHeight=300;$dialog.Background=Brush '#101522';$dialog.Foreground=Brush '#F1F5FC'
    $panel=[Windows.Controls.DockPanel]::new();$panel.Margin=[Windows.Thickness]::new(12)
    $buttons=[Windows.Controls.StackPanel]::new();$buttons.Orientation='Horizontal'
    [Windows.Controls.DockPanel]::SetDock($buttons,'Bottom')
    $snapshot=$script:verificationReport;$url=$script:verificationUrl
    $copy=[Windows.Controls.Button]::new();$copy.Content='Copy error / report';$copy.Padding=[Windows.Thickness]::new(12,6,12,6);$copy.Margin=[Windows.Thickness]::new(0,8,8,0)
    $copy.Add_Click(({try{[Windows.Clipboard]::SetText($snapshot);$copy.Content='Copied'}catch{[void][Windows.MessageBox]::Show($_.Exception.Message,'Copy failed')}}).GetNewClosure())
    $open=[Windows.Controls.Button]::new();$open.Content='Open GitHub logs';$open.Padding=$copy.Padding;$open.Margin=$copy.Margin
    $open.IsEnabled=$url -match '^https://github\.com/philiphughes86-del/Park-Ave-Play-Box/actions/runs/\d+$'
    $open.Add_Click(({try{if($url -match '^https://github\.com/philiphughes86-del/Park-Ave-Play-Box/actions/runs/\d+$'){Start-Process $url}}catch{[void][Windows.MessageBox]::Show($_.Exception.Message,'Cannot open log')}}).GetNewClosure())
    $close=[Windows.Controls.Button]::new();$close.Content='Close';$close.Padding=$copy.Padding;$close.Margin=$copy.Margin;$close.Add_Click(({$dialog.Close()}).GetNewClosure())
    [void]$buttons.Children.Add($copy);[void]$buttons.Children.Add($open);[void]$buttons.Children.Add($close)
    [void]$panel.Children.Add($buttons)
    $report=[Windows.Controls.TextBox]::new();$report.Text=$snapshot;$report.IsReadOnly=$true
    $report.TextWrapping='Wrap';$report.AcceptsReturn=$true;$report.VerticalScrollBarVisibility='Auto'
    $report.Background=Brush '#1A2233';$report.Foreground=Brush '#F1F5FC';$report.Padding=[Windows.Thickness]::new(10)
    [void]$panel.Children.Add($report);$dialog.Content=$panel
    [void]$dialog.ShowDialog()
  }
  function Set-OperatingMode([string]$mode){
    $script:operatingMode=$mode
    $script:nextProbe=if($script:lastProbe -eq [DateTime]::MinValue){[DateTime]::MinValue}else{$script:lastProbe.AddSeconds((Get-UpdateInterval))}
    if($script:githubCooldownUntil -gt $script:nextProbe){$script:nextProbe=$script:githubCooldownUntil}
    Update-Controls;Render-UpdateCheck
    if(-not $SelfTest){Refresh-UpdateIndicator}
  }
  function Request-UpdateCheck{
    if($SelfTest){$script:checkNowTestClicks++;$script:nextProbe=[DateTime]::MinValue;Render-UpdateCheck;return}
    if($script:updateProbe -or $script:busy -or $script:stopping -or $script:updateSha -or [DateTime]::UtcNow -lt $script:githubCooldownUntil){return}
    $script:nextProbe=[DateTime]::MinValue
    $script:manualUpdateRequested=$true
    Refresh-UpdateIndicator
  }
  function Refresh-UpdateIndicator{
    if($SelfTest){return}
    if($script:updateProbe){
      if(-not $script:probeHandle.IsCompleted){Render-UpdateCheck;return}
      $result=$null
      try{$items=@($script:updateProbe.EndInvoke($script:probeHandle));if($items.Count){$result=$items[-1]}}
      catch{$result=@{status='error';detail=$_.Exception.Message}}
      finally{$script:updateProbe.Dispose();$script:updateProbe=$null;$script:probeHandle=$null}
      if(-not $result){$result=@{status='error';detail='No response from update check'}}
      Complete-UpdateCheck $result
    }
    $watching=($script:updateCheckState -eq 'limited') -or ($script:updateCheckState -eq 'pending' -and [bool]$script:verificationReport)
    if((-not $script:manualUpdateRequested -and -not $watching) -or $script:busy -or $script:stopping -or $script:updateSha -or $script:closing -or [DateTime]::UtcNow -lt $script:nextProbe -or [DateTime]::UtcNow -lt $script:githubCooldownUntil){Render-UpdateCheck;return}
    $script:manualUpdateRequested=$false
    try{
      $script:updateCheckState='checking'
      $script:updateProbe=[PowerShell]::Create()
      [void]$script:updateProbe.AddScript($script:queryUpdate.ToString()).AddArgument($script:appRoot)
      $script:probeHandle=$script:updateProbe.BeginInvoke()
    }catch{if($script:updateProbe){$script:updateProbe.Dispose()};$script:updateProbe=$null;$script:probeHandle=$null;Complete-UpdateCheck @{status='error';detail=$_.Exception.Message}}
    Render-UpdateCheck
  }
  function Render-Inventory{
    $s=$script:serverState;$data=$script:inventoryData
    foreach($pair in @(@('games','GamesTab'),@('systems','SystemsTab'),@('server','ServerTab'))){
      $selected=$script:inventoryTab -eq $pair[0]
      $script:ui[$pair[1]].Background=Brush $(if($selected){'#4779D4'}else{'#26364F'})
    }
    $script:ui.InventoryList.Columns[4].Visibility=if($script:inventoryTab -eq 'games'){'Visible'}else{'Collapsed'}
    if(-not $data){$script:ui.InventorySummary.Text='Awaiting local status';return}
    $rows=@(foreach($c in $data.components){
      $g=$data.games|Where-Object {$_.id -eq $c.id}|Select-Object -First 1
      $group=if($c.id -in @('launcher','server')){'server'}elseif($g -or $c.id -in @('fortunes','stupidity','sheep','avalie','dicebluff')){'games'}else{'systems'}
      if($group -ne $script:inventoryTab){continue}
      $short=if($c.revision){$c.revision.Substring(0,8)}else{'Unknown'}
      $version=if($g){[string]$g.version}elseif($c.version){[string]$c.version}else{'Unknown'}
      if($c.revision){$version="$version / $short"}
      $health='#81E1B0';$status='Installed';$voice='Not applicable';$voiceColour='#9DAEC9'
      if(@($c.missing|Where-Object {$_}).Count){$health='#FF9292';$status='Missing files'}
      elseif($c.id -eq 'server'){
        if($s){$status=if(Is-OwnServer){'Running'}else{'External server'};if(-not (Is-OwnServer)){$health='#F4C779'}}
        else{$health='#FF9292';$status='Stopped'}
      }elseif($c.id -eq 'launcher'){$status='Running'}
      elseif($c.id -eq 'voice'){
        if(-not $s){$health='#F4C779';$status='Not verified'}
        elseif($s.generating){$status='Generating'}
        elseif($s.chatterboxInstalled -or $s.voiceInstalled){$status='Installed'}
        else{$health='#F4C779';$status='Playback only'}
      }elseif($g){if($s){$status='Available'}else{$status='Offline';$health='#F4C779'}}
      elseif($group -eq 'games'){$health='#F4C779';$status='Not registered'}
      if($g){
        $v=$g.voice
        if(-not $v.scriptAvailable){$voice='No script';$voiceColour='#F4C779'}
        elseif($v.published){$voice="Published ($($v.ready)/$($v.total))";$voiceColour='#81E1B0'}
        elseif(-not $v.assigned){$voice='Choose presenter';$voiceColour='#F4C779'}
        elseif($v.total -gt 0 -and $v.ready -eq $v.total){$voice="Ready to publish ($($v.ready)/$($v.total))";$voiceColour='#F4C779'}
        elseif($v.ready -eq 0){$voice="Not generated (0/$($v.total))";$voiceColour='#F4C779'}
        else{$voice="Generating required: $($v.ready)/$($v.total)";$voiceColour='#F4C779'}
        if(-not $s){$voiceColour='#9DAEC9';$voice="Last known: $voice"}
      }
      $date=if($c.updated){[DateTimeOffset]::Parse($c.updated).ToLocalTime().ToString('dd MMM yyyy')}else{'Unknown'}
      [pscustomobject]@{Name=$c.name;Version=$version;Updated=$date;Status=$status;HealthColour=$health;HealthBrush=(Brush $health);Voice=$voice;VoiceColour=$voiceColour;VoiceBrush=(Brush $voiceColour)}
    })
    $script:ui.InventoryList.ItemsSource=$rows
    $good=@($rows|Where-Object {$_.HealthColour -eq '#81E1B0'}).Count
    $warn=@($rows|Where-Object {$_.HealthColour -eq '#F4C779'}).Count
    $bad=@($rows|Where-Object {$_.HealthColour -eq '#FF9292'}).Count
    $script:ui.InventorySummary.Text="$good OK  |  $warn attention  |  $bad issue"
  }
  function Select-InventoryTab([string]$tab){
    $script:inventoryTab=$tab;Render-Inventory
  }
  function Refresh-Inventory([switch]$Force){
    $s=$script:serverState
    $liveKey=if($s){"$($s.pid)/$($s.generating)/$($s.device)/$($s.chatterboxInstalled)/$($s.voiceInstalled)"}else{'offline'}
    if($liveKey -ne $script:inventoryLiveKey){$script:inventoryLiveKey=$liveKey;Render-Inventory}
    if(-not $s){$script:inventoryAt=[DateTime]::MinValue;$script:ui.InventoryHint.Text='Server offline. Last known inventory retained; start server to refresh.';return}
    if($s.matchActive -or $s.generating){$script:ui.InventoryHint.Text='Live game or voice generation active; inventory refresh deferred.';return}
    if(-not $Force -and [DateTime]::UtcNow -lt $script:inventoryAt){return}
    $script:inventoryAt=[DateTime]::UtcNow.AddMinutes(2)
    try{
      $data=Invoke-RestMethod -Uri "$script:baseUrl/admin/server/inventory" -TimeoutSec 6
      $script:inventoryData=$data
      Render-Inventory
      $marker=Join-Path $script:appRoot '.playbox-installed.json';$detail='Installed build: manual / unknown revision'
      if(Test-Path -LiteralPath $marker){try{$m=Get-Content -LiteralPath $marker -Raw|ConvertFrom-Json;if($m.sha -match '^[a-f0-9]{40}$'){$detail="Installed GitHub build: $($m.sha.Substring(0,8))"}}catch{}}
      $script:ui.BuildDetail.Text=$detail
      $script:ui.InventoryHint.Text='Green = available / installed / published. Amber = attention. Red = stopped or missing. Voice counts are local file checks.'
    }catch{$script:ui.InventoryHint.Text="Inventory unavailable: $($_.Exception.Message)"}
  }
  function Update-Controls{
    $s=$script:serverState;$own=Is-OwnServer;$blocked=[bool]($s -and ($s.matchActive -or $s.generating))
    $script:ui.StartButton.IsEnabled=(-not $script:updateSha -and -not $s -and -not $script:starting -and -not $script:busy -and -not $script:restartPending -and -not $script:serverProcess)
    $script:ui.EndAllButton.IsEnabled=(-not $script:busy -and -not $script:updateSha)
    $script:ui.UpdateButton.IsEnabled=(-not $script:busy -and -not $script:starting -and -not $script:stopping -and -not $script:updateSha -and (-not $s -and -not $script:serverProcess -or $own -and -not $s.generating -and (-not $s.matchActive -or $script:operatingMode -eq 'Development')))
    $script:ui.StopButton.IsEnabled=($own -and -not $blocked -and -not $script:busy -and -not $script:stopping)
    $script:ui.RestartButton.IsEnabled=($script:ui.StopButton.IsEnabled -and $script:operatingMode -eq 'Development')
    $script:ui.LobbyButton.IsEnabled=($null -ne $s -and -not $script:stopping)
    $script:ui.DevicesButton.IsEnabled=($null -ne $s -and -not $script:stopping)
    $script:ui.StudioButton.IsEnabled=($null -ne $s -and -not $blocked -and -not $script:stopping)
    $script:ui.CopyAddress.IsEnabled=($script:joinUrls.Count -gt 0)
    $script:ui.NextAddress.IsEnabled=($script:joinUrls.Count -gt 1)
    $script:ui.ModePill.Text=$script:operatingMode.ToUpperInvariant()
    $script:ui.ModeDetail.Text=if($script:operatingMode -eq 'Games Night'){'Restart locked'}else{'Restart when idle'}
  }
  function Render-Join{
    if($script:joinUrls.Count -eq 0){
      $script:ui.AddressValue.Text=if($script:serverState){'No private LAN address found'}else{'Waiting for server...'}
      $script:ui.AddressCount.Text='';$script:ui.JoinQR.Source=$null;$script:ui.QrLabel.Text='QR when online';$script:renderedQR='';return
    }
    $url=[string]$script:joinUrls[$script:joinIndex]
    $script:ui.AddressValue.Text=$url
    $script:ui.AddressCount.Text=('{0} / {1}' -f ($script:joinIndex+1),$script:joinUrls.Count)
    if($url -eq $script:renderedQR){return}
    $script:ui.JoinQR.Source=$null;$script:ui.QrLabel.Text='QR unavailable'
    $entry=@($script:serverState.qr | Where-Object {$_.url -eq $url}) | Select-Object -First 1
    if($entry -and $entry.matrix.Count -eq 25){
      $matrix=$entry.matrix;$path=[Text.StringBuilder]::new()
      for($y=0;$y -lt 25;$y++){for($x=0;$x -lt 25;$x++){if($matrix[$y][$x]){[void]$path.Append("M$($x+4),$($y+4) h1 v1 h-1 z ")}}}
      $drawing=[Windows.Media.DrawingGroup]::new()
      $background=[Windows.Media.GeometryDrawing]::new([Windows.Media.Brushes]::White,$null,[Windows.Media.RectangleGeometry]::new([Windows.Rect]::new(0,0,33,33)))
      $drawing.Children.Add($background)
      $drawing.Children.Add([Windows.Media.GeometryDrawing]::new([Windows.Media.Brushes]::Black,$null,[Windows.Media.Geometry]::Parse($path.ToString())))
      $image=[Windows.Media.DrawingImage]::new($drawing);$image.Freeze();$script:ui.JoinQR.Source=$image
      $script:ui.QrLabel.Text='Scan to join';$script:renderedQR=$url
    }
  }
  function Refresh-Status{
    if($script:busy){return}
    $script:serverState=Read-Status
    if($script:serverProcess -and $script:serverProcess.HasExited){
      $script:serverProcess.WaitForExit();$code=$script:serverProcess.ExitCode;$script:serverProcess.Dispose();$script:serverProcess=$null;$script:ownerToken=$null;$script:starting=$false;$script:stopping=$false
      if($script:updateSha){Begin-Update;return}
      if($script:restartPending){$script:restartPending=$false;Start-Server;return}
      $detail='';if(Test-Path -LiteralPath $script:stderrPath){$detail=(Get-Content -LiteralPath $script:stderrPath -Tail 8 | Where-Object {$_ -match 'Error:|EADDRINUSE|ENOENT|MODULE_NOT_FOUND'} | Select-Object -First 1)}
      Show-Notice $(if($code -eq 0){'Server stopped safely.'}elseif($detail){"Startup error: $detail"}else{"Server exited (code $code). Open logs for details."})
    }
    $s=$script:serverState
    if($s){
      $script:starting=$false
      $own=Is-OwnServer
      $script:ui.ServerValue.Text=if($script:stopping){'Stopping'}else{'Running'}
      $script:ui.ServerValue.Foreground=Brush $(if($script:stopping){'#F4C779'}else{'#81E1B0'})
      $script:ui.ServerDetail.Text=if($own){"Managed by this launcher / port $script:serverPort"}else{'External server / read-only'}
      $script:ui.DeviceValue.Text=[string]([int]$s.players+[int]$s.displays)
      $script:ui.DeviceDetail.Text="$($s.players) players/controllers  /  $($s.displays) displays"
      $script:ui.ActivityDetail.Text=if($s.matchActive){'Match active - shutdown locked'}elseif($s.generating){'Voice generation active - shutdown locked'}else{'Lobby idle - safe to stop'}
      $urls=@($s.lan | Where-Object {$_})
      if(($script:joinUrls -join '|') -ne ($urls -join '|')){$script:joinUrls=$urls;$script:joinIndex=0;$script:renderedQR=''}
      if(-not $own){Show-Notice 'External server detected. Use END ALL to stop it, then Start to take control.'}
    }else{
      $script:joinUrls=@();$script:joinIndex=0
      $script:ui.ServerValue.Text=if($script:stopping){'Stopping'}elseif($script:starting){'Starting'}elseif($script:serverProcess){'No response'}else{'Stopped'}
      $script:ui.ServerValue.Foreground=Brush '#F4C779'
      $script:ui.ServerDetail.Text=if($script:serverProcess -and -not $script:serverProcess.HasExited){'Process running; status request timed out. See Logs.'}else{'No active local status connection'}
      $script:ui.DeviceValue.Text='--';$script:ui.DeviceDetail.Text='Players and displays'
      $script:ui.ActivityDetail.Text='No active status connection'
      if($script:starting -and ([DateTime]::UtcNow-$script:startedAt).TotalSeconds -gt 20){$script:starting=$false;Show-Notice "Startup not responding: $script:lastStatusError. Open logs for details."}
    }
    Render-Join;Update-Controls
    Refresh-Inventory
  }
  function Start-Server{
    if($script:busy -or $script:serverProcess -or $script:closing -or $script:updateSha){return}
    if(Read-Status){Refresh-Status;return}
    if(-not (Test-ServerPortFree)){Show-Notice "Port $script:serverPort is still occupied. Wait for shutdown to complete, then press Start. END ALL only stops identified Play Box processes.";return}
    $script:busy=$true
    try{
      $node=Get-Command node.exe -CommandType Application -ErrorAction Stop | Select-Object -First 1
      $version=& $node.Source --version
      if($version -notmatch '^v(\d+)' -or [int]$Matches[1] -lt 22){throw 'Node.js 22 or newer is required.'}
      [void](New-Item -ItemType Directory -Path $script:logDirectory -Force)
      $script:ownerToken=[Guid]::NewGuid().ToString('N')+[Guid]::NewGuid().ToString('N')
      $psi=[Diagnostics.ProcessStartInfo]::new()
      $psi.FileName=$node.Source
      $psi.Arguments='"'+(Join-Path $script:appRoot 'launcher-server.js')+'"'
      $psi.WorkingDirectory=$script:appRoot
      $psi.UseShellExecute=$false
      $psi.CreateNoWindow=$true
      $psi.EnvironmentVariables['PAV_LAUNCHER_TOKEN']=$script:ownerToken
      $psi.EnvironmentVariables['PORT']=[string]$script:serverPort
      $script:serverProcess=[Diagnostics.Process]::Start($psi)
      if(-not $script:serverProcess){throw 'Node process could not be started.'}
      $null=$script:serverProcess.Handle
      $script:starting=$true;$script:startedAt=[DateTime]::UtcNow
      Show-Notice 'Starting Play Box. Existing voices, content and statistics stay in place.'
    }catch{Show-Notice "Startup failed: $($_.Exception.Message)";$script:ownerToken=$null}
    finally{$script:busy=$false;Update-Controls}
  }
  function Stop-Server([bool]$restart=$false){
    if($script:busy -or $script:stopping -or -not (Is-OwnServer)){return $false}
    if($restart -and $script:operatingMode -ne 'Development'){return $false}
    $script:busy=$true
    try{
      $headers=@{Authorization="Bearer $script:ownerToken"};if($script:updateSha){$headers["X-PAV-Update"]="1"}
      $s=Invoke-RestMethod -Uri "$script:baseUrl/admin/server/stop" -Method Post -Headers $headers -TimeoutSec 3
      if(-not $s.stopping){throw 'Server did not confirm safe shutdown.'}
      $script:stopping=$true;$script:restartPending=$restart
      Show-Notice $(if($restart){'Restart requested. Connected clients will need to rejoin.'}else{'Safe shutdown requested.'})
      return $true
    }catch{Show-Notice "Stop refused: $($_.Exception.Message). Finish the match or generation first.";return $false}
    finally{$script:busy=$false;Update-Controls}
  }
  # Identify only this installation's absolute Node entry points, the managed child,
  # and a verified Play Box status PID listening on our configured port.
  function Find-PlayBoxServers{
    $nodes=@(Get-CimInstance Win32_Process -Filter "Name='node.exe'" -ErrorAction Stop)
    $entries=@('server.js','launcher-server.js') | ForEach-Object {[regex]::Escape((Join-Path $script:appRoot $_))}
    $pattern='(?i)(?:^|\s|")(?:(?:'+($entries -join '|')+'))(?:"|\s|$)'
    $reported=Read-Status
    $portOwners=@()
    if($reported){
      try{$portOwners=@(Get-NetTCPConnection -LocalPort $script:serverPort -State Listen -ErrorAction Stop | Select-Object -ExpandProperty OwningProcess)}catch{}
    }
    foreach($n in $nodes){
      $managed=$script:serverProcess -and -not $script:serverProcess.HasExited -and $n.ProcessId -eq $script:serverProcess.Id
      $absolute=$n.CommandLine -match $pattern
      $verified=$reported -and $n.ProcessId -eq [int]$reported.pid -and $portOwners -contains $n.ProcessId -and $n.CommandLine -match '(?i)(?:^|[\\/\s"])(?:launcher-server|server)\.js(?:"|\s|$)'
      if($managed -or $absolute -or $verified){$n}
    }
  }
  function End-AllServers([switch]$Confirmed){
    if($script:busy){return}
    try{$targets=@(Find-PlayBoxServers)}catch{Show-Notice "Cannot inspect server processes: $($_.Exception.Message)";return}
    if(-not $targets.Count){Show-Notice 'No identifiable Play Box servers found. Unrelated processes were left alone.';return}
    if(-not $Confirmed){
      $answer=[Windows.MessageBox]::Show("Force stop $($targets.Count) identified Play Box server(s) and their workers? Active games and unfinished voice generation will be interrupted. Saved audio and statistics are not deleted.",'Emergency shutdown',[Windows.MessageBoxButton]::YesNo,[Windows.MessageBoxImage]::Warning)
      if($answer -ne [Windows.MessageBoxResult]::Yes){return}
    }
    $script:busy=$true;$script:restartPending=$false;$script:closing=$false
    $ended=0;$failed=0
    try{
      foreach($target in $targets){
        # Revalidate PID and creation time immediately before terminating the tree.
        $current=Get-CimInstance Win32_Process -Filter "ProcessId=$($target.ProcessId)" -ErrorAction SilentlyContinue
        if(-not $current){$ended++;continue}
        if($current.CreationDate -ne $target.CreationDate -or $current.CommandLine -ne $target.CommandLine){$failed++;continue}
        $null=& "$env:SystemRoot\System32\taskkill.exe" /PID $target.ProcessId /T /F 2>&1
        if($LASTEXITCODE -eq 0){$ended++}else{$failed++}
      }
      $script:starting=$false;$script:stopping=$false
    }catch{Show-Notice "Emergency shutdown error: $($_.Exception.Message)";return}
    finally{$script:busy=$false}
    Refresh-Status
    if(Test-ServerPortFree){Show-Notice "Emergency shutdown: $ended stopped, $failed failed. Start to open a fresh server."}else{Show-Notice "Emergency shutdown: $ended stopped, $failed failed. Port $script:serverPort is still occupied; wait briefly before Start."}
  }
  function Check-Update([switch]$Quiet){
    if($script:busy -or -not $script:ui.UpdateButton.IsEnabled){return}
    if($SelfTest){$script:updateTestClicks++;Show-Notice 'Update button handler reached.';return}
    if($script:updateProbe){Show-Notice 'An update check is already running. See update status.';return}
    if([DateTime]::UtcNow -lt $script:githubCooldownUntil){Show-Notice $script:updateCheckDetail;return}
    Show-Notice 'Checking GitHub for updates...'
    $script:updateCheckState='checking';Render-UpdateCheck
    $script:busy=$true
    $approved=$false
    try{
      $result=& $script:queryUpdate $script:appRoot
      Complete-UpdateCheck $result
      $sha=[string]$result.sha
      if($result.status -eq 'current'){if(-not $Quiet){Show-Notice "Up to date ($($sha.Substring(0,8))).";[void][Windows.MessageBox]::Show('You are already running the latest LAN build.','Play Box updates')};return}
      if($result.status -ne 'available'){
        $message=switch($result.status){'pending'{'Latest LAN build is awaiting verification.'};'failed'{'Latest LAN build failed verification.'};default{"Could not check GitHub: $($result.detail)"}}
        Show-Notice $message
        if(-not $Quiet){[void][Windows.MessageBox]::Show("$message Your current installation has not been changed.",'Play Box updates')}
        return
      }
      if($Quiet){Show-Notice "Verified update $($sha.Substring(0,8)) available. Select Updates to install.";return}
      $reply=[Windows.MessageBox]::Show("Install verified LAN build $($sha.Substring(0,8))? The launcher will close, back up application files, update and reopen. Connected devices will reconnect automatically. If an active game cannot be safely resumed, everyone will return to the lobby. Your saved voices, logos, game data and AI installations will be kept.",'Play Box update',[Windows.MessageBoxButton]::YesNo)
      if($reply -eq [Windows.MessageBoxResult]::Yes){$script:updateSha=$sha;$approved=$true}
    }catch{if(-not $Quiet){Show-Notice "Update check failed: $($_.Exception.Message)";[void][Windows.MessageBox]::Show("Could not check GitHub: $($_.Exception.Message)",'Play Box updates')}}
    finally{$script:busy=$false;Update-Controls;Render-UpdateCheck}
    if($approved){
      $script:serverState=Read-Status
      if($script:serverState){
        if(-not (Is-OwnServer) -or ($script:serverState.matchActive -and $script:operatingMode -ne 'Development') -or $script:serverState.generating){$script:updateSha=$null;Show-Notice 'Update cancelled: server is external or in use.';Update-Controls;return}
        if(-not (Stop-Server $false)){$script:updateSha=$null;Update-Controls}
      }elseif($script:serverProcess -or -not (Test-ServerPortFree)){$script:updateSha=$null;Show-Notice 'Update cancelled: local server has not stopped.';Update-Controls}
      else{Begin-Update}
    }
  }
  function Begin-Update{
    if(-not $script:updateSha){return}
    try{
      $deadline=[DateTime]::UtcNow.AddSeconds(8);while(-not (Test-ServerPortFree) -and [DateTime]::UtcNow -lt $deadline){Start-Sleep -Milliseconds 200}
      if(-not (Test-ServerPortFree)){throw 'The configured server port is still occupied.'}
      $helper=Join-Path ([IO.Path]::GetTempPath()) ('PAV-update-'+[Guid]::NewGuid().ToString('N')+'.ps1')
      Copy-Item -LiteralPath (Join-Path $script:appRoot 'Update Play Box.ps1') -Destination $helper -ErrorAction Stop
      $arg='-NoProfile -STA -WindowStyle Hidden -ExecutionPolicy Bypass -File "'+$helper+'" -Root "'+$script:appRoot+'" -Sha '+$script:updateSha+' -ParentPid '+$PID+' -Port '+$script:serverPort
      Start-Process -FilePath (Join-Path $PSHOME 'powershell.exe') -ArgumentList $arg -WindowStyle Hidden
      $script:updateSha=$null;$script:window.Close()
    }catch{$script:updateSha=$null;Show-Notice "Cannot start update: $($_.Exception.Message)";Update-Controls}
  }
  function Open-Folder([string]$directory){
    try{[void](New-Item -ItemType Directory -Path $directory -Force);Start-Process explorer.exe -ArgumentList ('"'+$directory+'"')}catch{Show-Notice $_.Exception.Message}
  }
  $script:ui.UpdateButton.Add_Click({Check-Update})
  $script:ui.CheckNowButton.Add_Click({Request-UpdateCheck})
  $script:ui.VerificationButton.Add_Click({Show-VerificationReport})
  $script:ui.InventoryRefresh.Add_Click({Refresh-Inventory -Force})
  $script:ui.GamesTab.Add_Click({Select-InventoryTab 'games'})
  $script:ui.SystemsTab.Add_Click({Select-InventoryTab 'systems'})
  $script:ui.ServerTab.Add_Click({Select-InventoryTab 'server'})
  Select-InventoryTab 'games'
  $script:ui.EndAllButton.Add_Click({End-AllServers})
  $script:ui.StartButton.Add_Click({Start-Server})
  $script:ui.StopButton.Add_Click({[void](Stop-Server $false)})
  $script:ui.RestartButton.Add_Click({[void](Stop-Server $true)})
  $script:ui.LobbyButton.Add_Click({Start-Process "$script:baseUrl/tv"})
  $script:ui.DevicesButton.Add_Click({Start-Process "$script:baseUrl/admin/devices"})
  $script:ui.StudioButton.Add_Click({Start-Process "$script:baseUrl/admin/voices"})
  $script:ui.SamplesButton.Add_Click({$p=Join-Path $script:appRoot 'Voice Samples';if($env:PAV_VOICE_SAMPLES){$p=$env:PAV_VOICE_SAMPLES;if(-not [IO.Path]::IsPathRooted($p)){$p=Join-Path $script:appRoot $p}};Open-Folder $p})
  $script:ui.DataButton.Add_Click({Open-Folder $script:appRoot})
  $script:ui.LogsButton.Add_Click({
    $choice=[Windows.MessageBox]::Show("Export recent anonymised session diagnostics as a ZIP? Choose No to open the local logs folder (including raw console logs).",'Session logs',[Windows.MessageBoxButton]::YesNoCancel,[Windows.MessageBoxImage]::Question)
    if($choice -eq [Windows.MessageBoxResult]::No){Open-Folder $script:logDirectory;return}
    if($choice -ne [Windows.MessageBoxResult]::Yes){return}
    try{
      $files=@(Get-ChildItem -LiteralPath $script:logDirectory -Filter 'session-*.jsonl' -File | Select-Object -ExpandProperty FullName)
      if(-not $files.Count){Show-Notice 'No session diagnostic logs yet.';return}
      $save=[Microsoft.Win32.SaveFileDialog]::new();$save.Filter='ZIP archive (*.zip)|*.zip';$save.FileName='PlayBox-diagnostics-'+(Get-Date -Format 'yyyyMMdd-HHmmss')+'.zip';$save.AddExtension=$true;$save.DefaultExt='.zip'
      if($save.ShowDialog() -eq $true){Compress-Archive -LiteralPath $files -DestinationPath $save.FileName -Force;Show-Notice 'Session diagnostics exported. Share the ZIP only when you choose.'}
    }catch{Show-Notice ('Log export failed: '+$_.Exception.Message)}
  })
  $script:ui.CopyAddress.Add_Click({if($script:joinUrls.Count){try{[Windows.Clipboard]::SetText([string]$script:joinUrls[$script:joinIndex]);Show-Notice 'LAN address copied.'}catch{Show-Notice $_.Exception.Message}}})
  $script:ui.NextAddress.Add_Click({if($script:joinUrls.Count -gt 1){$script:joinIndex=($script:joinIndex+1)%$script:joinUrls.Count;Render-Join}})
  $script:ui.NightRadio.Add_Checked({Set-OperatingMode 'Games Night'})
  $script:ui.DevRadio.Add_Checked({Set-OperatingMode 'Development'})
  $script:window.Add_Closing({
    param($sender,$e)
    if(-not $SelfTest){try{[void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($script:windowPreferences));$bounds=$script:window.RestoreBounds;$w=if($bounds.Width -gt 0){$bounds.Width}else{$script:window.Width};$h=if($bounds.Height -gt 0){$bounds.Height}else{$script:window.Height};@{Width=$w;Height=$h;Maximized=($script:window.WindowState -eq 'Maximized')} | ConvertTo-Json -Compress | Set-Content -LiteralPath $script:windowPreferences -Encoding UTF8}catch{}}
    if($script:serverProcess -and -not $script:serverProcess.HasExited){
      $e.Cancel=$true
      if($script:stopping){return}
      if(-not (Is-OwnServer)){Show-Notice 'Server is still starting or not responding. Check logs; launcher stays open.';return}
      if($script:serverState.matchActive -or $script:serverState.generating){Show-Notice 'Finish the active match or voice generation before closing.';return}
      $r=[Windows.MessageBox]::Show('Stop the server and close Play Box?','Park Ave Play Box',[Windows.MessageBoxButton]::YesNo)
      if($r -eq [Windows.MessageBoxResult]::Yes -and (Stop-Server $false)){$script:closing=$true}
    }
  })
  Update-Controls
  if($SelfTest){
    function Await-State([scriptblock]$predicate){
      $deadline=[DateTime]::UtcNow.AddSeconds(25)
      do{Refresh-Status;if(& $predicate){return};Start-Sleep -Milliseconds 300}while([DateTime]::UtcNow -lt $deadline)
      if(Test-Path -LiteralPath $script:stdoutPath){Get-Content -LiteralPath $script:stdoutPath -Tail 15 | Write-Host};if(Test-Path -LiteralPath $script:stderrPath){Get-Content -LiteralPath $script:stderrPath -Tail 15 | Write-Host};throw "Launcher smoke test timed out: $($script:ui.Notice.Text) | $script:lastStatusError"
    }
    if($script:window.MinWidth -ne 1000 -or $script:window.MinHeight -ne 680 -or -not $script:window.FindName('Dashboard')){throw 'Compact layout invalid'}
    if($script:operatingMode -ne 'Games Night' -or $script:ui.RestartButton.IsEnabled){throw 'Default mode invalid'}
    if(-not [IO.Path]::IsPathRooted($script:logDirectory)){throw 'Log path invalid'}
    if(-not (Test-Path -LiteralPath (Join-Path $script:appRoot 'Park Ave Play Box.lnk') -PathType Leaf)){throw 'Launcher shortcut was not created'}
    Start-Server;Await-State {Is-OwnServer}
    if($script:ui.ServerValue.Text -ne 'Running' -or -not $script:ui.StopButton.IsEnabled -or $script:ui.RestartButton.IsEnabled){throw 'Running controls invalid'}
    if(-not $script:ui.UpdateButton.IsEnabled){throw 'Update button should be available when lobby is idle'}
    $script:ui.UpdateButton.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:updateTestClicks -ne 1){throw 'Updates button click did not reach update handler'}
    Set-UpdateIndicator ('a'*40);if($script:ui.UpdateButton.Content -ne 'Update ready' -or $script:ui.UpdateButton.Background.Color.ToString() -ne '#FF21764D'){throw 'Update ready indicator failed'}
    Set-UpdateIndicator '';if($script:ui.UpdateButton.Content -ne 'Updates'){throw 'Update indicator did not clear'}
    Refresh-Inventory -Force;if($script:ui.InventoryList.Items.Count -ne 5 -or $script:ui.InventoryList.Columns[4].Visibility -ne 'Visible'){throw 'Game inventory missing rows'}
    $script:ui.SystemsTab.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:ui.InventoryList.Items.Count -ne 4 -or $script:ui.InventoryList.Columns[4].Visibility -ne 'Collapsed'){throw 'Systems inventory filter failed'}
    $script:ui.ServerTab.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:ui.InventoryList.Items.Count -ne 2 -or @($script:ui.InventoryList.ItemsSource|Where-Object {$_.Status -eq 'Running'}).Count -ne 2){throw 'Server inventory health failed'}
    $script:ui.GamesTab.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:ui.InventoryList.Items.Count -ne 5){throw 'Game inventory filter failed'}
    $script:lastProbe=[DateTime]::MinValue;$script:nextProbe=[DateTime]::MinValue
    Render-UpdateCheck
    if($script:ui.UpdateNext.Text -ne 'Automatic checks off'){throw 'Initial countdown sentinel failed'}
    $script:ui.DevRadio.IsChecked=$true
    if($script:operatingMode -ne 'Development' -or -not $script:ui.RestartButton.IsEnabled){throw 'Development mode failed'}
    if((Get-UpdateInterval) -ne 180){throw 'Development update interval invalid'}
    Complete-UpdateCheck @{status='pending';sha=('a'*40)}
    if($script:ui.UpdateStatus.Text -ne 'Awaiting verification' -or $script:ui.UpdateNext.Text -ne 'Automatic checks off' -or ($script:nextProbe-$script:lastProbe).TotalSeconds -ne 180){throw 'Pending result or countdown failed'}
    $retryAt=[DateTime]::UtcNow.AddMinutes(10)
    Complete-UpdateCheck @{status='limited';retryUtc=$retryAt;detail='HTTP 403'}
    if($script:ui.UpdateStatus.Text -ne 'GitHub cooldown' -or $script:ui.CheckNowButton.IsEnabled -or $script:nextProbe -ne $retryAt -or $script:ui.UpdateNext.Text -notlike 'Next check in:*'){throw 'Rate limit cooldown failed'}
    Complete-UpdateCheck @{status='pending';sha=('a'*40);summary='3/8 reported steps complete';report='Pending job'}
    if($script:ui.UpdateNext.Text -notlike 'Next check in:*' -or -not $script:ui.VerificationButton.IsEnabled -or $script:ui.VerificationSummary.Text -ne '3/8 reported steps complete'){throw 'Pending verification progress failed'}
    Complete-UpdateCheck @{status='failed';sha=('a'*40);summary='Failed: browser tests';report='ERR_ASSERTION';url='https://github.com/philiphughes86-del/Park-Ave-Play-Box/actions/runs/123'}
    if($script:ui.UpdateStatus.Text -ne 'Build failed verification' -or $script:availableSha -or -not $script:ui.VerificationButton.IsEnabled -or $script:ui.VerificationSummary.Text -ne 'Failed: browser tests' -or $script:verificationReport -ne 'ERR_ASSERTION'){throw 'Failed build report or install gate failed'}
    Complete-UpdateCheck @{status='available';sha=('a'*40);title='Sheep Farm Background';notes='Sheep v1.1.2; new farm artwork'}
    if($script:ui.UpdateStatus.Text -ne ("Update Ready $([char]0x2014) Sheep Farm Background") -or $script:ui.UpdateButton.Content -ne 'Update ready' -or $script:ui.UpdateStatus.ToolTip -notlike '*Sheep v1.1.2*' -or $script:ui.UpdateButton.ToolTip -notlike ('*'+('a'*40)+'*')){throw 'Available result or release notes failed'}
    $script:ui.NightRadio.IsChecked=$true
    if((Get-UpdateInterval) -ne 300 -or ($script:nextProbe-$script:lastProbe).TotalSeconds -ne 300){throw 'Games Night interval invalid'}
    $script:ui.CheckNowButton.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:checkNowTestClicks -ne 1 -or $script:ui.UpdateNext.Text -ne 'Automatic checks off'){throw 'Check now handler failed'}
    $script:ui.DevRadio.IsChecked=$true
    Complete-UpdateCheck @{status='current';sha=('a'*40)}
    if($script:ui.UpdateStatus.Text -ne 'Up to date' -or $script:ui.UpdateButton.Content -ne 'Updates'){throw 'Current build indicator failed'}
    $oldPid=$script:serverProcess.Id
    if(-not (Stop-Server $true)){throw 'Restart refused'}
    Await-State {(Is-OwnServer) -and $script:serverProcess.Id -ne $oldPid}
    if(-not (Stop-Server $false)){throw 'Stop refused'}
    Await-State {-not $script:serverProcess -and -not $script:serverState}
    if(-not $script:ui.StartButton.IsEnabled){throw 'Start control did not recover'}
    Start-Server;Await-State {Is-OwnServer}
    if(-not (@(Find-PlayBoxServers) | Where-Object {$_.ProcessId -eq $script:serverProcess.Id})){throw 'Managed process was not identified'}
    End-AllServers -Confirmed;Await-State {-not $script:serverProcess -and -not $script:serverState}
    Start-Server;Await-State {Is-OwnServer}
    if(-not (Stop-Server $false)){throw 'Stop after emergency restart refused'}
    Await-State {-not $script:serverProcess -and -not $script:serverState}
    Write-Output 'Launcher WPF construction, shortcut creation, auto-start, mode, restart, stop, emergency shutdown and fresh start smoke test passed.'
  }else{
    $script:pollTimer=[Windows.Threading.DispatcherTimer]::new();$script:pollTimer.Interval=[TimeSpan]::FromSeconds(2)
    $script:pollTimer.Add_Tick({try{Refresh-Status;if($script:closing -and -not $script:serverProcess){$script:window.Close()}}catch{Show-Notice $_.Exception.Message}})
    $script:updateTimer=[Windows.Threading.DispatcherTimer]::new();$script:updateTimer.Interval=[TimeSpan]::FromSeconds(1)
    $script:updateTimer.Add_Tick({try{Refresh-UpdateIndicator}catch{Show-Notice $_.Exception.Message}})
    $script:window.Add_ContentRendered({$script:pollTimer.Start();$script:updateTimer.Start();Refresh-Status;if(-not $NoAutoStart -and -not $script:serverState){Start-Server};Request-UpdateCheck})
    [void]$script:window.ShowDialog()
  }
}finally{
  if($script:pollTimer){$script:pollTimer.Stop()}
  if($script:updateTimer){$script:updateTimer.Stop()}
  if($script:updateProbe){try{$script:updateProbe.Stop()}catch{};$script:updateProbe.Dispose()}
  if($SelfTest -and $script:serverProcess -and -not $script:serverProcess.HasExited){$script:serverProcess.Kill();$script:serverProcess.WaitForExit()}
  $mutex.ReleaseMutex();$mutex.Dispose()
}
 -or [DateTime]::UtcNow -lt $script:autoRetryAt){return $false}
    if([DateTime]::UtcNow -ge $script:nextProbe){return $false}
    $script:serverState=Read-Status
    if($script:serverState){
      if(-not (Is-OwnServer) -or $script:serverState.matchActive -or $script:serverState.generating){return $false}
      if(-not $script:autoArmed -and (-not $script:remoteAllowed -or -not $script:serverState.launcherUpdate.enabled -or $script:serverState.launcherUpdate.request.id -ne $script:remoteRequestId)){return $false}
    }elseif($script:serverProcess -or -not $script:autoArmed -or -not (Test-ServerPortFree)){return $false}
    $script:automaticInstall=$true
    $script:remoteInstallId=if($script:autoArmed){''}else{$script:remoteRequestId}
    $script:updateSha=$script:availableSha
    Show-Notice 'Verified update ready. Installing automatically while idle.'
    if($script:serverState){
      if(-not (Stop-Server $false)){$script:updateSha=$null;$script:automaticInstall=$false;$script:remoteInstallId='';$script:autoRetryAt=[DateTime]::UtcNow.AddSeconds(15);Update-Controls;return $false}
    }else{Begin-Update}
    return $true
  }
  function Check-Update([switch]$Quiet){
    if($script:busy -or -not $script:ui.UpdateButton.IsEnabled){return}
    if($SelfTest){$script:updateTestClicks++;Show-Notice 'Update button handler reached.';return}
    if($script:updateProbe){Show-Notice 'An update check is already running. See update status.';return}
    if([DateTime]::UtcNow -lt $script:githubCooldownUntil){Show-Notice $script:updateCheckDetail;return}
    Show-Notice 'Checking GitHub for updates...'
    $script:updateCheckState='checking';Render-UpdateCheck
    $script:busy=$true
    $approved=$false
    try{
      $result=& $script:queryUpdate $script:appRoot
      Complete-UpdateCheck $result
      $sha=[string]$result.sha
      if($result.status -eq 'current'){if(-not $Quiet){Show-Notice "Up to date ($($sha.Substring(0,8))).";[void][Windows.MessageBox]::Show('You are already running the latest LAN build.','Play Box updates')};return}
      if($result.status -ne 'available'){
        $message=switch($result.status){'pending'{'Latest LAN build is awaiting verification.'};'failed'{'Latest LAN build failed verification.'};default{"Could not check GitHub: $($result.detail)"}}
        Show-Notice $message
        if(-not $Quiet){[void][Windows.MessageBox]::Show("$message Your current installation has not been changed.",'Play Box updates')}
        return
      }
      if($Quiet){Show-Notice "Verified update $($sha.Substring(0,8)) available. Select Updates to install.";return}
      $reply=[Windows.MessageBox]::Show("Install verified LAN build $($sha.Substring(0,8))? The launcher will close, back up application files, update and reopen. Connected devices will reconnect automatically. If an active game cannot be safely resumed, everyone will return to the lobby. Your saved voices, logos, game data and AI installations will be kept.",'Play Box update',[Windows.MessageBoxButton]::YesNo)
      if($reply -eq [Windows.MessageBoxResult]::Yes){$script:updateSha=$sha;$approved=$true}
    }catch{if(-not $Quiet){Show-Notice "Update check failed: $($_.Exception.Message)";[void][Windows.MessageBox]::Show("Could not check GitHub: $($_.Exception.Message)",'Play Box updates')}}
    finally{$script:busy=$false;Update-Controls;Render-UpdateCheck}
    if($approved){
      $script:serverState=Read-Status
      if($script:serverState){
        if(-not (Is-OwnServer) -or ($script:serverState.matchActive -and $script:operatingMode -ne 'Development') -or $script:serverState.generating){$script:updateSha=$null;Show-Notice 'Update cancelled: server is external or in use.';Update-Controls;return}
        if(-not (Stop-Server $false)){$script:updateSha=$null;Update-Controls}
      }elseif($script:serverProcess -or -not (Test-ServerPortFree)){$script:updateSha=$null;Show-Notice 'Update cancelled: local server has not stopped.';Update-Controls}
      else{Begin-Update}
    }
  }
  function Begin-Update{
    if(-not $script:updateSha){return}
    try{
      $deadline=[DateTime]::UtcNow.AddSeconds(8);while(-not (Test-ServerPortFree) -and [DateTime]::UtcNow -lt $deadline){Start-Sleep -Milliseconds 200}
      if(-not (Test-ServerPortFree)){throw 'The configured server port is still occupied.'}
      $helper=Join-Path ([IO.Path]::GetTempPath()) ('PAV-update-'+[Guid]::NewGuid().ToString('N')+'.ps1')
      Copy-Item -LiteralPath (Join-Path $script:appRoot 'Update Play Box.ps1') -Destination $helper -ErrorAction Stop
      $arg='-NoProfile -STA -WindowStyle Hidden -ExecutionPolicy Bypass -File "'+$helper+'" -Root "'+$script:appRoot+'" -Sha '+$script:updateSha+' -ParentPid '+$PID+' -Port '+$script:serverPort
      Start-Process -FilePath (Join-Path $PSHOME 'powershell.exe') -ArgumentList $arg -WindowStyle Hidden
      $script:updateSha=$null;$script:window.Close()
    }catch{$script:updateSha=$null;Show-Notice "Cannot start update: $($_.Exception.Message)";Update-Controls}
  }
  function Open-Folder([string]$directory){
    try{[void](New-Item -ItemType Directory -Path $directory -Force);Start-Process explorer.exe -ArgumentList ('"'+$directory+'"')}catch{Show-Notice $_.Exception.Message}
  }
  $script:ui.UpdateButton.Add_Click({Check-Update})
  $script:ui.CheckNowButton.Add_Click({Request-UpdateCheck})
  $script:ui.VerificationButton.Add_Click({Show-VerificationReport})
  $script:ui.InventoryRefresh.Add_Click({Refresh-Inventory -Force})
  $script:ui.GamesTab.Add_Click({Select-InventoryTab 'games'})
  $script:ui.SystemsTab.Add_Click({Select-InventoryTab 'systems'})
  $script:ui.ServerTab.Add_Click({Select-InventoryTab 'server'})
  Select-InventoryTab 'games'
  $script:ui.EndAllButton.Add_Click({End-AllServers})
  $script:ui.StartButton.Add_Click({Start-Server})
  $script:ui.StopButton.Add_Click({[void](Stop-Server $false)})
  $script:ui.RestartButton.Add_Click({[void](Stop-Server $true)})
  $script:ui.LobbyButton.Add_Click({Start-Process "$script:baseUrl/tv"})
  $script:ui.DevicesButton.Add_Click({Start-Process "$script:baseUrl/admin/devices"})
  $script:ui.StudioButton.Add_Click({Start-Process "$script:baseUrl/admin/voices"})
  $script:ui.SamplesButton.Add_Click({$p=Join-Path $script:appRoot 'Voice Samples';if($env:PAV_VOICE_SAMPLES){$p=$env:PAV_VOICE_SAMPLES;if(-not [IO.Path]::IsPathRooted($p)){$p=Join-Path $script:appRoot $p}};Open-Folder $p})
  $script:ui.DataButton.Add_Click({Open-Folder $script:appRoot})
  $script:ui.LogsButton.Add_Click({
    $choice=[Windows.MessageBox]::Show("Export recent anonymised session diagnostics as a ZIP? Choose No to open the local logs folder (including raw console logs).",'Session logs',[Windows.MessageBoxButton]::YesNoCancel,[Windows.MessageBoxImage]::Question)
    if($choice -eq [Windows.MessageBoxResult]::No){Open-Folder $script:logDirectory;return}
    if($choice -ne [Windows.MessageBoxResult]::Yes){return}
    try{
      $files=@(Get-ChildItem -LiteralPath $script:logDirectory -Filter 'session-*.jsonl' -File | Select-Object -ExpandProperty FullName)
      if(-not $files.Count){Show-Notice 'No session diagnostic logs yet.';return}
      $save=[Microsoft.Win32.SaveFileDialog]::new();$save.Filter='ZIP archive (*.zip)|*.zip';$save.FileName='PlayBox-diagnostics-'+(Get-Date -Format 'yyyyMMdd-HHmmss')+'.zip';$save.AddExtension=$true;$save.DefaultExt='.zip'
      if($save.ShowDialog() -eq $true){Compress-Archive -LiteralPath $files -DestinationPath $save.FileName -Force;Show-Notice 'Session diagnostics exported. Share the ZIP only when you choose.'}
    }catch{Show-Notice ('Log export failed: '+$_.Exception.Message)}
  })
  $script:ui.CopyAddress.Add_Click({if($script:joinUrls.Count){try{[Windows.Clipboard]::SetText([string]$script:joinUrls[$script:joinIndex]);Show-Notice 'LAN address copied.'}catch{Show-Notice $_.Exception.Message}}})
  $script:ui.NextAddress.Add_Click({if($script:joinUrls.Count -gt 1){$script:joinIndex=($script:joinIndex+1)%$script:joinUrls.Count;Render-Join}})
  $script:ui.NightRadio.Add_Checked({Set-OperatingMode 'Games Night'})
  $script:ui.DevRadio.Add_Checked({Set-OperatingMode 'Development'})
  $script:window.Add_Closing({
    param($sender,$e)
    if(-not $SelfTest){try{[void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($script:windowPreferences));$bounds=$script:window.RestoreBounds;$w=if($bounds.Width -gt 0){$bounds.Width}else{$script:window.Width};$h=if($bounds.Height -gt 0){$bounds.Height}else{$script:window.Height};@{Width=$w;Height=$h;Maximized=($script:window.WindowState -eq 'Maximized')} | ConvertTo-Json -Compress | Set-Content -LiteralPath $script:windowPreferences -Encoding UTF8}catch{}}
    if($script:serverProcess -and -not $script:serverProcess.HasExited){
      $e.Cancel=$true
      if($script:stopping){return}
      if(-not (Is-OwnServer)){Show-Notice 'Server is still starting or not responding. Check logs; launcher stays open.';return}
      if($script:serverState.matchActive -or $script:serverState.generating){Show-Notice 'Finish the active match or voice generation before closing.';return}
      $r=[Windows.MessageBox]::Show('Stop the server and close Play Box?','Park Ave Play Box',[Windows.MessageBoxButton]::YesNo)
      if($r -eq [Windows.MessageBoxResult]::Yes -and (Stop-Server $false)){$script:closing=$true}
    }
  })
  Update-Controls
  if($SelfTest){
    function Await-State([scriptblock]$predicate){
      $deadline=[DateTime]::UtcNow.AddSeconds(25)
      do{Refresh-Status;if(& $predicate){return};Start-Sleep -Milliseconds 300}while([DateTime]::UtcNow -lt $deadline)
      if(Test-Path -LiteralPath $script:stdoutPath){Get-Content -LiteralPath $script:stdoutPath -Tail 15 | Write-Host};if(Test-Path -LiteralPath $script:stderrPath){Get-Content -LiteralPath $script:stderrPath -Tail 15 | Write-Host};throw "Launcher smoke test timed out: $($script:ui.Notice.Text) | $script:lastStatusError"
    }
    if($script:window.MinWidth -ne 1000 -or $script:window.MinHeight -ne 680 -or -not $script:window.FindName('Dashboard')){throw 'Compact layout invalid'}
    if($script:operatingMode -ne 'Games Night' -or $script:ui.RestartButton.IsEnabled){throw 'Default mode invalid'}
    if(-not [IO.Path]::IsPathRooted($script:logDirectory)){throw 'Log path invalid'}
    if(-not (Test-Path -LiteralPath (Join-Path $script:appRoot 'Park Ave Play Box.lnk') -PathType Leaf)){throw 'Launcher shortcut was not created'}
    Start-Server;Await-State {Is-OwnServer}
    if($script:ui.ServerValue.Text -ne 'Running' -or -not $script:ui.StopButton.IsEnabled -or $script:ui.RestartButton.IsEnabled){throw 'Running controls invalid'}
    if(-not $script:ui.UpdateButton.IsEnabled){throw 'Update button should be available when lobby is idle'}
    $script:ui.UpdateButton.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:updateTestClicks -ne 1){throw 'Updates button click did not reach update handler'}
    Set-UpdateIndicator ('a'*40);if($script:ui.UpdateButton.Content -ne 'Update ready' -or $script:ui.UpdateButton.Background.Color.ToString() -ne '#FF21764D'){throw 'Update ready indicator failed'}
    Set-UpdateIndicator '';if($script:ui.UpdateButton.Content -ne 'Updates'){throw 'Update indicator did not clear'}
    Refresh-Inventory -Force;if($script:ui.InventoryList.Items.Count -ne 5 -or $script:ui.InventoryList.Columns[4].Visibility -ne 'Visible'){throw 'Game inventory missing rows'}
    $script:ui.SystemsTab.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:ui.InventoryList.Items.Count -ne 4 -or $script:ui.InventoryList.Columns[4].Visibility -ne 'Collapsed'){throw 'Systems inventory filter failed'}
    $script:ui.ServerTab.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:ui.InventoryList.Items.Count -ne 2 -or @($script:ui.InventoryList.ItemsSource|Where-Object {$_.Status -eq 'Running'}).Count -ne 2){throw 'Server inventory health failed'}
    $script:ui.GamesTab.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:ui.InventoryList.Items.Count -ne 5){throw 'Game inventory filter failed'}
    $script:lastProbe=[DateTime]::MinValue;$script:nextProbe=[DateTime]::MinValue
    Render-UpdateCheck
    if($script:ui.UpdateNext.Text -ne 'Automatic checks off'){throw 'Initial countdown sentinel failed'}
    $script:ui.DevRadio.IsChecked=$true
    if($script:operatingMode -ne 'Development' -or -not $script:ui.RestartButton.IsEnabled){throw 'Development mode failed'}
    if((Get-UpdateInterval) -ne 180){throw 'Development update interval invalid'}
    Complete-UpdateCheck @{status='pending';sha=('a'*40)}
    if($script:ui.UpdateStatus.Text -ne 'Awaiting verification' -or $script:ui.UpdateNext.Text -ne 'Automatic checks off' -or ($script:nextProbe-$script:lastProbe).TotalSeconds -ne 180){throw 'Pending result or countdown failed'}
    $retryAt=[DateTime]::UtcNow.AddMinutes(10)
    Complete-UpdateCheck @{status='limited';retryUtc=$retryAt;detail='HTTP 403'}
    if($script:ui.UpdateStatus.Text -ne 'GitHub cooldown' -or $script:ui.CheckNowButton.IsEnabled -or $script:nextProbe -ne $retryAt -or $script:ui.UpdateNext.Text -notlike 'Next check in:*'){throw 'Rate limit cooldown failed'}
    Complete-UpdateCheck @{status='pending';sha=('a'*40);summary='3/8 reported steps complete';report='Pending job'}
    if($script:ui.UpdateNext.Text -notlike 'Next check in:*' -or -not $script:ui.VerificationButton.IsEnabled -or $script:ui.VerificationSummary.Text -ne '3/8 reported steps complete'){throw 'Pending verification progress failed'}
    Complete-UpdateCheck @{status='failed';sha=('a'*40);summary='Failed: browser tests';report='ERR_ASSERTION';url='https://github.com/philiphughes86-del/Park-Ave-Play-Box/actions/runs/123'}
    if($script:ui.UpdateStatus.Text -ne 'Build failed verification' -or $script:availableSha -or -not $script:ui.VerificationButton.IsEnabled -or $script:ui.VerificationSummary.Text -ne 'Failed: browser tests' -or $script:verificationReport -ne 'ERR_ASSERTION'){throw 'Failed build report or install gate failed'}
    Complete-UpdateCheck @{status='available';sha=('a'*40);title='Sheep Farm Background';notes='Sheep v1.1.2; new farm artwork'}
    if($script:ui.UpdateStatus.Text -ne ("Update Ready $([char]0x2014) Sheep Farm Background") -or $script:ui.UpdateButton.Content -ne 'Update ready' -or $script:ui.UpdateStatus.ToolTip -notlike '*Sheep v1.1.2*' -or $script:ui.UpdateButton.ToolTip -notlike ('*'+('a'*40)+'*')){throw 'Available result or release notes failed'}
    $script:ui.NightRadio.IsChecked=$true
    if((Get-UpdateInterval) -ne 300 -or ($script:nextProbe-$script:lastProbe).TotalSeconds -ne 300){throw 'Games Night interval invalid'}
    $script:ui.CheckNowButton.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:checkNowTestClicks -ne 1 -or $script:ui.UpdateNext.Text -ne 'Automatic checks off'){throw 'Check now handler failed'}
    $script:ui.DevRadio.IsChecked=$true
    Complete-UpdateCheck @{status='current';sha=('a'*40)}
    if($script:ui.UpdateStatus.Text -ne 'Up to date' -or $script:ui.UpdateButton.Content -ne 'Updates'){throw 'Current build indicator failed'}
    $oldPid=$script:serverProcess.Id
    if(-not (Stop-Server $true)){throw 'Restart refused'}
    Await-State {(Is-OwnServer) -and $script:serverProcess.Id -ne $oldPid}
    if(-not (Stop-Server $false)){throw 'Stop refused'}
    Await-State {-not $script:serverProcess -and -not $script:serverState}
    if(-not $script:ui.StartButton.IsEnabled){throw 'Start control did not recover'}
    Start-Server;Await-State {Is-OwnServer}
    if(-not (@(Find-PlayBoxServers) | Where-Object {$_.ProcessId -eq $script:serverProcess.Id})){throw 'Managed process was not identified'}
    End-AllServers -Confirmed;Await-State {-not $script:serverProcess -and -not $script:serverState}
    Start-Server;Await-State {Is-OwnServer}
    if(-not (Stop-Server $false)){throw 'Stop after emergency restart refused'}
    Await-State {-not $script:serverProcess -and -not $script:serverState}
    Write-Output 'Launcher WPF construction, shortcut creation, auto-start, mode, restart, stop, emergency shutdown and fresh start smoke test passed.'
  }else{
    $script:pollTimer=[Windows.Threading.DispatcherTimer]::new();$script:pollTimer.Interval=[TimeSpan]::FromSeconds(2)
    $script:pollTimer.Add_Tick({try{Refresh-Status;if($script:closing -and -not $script:serverProcess){$script:window.Close()}}catch{Show-Notice $_.Exception.Message}})
    $script:updateTimer=[Windows.Threading.DispatcherTimer]::new();$script:updateTimer.Interval=[TimeSpan]::FromSeconds(1)
    $script:updateTimer.Add_Tick({try{Refresh-UpdateIndicator}catch{Show-Notice $_.Exception.Message}})
    $script:window.Add_ContentRendered({$script:pollTimer.Start();$script:updateTimer.Start();Refresh-Status;if(-not $NoAutoStart -and -not $script:serverState){Start-Server};Request-UpdateCheck})
    [void]$script:window.ShowDialog()
  }
}finally{
  if($script:pollTimer){$script:pollTimer.Stop()}
  if($script:updateTimer){$script:updateTimer.Stop()}
  if($script:updateProbe){try{$script:updateProbe.Stop()}catch{};$script:updateProbe.Dispose()}
  if($SelfTest -and $script:serverProcess -and -not $script:serverProcess.HasExited){$script:serverProcess.Kill();$script:serverProcess.WaitForExit()}
  $mutex.ReleaseMutex();$mutex.Dispose()
}
){$quota[$pair[0]]=$val}}}catch{}}
    function Get-GitHubJson([string]$uri){$response=Invoke-WebRequest -UseBasicParsing -Uri $uri -Headers $headers -TimeoutSec 6;Read-Quota $response;$quota.auth=if($headers.Authorization){'Authenticated'}else{'Unauthenticated'};return ($response.Content|ConvertFrom-Json)}
    function With-Quota($data){$data.quota=$quota;return $data}
    try{
      [Net.ServicePointManager]::SecurityProtocol=[Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
      $headers=@{'User-Agent'='Park-Ave-Play-Box-Launcher';Accept='application/vnd.github+json'}
      # Optional read-only token encrypted for the current Windows user with DPAPI.
      $tokenFile=Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'ParkAvePlayBox\github-token.dpapi'
      if(Test-Path -LiteralPath $tokenFile){
        try{$secret=(Get-Content -LiteralPath $tokenFile -Raw).Trim()|ConvertTo-SecureString;$credential=[System.Management.Automation.PSCredential]::new('github',$secret);$headers.Authorization='Bearer '+$credential.GetNetworkCredential().Password;$secret.Dispose();$credential=$null}
        catch{return @{status='error';sha='';detail='Cannot read the locally encrypted GitHub token. Recreate it for this Windows user.'}}
      }
      $api='https://api.github.com/repos/philiphughes86-del/Park-Ave-Play-Box'
      $branch=Invoke-RestMethod -Uri "$api/branches/multiplayer-lan" -Headers $headers -TimeoutSec 6
      $sha=[string]$branch.commit.sha
      if($sha -notmatch '^[a-f0-9]{40}$'){throw 'Invalid LAN revision'}
      $installed='';$marker=Join-Path $root '.playbox-installed.json'
      if(Test-Path -LiteralPath $marker){try{$installed=(Get-Content -LiteralPath $marker -Raw|ConvertFrom-Json).sha}catch{}}
      if($installed -eq $sha){return @{status='current';sha=$sha}}
      $runs=Invoke-RestMethod -Uri "$api/actions/workflows/lan-tests.yml/runs?branch=multiplayer-lan&head_sha=$sha&event=push&per_page=10" -Headers $headers -TimeoutSec 6
      $matching=@($runs.workflow_runs|Where-Object {$_.head_sha -eq $sha})
      $passed=@($matching|Where-Object {$_.status -eq 'completed' -and $_.conclusion -eq 'success'})
      $active=@($matching|Where-Object {$_.status -ne 'completed'})
      $status=if($passed.Count){'available'}elseif($active.Count -or -not $matching.Count){'pending'}else{'failed'}
      $run=if($passed.Count){$passed[0]}elseif($active.Count){$active[0]}elseif($matching.Count){$matching[0]}else{$null}
      $message=[string]$branch.commit.commit.message
      $parts=$message -split '\r?\n',2
      $title=if($parts[0].Trim()){$parts[0].Trim()}else{'LAN update'}
      $notes=if($parts.Count -gt 1){$parts[1].Trim()}else{'No additional release notes supplied for this revision.'}
      $result=@{status=$status;sha=$sha;title=$title;notes=$notes;summary='Waiting for GitHub verification run';report="Revision: $sha`r`nNo workflow run reported yet."}
      if(-not $run){return $result}
      $result.url="https://github.com/philiphughes86-del/Park-Ave-Play-Box/actions/runs/$($run.id)"
      $result.summary="Verification: $($run.status) / $($run.conclusion)"
      $lines=@("Revision: $sha","Workflow run: $($run.id) (attempt $($run.run_attempt))","Status: $($run.status) / $($run.conclusion)","Run: $($result.url)")
      try{
        $start=[DateTimeOffset]::Parse([string]$run.run_started_at)
        $end=if($run.status -eq 'completed'){[DateTimeOffset]::Parse([string]$run.updated_at)}else{[DateTimeOffset]::UtcNow}
        $lines+="Elapsed at last check: $([Math]::Max(0,[int](($end-$start).TotalSeconds))) seconds"
      }catch{}
      # A successful workflow is already authoritative. Save diagnostic calls for pending/failed builds.
      if($status -eq 'available'){$result.report=$lines -join "`r`n";return $result}
      # Diagnostic API failures must not change the verified-install gate.
      try{
        $jobData=Invoke-RestMethod -Uri "$api/actions/runs/$($run.id)/jobs?per_page=100&filter=latest" -Headers $headers -TimeoutSec 6
        $jobs=@($jobData.jobs|Where-Object {$_})
        $steps=@($jobs|ForEach-Object {$_.steps}|Where-Object {$_ -and $_.name -notmatch '^Post Run |^Set up job$|^Complete job$'})
        $done=@($steps|Where-Object {$_.status -eq 'completed'}).Count
        $failed=@($steps|Where-Object {$_.conclusion -in @('failure','timed_out','action_required','cancelled')})
        $running=@($steps|Where-Object {$_.status -eq 'in_progress'})
        $failedJobs=@($jobs|Where-Object {$_.conclusion -in @('failure','timed_out','action_required','cancelled')})
        if($failed.Count){$result.summary="Failed: $($failed[0].name)"}
        elseif($failedJobs.Count){$result.summary="Failed: $($failedJobs[0].name) ($($failedJobs[0].conclusion))"}
        elseif($running.Count){$result.summary="$done/$($steps.Count) reported steps complete - $($running[0].name)"}
        elseif($steps.Count){$result.summary="$done/$($steps.Count) reported steps complete"}
        $lines+=@('',$result.summary)
        foreach($job in $jobs){
          $lines+=@('',"JOB: $($job.name) [$($job.status) / $($job.conclusion)]","Job log: $($result.url)/job/$($job.id)")
          foreach($step in @($job.steps|Where-Object {$_})){
            $state=if($step.conclusion){$step.conclusion}else{$step.status}
            $lines+="  [$state] $($step.name)"
          }
          if($job.conclusion -eq 'failure' -and $job.check_run_url -match '^https://api\.github\.com/repos/philiphughes86-del/Park-Ave-Play-Box/check-runs/\d+$'){
            try{
              $annotations=Invoke-RestMethod -Uri "$($job.check_run_url)/annotations?per_page=10" -Headers $headers -TimeoutSec 6
              foreach($annotation in @($annotations|Where-Object {$_.annotation_level -eq 'failure'})){
                $lines+="  Error: $($annotation.message)"
                if($annotation.path){$lines+="  Location: $($annotation.path):$($annotation.start_line)"}
              }
            }catch{$lines+='  Detailed annotations unavailable; open the job log above.'}
          }
        }
        if($status -eq 'failed'){$lines+=@('','Open the GitHub job log for complete test output and assertion details.')}
      }catch{$lines+=@('',"Step details unavailable: $($_.Exception.Message)",'Open the GitHub run for details.')}
      $result.report=$lines -join "`r`n"
      return $result
    }catch{
      $response=$_.Exception.Response
      $code=0
      if($response){try{$code=[int]$response.StatusCode}catch{}}
      if($code -eq 401){return @{status='error';sha='';detail='GitHub authentication rejected. Replace or remove the locally encrypted token.'}}
      if($code -in @(403,429)){
        $until=[DateTime]::UtcNow.AddMinutes(5)
        try{
          $remaining=[string]$response.Headers['X-RateLimit-Remaining']
          $reset=[long]0
          if($remaining -eq '0' -and [long]::TryParse([string]$response.Headers['X-RateLimit-Reset'],[ref]$reset)){
            $until=[DateTimeOffset]::FromUnixTimeSeconds($reset).UtcDateTime.AddSeconds(5)
          }
          $retry=[int]0
          if([int]::TryParse([string]$response.Headers['Retry-After'],[ref]$retry)){
            $retryAt=[DateTime]::UtcNow.AddSeconds([Math]::Max(60,$retry)+5)
            if($retryAt -gt $until){$until=$retryAt}
          }
        }catch{}
        if($until -lt [DateTime]::UtcNow.AddSeconds(60)){$until=[DateTime]::UtcNow.AddSeconds(60)}
        return @{status='limited';sha='';detail="GitHub HTTP $code. Automatic retry after $($until.ToLocalTime().ToString('HH:mm:ss')).";retryUtc=$until}
      }
      return @{status='error';sha='';detail=$_.Exception.Message}
    }
  }
  function Render-UpdateCheck{
    $now=[DateTime]::UtcNow
    $colour='#9DAEC9';$label='Not checked yet'
    switch($script:updateCheckState){
      'checking' {$label='Checking GitHub...'}
      'current' {$label='Up to date';$colour='#81E1B0'}
      'available' {$label=if($script:updateTitle){"Update Ready $([char]0x2014) $($script:updateTitle)"}else{'Update available'};$colour='#81E1B0'}
      'pending' {$label='Awaiting verification';$colour='#F4C779'}
      'failed' {$label='Build failed verification';$colour='#FF9292'}
      'limited' {$label='GitHub cooldown';$colour='#F4C779'}
      'error' {$label='Could not check GitHub';$colour='#F4C779'}
    }
    $script:ui.VerificationSummary.Text=if($script:verificationSummary){$script:verificationSummary}else{'No verification report yet'}
    $script:ui.VerificationSummary.ToolTip=$script:verificationReport
    $script:ui.VerificationButton.IsEnabled=[bool]$script:verificationReport
    $script:ui.UpdateStatus.Text=$label
    $script:ui.UpdateStatus.Foreground=Brush $colour
    $script:ui.UpdateDot.Fill=Brush $colour
    $script:ui.UpdateStatus.ToolTip=if($script:updateCheckState -eq 'available'){$script:ui.UpdateButton.ToolTip}elseif($script:updateCheckDetail){$script:updateCheckDetail}else{$label}
    $script:ui.UpdateLast.Text=if($script:lastProbe -eq [DateTime]::MinValue){'Last checked: --'}else{'Last checked: '+$script:lastProbe.ToLocalTime().ToString('HH:mm:ss')}
    $interval=Get-UpdateInterval
    $paused=$script:busy -or $script:stopping -or $script:updateSha -or $script:closing
    if($script:updateCheckState -eq 'checking'){$script:ui.UpdateNext.Text='Next check: after result';$script:ui.UpdateProgress.Value=0}
    elseif($script:updateCheckState -ne 'limited' -and $now -ge $script:githubCooldownUntil -and ($script:updateCheckState -ne 'pending' -or -not $script:verificationReport)){$script:ui.UpdateNext.Text='Automatic checks off';$script:ui.UpdateProgress.Value=0}
    elseif($paused){$script:ui.UpdateNext.Text='Manual checks temporarily paused';$script:ui.UpdateProgress.Value=0}
    else{
      $left=0
      if($script:nextProbe -gt $now){$left=[int][Math]::Ceiling(($script:nextProbe-$now).TotalSeconds)}
      $script:ui.UpdateNext.Text=if($left -eq 0){'Next check: due now'}else{('Next check in: {0:00}m {1:00}s' -f [int][Math]::Floor($left/60),($left%60))}
      $script:ui.UpdateProgress.Value=[Math]::Max(0,[Math]::Min(100,[double](100*(1-$left/$interval))))
    }
    $script:ui.CheckNowButton.IsEnabled=(-not $paused -and -not $script:updateProbe -and $script:updateCheckState -ne 'checking' -and $now -ge $script:githubCooldownUntil)
  }
  function Complete-UpdateCheck($result){
    $status=[string]$result.status;$sha=[string]$result.sha
    if($status -notin @('current','available','pending','failed','limited','error')){$status='error'}
    if($status -eq 'available' -and $sha -notmatch '^[a-f0-9]{40}$'){$status='error'}
    $script:updateCheckState=$status
    $script:updateTitle=[string]$result.title
    $script:updateNotes=[string]$result.notes
    $script:verificationReport=[string]$result.report
    $script:verificationSummary=[string]$result.summary
    $script:verificationUrl=[string]$result.url
    $script:updateCheckDetail=if($result.detail){[string]$result.detail}elseif($sha){"GitHub revision: $sha"}else{''}
    $script:lastProbe=[DateTime]::UtcNow
    $script:nextProbe=$script:lastProbe.AddSeconds((Get-UpdateInterval))
    if($status -eq 'limited'){
      $script:githubCooldownUntil=if($result.retryUtc){[DateTime]$result.retryUtc}else{$script:lastProbe.AddMinutes(5)}
      $script:nextProbe=$script:githubCooldownUntil
    }else{$script:githubCooldownUntil=[DateTime]::MinValue}
    Set-UpdateIndicator $(if($status -eq 'available'){$sha}else{''})
    Render-UpdateCheck
  }
  function Show-VerificationReport{
    if(-not $script:verificationReport){return}
    $dialog=[Windows.Window]::new();$dialog.Title='Play Box - build verification'
    $dialog.Owner=$script:window;$dialog.WindowStartupLocation='CenterOwner';$dialog.Width=770;$dialog.Height=530
    $dialog.MinWidth=460;$dialog.MinHeight=300;$dialog.Background=Brush '#101522';$dialog.Foreground=Brush '#F1F5FC'
    $panel=[Windows.Controls.DockPanel]::new();$panel.Margin=[Windows.Thickness]::new(12)
    $buttons=[Windows.Controls.StackPanel]::new();$buttons.Orientation='Horizontal'
    [Windows.Controls.DockPanel]::SetDock($buttons,'Bottom')
    $snapshot=$script:verificationReport;$url=$script:verificationUrl
    $copy=[Windows.Controls.Button]::new();$copy.Content='Copy error / report';$copy.Padding=[Windows.Thickness]::new(12,6,12,6);$copy.Margin=[Windows.Thickness]::new(0,8,8,0)
    $copy.Add_Click(({try{[Windows.Clipboard]::SetText($snapshot);$copy.Content='Copied'}catch{[void][Windows.MessageBox]::Show($_.Exception.Message,'Copy failed')}}).GetNewClosure())
    $open=[Windows.Controls.Button]::new();$open.Content='Open GitHub logs';$open.Padding=$copy.Padding;$open.Margin=$copy.Margin
    $open.IsEnabled=$url -match '^https://github\.com/philiphughes86-del/Park-Ave-Play-Box/actions/runs/\d+$'
    $open.Add_Click(({try{if($url -match '^https://github\.com/philiphughes86-del/Park-Ave-Play-Box/actions/runs/\d+$'){Start-Process $url}}catch{[void][Windows.MessageBox]::Show($_.Exception.Message,'Cannot open log')}}).GetNewClosure())
    $close=[Windows.Controls.Button]::new();$close.Content='Close';$close.Padding=$copy.Padding;$close.Margin=$copy.Margin;$close.Add_Click(({$dialog.Close()}).GetNewClosure())
    [void]$buttons.Children.Add($copy);[void]$buttons.Children.Add($open);[void]$buttons.Children.Add($close)
    [void]$panel.Children.Add($buttons)
    $report=[Windows.Controls.TextBox]::new();$report.Text=$snapshot;$report.IsReadOnly=$true
    $report.TextWrapping='Wrap';$report.AcceptsReturn=$true;$report.VerticalScrollBarVisibility='Auto'
    $report.Background=Brush '#1A2233';$report.Foreground=Brush '#F1F5FC';$report.Padding=[Windows.Thickness]::new(10)
    [void]$panel.Children.Add($report);$dialog.Content=$panel
    [void]$dialog.ShowDialog()
  }
  function Set-OperatingMode([string]$mode){
    $script:operatingMode=$mode
    $script:nextProbe=if($script:lastProbe -eq [DateTime]::MinValue){[DateTime]::MinValue}else{$script:lastProbe.AddSeconds((Get-UpdateInterval))}
    if($script:githubCooldownUntil -gt $script:nextProbe){$script:nextProbe=$script:githubCooldownUntil}
    Update-Controls;Render-UpdateCheck
    if(-not $SelfTest){Refresh-UpdateIndicator}
  }
  function Request-UpdateCheck{
    if($SelfTest){$script:checkNowTestClicks++;$script:nextProbe=[DateTime]::MinValue;Render-UpdateCheck;return}
    if($script:updateProbe -or $script:busy -or $script:stopping -or $script:updateSha -or [DateTime]::UtcNow -lt $script:githubCooldownUntil){return}
    $script:nextProbe=[DateTime]::MinValue
    $script:manualUpdateRequested=$true
    Refresh-UpdateIndicator
  }
  function Refresh-UpdateIndicator{
    if($SelfTest){return}
    if($script:updateProbe){
      if(-not $script:probeHandle.IsCompleted){Render-UpdateCheck;return}
      $result=$null
      try{$items=@($script:updateProbe.EndInvoke($script:probeHandle));if($items.Count){$result=$items[-1]}}
      catch{$result=@{status='error';detail=$_.Exception.Message}}
      finally{$script:updateProbe.Dispose();$script:updateProbe=$null;$script:probeHandle=$null}
      if(-not $result){$result=@{status='error';detail='No response from update check'}}
      Complete-UpdateCheck $result
    }
    $watching=($script:updateCheckState -eq 'limited') -or ($script:updateCheckState -eq 'pending' -and [bool]$script:verificationReport)
    if((-not $script:manualUpdateRequested -and -not $watching) -or $script:busy -or $script:stopping -or $script:updateSha -or $script:closing -or [DateTime]::UtcNow -lt $script:nextProbe -or [DateTime]::UtcNow -lt $script:githubCooldownUntil){Render-UpdateCheck;return}
    $script:manualUpdateRequested=$false
    try{
      $script:updateCheckState='checking'
      $script:updateProbe=[PowerShell]::Create()
      [void]$script:updateProbe.AddScript($script:queryUpdate.ToString()).AddArgument($script:appRoot)
      $script:probeHandle=$script:updateProbe.BeginInvoke()
    }catch{if($script:updateProbe){$script:updateProbe.Dispose()};$script:updateProbe=$null;$script:probeHandle=$null;Complete-UpdateCheck @{status='error';detail=$_.Exception.Message}}
    Render-UpdateCheck
  }
  function Render-Inventory{
    $s=$script:serverState;$data=$script:inventoryData
    foreach($pair in @(@('games','GamesTab'),@('systems','SystemsTab'),@('server','ServerTab'))){
      $selected=$script:inventoryTab -eq $pair[0]
      $script:ui[$pair[1]].Background=Brush $(if($selected){'#4779D4'}else{'#26364F'})
    }
    $script:ui.InventoryList.Columns[4].Visibility=if($script:inventoryTab -eq 'games'){'Visible'}else{'Collapsed'}
    if(-not $data){$script:ui.InventorySummary.Text='Awaiting local status';return}
    $rows=@(foreach($c in $data.components){
      $g=$data.games|Where-Object {$_.id -eq $c.id}|Select-Object -First 1
      $group=if($c.id -in @('launcher','server')){'server'}elseif($g -or $c.id -in @('fortunes','stupidity','sheep','avalie','dicebluff')){'games'}else{'systems'}
      if($group -ne $script:inventoryTab){continue}
      $short=if($c.revision){$c.revision.Substring(0,8)}else{'Unknown'}
      $version=if($g){[string]$g.version}elseif($c.version){[string]$c.version}else{'Unknown'}
      if($c.revision){$version="$version / $short"}
      $health='#81E1B0';$status='Installed';$voice='Not applicable';$voiceColour='#9DAEC9'
      if(@($c.missing|Where-Object {$_}).Count){$health='#FF9292';$status='Missing files'}
      elseif($c.id -eq 'server'){
        if($s){$status=if(Is-OwnServer){'Running'}else{'External server'};if(-not (Is-OwnServer)){$health='#F4C779'}}
        else{$health='#FF9292';$status='Stopped'}
      }elseif($c.id -eq 'launcher'){$status='Running'}
      elseif($c.id -eq 'voice'){
        if(-not $s){$health='#F4C779';$status='Not verified'}
        elseif($s.generating){$status='Generating'}
        elseif($s.chatterboxInstalled -or $s.voiceInstalled){$status='Installed'}
        else{$health='#F4C779';$status='Playback only'}
      }elseif($g){if($s){$status='Available'}else{$status='Offline';$health='#F4C779'}}
      elseif($group -eq 'games'){$health='#F4C779';$status='Not registered'}
      if($g){
        $v=$g.voice
        if(-not $v.scriptAvailable){$voice='No script';$voiceColour='#F4C779'}
        elseif($v.published){$voice="Published ($($v.ready)/$($v.total))";$voiceColour='#81E1B0'}
        elseif(-not $v.assigned){$voice='Choose presenter';$voiceColour='#F4C779'}
        elseif($v.total -gt 0 -and $v.ready -eq $v.total){$voice="Ready to publish ($($v.ready)/$($v.total))";$voiceColour='#F4C779'}
        elseif($v.ready -eq 0){$voice="Not generated (0/$($v.total))";$voiceColour='#F4C779'}
        else{$voice="Generating required: $($v.ready)/$($v.total)";$voiceColour='#F4C779'}
        if(-not $s){$voiceColour='#9DAEC9';$voice="Last known: $voice"}
      }
      $date=if($c.updated){[DateTimeOffset]::Parse($c.updated).ToLocalTime().ToString('dd MMM yyyy')}else{'Unknown'}
      [pscustomobject]@{Name=$c.name;Version=$version;Updated=$date;Status=$status;HealthColour=$health;HealthBrush=(Brush $health);Voice=$voice;VoiceColour=$voiceColour;VoiceBrush=(Brush $voiceColour)}
    })
    $script:ui.InventoryList.ItemsSource=$rows
    $good=@($rows|Where-Object {$_.HealthColour -eq '#81E1B0'}).Count
    $warn=@($rows|Where-Object {$_.HealthColour -eq '#F4C779'}).Count
    $bad=@($rows|Where-Object {$_.HealthColour -eq '#FF9292'}).Count
    $script:ui.InventorySummary.Text="$good OK  |  $warn attention  |  $bad issue"
  }
  function Select-InventoryTab([string]$tab){
    $script:inventoryTab=$tab;Render-Inventory
  }
  function Refresh-Inventory([switch]$Force){
    $s=$script:serverState
    $liveKey=if($s){"$($s.pid)/$($s.generating)/$($s.device)/$($s.chatterboxInstalled)/$($s.voiceInstalled)"}else{'offline'}
    if($liveKey -ne $script:inventoryLiveKey){$script:inventoryLiveKey=$liveKey;Render-Inventory}
    if(-not $s){$script:inventoryAt=[DateTime]::MinValue;$script:ui.InventoryHint.Text='Server offline. Last known inventory retained; start server to refresh.';return}
    if($s.matchActive -or $s.generating){$script:ui.InventoryHint.Text='Live game or voice generation active; inventory refresh deferred.';return}
    if(-not $Force -and [DateTime]::UtcNow -lt $script:inventoryAt){return}
    $script:inventoryAt=[DateTime]::UtcNow.AddMinutes(2)
    try{
      $data=Invoke-RestMethod -Uri "$script:baseUrl/admin/server/inventory" -TimeoutSec 6
      $script:inventoryData=$data
      Render-Inventory
      $marker=Join-Path $script:appRoot '.playbox-installed.json';$detail='Installed build: manual / unknown revision'
      if(Test-Path -LiteralPath $marker){try{$m=Get-Content -LiteralPath $marker -Raw|ConvertFrom-Json;if($m.sha -match '^[a-f0-9]{40}$'){$detail="Installed GitHub build: $($m.sha.Substring(0,8))"}}catch{}}
      $script:ui.BuildDetail.Text=$detail
      $script:ui.InventoryHint.Text='Green = available / installed / published. Amber = attention. Red = stopped or missing. Voice counts are local file checks.'
    }catch{$script:ui.InventoryHint.Text="Inventory unavailable: $($_.Exception.Message)"}
  }
  function Update-Controls{
    $s=$script:serverState;$own=Is-OwnServer;$blocked=[bool]($s -and ($s.matchActive -or $s.generating))
    $script:ui.StartButton.IsEnabled=(-not $script:updateSha -and -not $s -and -not $script:starting -and -not $script:busy -and -not $script:restartPending -and -not $script:serverProcess)
    $script:ui.EndAllButton.IsEnabled=(-not $script:busy -and -not $script:updateSha)
    $script:ui.UpdateButton.IsEnabled=(-not $script:busy -and -not $script:starting -and -not $script:stopping -and -not $script:updateSha -and (-not $s -and -not $script:serverProcess -or $own -and -not $s.generating -and (-not $s.matchActive -or $script:operatingMode -eq 'Development')))
    $script:ui.StopButton.IsEnabled=($own -and -not $blocked -and -not $script:busy -and -not $script:stopping)
    $script:ui.RestartButton.IsEnabled=($script:ui.StopButton.IsEnabled -and $script:operatingMode -eq 'Development')
    $script:ui.LobbyButton.IsEnabled=($null -ne $s -and -not $script:stopping)
    $script:ui.DevicesButton.IsEnabled=($null -ne $s -and -not $script:stopping)
    $script:ui.StudioButton.IsEnabled=($null -ne $s -and -not $blocked -and -not $script:stopping)
    $script:ui.CopyAddress.IsEnabled=($script:joinUrls.Count -gt 0)
    $script:ui.NextAddress.IsEnabled=($script:joinUrls.Count -gt 1)
    $script:ui.ModePill.Text=$script:operatingMode.ToUpperInvariant()
    $script:ui.ModeDetail.Text=if($script:operatingMode -eq 'Games Night'){'Restart locked'}else{'Restart when idle'}
  }
  function Render-Join{
    if($script:joinUrls.Count -eq 0){
      $script:ui.AddressValue.Text=if($script:serverState){'No private LAN address found'}else{'Waiting for server...'}
      $script:ui.AddressCount.Text='';$script:ui.JoinQR.Source=$null;$script:ui.QrLabel.Text='QR when online';$script:renderedQR='';return
    }
    $url=[string]$script:joinUrls[$script:joinIndex]
    $script:ui.AddressValue.Text=$url
    $script:ui.AddressCount.Text=('{0} / {1}' -f ($script:joinIndex+1),$script:joinUrls.Count)
    if($url -eq $script:renderedQR){return}
    $script:ui.JoinQR.Source=$null;$script:ui.QrLabel.Text='QR unavailable'
    $entry=@($script:serverState.qr | Where-Object {$_.url -eq $url}) | Select-Object -First 1
    if($entry -and $entry.matrix.Count -eq 25){
      $matrix=$entry.matrix;$path=[Text.StringBuilder]::new()
      for($y=0;$y -lt 25;$y++){for($x=0;$x -lt 25;$x++){if($matrix[$y][$x]){[void]$path.Append("M$($x+4),$($y+4) h1 v1 h-1 z ")}}}
      $drawing=[Windows.Media.DrawingGroup]::new()
      $background=[Windows.Media.GeometryDrawing]::new([Windows.Media.Brushes]::White,$null,[Windows.Media.RectangleGeometry]::new([Windows.Rect]::new(0,0,33,33)))
      $drawing.Children.Add($background)
      $drawing.Children.Add([Windows.Media.GeometryDrawing]::new([Windows.Media.Brushes]::Black,$null,[Windows.Media.Geometry]::Parse($path.ToString())))
      $image=[Windows.Media.DrawingImage]::new($drawing);$image.Freeze();$script:ui.JoinQR.Source=$image
      $script:ui.QrLabel.Text='Scan to join';$script:renderedQR=$url
    }
  }
  function Refresh-Status{
    if($script:busy){return}
    $script:serverState=Read-Status
    if($script:serverProcess -and $script:serverProcess.HasExited){
      $script:serverProcess.WaitForExit();$code=$script:serverProcess.ExitCode;$script:serverProcess.Dispose();$script:serverProcess=$null;$script:ownerToken=$null;$script:starting=$false;$script:stopping=$false
      if($script:updateSha){Begin-Update;return}
      if($script:restartPending){$script:restartPending=$false;Start-Server;return}
      $detail='';if(Test-Path -LiteralPath $script:stderrPath){$detail=(Get-Content -LiteralPath $script:stderrPath -Tail 8 | Where-Object {$_ -match 'Error:|EADDRINUSE|ENOENT|MODULE_NOT_FOUND'} | Select-Object -First 1)}
      Show-Notice $(if($code -eq 0){'Server stopped safely.'}elseif($detail){"Startup error: $detail"}else{"Server exited (code $code). Open logs for details."})
    }
    $s=$script:serverState
    if($s){
      $script:starting=$false
      $own=Is-OwnServer
      $script:ui.ServerValue.Text=if($script:stopping){'Stopping'}else{'Running'}
      $script:ui.ServerValue.Foreground=Brush $(if($script:stopping){'#F4C779'}else{'#81E1B0'})
      $script:ui.ServerDetail.Text=if($own){"Managed by this launcher / port $script:serverPort"}else{'External server / read-only'}
      $script:ui.DeviceValue.Text=[string]([int]$s.players+[int]$s.displays)
      $script:ui.DeviceDetail.Text="$($s.players) players/controllers  /  $($s.displays) displays"
      $script:ui.ActivityDetail.Text=if($s.matchActive){'Match active - shutdown locked'}elseif($s.generating){'Voice generation active - shutdown locked'}else{'Lobby idle - safe to stop'}
      $urls=@($s.lan | Where-Object {$_})
      if(($script:joinUrls -join '|') -ne ($urls -join '|')){$script:joinUrls=$urls;$script:joinIndex=0;$script:renderedQR=''}
      if(-not $own){Show-Notice 'External server detected. Use END ALL to stop it, then Start to take control.'}
    }else{
      $script:joinUrls=@();$script:joinIndex=0
      $script:ui.ServerValue.Text=if($script:stopping){'Stopping'}elseif($script:starting){'Starting'}elseif($script:serverProcess){'No response'}else{'Stopped'}
      $script:ui.ServerValue.Foreground=Brush '#F4C779'
      $script:ui.ServerDetail.Text=if($script:serverProcess -and -not $script:serverProcess.HasExited){'Process running; status request timed out. See Logs.'}else{'No active local status connection'}
      $script:ui.DeviceValue.Text='--';$script:ui.DeviceDetail.Text='Players and displays'
      $script:ui.ActivityDetail.Text='No active status connection'
      if($script:starting -and ([DateTime]::UtcNow-$script:startedAt).TotalSeconds -gt 20){$script:starting=$false;Show-Notice "Startup not responding: $script:lastStatusError. Open logs for details."}
    }
    Render-Join;Update-Controls
    Refresh-Inventory
  }
  function Start-Server{
    if($script:busy -or $script:serverProcess -or $script:closing -or $script:updateSha){return}
    if(Read-Status){Refresh-Status;return}
    if(-not (Test-ServerPortFree)){Show-Notice "Port $script:serverPort is still occupied. Wait for shutdown to complete, then press Start. END ALL only stops identified Play Box processes.";return}
    $script:busy=$true
    try{
      $node=Get-Command node.exe -CommandType Application -ErrorAction Stop | Select-Object -First 1
      $version=& $node.Source --version
      if($version -notmatch '^v(\d+)' -or [int]$Matches[1] -lt 22){throw 'Node.js 22 or newer is required.'}
      [void](New-Item -ItemType Directory -Path $script:logDirectory -Force)
      $script:ownerToken=[Guid]::NewGuid().ToString('N')+[Guid]::NewGuid().ToString('N')
      $psi=[Diagnostics.ProcessStartInfo]::new()
      $psi.FileName=$node.Source
      $psi.Arguments='"'+(Join-Path $script:appRoot 'launcher-server.js')+'"'
      $psi.WorkingDirectory=$script:appRoot
      $psi.UseShellExecute=$false
      $psi.CreateNoWindow=$true
      $psi.EnvironmentVariables['PAV_LAUNCHER_TOKEN']=$script:ownerToken
      $psi.EnvironmentVariables['PORT']=[string]$script:serverPort
      $script:serverProcess=[Diagnostics.Process]::Start($psi)
      if(-not $script:serverProcess){throw 'Node process could not be started.'}
      $null=$script:serverProcess.Handle
      $script:starting=$true;$script:startedAt=[DateTime]::UtcNow
      Show-Notice 'Starting Play Box. Existing voices, content and statistics stay in place.'
    }catch{Show-Notice "Startup failed: $($_.Exception.Message)";$script:ownerToken=$null}
    finally{$script:busy=$false;Update-Controls}
  }
  function Stop-Server([bool]$restart=$false){
    if($script:busy -or $script:stopping -or -not (Is-OwnServer)){return $false}
    if($restart -and $script:operatingMode -ne 'Development'){return $false}
    $script:busy=$true
    try{
      $headers=@{Authorization="Bearer $script:ownerToken"};if($script:updateSha){$headers["X-PAV-Update"]="1"}
      $s=Invoke-RestMethod -Uri "$script:baseUrl/admin/server/stop" -Method Post -Headers $headers -TimeoutSec 3
      if(-not $s.stopping){throw 'Server did not confirm safe shutdown.'}
      $script:stopping=$true;$script:restartPending=$restart
      Show-Notice $(if($restart){'Restart requested. Connected clients will need to rejoin.'}else{'Safe shutdown requested.'})
      return $true
    }catch{Show-Notice "Stop refused: $($_.Exception.Message). Finish the match or generation first.";return $false}
    finally{$script:busy=$false;Update-Controls}
  }
  # Identify only this installation's absolute Node entry points, the managed child,
  # and a verified Play Box status PID listening on our configured port.
  function Find-PlayBoxServers{
    $nodes=@(Get-CimInstance Win32_Process -Filter "Name='node.exe'" -ErrorAction Stop)
    $entries=@('server.js','launcher-server.js') | ForEach-Object {[regex]::Escape((Join-Path $script:appRoot $_))}
    $pattern='(?i)(?:^|\s|")(?:(?:'+($entries -join '|')+'))(?:"|\s|$)'
    $reported=Read-Status
    $portOwners=@()
    if($reported){
      try{$portOwners=@(Get-NetTCPConnection -LocalPort $script:serverPort -State Listen -ErrorAction Stop | Select-Object -ExpandProperty OwningProcess)}catch{}
    }
    foreach($n in $nodes){
      $managed=$script:serverProcess -and -not $script:serverProcess.HasExited -and $n.ProcessId -eq $script:serverProcess.Id
      $absolute=$n.CommandLine -match $pattern
      $verified=$reported -and $n.ProcessId -eq [int]$reported.pid -and $portOwners -contains $n.ProcessId -and $n.CommandLine -match '(?i)(?:^|[\\/\s"])(?:launcher-server|server)\.js(?:"|\s|$)'
      if($managed -or $absolute -or $verified){$n}
    }
  }
  function End-AllServers([switch]$Confirmed){
    if($script:busy){return}
    try{$targets=@(Find-PlayBoxServers)}catch{Show-Notice "Cannot inspect server processes: $($_.Exception.Message)";return}
    if(-not $targets.Count){Show-Notice 'No identifiable Play Box servers found. Unrelated processes were left alone.';return}
    if(-not $Confirmed){
      $answer=[Windows.MessageBox]::Show("Force stop $($targets.Count) identified Play Box server(s) and their workers? Active games and unfinished voice generation will be interrupted. Saved audio and statistics are not deleted.",'Emergency shutdown',[Windows.MessageBoxButton]::YesNo,[Windows.MessageBoxImage]::Warning)
      if($answer -ne [Windows.MessageBoxResult]::Yes){return}
    }
    $script:busy=$true;$script:restartPending=$false;$script:closing=$false
    $ended=0;$failed=0
    try{
      foreach($target in $targets){
        # Revalidate PID and creation time immediately before terminating the tree.
        $current=Get-CimInstance Win32_Process -Filter "ProcessId=$($target.ProcessId)" -ErrorAction SilentlyContinue
        if(-not $current){$ended++;continue}
        if($current.CreationDate -ne $target.CreationDate -or $current.CommandLine -ne $target.CommandLine){$failed++;continue}
        $null=& "$env:SystemRoot\System32\taskkill.exe" /PID $target.ProcessId /T /F 2>&1
        if($LASTEXITCODE -eq 0){$ended++}else{$failed++}
      }
      $script:starting=$false;$script:stopping=$false
    }catch{Show-Notice "Emergency shutdown error: $($_.Exception.Message)";return}
    finally{$script:busy=$false}
    Refresh-Status
    if(Test-ServerPortFree){Show-Notice "Emergency shutdown: $ended stopped, $failed failed. Start to open a fresh server."}else{Show-Notice "Emergency shutdown: $ended stopped, $failed failed. Port $script:serverPort is still occupied; wait briefly before Start."}
  }
  function Check-Update([switch]$Quiet){
    if($script:busy -or -not $script:ui.UpdateButton.IsEnabled){return}
    if($SelfTest){$script:updateTestClicks++;Show-Notice 'Update button handler reached.';return}
    if($script:updateProbe){Show-Notice 'An update check is already running. See update status.';return}
    if([DateTime]::UtcNow -lt $script:githubCooldownUntil){Show-Notice $script:updateCheckDetail;return}
    Show-Notice 'Checking GitHub for updates...'
    $script:updateCheckState='checking';Render-UpdateCheck
    $script:busy=$true
    $approved=$false
    try{
      $result=& $script:queryUpdate $script:appRoot
      Complete-UpdateCheck $result
      $sha=[string]$result.sha
      if($result.status -eq 'current'){if(-not $Quiet){Show-Notice "Up to date ($($sha.Substring(0,8))).";[void][Windows.MessageBox]::Show('You are already running the latest LAN build.','Play Box updates')};return}
      if($result.status -ne 'available'){
        $message=switch($result.status){'pending'{'Latest LAN build is awaiting verification.'};'failed'{'Latest LAN build failed verification.'};default{"Could not check GitHub: $($result.detail)"}}
        Show-Notice $message
        if(-not $Quiet){[void][Windows.MessageBox]::Show("$message Your current installation has not been changed.",'Play Box updates')}
        return
      }
      if($Quiet){Show-Notice "Verified update $($sha.Substring(0,8)) available. Select Updates to install.";return}
      $reply=[Windows.MessageBox]::Show("Install verified LAN build $($sha.Substring(0,8))? The launcher will close, back up application files, update and reopen. Connected devices will reconnect automatically. If an active game cannot be safely resumed, everyone will return to the lobby. Your saved voices, logos, game data and AI installations will be kept.",'Play Box update',[Windows.MessageBoxButton]::YesNo)
      if($reply -eq [Windows.MessageBoxResult]::Yes){$script:updateSha=$sha;$approved=$true}
    }catch{if(-not $Quiet){Show-Notice "Update check failed: $($_.Exception.Message)";[void][Windows.MessageBox]::Show("Could not check GitHub: $($_.Exception.Message)",'Play Box updates')}}
    finally{$script:busy=$false;Update-Controls;Render-UpdateCheck}
    if($approved){
      $script:serverState=Read-Status
      if($script:serverState){
        if(-not (Is-OwnServer) -or ($script:serverState.matchActive -and $script:operatingMode -ne 'Development') -or $script:serverState.generating){$script:updateSha=$null;Show-Notice 'Update cancelled: server is external or in use.';Update-Controls;return}
        if(-not (Stop-Server $false)){$script:updateSha=$null;Update-Controls}
      }elseif($script:serverProcess -or -not (Test-ServerPortFree)){$script:updateSha=$null;Show-Notice 'Update cancelled: local server has not stopped.';Update-Controls}
      else{Begin-Update}
    }
  }
  function Begin-Update{
    if(-not $script:updateSha){return}
    try{
      $deadline=[DateTime]::UtcNow.AddSeconds(8);while(-not (Test-ServerPortFree) -and [DateTime]::UtcNow -lt $deadline){Start-Sleep -Milliseconds 200}
      if(-not (Test-ServerPortFree)){throw 'The configured server port is still occupied.'}
      $helper=Join-Path ([IO.Path]::GetTempPath()) ('PAV-update-'+[Guid]::NewGuid().ToString('N')+'.ps1')
      Copy-Item -LiteralPath (Join-Path $script:appRoot 'Update Play Box.ps1') -Destination $helper -ErrorAction Stop
      $arg='-NoProfile -STA -WindowStyle Hidden -ExecutionPolicy Bypass -File "'+$helper+'" -Root "'+$script:appRoot+'" -Sha '+$script:updateSha+' -ParentPid '+$PID+' -Port '+$script:serverPort
      Start-Process -FilePath (Join-Path $PSHOME 'powershell.exe') -ArgumentList $arg -WindowStyle Hidden
      $script:updateSha=$null;$script:window.Close()
    }catch{$script:updateSha=$null;Show-Notice "Cannot start update: $($_.Exception.Message)";Update-Controls}
  }
  function Open-Folder([string]$directory){
    try{[void](New-Item -ItemType Directory -Path $directory -Force);Start-Process explorer.exe -ArgumentList ('"'+$directory+'"')}catch{Show-Notice $_.Exception.Message}
  }
  $script:ui.UpdateButton.Add_Click({Check-Update})
  $script:ui.CheckNowButton.Add_Click({Request-UpdateCheck})
  $script:ui.VerificationButton.Add_Click({Show-VerificationReport})
  $script:ui.InventoryRefresh.Add_Click({Refresh-Inventory -Force})
  $script:ui.GamesTab.Add_Click({Select-InventoryTab 'games'})
  $script:ui.SystemsTab.Add_Click({Select-InventoryTab 'systems'})
  $script:ui.ServerTab.Add_Click({Select-InventoryTab 'server'})
  Select-InventoryTab 'games'
  $script:ui.EndAllButton.Add_Click({End-AllServers})
  $script:ui.StartButton.Add_Click({Start-Server})
  $script:ui.StopButton.Add_Click({[void](Stop-Server $false)})
  $script:ui.RestartButton.Add_Click({[void](Stop-Server $true)})
  $script:ui.LobbyButton.Add_Click({Start-Process "$script:baseUrl/tv"})
  $script:ui.DevicesButton.Add_Click({Start-Process "$script:baseUrl/admin/devices"})
  $script:ui.StudioButton.Add_Click({Start-Process "$script:baseUrl/admin/voices"})
  $script:ui.SamplesButton.Add_Click({$p=Join-Path $script:appRoot 'Voice Samples';if($env:PAV_VOICE_SAMPLES){$p=$env:PAV_VOICE_SAMPLES;if(-not [IO.Path]::IsPathRooted($p)){$p=Join-Path $script:appRoot $p}};Open-Folder $p})
  $script:ui.DataButton.Add_Click({Open-Folder $script:appRoot})
  $script:ui.LogsButton.Add_Click({
    $choice=[Windows.MessageBox]::Show("Export recent anonymised session diagnostics as a ZIP? Choose No to open the local logs folder (including raw console logs).",'Session logs',[Windows.MessageBoxButton]::YesNoCancel,[Windows.MessageBoxImage]::Question)
    if($choice -eq [Windows.MessageBoxResult]::No){Open-Folder $script:logDirectory;return}
    if($choice -ne [Windows.MessageBoxResult]::Yes){return}
    try{
      $files=@(Get-ChildItem -LiteralPath $script:logDirectory -Filter 'session-*.jsonl' -File | Select-Object -ExpandProperty FullName)
      if(-not $files.Count){Show-Notice 'No session diagnostic logs yet.';return}
      $save=[Microsoft.Win32.SaveFileDialog]::new();$save.Filter='ZIP archive (*.zip)|*.zip';$save.FileName='PlayBox-diagnostics-'+(Get-Date -Format 'yyyyMMdd-HHmmss')+'.zip';$save.AddExtension=$true;$save.DefaultExt='.zip'
      if($save.ShowDialog() -eq $true){Compress-Archive -LiteralPath $files -DestinationPath $save.FileName -Force;Show-Notice 'Session diagnostics exported. Share the ZIP only when you choose.'}
    }catch{Show-Notice ('Log export failed: '+$_.Exception.Message)}
  })
  $script:ui.CopyAddress.Add_Click({if($script:joinUrls.Count){try{[Windows.Clipboard]::SetText([string]$script:joinUrls[$script:joinIndex]);Show-Notice 'LAN address copied.'}catch{Show-Notice $_.Exception.Message}}})
  $script:ui.NextAddress.Add_Click({if($script:joinUrls.Count -gt 1){$script:joinIndex=($script:joinIndex+1)%$script:joinUrls.Count;Render-Join}})
  $script:ui.NightRadio.Add_Checked({Set-OperatingMode 'Games Night'})
  $script:ui.DevRadio.Add_Checked({Set-OperatingMode 'Development'})
  $script:window.Add_Closing({
    param($sender,$e)
    if(-not $SelfTest){try{[void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($script:windowPreferences));$bounds=$script:window.RestoreBounds;$w=if($bounds.Width -gt 0){$bounds.Width}else{$script:window.Width};$h=if($bounds.Height -gt 0){$bounds.Height}else{$script:window.Height};@{Width=$w;Height=$h;Maximized=($script:window.WindowState -eq 'Maximized')} | ConvertTo-Json -Compress | Set-Content -LiteralPath $script:windowPreferences -Encoding UTF8}catch{}}
    if($script:serverProcess -and -not $script:serverProcess.HasExited){
      $e.Cancel=$true
      if($script:stopping){return}
      if(-not (Is-OwnServer)){Show-Notice 'Server is still starting or not responding. Check logs; launcher stays open.';return}
      if($script:serverState.matchActive -or $script:serverState.generating){Show-Notice 'Finish the active match or voice generation before closing.';return}
      $r=[Windows.MessageBox]::Show('Stop the server and close Play Box?','Park Ave Play Box',[Windows.MessageBoxButton]::YesNo)
      if($r -eq [Windows.MessageBoxResult]::Yes -and (Stop-Server $false)){$script:closing=$true}
    }
  })
  Update-Controls
  if($SelfTest){
    function Await-State([scriptblock]$predicate){
      $deadline=[DateTime]::UtcNow.AddSeconds(25)
      do{Refresh-Status;if(& $predicate){return};Start-Sleep -Milliseconds 300}while([DateTime]::UtcNow -lt $deadline)
      if(Test-Path -LiteralPath $script:stdoutPath){Get-Content -LiteralPath $script:stdoutPath -Tail 15 | Write-Host};if(Test-Path -LiteralPath $script:stderrPath){Get-Content -LiteralPath $script:stderrPath -Tail 15 | Write-Host};throw "Launcher smoke test timed out: $($script:ui.Notice.Text) | $script:lastStatusError"
    }
    if($script:window.MinWidth -ne 1000 -or $script:window.MinHeight -ne 680 -or -not $script:window.FindName('Dashboard')){throw 'Compact layout invalid'}
    if($script:operatingMode -ne 'Games Night' -or $script:ui.RestartButton.IsEnabled){throw 'Default mode invalid'}
    if(-not [IO.Path]::IsPathRooted($script:logDirectory)){throw 'Log path invalid'}
    if(-not (Test-Path -LiteralPath (Join-Path $script:appRoot 'Park Ave Play Box.lnk') -PathType Leaf)){throw 'Launcher shortcut was not created'}
    Start-Server;Await-State {Is-OwnServer}
    if($script:ui.ServerValue.Text -ne 'Running' -or -not $script:ui.StopButton.IsEnabled -or $script:ui.RestartButton.IsEnabled){throw 'Running controls invalid'}
    if(-not $script:ui.UpdateButton.IsEnabled){throw 'Update button should be available when lobby is idle'}
    $script:ui.UpdateButton.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:updateTestClicks -ne 1){throw 'Updates button click did not reach update handler'}
    Set-UpdateIndicator ('a'*40);if($script:ui.UpdateButton.Content -ne 'Update ready' -or $script:ui.UpdateButton.Background.Color.ToString() -ne '#FF21764D'){throw 'Update ready indicator failed'}
    Set-UpdateIndicator '';if($script:ui.UpdateButton.Content -ne 'Updates'){throw 'Update indicator did not clear'}
    Refresh-Inventory -Force;if($script:ui.InventoryList.Items.Count -ne 5 -or $script:ui.InventoryList.Columns[4].Visibility -ne 'Visible'){throw 'Game inventory missing rows'}
    $script:ui.SystemsTab.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:ui.InventoryList.Items.Count -ne 4 -or $script:ui.InventoryList.Columns[4].Visibility -ne 'Collapsed'){throw 'Systems inventory filter failed'}
    $script:ui.ServerTab.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:ui.InventoryList.Items.Count -ne 2 -or @($script:ui.InventoryList.ItemsSource|Where-Object {$_.Status -eq 'Running'}).Count -ne 2){throw 'Server inventory health failed'}
    $script:ui.GamesTab.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:ui.InventoryList.Items.Count -ne 5){throw 'Game inventory filter failed'}
    $script:lastProbe=[DateTime]::MinValue;$script:nextProbe=[DateTime]::MinValue
    Render-UpdateCheck
    if($script:ui.UpdateNext.Text -ne 'Automatic checks off'){throw 'Initial countdown sentinel failed'}
    $script:ui.DevRadio.IsChecked=$true
    if($script:operatingMode -ne 'Development' -or -not $script:ui.RestartButton.IsEnabled){throw 'Development mode failed'}
    if((Get-UpdateInterval) -ne 180){throw 'Development update interval invalid'}
    Complete-UpdateCheck @{status='pending';sha=('a'*40)}
    if($script:ui.UpdateStatus.Text -ne 'Awaiting verification' -or $script:ui.UpdateNext.Text -ne 'Automatic checks off' -or ($script:nextProbe-$script:lastProbe).TotalSeconds -ne 180){throw 'Pending result or countdown failed'}
    $retryAt=[DateTime]::UtcNow.AddMinutes(10)
    Complete-UpdateCheck @{status='limited';retryUtc=$retryAt;detail='HTTP 403'}
    if($script:ui.UpdateStatus.Text -ne 'GitHub cooldown' -or $script:ui.CheckNowButton.IsEnabled -or $script:nextProbe -ne $retryAt -or $script:ui.UpdateNext.Text -notlike 'Next check in:*'){throw 'Rate limit cooldown failed'}
    Complete-UpdateCheck @{status='pending';sha=('a'*40);summary='3/8 reported steps complete';report='Pending job'}
    if($script:ui.UpdateNext.Text -notlike 'Next check in:*' -or -not $script:ui.VerificationButton.IsEnabled -or $script:ui.VerificationSummary.Text -ne '3/8 reported steps complete'){throw 'Pending verification progress failed'}
    Complete-UpdateCheck @{status='failed';sha=('a'*40);summary='Failed: browser tests';report='ERR_ASSERTION';url='https://github.com/philiphughes86-del/Park-Ave-Play-Box/actions/runs/123'}
    if($script:ui.UpdateStatus.Text -ne 'Build failed verification' -or $script:availableSha -or -not $script:ui.VerificationButton.IsEnabled -or $script:ui.VerificationSummary.Text -ne 'Failed: browser tests' -or $script:verificationReport -ne 'ERR_ASSERTION'){throw 'Failed build report or install gate failed'}
    Complete-UpdateCheck @{status='available';sha=('a'*40);title='Sheep Farm Background';notes='Sheep v1.1.2; new farm artwork'}
    if($script:ui.UpdateStatus.Text -ne ("Update Ready $([char]0x2014) Sheep Farm Background") -or $script:ui.UpdateButton.Content -ne 'Update ready' -or $script:ui.UpdateStatus.ToolTip -notlike '*Sheep v1.1.2*' -or $script:ui.UpdateButton.ToolTip -notlike ('*'+('a'*40)+'*')){throw 'Available result or release notes failed'}
    $script:ui.NightRadio.IsChecked=$true
    if((Get-UpdateInterval) -ne 300 -or ($script:nextProbe-$script:lastProbe).TotalSeconds -ne 300){throw 'Games Night interval invalid'}
    $script:ui.CheckNowButton.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
    if($script:checkNowTestClicks -ne 1 -or $script:ui.UpdateNext.Text -ne 'Automatic checks off'){throw 'Check now handler failed'}
    $script:ui.DevRadio.IsChecked=$true
    Complete-UpdateCheck @{status='current';sha=('a'*40)}
    if($script:ui.UpdateStatus.Text -ne 'Up to date' -or $script:ui.UpdateButton.Content -ne 'Updates'){throw 'Current build indicator failed'}
    $oldPid=$script:serverProcess.Id
    if(-not (Stop-Server $true)){throw 'Restart refused'}
    Await-State {(Is-OwnServer) -and $script:serverProcess.Id -ne $oldPid}
    if(-not (Stop-Server $false)){throw 'Stop refused'}
    Await-State {-not $script:serverProcess -and -not $script:serverState}
    if(-not $script:ui.StartButton.IsEnabled){throw 'Start control did not recover'}
    Start-Server;Await-State {Is-OwnServer}
    if(-not (@(Find-PlayBoxServers) | Where-Object {$_.ProcessId -eq $script:serverProcess.Id})){throw 'Managed process was not identified'}
    End-AllServers -Confirmed;Await-State {-not $script:serverProcess -and -not $script:serverState}
    Start-Server;Await-State {Is-OwnServer}
    if(-not (Stop-Server $false)){throw 'Stop after emergency restart refused'}
    Await-State {-not $script:serverProcess -and -not $script:serverState}
    Write-Output 'Launcher WPF construction, shortcut creation, auto-start, mode, restart, stop, emergency shutdown and fresh start smoke test passed.'
  }else{
    $script:pollTimer=[Windows.Threading.DispatcherTimer]::new();$script:pollTimer.Interval=[TimeSpan]::FromSeconds(2)
    $script:pollTimer.Add_Tick({try{Refresh-Status;if($script:closing -and -not $script:serverProcess){$script:window.Close()}}catch{Show-Notice $_.Exception.Message}})
    $script:updateTimer=[Windows.Threading.DispatcherTimer]::new();$script:updateTimer.Interval=[TimeSpan]::FromSeconds(1)
    $script:updateTimer.Add_Tick({try{Refresh-UpdateIndicator}catch{Show-Notice $_.Exception.Message}})
    $script:window.Add_ContentRendered({$script:pollTimer.Start();$script:updateTimer.Start();Refresh-Status;if(-not $NoAutoStart -and -not $script:serverState){Start-Server};Request-UpdateCheck})
    [void]$script:window.ShowDialog()
  }
}finally{
  if($script:pollTimer){$script:pollTimer.Stop()}
  if($script:updateTimer){$script:updateTimer.Stop()}
  if($script:updateProbe){try{$script:updateProbe.Stop()}catch{};$script:updateProbe.Dispose()}
  if($SelfTest -and $script:serverProcess -and -not $script:serverProcess.HasExited){$script:serverProcess.Kill();$script:serverProcess.WaitForExit()}
  $mutex.ReleaseMutex();$mutex.Dispose()
}
