# Watches the Windows display connection for the Play Box server and prints one JSON object per line.
# It sees a screen being disconnected or reconnected, a changed display mode and a graphics driver reset.
# It never polls the display: some graphics drivers may blink when asked repeatedly. It looks once at start-up and
# otherwise only after Windows announces a change.
# It cannot see a signal dropout that Windows itself is not told about.
param([int]$ParentPid=0,[switch]$SelfTest)
$ErrorActionPreference='Stop'
Add-Type -ReferencedAssemblies 'System.Windows.Forms','System.Core' -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Diagnostics.Eventing.Reader;
using System.Runtime.InteropServices;
using System.Text.RegularExpressions;
using System.Windows.Forms;
public class PlayBoxDisplayWatch : NativeWindow {
  [StructLayout(LayoutKind.Sequential,CharSet=CharSet.Unicode)] struct DisplayDevice {
    public int cb;
    [MarshalAs(UnmanagedType.ByValTStr,SizeConst=32)] public string DeviceName;
    [MarshalAs(UnmanagedType.ByValTStr,SizeConst=128)] public string DeviceString;
    public int StateFlags;
    [MarshalAs(UnmanagedType.ByValTStr,SizeConst=128)] public string DeviceID;
    [MarshalAs(UnmanagedType.ByValTStr,SizeConst=128)] public string DeviceKey;
  }
  [StructLayout(LayoutKind.Sequential,CharSet=CharSet.Unicode)] struct DevMode {
    [MarshalAs(UnmanagedType.ByValTStr,SizeConst=32)] public string DeviceName;
    public short SpecVersion, DriverVersion, Size, DriverExtra;
    public int Fields, PositionX, PositionY, Orientation, FixedOutput;
    public short Color, Duplex, YResolution, TTOption, Collate;
    [MarshalAs(UnmanagedType.ByValTStr,SizeConst=32)] public string FormName;
    public short LogPixels;
    public int BitsPerPel, Width, Height, Flags, Frequency;
    public int IcmMethod, IcmIntent, MediaType, DitherType, Reserved1, Reserved2, PanningWidth, PanningHeight;
  }
  [StructLayout(LayoutKind.Sequential)] struct InterfaceFilter {
    public int Size, DeviceType, Reserved; public Guid ClassGuid; public short Name;
  }
  [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern bool EnumDisplayDevices(string device,uint index,ref DisplayDevice info,uint flags);
  [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern bool EnumDisplaySettings(string device,int mode,ref DevMode info);
  [DllImport("user32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern IntPtr RegisterDeviceNotification(IntPtr window,ref InterfaceFilter filter,int flags);
  static readonly object gate=new object();
  static readonly Guid monitorClass=new Guid("E6F07B5F-EE97-4A90-B076-33F57BF4EAA7");
  const string graphicsQuery="*[System[(Provider[@Name='Display'] and EventID=4101) or Provider[@Name='nvlddmkm'] or Provider[@Name='amdkmdag'] or Provider[@Name='amdwddmg'] or Provider[@Name='igfx'] or Provider[@Name='igfxn']]]";
  HashSet<string> known; int before; bool away; DateTime awaySince; string modes=""; Timer timer, settle; int parent; EventLogWatcher log;

  static void Emit(string json){lock(gate){Console.Out.WriteLine("{"+json+"}");Console.Out.Flush();}}
  static string Stamp(DateTime? t){return t.HasValue?t.Value.ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ"):"";}
  // Screens attached to the desktop. Windows invents a "Default_Monitor" when the last real one goes.
  static HashSet<string> Sample(List<string> details){
    HashSet<string> found=new HashSet<string>();
    for(uint a=0;a<32;a++){
      DisplayDevice adapter=new DisplayDevice();adapter.cb=Marshal.SizeOf(typeof(DisplayDevice));
      if(!EnumDisplayDevices(null,a,ref adapter,0))break;
      if((adapter.StateFlags&1)==0)continue;
      for(uint i=0;i<16;i++){
        DisplayDevice monitor=new DisplayDevice();monitor.cb=Marshal.SizeOf(typeof(DisplayDevice));
        if(!EnumDisplayDevices(adapter.DeviceName,i,ref monitor,1))break;
        if((monitor.StateFlags&1)==0||string.IsNullOrEmpty(monitor.DeviceID)||monitor.DeviceID.IndexOf("Default_Monitor",StringComparison.OrdinalIgnoreCase)>=0)continue;
        if(!found.Add(monitor.DeviceID.ToUpperInvariant()))continue;
        DevMode mode=new DevMode();mode.Size=(short)Marshal.SizeOf(typeof(DevMode));
        bool ok=EnumDisplaySettings(adapter.DeviceName,-1,ref mode);
        Match model=Regex.Match(monitor.DeviceID,"DISPLAY#([A-Za-z0-9]{1,12})#",RegexOptions.IgnoreCase);
        details.Add("{\"model\":\""+(model.Success?model.Groups[1].Value:"")+"\",\"width\":"+(ok?mode.Width:0)+",\"height\":"+(ok?mode.Height:0)+",\"hz\":"+(ok?mode.Frequency:0)+"}");
      }
    }
    return found;
  }
  void Lost(string how){away=true;awaySince=DateTime.UtcNow;Emit("\"event\":\"lost\",\"how\":\""+how+"\",\"count\":"+known.Count);}
  void Restored(){away=false;Emit("\"event\":\"restored\",\"count\":"+known.Count);}
  void Check(bool arrived){
    List<string> details=new List<string>();HashSet<string> now=Sample(details);
    bool gone=false,added=false;
    foreach(string id in known)if(!now.Contains(id))gone=true;
    foreach(string id in now)if(!known.Contains(id))added=true;
    known=now;
    if(gone&&!(added&&now.Count>=before))Lost("screen-missing");
    else if(away&&(added||arrived||now.Count>=before&&(DateTime.UtcNow-awaySince).TotalSeconds>2))Restored();
    if(!away)before=now.Count;
    string text=string.Join(",",details.ToArray());
    if(text!=modes){modes=text;Emit("\"event\":\"displays\",\"displays\":["+text+"]");}
  }
  // One look after a burst of messages has settled, and a second only if a lost screen may already be back.
  void Later(int ms){settle.Stop();settle.Interval=ms;settle.Start();}
  void Settled(){settle.Stop();try{Check(false);if(away&&known.Count>=before)Later(3000);}catch{}}
  protected override void WndProc(ref Message m){
    try{
      if(m.Msg==0x7E)Later(1000);
      else if(m.Msg==0x219){
        int kind=(int)m.WParam.ToInt64();
        if(kind==0x8004){if(!away)Lost("disconnected");Later(1000);}
        else if(kind==0x8000){if(away)Restored();Later(1000);}
      }
    }catch{}
    base.WndProc(ref m);
  }
  static void Graphics(EventRecord e,string kind){using(e){Emit("\"event\":\""+kind+"\",\"provider\":\""+Regex.Replace(e.ProviderName??"","[^A-Za-z0-9]","")+"\",\"id\":"+e.Id+",\"time\":\""+Stamp(e.TimeCreated)+"\"");}}
  void History(){
    try{
      EventLogQuery query=new EventLogQuery("System",PathType.LogName,graphicsQuery);query.ReverseDirection=true;
      using(EventLogReader reader=new EventLogReader(query)){
        for(int i=0;i<20;i++){
          EventRecord e=reader.ReadEvent();
          if(e==null||e.TimeCreated<DateTime.Now.AddDays(-14))break;
          Graphics(e,"graphics-history");
        }
      }
      log=new EventLogWatcher(new EventLogQuery("System",PathType.LogName,graphicsQuery));
      log.EventRecordWritten+=delegate(object s,EventRecordWrittenEventArgs a){try{if(a.EventRecord!=null)Graphics(a.EventRecord,"graphics");}catch{}};
      log.Enabled=true;
    }catch{Emit("\"event\":\"graphics-unavailable\"");}
  }
  void Tick(){
    if(parent>0){try{using(Process p=Process.GetProcessById(parent)){if(p.HasExited){Application.ExitThread();return;}}}catch(ArgumentException){Application.ExitThread();return;}catch{}}
  }
  public void Run(int parentPid,bool selfTest){
    parent=parentPid;settle=new Timer();settle.Tick+=delegate{Settled();};
    CreateParams window=new CreateParams();window.Caption="Play Box display watch";CreateHandle(window);
    InterfaceFilter filter=new InterfaceFilter();filter.Size=Marshal.SizeOf(typeof(InterfaceFilter));filter.DeviceType=5;filter.ClassGuid=monitorClass;
    bool notified=RegisterDeviceNotification(Handle,ref filter,0)!=IntPtr.Zero;
    known=Sample(new List<string>());before=known.Count;
    Emit("\"event\":\"ready\",\"notifications\":"+(notified?"true":"false")+",\"count\":"+known.Count);
    Check(false);History();
    if(selfTest){
      if(!notified)throw new Exception("Monitor notifications unavailable");
      known.Add("TEST-SCREEN");before=known.Count;Check(false);if(!away)throw new Exception("Missing screen not noticed");
      known.Remove("TEST-SCREEN");before=known.Count;Check(true);if(away)throw new Exception("Returned screen not noticed");
      Message gone=Message.Create(Handle,0x219,(IntPtr)0x8004,IntPtr.Zero);WndProc(ref gone);if(!away)throw new Exception("Disconnect message not noticed");
      Message back=Message.Create(Handle,0x219,(IntPtr)0x8000,IntPtr.Zero);WndProc(ref back);if(away)throw new Exception("Reconnect message not noticed");
      return;
    }
    timer=new Timer();timer.Interval=5000;timer.Tick+=delegate{Tick();};timer.Start();
    Application.Run();
  }
}
'@
(New-Object PlayBoxDisplayWatch).Run($ParentPid,[bool]$SelfTest)
