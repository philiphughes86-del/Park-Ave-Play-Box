param([switch]$NoAutoStart)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()
$root = $PSScriptRoot
$port = 8080
if ($env:PORT -match '^\d+$') { $port = [int]$env:PORT }
if ($port -lt 1 -or $port -gt 65535) { $port = 8080 }
$base = "http://localhost:$port"
$hash = [System.Security.Cryptography.SHA256]::Create()
$mutexKey = [BitConverter]::ToString($hash.ComputeHash([Text.Encoding]::UTF8.GetBytes($root.ToLowerInvariant()))).Replace('-','').Substring(0,24)
$hash.Dispose()
$mutex = New-Object System.Threading.Mutex($false, "Local\ParkAvePlayBox-$mutexKey")
if (-not $mutex.WaitOne(0)) {
  [void][System.Windows.Forms.MessageBox]::Show('Play Box Launcher is already open for this installation.','Park Ave Play Box')
  $mutex.Dispose()
  return
}
$script:child = $null
$script:token = $null
$script:status = $null
$script:starting = $false
$script:startedAt = [DateTime]::MinValue
$script:busy = $false
$script:restartPending = $false
$script:closing = $false
$script:mode = 'Games Night'
$script:logs = Join-Path $root 'launcher-logs'
$script:logOut = Join-Path $script:logs 'server.log'
$script:logErr = Join-Path $script:logs 'server-error.log'
$form = New-Object System.Windows.Forms.Form
$form.Text = 'Park Ave Play Box | Server Control Centre'
$form.Size = New-Object System.Drawing.Size(730,690)
$form.MinimumSize = New-Object System.Drawing.Size(730,690)
$form.StartPosition = 'CenterScreen'
$form.BackColor = [Drawing.Color]::FromArgb(16,23,45)
$form.ForeColor = [Drawing.Color]::White
$form.Font = New-Object Drawing.Font('Segoe UI',10)
function Label($text,$x,$y,$w,$h,$size=10,$bold=$false) {
  $c=New-Object Windows.Forms.Label
  $c.Text=$text
  $c.Location=New-Object Drawing.Point($x,$y)
  $c.Size=New-Object Drawing.Size($w,$h)
  if($bold){$c.Font=New-Object Drawing.Font('Segoe UI',$size,[Drawing.FontStyle]::Bold)}else{$c.Font=New-Object Drawing.Font('Segoe UI',$size)}
  $c.ForeColor=[Drawing.Color]::FromArgb(213,225,247)
  $form.Controls.Add($c)
  return $c
}
function Button($text,$x,$y,$w,$action) {
  $b=New-Object Windows.Forms.Button
  $b.Text=$text
  $b.Location=New-Object Drawing.Point($x,$y)
  $b.Size=New-Object Drawing.Size($w,42)
  $b.FlatStyle='Flat'
  $b.BackColor=[Drawing.Color]::FromArgb(39,63,103)
  $b.ForeColor=[Drawing.Color]::White
  $b.Add_Click($action)
  $form.Controls.Add($b)
  return $b
}
$null=Label 'PARK AVE PLAY BOX' 22 18 680 43 23 $true
$null=Label 'Dedicated desktop server  |  Local network only' 24 65 670 25
$stateLabel=Label 'Checking server...' 24 105 670 37 18 $true
$infoLabel=Label '' 24 146 670 55
$null=Label 'Join from your laptop, TV or phone' 24 209 670 24 11 $true
$addresses=New-Object Windows.Forms.ComboBox
$addresses.Location=New-Object Drawing.Point(24,239)
$addresses.Size=New-Object Drawing.Size(465,32)
$addresses.DropDownStyle='DropDownList'
$form.Controls.Add($addresses)
$copy=Button 'Copy address' 505 233 170 {if($addresses.SelectedItem){[Windows.Forms.Clipboard]::SetText([string]$addresses.SelectedItem)}}
$start=Button 'Start server' 24 294 210 {Start-Server}
$restart=Button 'Restart server' 245 294 210 {Stop-Server $true}
$stop=Button 'Stop server' 466 294 210 {Stop-Server $false}
$lobby=Button 'Open lobby' 24 350 210 {Start-Process "$base/"}
$studio=Button 'Voice Studio' 245 350 210 {Start-Process "$base/admin/voices"}
$folder=Button 'Voice Samples' 466 350 210 {$p=Join-Path $root 'Voice Samples';if($env:PAV_VOICE_SAMPLES){$p=$env:PAV_VOICE_SAMPLES;if(-not [IO.Path]::IsPathRooted($p)){$p=Join-Path $root $p}};[void](New-Item -ItemType Directory -Path $p -Force);Start-Process explorer.exe -ArgumentList ('"'+$p+'"')}
$null=Label 'Operating mode' 24 410 190 24 11 $true
$mode=New-Object Windows.Forms.ComboBox
$mode.Location=New-Object Drawing.Point(218,405)
$mode.Size=New-Object Drawing.Size(240,32)
$mode.DropDownStyle='DropDownList'
[void]$mode.Items.Add('Games Night')
[void]$mode.Items.Add('Development')
$mode.SelectedIndex=0
$mode.Add_SelectedIndexChanged({$script:mode=[string]$mode.SelectedItem;Update-Controls})
$form.Controls.Add($mode)
$modeLabel=Label 'Games Night: manual restart disabled. Stop safely when the game ends.' 24 446 660 40
$logs=Button 'Server logs' 24 493 210 {[void](New-Item -ItemType Directory -Path $script:logs -Force);Start-Process explorer.exe -ArgumentList ('"'+$script:logs+'"')}
$backup=Button 'Open data folder' 245 493 210 {Start-Process explorer.exe -ArgumentList ('"'+$root+'"')}
$notice=Label '' 24 550 660 74
function Show-Notice([string]$message) {$notice.Text=$message}
function Read-Status {
  try {
    $s=Invoke-RestMethod -Uri "$base/admin/server/status" -TimeoutSec 1
    if($s.app -eq 'Park Ave Play Box' -and $s.instance){return $s}
  } catch {}
  return $null
}
function Is-OwnServer {
  if(-not $script:status -or -not $script:child -or -not $script:token){return $false}
  try{return (-not $script:child.HasExited -and [int]$script:status.pid -eq $script:child.Id -and $script:status.managed)}catch{return $false}
}
function Update-Controls {
  $s=$script:status
  $own=Is-OwnServer
  $blocked=$s -and ($s.matchActive -or $s.generating)
  $start.Enabled=(-not $s -and -not $script:starting -and -not $script:busy -and -not $script:restartPending -and -not $script:child)
  $stop.Enabled=($own -and -not $blocked -and -not $script:busy)
  $restart.Enabled=($stop.Enabled -and $script:mode -eq 'Development')
  $lobby.Enabled=($null -ne $s)
  $studio.Enabled=($null -ne $s -and -not $blocked)
  $copy.Enabled=($addresses.Items.Count -gt 0)
  if($script:mode -eq 'Games Night'){$modeLabel.Text='Games Night: manual restart disabled. Stop safely when the game ends.'}else{$modeLabel.Text='Development: restart is available only when no match or generation is running.'}
}
function Refresh-Status {
  if($script:busy){return}
  $script:status=Read-Status
  if($script:child -and $script:child.HasExited){
    $code=$script:child.ExitCode
    $script:child.Dispose();$script:child=$null;$script:token=$null;$script:starting=$false
    if($script:restartPending){$script:restartPending=$false;Start-Server;return}
    Show-Notice "Server process exited (code $code). See Server logs if unexpected."
  }
  if($script:status){
    $s=$script:status;$script:starting=$false
    $stateLabel.Text=if(Is-OwnServer){'Server running'}else{'Server running (external process)'}
    $stateLabel.ForeColor=[Drawing.Color]::LightGreen
    $voice=if($s.device -eq 'cuda'){'GPU (CUDA) detected'}elseif($s.device -eq 'cpu'){'CPU mode'}elseif($s.chatterboxInstalled){'Chatterbox installed; GPU not yet tested'}elseif($s.voiceInstalled){'Local voice installed'}else{'No generator installed; saved WAV playback still works'}
    $activity=if($s.matchActive){'Match active'}elseif($s.generating){'Generating voice assets'}else{'Lobby / idle'}
    $infoLabel.Text="$($s.players) connected players/controllers   |   $($s.displays) displays   |   $activity" + [Environment]::NewLine + $voice
    $lan=@($s.lan | Where-Object {$_})
    if(($addresses.Items -join '|') -ne ($lan -join '|')){
      $old=$addresses.SelectedItem;$addresses.Items.Clear();foreach($a in $lan){[void]$addresses.Items.Add($a)}
      if($addresses.Items.Contains($old)){$addresses.SelectedItem=$old}elseif($addresses.Items.Count){$addresses.SelectedIndex=0}
    }
    if(-not (Is-OwnServer)){Show-Notice 'A server is already running. Close its original console once, then use this launcher to manage future starts and restarts.'}
  }else{
    $addresses.Items.Clear()
    $stateLabel.Text=if($script:starting){'Starting server...'}elseif($script:child){'Server not responding'}else{'Server stopped'}
    $stateLabel.ForeColor=[Drawing.Color]::Khaki
    $infoLabel.Text='No connection to the local Play Box status endpoint.'
    if($script:starting -and ([DateTime]::UtcNow-$script:startedAt).TotalSeconds -gt 20){$script:starting=$false;Show-Notice 'Startup has not responded. Check the server logs, port 8080 and any existing server console.'}
  }
  Update-Controls
}
function Start-Server {
  if($script:busy -or $script:child){return}
  if(Read-Status){Refresh-Status;return}
  $script:busy=$true
  try{
    $node=Get-Command node.exe -ErrorAction Stop
    $version=& $node.Source --version
    if($version -notmatch '^v(\d+)' -or [int]$Matches[1] -lt 22){throw 'Node.js 22 or newer is required.'}
    [void](New-Item -ItemType Directory -Path $script:logs -Force)
    $script:token=[Guid]::NewGuid().ToString('N')+[Guid]::NewGuid().ToString('N')
    $oldToken=$env:PAV_LAUNCHER_TOKEN;$oldPort=$env:PORT
    try{
      $env:PAV_LAUNCHER_TOKEN=$script:token;$env:PORT=[string]$port
      $script:child=Start-Process -FilePath $node.Source -ArgumentList 'server.js' -WorkingDirectory $root -WindowStyle Hidden -RedirectStandardOutput $script:logOut -RedirectStandardError $script:logErr -PassThru
    }finally{$env:PAV_LAUNCHER_TOKEN=$oldToken;$env:PORT=$oldPort}
    $script:starting=$true;$script:startedAt=[DateTime]::UtcNow;Show-Notice 'Starting Play Box. Your existing voices, games and statistics stay in place.'
  }catch{Show-Notice $_.Exception.Message;$script:token=$null}
  finally{$script:busy=$false;Update-Controls}
}
function Stop-Server([bool]$restart=$false){
  if($script:busy -or -not (Is-OwnServer)){return $false}
  if($restart -and $script:mode -ne 'Development'){return $false}
  $script:busy=$true
  try{
    $s=Invoke-RestMethod -Uri "$base/admin/server/stop" -Method Post -Headers @{Authorization="Bearer $script:token"} -TimeoutSec 3
    if(-not $s.stopping){throw 'Server did not confirm safe shutdown.'}
    $script:restartPending=$restart
    Show-Notice $(if($restart){'Safe restart requested. Connected clients will need to rejoin.'}else{'Safe shutdown requested.'})
    return $true
  }catch{Show-Notice "Stop refused: $($_.Exception.Message). Finish the match or voice generation first.";return $false}
  finally{$script:busy=$false;Update-Controls}
}
$form.Add_FormClosing({
  param($sender,$e)
  if($script:child -and -not $script:child.HasExited){
    $e.Cancel=$true
    if(-not (Is-OwnServer)){Show-Notice 'Server is still starting or not responding. Check logs; launcher remains open to avoid abandoning the process.';return}
    if($script:status.matchActive -or $script:status.generating){Show-Notice 'Finish the active match or voice generation before closing the launcher.';return}
    $r=[Windows.Forms.MessageBox]::Show('Stop the server and close Play Box?','Park Ave Play Box',[Windows.Forms.MessageBoxButtons]::YesNo)
    if($r -eq [Windows.Forms.DialogResult]::Yes){if(Stop-Server $false){$script:closing=$true}}
  }
})
$timer=New-Object Windows.Forms.Timer
$timer.Interval=2000
$timer.Add_Tick({Refresh-Status;if($script:closing -and -not $script:child){$form.Close()}})
$form.Add_Shown({Refresh-Status;if(-not $NoAutoStart -and -not $script:status){Start-Server};$timer.Start()})
try{[void]$form.ShowDialog()}finally{$timer.Stop();$timer.Dispose();$form.Dispose();$mutex.ReleaseMutex();$mutex.Dispose()}
