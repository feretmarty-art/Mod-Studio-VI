// Mod Studio VI - Copyright (C) 2026 Aktarus. GNU GPL version 3 only. Section 7 terms: see ADDITIONAL-TERMS.md at the project root.
using System.Diagnostics;
using System.IO.Compression;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.RegularExpressions;

// Only GitHub's release metadata can designate an update. Never use a mod feed or a URL supplied by JS.
internal static class StudioUpdate
{
    const string Repo="feretmarty-art/Mod-Studio-VI";
    const string Exe="Mod Studio VI.exe";
    const long Limit=160*1024*1024;
    static readonly HttpClient Http=new(new HttpClientHandler{AllowAutoRedirect=false,UseCookies=false}){
        DefaultRequestHeaders={{"User-Agent","ModStudioVI/0.11"}},Timeout=TimeSpan.FromSeconds(90),MaxResponseContentBufferSize=2097152};
    internal static readonly string Current=typeof(StudioUpdate).Assembly.GetName().Version!.ToString(3);
    internal record Package(string Version,string Url,long Size,string Hash);
    internal static Package? Parse(JsonElement release,string installed) {
        var tag=release.GetProperty("tag_name").GetString()??"";
        if(release.GetProperty("draft").GetBoolean()||release.GetProperty("prerelease").GetBoolean()
            ||!Regex.IsMatch(tag,@"\Av[0-9]{1,5}\.[0-9]{1,5}\.[0-9]{1,5}\z"))throw new InvalidDataException();
        var version=tag[1..];
        if(Version.Parse(version)<=Version.Parse(installed))return null;
        var file=$"Mod-Studio-VI-{version}-win-x64.zip";
        var url=$"https://github.com/{Repo}/releases/download/{tag}/{file}";
        foreach(var asset in release.GetProperty("assets").EnumerateArray()){
            if(asset.GetProperty("name").GetString()!=file||asset.GetProperty("browser_download_url").GetString()!=url
                 ||asset.GetProperty("state").GetString()!="uploaded")continue;
            var digest=asset.GetProperty("digest").GetString()??"";
            var size=asset.GetProperty("size").GetInt64();
            if(size is >0 and <=Limit && Regex.IsMatch(digest,@"\Asha256:[a-fA-F0-9]{64}\z"))
                return new(version,url,size,digest[7..]);
        }
        throw new InvalidDataException();
    }
    internal static async Task<Package?> Latest(CancellationToken token) {
        using var ct=CancellationTokenSource.CreateLinkedTokenSource(token);
        ct.CancelAfter(13000);
        using var doc=JsonDocument.Parse(await Http.GetByteArrayAsync($"https://api.github.com/repos/{Repo}/releases/latest",ct.Token));
        return Parse(doc.RootElement,Current);
    }
    static async Task Download(Package package,Stream output,IProgress<int> progress,CancellationToken token){
        var uri=new Uri(package.Url);
        for(int i=0;i<4;i++){
            using var res=await Http.GetAsync(uri,HttpCompletionOption.ResponseHeadersRead,token);
            if((int)res.StatusCode is >=300 and <400 && res.Headers.Location is Uri next){
                uri=new Uri(uri,next);
                if(uri.Scheme!="https"||!uri.IsDefaultPort||uri.UserInfo!=""||uri.Host is not ("github.com" or "release-assets.githubusercontent.com" or "objects.githubusercontent.com"))throw new InvalidDataException();
                continue;
            }
            res.EnsureSuccessStatusCode();
            using var input=await res.Content.ReadAsStreamAsync(token);
            var bytes=new byte[65536];
            int count,last=-1;
            while((count=await input.ReadAsync(bytes,token))>0){
                if(output.Length+count>package.Size)throw new InvalidDataException();
                await output.WriteAsync(bytes.AsMemory(0,count),token);
                int pct=(int)(100*output.Length/package.Size);
                if(pct!=last){last=pct;progress.Report(pct);}
            }
            return;
        }
        throw new InvalidDataException();
    }
    static bool Allowed(string path) {
        if(path.Split('/').Any(s=>s is "" or "." or ".." || s!=s.Trim() || s.EndsWith('.') || s.IndexOfAny(Path.GetInvalidFileNameChars())>=0 ||
           Regex.IsMatch(s,@"^(CON|AUX|PRN|NUL|COM\d|LPT\d)(\.|$)",RegexOptions.IgnoreCase)))return false;
        return path is Exe or "Moteur/studio-blood.exe" or "LISEZ-MOI.md" or "LICENSE" or "NOTICE" or "LICENCE-FR.md" or "ADDITIONAL-TERMS.md" or "THIRD-PARTY.md" or "GUIDE.md" or "SOURCES.txt"
            ||path.StartsWith("Interface/",StringComparison.Ordinal)||path.StartsWith("Ressources/",StringComparison.Ordinal)||path.StartsWith("Licences/",StringComparison.Ordinal);
    }
    internal static void Extract(Stream stream,Package pack,string stage) {
        stream.Position=0;
        if(stream.Length!=pack.Size || !Convert.ToHexString(SHA256.HashData(stream)).Equals(pack.Hash,StringComparison.OrdinalIgnoreCase))
            throw new InvalidDataException("SHA-256");
        stream.Position=0;
        using var zip=new ZipArchive(stream,ZipArchiveMode.Read,true);
        var paths=new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        long remaining=640*1024*1024;
        const string prefix="Mod Studio VI/";
        if(zip.Entries.Count>4096)throw new InvalidDataException();
        foreach(var e in zip.Entries){
            if(e.Name=="")continue;
            if(!e.FullName.StartsWith(prefix,StringComparison.Ordinal)||e.FullName.Contains('\\'))throw new InvalidDataException();
            var path=e.FullName[prefix.Length..];
            if(!Allowed(path)||!paths.Add(path)||e.Length>remaining)throw new InvalidDataException();
            remaining-=e.Length;
            var dest=Path.Combine(stage,path);
            Directory.CreateDirectory(Path.GetDirectoryName(dest)!);
            using var file=new FileStream(dest,FileMode.CreateNew);
            using var data=e.Open();
            data.CopyTo(file);
            if(file.Length!=e.Length)throw new InvalidDataException();
        }
        foreach(var required in new[]{Exe,"Moteur/studio-blood.exe","Interface/index.html","Interface/studio.js","Interface/studio.css"})
            if(!paths.Contains(required)||new FileInfo(Path.Combine(stage,required)).Length==0)throw new InvalidDataException();
        var fileInfo=FileVersionInfo.GetVersionInfo(Path.Combine(stage,Exe));
        if($"{fileInfo.FileMajorPart}.{fileInfo.FileMinorPart}.{fileInfo.FileBuildPart}"!=pack.Version)throw new InvalidDataException();
    }
    internal static async Task<string> Prepare(string root,Package package,IProgress<int> progress,CancellationToken token){
        using var ct=CancellationTokenSource.CreateLinkedTokenSource(token);
        ct.CancelAfter(TimeSpan.FromMinutes(5));
        var stage=Path.Combine(root,".msvi-"+Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(stage);
        try{
            using var zip=new FileStream(Path.Combine(stage,"package.zip"),FileMode.CreateNew,FileAccess.ReadWrite,FileShare.None,65536,FileOptions.DeleteOnClose);
            await Download(package,zip,progress,ct.Token);
            Extract(zip,package,Path.Combine(stage,"next"));
            return stage;
        }catch{Directory.Delete(stage,true);throw;}
    }
    internal static void Launch(string stage){
        var path=Path.Combine(stage,"Updater.exe");
        File.Copy(Application.ExecutablePath,path);
        using var worker=Process.Start(new ProcessStartInfo(path){UseShellExecute=false,WorkingDirectory=stage,ArgumentList={"--apply-update",Environment.ProcessId.ToString()}})??throw new IOException();
    }
    // Install files individually. No recursive replacement of a user's directories.
    internal static void ReplaceFiles(string root,string next,string previous){
        var undo=new Stack<(string file,string? old)>();
        var files=Directory.GetFiles(next,"*",SearchOption.AllDirectories);
        try{
            foreach(var item in files.OrderBy(x=>Path.GetFileName(x)==Exe)){
                var rel=Path.GetRelativePath(next,item);
                if(!Allowed(rel.Replace('\\','/')))throw new InvalidDataException();
                string dest=root;
                foreach(var segment in rel.Split(Path.DirectorySeparatorChar)){
                    dest=Path.Combine(dest,segment);
                    if((Directory.Exists(dest)||File.Exists(dest))&&(File.GetAttributes(dest)&FileAttributes.ReparsePoint)!=0)throw new InvalidDataException();
                }
                Directory.CreateDirectory(Path.GetDirectoryName(dest)!);
                if(File.Exists(dest)){
                    var old=Path.Combine(previous,rel);
                    Directory.CreateDirectory(Path.GetDirectoryName(old)!);
                    File.Replace(item,dest,old);
                    undo.Push((dest,old));
                }else{
                    File.Move(item,dest);
                    undo.Push((dest,null));
                }
            }
        }catch{
            foreach(var (path,old) in undo){
                if(old==null)File.Delete(path);else File.Move(old,path,true);
            }
            throw;
        }
    }
    internal static void Apply(string parent){
        var stage=new DirectoryInfo(AppContext.BaseDirectory);
        if(!Regex.IsMatch(stage.Name,@"^\.msvi-[0-9a-f]{32}$") || !int.TryParse(parent,out var id) || Path.GetFileName(Application.ExecutablePath)!="Updater.exe")return;
        var root=stage.Parent!.FullName;
        var app=Path.Combine(root,Exe);
        try{
            try{
                using var process=Process.GetProcessById(id);
                if(!process.WaitForExit(30000))throw new IOException();
            }catch(ArgumentException){}
            using var mutex=new Mutex(true,"Local\\MSVI-app",out var entered);
            if(!entered)return;
            ReplaceFiles(root,Path.Combine(stage.FullName,"next"),Path.Combine(stage.FullName,"previous"));
            mutex.ReleaseMutex();
            Process.Start(new ProcessStartInfo(app){WorkingDirectory=root,UseShellExecute=false});
        }catch(Exception ex){
            MessageBox.Show("Mise à jour interrompue / Update interrupted. "+ex.Message+Environment.NewLine+stage.FullName,"Mod Studio VI");
        }
    }
}
