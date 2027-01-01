// Mod Studio VI - Copyright (C) 2026 Aktarus. GNU GPL version 3 only. Section 7 terms: see ADDITIONAL-TERMS.md at the project root.
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using System.Text;
using System.Text.Json;
using System.Diagnostics;
using System.Drawing.Drawing2D;
using System.Runtime.InteropServices;

// WebView2 can take a moment to create its first surface after a cold start.
// Keep the mark in the same position as the SVG that fills it with gold.
sealed class LaunchOutline : Control
{
    public LaunchOutline() {
        Dock = DockStyle.Fill;
        BackColor = Color.FromArgb(15,17,20);
        DoubleBuffered = true;
        ResizeRedraw = true;
        TabStop = false;
    }
    protected override void OnPaint(PaintEventArgs e) {
        base.OnPaint(e);
        float dpi = DeviceDpi / 96f;
        float width = Math.Clamp(Math.Min(Width*.17f,Height*.23f),158*dpi,238*dpi);
        float typeHeight = Math.Clamp(Height*.042f,28*dpi,46*dpi);
        float statusHeight = Math.Clamp(Height*.0135f,11*dpi,15*dpi) * 1.5f;
        float copyHeight = 1.5f*(Math.Clamp(Height*.0215f,17*dpi,23*dpi) +
                                      Math.Clamp(Height*.0175f,14*dpi,19*dpi));
        float center = Height*.48f - (typeHeight+statusHeight+copyHeight+81*dpi)/2;
        var g = e.Graphics;
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.TranslateTransform((Width-width)/2,center-width*74/232);
        g.ScaleTransform(width/232,width/232);
        using var mark = new GraphicsPath();
        mark.AddPolygon(new Point[] { new(11,10),new(53,10),new(84,83),new(122,10),new(164,10),new(98,138),new(67,138) });
        mark.AddPolygon(new Point[] { new(181,10),new(220,10),new(154,138),new(115,138) });
        using var outline = new Pen(Color.FromArgb(158,132,70),1.5f);
        using var shade = new SolidBrush(Color.FromArgb(34,32,26));
        g.FillPath(shade,mark);
        g.DrawPath(outline,mark);
    }
}

sealed class StudioWindow : Form
{
    LaunchOutline? prelude;
    const string Origin = "https://studio.local/";
    readonly string root = AppContext.BaseDirectory;
    string LanguageFile => Path.Combine(root,"Donnees","langue.txt");
    bool english;
    string L(string fr,string en)=>english?en:fr;
    void SetTrayLanguage(){
        if(tray.ContextMenuStrip is not { } menu) return;
        menu.Items[0].Text=L("Afficher Mod Studio VI","Show Mod Studio VI");
        menu.Items[1].Text=L("Quitter","Quit");
    }
    readonly WebView2 view = new() { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.FromArgb(12,14,17), AllowExternalDrop = true };
    readonly bool proof;
    readonly string mode;
    readonly SemaphoreSlim calls = new(1);
    Process? engine;
    int serial;
    bool updating, checkingRelease, installingRelease;
    StudioUpdate.Package? offered;
    async Task Release(string op,string requested){
        if(checkingRelease||installingRelease)return;
        var install=op=="installStudio";
        checkingRelease=true;
        try{
            if(!install){
                Send(new {ota="checking",current=StudioUpdate.Current});
                offered=await StudioUpdate.Latest(lifetime.Token);
                if(!lifetime.IsCancellationRequested)Send(new {ota=offered==null?"current":"available",current=StudioUpdate.Current,version=offered?.Version,size=offered?.Size});
                return;
            }
            if(updating||calls.CurrentCount==0||offered is not {} package||package.Version!=requested)throw new InvalidOperationException();
            installingRelease=true;
            Send(new {ota="downloading",progress=0});
            var report=new Progress<int>(p=>{if(installingRelease&&!lifetime.IsCancellationRequested)Send(new {ota="downloading",progress=p});});
            var stage=await Task.Run(()=>StudioUpdate.Prepare(root,package,report,lifetime.Token),lifetime.Token);
            if(lifetime.IsCancellationRequested)return;
            if(engine!=null&&!engine.HasExited){
                engine.StandardInput.Close();
                using var timeout=new CancellationTokenSource(12000);
                await engine.WaitForExitAsync(timeout.Token);
            }
            StudioUpdate.Launch(stage);
            Close();
        }catch(Exception){
            if(!lifetime.IsCancellationRequested)Send(new {ota=install?"failed":"offline",current=StudioUpdate.Current});
        }finally{checkingRelease=installingRelease=false;}
    }
    readonly NotifyIcon tray = new() { Text = "Mod Studio VI" };
    void RestoreWindow()
    {
        Show();
        if(WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal;
        Activate();
        tray.Visible = false;
    }
    readonly CancellationTokenSource lifetime = new();
    bool pageReady;
    bool? lastMaximized;
    bool TestLayout => proof && mode != "proof-frame";

    // Keep the system's sizing and snap styles. The client area owns the title bar.
    const int WM_NCCALCSIZE = 0x83, WM_NCHITTEST = 0x84, WM_GETMINMAXINFO = 0x24;
    const int WM_NCPAINT = 0x85, WM_NCACTIVATE = 0x86;
    const int WM_NCUAHDRAWCAPTION = 0xAE, WM_NCUAHDRAWFRAME = 0xAF;
    const int HTLEFT = 10, HTRIGHT = 11, HTTOP = 12, HTTOPLEFT = 13, HTTOPRIGHT = 14,
              HTBOTTOM = 15, HTBOTTOMLEFT = 16, HTBOTTOMRIGHT = 17;
    [StructLayout(LayoutKind.Sequential)]
    struct MinMaxInfo {
        public Point Reserved, MaxSize, MaxPosition, MinTrackSize, MaxTrackSize;
    }
    protected override void WndProc(ref Message m)
    {
        // Keep activation and keyboard focus native, but never let DefWindowProc
        // paint its inactive border over the custom resize area.
        if (m.Msg == WM_NCACTIVATE && !TestLayout) {
            m.LParam = new IntPtr(-1);
            base.WndProc(ref m);
            if (IsHandleCreated && !IsDisposed) Invalidate();
            return;
        }
        if (!TestLayout && m.Msg is WM_NCCALCSIZE or WM_NCPAINT or WM_NCUAHDRAWCAPTION or WM_NCUAHDRAWFRAME) {
            m.Result = IntPtr.Zero;
            return;
        }
        if(m.Msg == WM_GETMINMAXINFO && !TestLayout) {
            base.WndProc(ref m);
            var display = Screen.FromHandle(m.HWnd);
            var work = display.WorkingArea;
            var info = Marshal.PtrToStructure<MinMaxInfo>(m.LParam);
            info.MaxPosition = new Point(work.Left-display.Bounds.Left, work.Top-display.Bounds.Top);
            info.MaxSize = new Point(work.Width, work.Height);
            Marshal.StructureToPtr(info,m.LParam,false);
            return;
        }
        if(m.Msg == WM_NCHITTEST && !TestLayout && WindowState == FormWindowState.Normal) {
            var p = PointToClient(new Point(unchecked((int)m.LParam.ToInt64())));
            int edge = Padding.Left, corner = LogicalToDeviceUnits(21);
            if (p.X < edge || p.Y < edge || p.X >= Width-edge || p.Y >= Height-edge) {
                bool l = p.X < corner, r = p.X >= Width-corner;
                m.Result = p.Y < corner ? (l ? HTTOPLEFT : r ? HTTOPRIGHT : HTTOP) :
                    p.Y >= Height-corner ? (l ? HTBOTTOMLEFT : r ? HTBOTTOMRIGHT : HTBOTTOM) :
                    l ? HTLEFT : HTRIGHT;
                return;
            }
        }
        base.WndProc(ref m);
    }

    GraphicsPath FramePath(float inset) {
        var path = new GraphicsPath();
        float d = 2 * (LogicalToDeviceUnits(18)-inset);
        float x = ClientSize.Width-inset-d, y = ClientSize.Height-inset-d;
        path.AddArc(inset,inset,d,d,180,90);
        path.AddArc(x,inset,d,d,270,90);
        path.AddArc(x,y,d,d,0,90);
        path.AddArc(inset,y,d,d,90,90);
        path.CloseFigure();
        return path;
    }
    void UpdateFrame() {
        if (!IsHandleCreated || TestLayout || WindowState == FormWindowState.Minimized || Width<90 || Height<90) return;
        bool full = WindowState == FormWindowState.Maximized;
        var work = Screen.FromHandle(Handle).WorkingArea;
        var bounds = Bounds;
        Padding = full ? new Padding(
            Math.Max(0,work.Left-bounds.Left), Math.Max(0,work.Top-bounds.Top),
            Math.Max(0,bounds.Right-work.Right), Math.Max(0,bounds.Bottom-work.Bottom)
        ) : new Padding(LogicalToDeviceUnits(5));
        if (full) Region = null;
        else {
            using var path = FramePath(0);
            Region = new Region(path);
        }
        Invalidate();
        if (pageReady && lastMaximized != full) {
            lastMaximized = full;
            Send(new { maximized=full });
        }
    }
    protected override void OnPaint(PaintEventArgs e) {
        base.OnPaint(e);
        if (TestLayout || WindowState != FormWindowState.Normal || Width<90 || Height<90) return;
        using var path = FramePath(0.85f);
        using var edge = new Pen(Color.FromArgb(68,72,76),1.15f);
        e.Graphics.SmoothingMode = SmoothingMode.AntiAlias;
        e.Graphics.DrawPath(edge,path);
    }
    public StudioWindow(string mode)
    {
        this.mode = mode;
        try { english=File.Exists(LanguageFile) && File.ReadAllText(LanguageFile).Trim()=="en"; }
        catch(IOException){} catch(UnauthorizedAccessException){}
        proof = mode.StartsWith("proof");
        Text = "Mod Studio VI";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor = Color.FromArgb(16,18,20);
        DoubleBuffered = true;
        MinimumSize = new Size(995,680);
        StartPosition = FormStartPosition.CenterScreen;
        // Setting ClientSize would add Windows' original caption again on restore.
        Size = new Size(1450,910);
        if (proof) {
            if (TestLayout) {
                FormBorderStyle = FormBorderStyle.None;
                Size = new Size(1440,900);
            }
            StartPosition = FormStartPosition.Manual;
            Location = new Point(-15000,-15000);
            ShowInTaskbar = false;
        } else if (Screen.PrimaryScreen?.WorkingArea.Width < 1490 || Screen.PrimaryScreen?.WorkingArea.Height < 960)
            WindowState = FormWindowState.Maximized;
        tray.Icon = Icon;
        tray.DoubleClick += (_,_) => RestoreWindow();
        tray.ContextMenuStrip = new ContextMenuStrip();
        tray.ContextMenuStrip.Items.Add("Afficher Mod Studio VI",null,(_,_) => RestoreWindow());
        tray.ContextMenuStrip.Items.Add("Quitter",null,(_,_) => Close());
        SetTrayLanguage();
        if(mode=="proof-small") ClientSize = new Size(985,670);
        Controls.Add(view);
        if (!proof || mode == "proof-start") {
            prelude = new LaunchOutline();
            Controls.Add(prelude);
            prelude.BringToFront();
        }
        HandleCreated += (_,_) => UpdateFrame();
        SizeChanged += (_,_) => UpdateFrame();
        DpiChanged += (_,_) => UpdateFrame();
        Shown += async (_,_) => { try { await Init(); } catch(Exception e) { Fail(e); } };
        FormClosing += (_,_) => {
            pageReady = false;
            lifetime.Cancel();
            tray.Visible = false;
            tray.ContextMenuStrip?.Dispose();
            tray.Dispose();
            try { engine?.StandardInput.Close(); } catch { }
        };
        var watchdog = new System.Windows.Forms.Timer { Interval = 65000 };
        if (proof) { watchdog.Tick += (_,_)=> Fail(new Exception("Capture expirée")); watchdog.Start(); }
    }
    void Fail(Exception e)
    {
        if (proof) { File.WriteAllText(Path.Combine(root,"Exports","erreur-interface.txt"),e.ToString()); Environment.ExitCode=2; Close(); }
        else MessageBox.Show(this,e.Message,Text,MessageBoxButtons.OK,MessageBoxIcon.Warning);
    }
    readonly SemaphoreSlim previews=new(5), pages=new(3);
    async Task Init()
    {
        string settings = Path.Combine(root,"Donnees","cache.txt");
        string folder = File.Exists(settings) ? Path.GetDirectoryName(File.ReadAllText(settings).Trim())! : Path.Combine(root,"Donnees");
        var env = await CoreWebView2Environment.CreateAsync(null,Path.Combine(folder,proof?"WebView-Test":"WebView"));
        await view.EnsureCoreWebView2Async(env);
        var w = view.CoreWebView2;
        w.Settings.IsNonClientRegionSupportEnabled = true;
        w.Settings.AreDevToolsEnabled = false;
        w.Settings.IsStatusBarEnabled = false;
        w.Settings.AreDefaultContextMenusEnabled = false;
        w.Settings.AreHostObjectsAllowed = false;
        w.Settings.IsZoomControlEnabled = false;
        w.Settings.IsPasswordAutosaveEnabled = false;
        w.Settings.IsGeneralAutofillEnabled = false;
        w.SetVirtualHostNameToFolderMapping("studio.local",Path.Combine(root,"Interface"),CoreWebView2HostResourceAccessKind.DenyCors);
        const string prefix="https://images.studio.invalid/preview?url=";
        w.AddWebResourceRequestedFilter(prefix+"*",CoreWebView2WebResourceContext.Image,CoreWebView2WebResourceRequestSourceKinds.All);
        w.WebResourceRequested += async (_,args)=>{
            if(!args.Request.Uri.StartsWith(prefix,StringComparison.Ordinal))return;
            var uri=args.Request.Uri[prefix.Length..];
            var deferral=args.GetDeferral();
            try{
                using var timeout=CancellationTokenSource.CreateLinkedTokenSource(lifetime.Token);
                timeout.CancelAfter(14000);
                await previews.WaitAsync(timeout.Token);
                try{
                    var picture=await FeedReader.Preview(Uri.UnescapeDataString(uri),timeout.Token);
                    if(!IsDisposed)args.Response=env.CreateWebResourceResponse(new MemoryStream(picture.bytes),200,"OK",
                        $"Content-Type: {picture.mime}\r\nX-Content-Type-Options: nosniff\r\nCache-Control: private, max-age=1800");
                }finally{previews.Release();}
            }catch(Exception) when (!lifetime.IsCancellationRequested){
                args.Response=env.CreateWebResourceResponse(null,404,"Unavailable","Cache-Control: no-store");
            }catch(OperationCanceledException){}finally{if(!IsDisposed)deferral.Complete();}
        };
        w.NavigationStarting += (_,e) => e.Cancel = !e.Uri.StartsWith(Origin,StringComparison.Ordinal);
        w.NewWindowRequested += (_,e)=>e.Handled=true;
        w.PermissionRequested += (_,e) => e.State = CoreWebView2PermissionState.Deny;
        w.WebMessageReceived += async (_,e) => {
            if (!e.Source.StartsWith(Origin,StringComparison.Ordinal)) return;
            try {
                if(!proof && e.AdditionalObjects is { Count: > 0 } files) {
                    var paths=files.OfType<CoreWebView2File>().Select(file=>file.Path).ToArray();
                    if(paths.Length!=files.Count || paths.Length>40 || paths.Any(p=>!p.EndsWith(".zip",StringComparison.OrdinalIgnoreCase) || !File.Exists(p)))
                        throw new ArgumentException("Dépose entre 1 et 40 archives ZIP locales.");
                    await Call(JsonSerializer.Serialize(new { op="pickedzip",paths }));
                    return;
                }
                await Message(e.WebMessageAsJson);
            }
            catch (Exception ex) { if (!IsDisposed && !lifetime.IsCancellationRequested) { if (proof) Fail(ex); else Send(new {error=ex.Message}); } }
        };
        w.Navigate(Origin+"index.html?mode="+Uri.EscapeDataString(mode)+"&lang="+L("fr","en"));
    }
    Process Begin(string arg)
    {
        var si = new ProcessStartInfo(Path.Combine(root,"Moteur","studio-blood.exe"),arg) {
            WorkingDirectory = root, UseShellExecute=false,CreateNoWindow=true,
            RedirectStandardInput=true,RedirectStandardOutput=true,
            StandardInputEncoding=new UTF8Encoding(false), StandardOutputEncoding=new UTF8Encoding(false)
        };
        return Process.Start(si) ?? throw new Exception("Démarrage du moteur Blood impossible.");
    }
    void Send(object value) => view.CoreWebView2.PostWebMessageAsJson(JsonSerializer.Serialize(value));
    async Task<string> Call(string line,bool publish=true)
    {
        await calls.WaitAsync(lifetime.Token);
        try {
            if (engine==null || engine.HasExited) engine=Begin("--canal");
            await engine.StandardInput.WriteLineAsync(line);
            await engine.StandardInput.FlushAsync();
            var reply=await engine.StandardOutput.ReadLineAsync(lifetime.Token);
            if (reply==null) throw new Exception("Le moteur Blood s’est arrêté. Relancer l’application.");
            if (publish && !IsDisposed) view.CoreWebView2.PostWebMessageAsJson(reply);
            return reply;
        } finally { calls.Release(); }
    }
    // Read only the module paths exposed by Windows for the local game.
    // Blood associates an observation with a profile and interprets it.
    // ViceHook loads private copies so a plugin can be reloaded while the game runs.
    // Report the original only if this process owns the copy and both files match.
    static string ProfileModule(string image, int pid, string path)
    {
        if (!path.EndsWith(".asi", StringComparison.OrdinalIgnoreCase)) return path;
        var folder = Directory.GetParent(path);
        if (folder?.Parent?.Name.Equals("ViceHook", StringComparison.OrdinalIgnoreCase) != true ||
            !folder.Name.StartsWith($"{pid}-", StringComparison.Ordinal) ||
            !uint.TryParse(folder.Name.AsSpan(pid.ToString().Length + 1), out _)) return path;
        var root = Directory.GetParent(image)?.Parent?.Parent;
        if (root == null) return path;
        var original = Path.Combine(root.FullName, "mods", Path.GetFileName(path));
        try {
            using var src = File.Open(original, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);
            using var copy = File.Open(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);
            if (src.Length == copy.Length && src.Length > 0 && src.Length <= 128L * 1024 * 1024 &&
                System.Security.Cryptography.SHA256.HashData(src).AsSpan().SequenceEqual(
                    System.Security.Cryptography.SHA256.HashData(copy))) return original;
        } catch (Exception e) when (e is IOException or UnauthorizedAccessException) {
            // A reload may have removed the file since we listed modules.
        }
        return path;
    }
    static object[] NativeWindows()
    {
        var rows = new List<object>();
        foreach (var proc in Process.GetProcessesByName("suspect-native")) {
            using (proc) {
                try {
                    if (proc.MainWindowHandle == IntPtr.Zero) continue;
                    var image = proc.MainModule?.FileName;
                    if (image == null) continue;
                    var paths = new List<string>();
                    foreach (ProcessModule module in proc.Modules) {
                        using (module) {
                            if (module.ModuleName.EndsWith(".asi",StringComparison.OrdinalIgnoreCase) ||
                                module.ModuleName.Equals("vise_core.dll",StringComparison.OrdinalIgnoreCase) ||
                                module.ModuleName.Equals("ViceHook.dll",StringComparison.OrdinalIgnoreCase))
                                paths.Add(ProfileModule(image, proc.Id, module.FileName));
                        }
                    }
                    if (!proc.HasExited && paths.Count < 512)
                        rows.Add(new { image, pid=proc.Id.ToString("X8"), paths=paths.Distinct(StringComparer.OrdinalIgnoreCase).ToArray() });
                } catch (Exception ex) when (ex is InvalidOperationException or System.ComponentModel.Win32Exception or NotSupportedException) {
                    // A launcher helper can exit during enumeration.
                }
            }
        }
        return rows.ToArray();
    }
    async Task Message(string json)
    {
        using var doc = JsonDocument.Parse(json);
        var m = doc.RootElement;
        var op = m.GetProperty("op").GetString() ?? "";
        string str = m.TryGetProperty("value",out var val) && val.ValueKind == JsonValueKind.String ? val.GetString() ?? "" : "";
        if(op=="shot" && proof) {
            if (!System.Text.RegularExpressions.Regex.IsMatch(str, @"^[A-Za-z0-9-]{1,28}$")) return;
            await Task.Delay(260);
            await using(var f=File.Create(Path.Combine(root,"Exports",str+".png"))) {
                await view.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
            }
            Send(new {captured=++serial});
            return;
        }
        if(op=="done" && proof) { Close(); return; }
        if(op=="error") throw new Exception(str);
        if(op=="windowState") {
            prelude?.Dispose();
            prelude = null;
            pageReady = true;
            lastMaximized = WindowState == FormWindowState.Maximized;
            Send(new { maximized=lastMaximized });
            return;
        }
        if(op is "init" or "session") {
            var windows = await Task.Run(NativeWindows);
            if (!IsDisposed && !lifetime.IsCancellationRequested)
                await Call(JsonSerializer.Serialize(new { op, windows }));
            return;
        }
        if(proof && op!="inspect" && !(op=="sourceDetails" && mode=="proof-feed") && !(op=="trial" && mode=="proof-trial")) return;
        if(op is "checkStudio" or "installStudio"){await Release(op,str);return;}
        if(installingRelease&&op!="window")return;
        if(op=="language" && str is "en" or "fr") {
            english=str=="en";
            SetTrayLanguage();
            try {
                string temp=LanguageFile+"."+Guid.NewGuid().ToString("N")+".tmp";
                File.WriteAllText(temp,str);
                File.Move(temp,LanguageFile,true);
            }catch(Exception ex) when (ex is IOException or UnauthorizedAccessException){
                Send(new {error=L("Impossible de sauvegarder la langue.","Could not save language preference.")});
            }
            return;
        }
        if(op=="window") {
            switch(str) {
                case "minimize": WindowState=FormWindowState.Minimized; break;
                case "maximize": WindowState=WindowState==FormWindowState.Maximized ?
                    FormWindowState.Normal : FormWindowState.Maximized; break;
                case "close": Close(); break;
            }
            return;
        }
        if(op=="tray") {
            tray.Visible = true;
            Hide();
            return;
        }
        if(op=="open") {
            if(Uri.TryCreate(str,UriKind.Absolute,out var u) && u.Scheme==Uri.UriSchemeHttps && string.IsNullOrEmpty(u.UserInfo))
                Process.Start(new ProcessStartInfo(u.AbsoluteUri){ UseShellExecute=true });
            return;
        }
        if(op=="folder") {
            if(str is "Exports" or "Telechargements" or "Laboratoire") Process.Start(new ProcessStartInfo(Path.Combine(root,str)){UseShellExecute=true});
            return;
        }
        if(op=="sourceDetails"){
            using var timeout=CancellationTokenSource.CreateLinkedTokenSource(lifetime.Token);
            timeout.CancelAfter(16000);
            object? details=null;
            try{
                await pages.WaitAsync(timeout.Token);
                try{
                    var packet=await FeedReader.Read("detail",str,"",timeout.Token);
                    using var parsed=JsonDocument.Parse(packet);
                    if(parsed.RootElement.TryGetProperty("items",out var items)&&items.GetArrayLength()>0)details=items[0].Clone();
                }finally{pages.Release();}
            }catch(OperationCanceledException){}
            if(!IsDisposed&&!lifetime.IsCancellationRequested)Send(new {sourceDetails=str,details});
            return;
        }
        if(op is "feedAdd" or "feedRefresh"){
            if(updating) {Send(new {error="Synchronisation en cours."});return;}
            string name=m.TryGetProperty("name",out var label)?label.GetString()??"":"";
            string packet=await FeedReader.Read(op=="feedAdd"?"feedCreate":"feedUpdate",str,name,lifetime.Token);
            await Call(packet);
            return;
        }
        if(op is "feedCreate" or "feedUpdate" or "feedList" or "feedBackground") return;
        if(op=="refresh") {
            if(updating) return;
            updating=true;
            Send(new {syncing=true});
            try {
                using var process=Begin("--index");
                var urls=JsonSerializer.Deserialize<string[]>(await Call("{\"op\":\"feedList\"}",false))??[];
                foreach(var batch in urls.Chunk(4)){
                    var packets=await Task.WhenAll(batch.Select(url=>FeedReader.Read("feedBackground",url,"",lifetime.Token)));
                    foreach(var packet in packets) await Call(packet,false);
                }
                await process.WaitForExitAsync(lifetime.Token);
                await Call("{\"op\":\"reloadIndex\"}");
                if(process.ExitCode!=0) Send(new {error="Actualisation partielle. Certaines sources sont indisponibles."});
                if(tray.Visible) tray.ShowBalloonTip(4000,Text,process.ExitCode==0?L("Catalogue actualisé.","Catalog refreshed."):L("Actualisation partielle.","Partial refresh."),ToolTipIcon.Info);
            } finally { updating=false; if(!IsDisposed) Send(new {syncing=false}); }
            return;
        }
        if(op=="path") {
            using var dlg=new FolderBrowserDialog { Description=L("Choisis un dossier contenant mods ou plugins","Choose a folder containing mods or plugins"),UseDescriptionForTitle=true };
            if(dlg.ShowDialog(this)==DialogResult.OK) await Call(JsonSerializer.Serialize(new { op="usePath",value=dlg.SelectedPath }));
            else Send(new {cancelled=true});
            return;
        }
        if(op=="trialZip") {
            using var dlg=new OpenFileDialog { Multiselect=false,CheckFileExists=true,Filter=L("Archive du mod|*.zip","Mod archive|*.zip"),Title=L("Tester ce ZIP sans installer de fichier","Test this ZIP without installing files") };
            if(dlg.ShowDialog(this)==DialogResult.OK)
                await Call(JsonSerializer.Serialize(new { op="pickedTrial",value=str,root=m.GetProperty("root").GetString(),release=m.GetProperty("release").GetString(),path=dlg.FileName }));
            else Send(new {cancelled=true});
            return;
        }
        if(op is "zip" or "list" or "compareProfile") {
            using var dlg=new OpenFileDialog { Multiselect=op=="zip",Filter=op=="zip"?L("Archives ZIP|*.zip","ZIP archives|*.zip"):L("Liste JSON|*.json","JSON list|*.json") };
            if(dlg.ShowDialog(this)==DialogResult.OK) await Call(JsonSerializer.Serialize(new { op="picked"+op,paths=dlg.FileNames }));
            else Send(new {cancelled=true});
            return;
        }
        if(op.StartsWith("picked") || op=="usePath" || op=="reloadIndex") return;
        await Call(json);
    }
    [STAThread] static void Main(string[] args)
    {
        ApplicationConfiguration.Initialize();
        if(args.Length==2&&args[0]=="--apply-update"){StudioUpdate.Apply(args[1]);return;}
        var mode=args.Length>0 && args[0].StartsWith("proof") ? args[0] : "app";
        using var mutex = new Mutex(true,"Local\\MSVI-"+mode,out var entered);
        if(!entered) return;
        Application.Run(new StudioWindow(mode));
    }
}
