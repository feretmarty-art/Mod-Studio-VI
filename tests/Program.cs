// Mod Studio VI - Copyright (C) 2026 Aktarus. GNU GPL version 3 only. Section 7 terms: see ADDITIONAL-TERMS.md at the project root.
using System.Text.Json;
using System.Net;
using System.Security.Cryptography;
using System.IO.Compression;
static void Check(bool ok,string name){if(!ok)throw new Exception(name);}
static JsonElement First(string input) {
    var url="https://example.org/catalog/";
    using var doc=JsonDocument.Parse(FeedReader.Parse("feedCreate",url,"My source",new(url),input));
    return doc.RootElement.GetProperty("items")[0].Clone();
}
foreach(var sample in new[]{
"""<rss><channel><item><title>Test</title><link>/mods/test</link><description><![CDATA[<p>Test</p><img data-src="/cover.jpg">]]></description></item></channel></rss>""",
"""<feed><entry><title>Test</title><link href="/mods/test"/><thumbnail url="/cover.jpg"/></entry></feed>""",
"""<article><img loading="lazy" data-src="../cover.jpg"><h3><a href="/mods/test">Test</a></h3></article>""",
"""{"items":[{"name":"Test","url":"/mods/test","images":[{"src":"//example.org/cover.jpg"}],"files":[{"url":"/test.zip"}]}]}"""})
    Check(First(sample).GetProperty("image").GetString()=="https://example.org/cover.jpg","Image");
foreach(var ip in new[]{"127.0.0.1","10.1.0.5","::1","::ffff:192.168.1.9","169.254.169.254"})
    Check(!FeedReader.PublicIP(IPAddress.Parse(ip)),"Private IP");
var body=First("""<meta property="og:image" content="/cover.jpg"><h1>Test</h1><div class="mod-description">Detailed</div>""".Replace("<h1>","<article><h1>")+"</article>");
Check(body.GetProperty("summary").GetString()=="Detailed","Short description");
var html=First("""<meta property="og:description" content="Summary"><article><h1>Test</h1><div class="mod-description">Detailed</div></article>""");
Check(html.GetProperty("details").GetString()=="Detailed","Details");
var meta="""{"tag_name":"v0.11.0","draft":false,"prerelease":false,"assets":[{"state":"uploaded","name":"Mod-Studio-VI-0.11.0-win-x64.zip","size":42,"digest":"sha256:HASH","browser_download_url":"https://github.com/feretmarty-art/Mod-Studio-VI/releases/download/v0.11.0/Mod-Studio-VI-0.11.0-win-x64.zip"}]}""".Replace("HASH",new string('a',64));
var item=StudioUpdate.Parse(JsonDocument.Parse(meta).RootElement,"0.10.0")!;
Check(item.Version=="0.11.0"&&StudioUpdate.Parse(JsonDocument.Parse(meta).RootElement,"0.11.0")==null,"Version order");
foreach(var bad in new[]{meta.Replace("github.com","example.org"),meta.Replace("sha256","invalid"),meta.Replace("false","true")}){
    try{StudioUpdate.Parse(JsonDocument.Parse(bad).RootElement,"0.10.0");throw new Exception("Accepted invalid update");}catch(InvalidDataException){}
}
var root=Path.Combine(Path.GetTempPath(),"StudioQA-"+Guid.NewGuid().ToString("N"));
Directory.CreateDirectory(root);
var next=Path.Combine(root,"next");
foreach(var rel in new[]{"../bad","Donnees/studio.json","Interface/../../bad","Moteur/else.exe", "Exports/export.txt"}){
    using var content=new MemoryStream();
    using(var z=new ZipArchive(content,ZipArchiveMode.Create,true))z.CreateEntry("Mod Studio VI/"+rel);
    try{StudioUpdate.Extract(content,item with {Size=content.Length,Hash=Convert.ToHexString(SHA256.HashData(content.ToArray()))},next);throw new Exception("Bad path");}
    catch(InvalidDataException){}
}
Check(!Directory.Exists(next),"Write outside allowlist");
if(args.Length>0){
    using var stream=File.OpenRead(args[0]);
    var package=item with {Version="0.11.0",Size=stream.Length,Hash=Convert.ToHexString(SHA256.HashData(stream))};
    try{StudioUpdate.Extract(stream,package with {Hash=new string('0',64)},next);throw new Exception("Hash");}catch(InvalidDataException){}
    StudioUpdate.Extract(stream,package,next);
    var old=Path.Combine(root,"old");
    Directory.CreateDirectory(Path.Combine(old,"Donnees"));
    File.WriteAllText(Path.Combine(old,"Donnees","studio.json"),"untouched");
    File.WriteAllText(Path.Combine(old,"Mod Studio VI.exe"),"previous");
    var backup=Path.Combine(root,"backup");
    StudioUpdate.ReplaceFiles(old,next,backup);
    Check(File.ReadAllText(Path.Combine(old,"Donnees","studio.json"))=="untouched"&&File.ReadAllText(Path.Combine(backup,"Mod Studio VI.exe"))=="previous","Profile or backup");
    Directory.CreateDirectory(Path.Combine(next,"Interface"));
    var script=Path.Combine(old,"Interface","studio.js");
    var oldHash=SHA256.HashData(File.ReadAllBytes(script));
    File.WriteAllText(Path.Combine(next,"Interface","studio.js"),"sample");
    File.WriteAllText(Path.Combine(next,"Mod Studio VI.exe"),"locked");
    using var locked=new FileStream(Path.Combine(old,"Mod Studio VI.exe"),FileMode.Open,FileAccess.Read,FileShare.None);
    try{StudioUpdate.ReplaceFiles(old,next,Path.Combine(root,"locked-backup"));throw new Exception("Lock");}catch(IOException){}
    Check(SHA256.HashData(File.ReadAllBytes(script)).SequenceEqual(oldHash),"Rollback");
}
Directory.Delete(root,true);
Console.WriteLine("Sources, identity and OTA checks passed");
foreach(var url in args.Skip(1)){
    using var doc=JsonDocument.Parse(await FeedReader.Read("feedCreate",url,"",CancellationToken.None));
    if(!doc.RootElement.TryGetProperty("items",out var arr)){Console.WriteLine(doc.RootElement.GetProperty("error"));continue;}
    var list=arr.EnumerateArray().ToArray();
    Console.WriteLine($"{url}: {list.Length} items, {list.Count(x=>x.GetProperty("image").GetString()!="")} covers, {list.Count(x=>x.GetProperty("summary").GetString()!="")} descriptions");
    var image=list[0].GetProperty("image").GetString()!;
    if(image!=""){
        try{Console.WriteLine((await FeedReader.Preview(image,CancellationToken.None)).mime);}
        catch(Exception ex){Console.WriteLine(ex.GetType().Name);}
    }
}
