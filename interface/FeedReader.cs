// Mod Studio VI - Copyright (C) 2026 Aktarus. GNU GPL version 3 only. Section 7 terms: see ADDITIONAL-TERMS.md at the project root.
using System.Net;
using System.Net.Http;
using System.Net.Sockets;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Xml;
using System.Xml.Linq;
using AngleSharp.Html.Parser;

// External sources supply display metadata only. No browser context, authentication or executable recipes.
internal static class FeedReader
{
    static Uri PublicUri(string raw) {
        if (raw.Length > 1300 || raw.Contains('\\') || !Uri.TryCreate(raw,UriKind.Absolute,out var uri)
            || uri.Scheme!="https" || !uri.IsDefaultPort || uri.UserInfo!="" || uri.IsLoopback || !uri.Host.Contains('.')
            || uri.Host.EndsWith(".local",StringComparison.OrdinalIgnoreCase))
            throw new InvalidDataException("Utilise une adresse HTTPS publique, sans identifiants.");
        return new UriBuilder(uri){Fragment=""}.Uri;
    }
    internal static bool PublicIP(IPAddress addr) {
        if(addr.IsIPv4MappedToIPv6) addr=addr.MapToIPv4();
        var b=addr.GetAddressBytes();
        if(b.Length==16) return (b[0]&224)==32 && !(b[0]==32 && (b[1]==2 || b[1]==1 && (b[2]<2 || b[2]==13 && b[3]==184)));
        return b[0] is not (0 or 10 or 127) && b[0]<224 && !(b[0]==100 && b[1]>=64 && b[1]<=127)
          && !(b[0]==169 && b[1]==254) && !(b[0]==172 && b[1]>=16 && b[1]<=31)
          && !(b[0]==192 && b[1] is 0 or 168 or 88) && !(b[0]==198 && b[1] is 18 or 19 or 51)
          && !(b[0]==203 && b[1]==0 && b[2]==113);
    }
    static async ValueTask<Stream> Connect(SocketsHttpConnectionContext ctx,CancellationToken token) {
        foreach(var ip in (await Dns.GetHostAddressesAsync(ctx.DnsEndPoint.Host,token)).Where(PublicIP).OrderBy(x=>x.AddressFamily!=AddressFamily.InterNetwork)){
            var socket=new Socket(ip.AddressFamily,SocketType.Stream,ProtocolType.Tcp);
            try { await socket.ConnectAsync(ip,443,token); return new NetworkStream(socket,true); }
            catch(SocketException){socket.Dispose();}
            catch {socket.Dispose();throw;}
        }
        throw new HttpRequestException();
    }
    internal static async Task<string> Read(string op,string raw,string label,CancellationToken cancel) {
        string url=raw;
        try {
            var origin=PublicUri(raw.Trim());
            url=origin.AbsoluteUri;
            var uri=origin;
            var parts=uri.AbsolutePath.Split('/',StringSplitOptions.RemoveEmptyEntries);
            if(uri.Host=="github.com" && parts.Length>=1 && parts.All(x=>Regex.IsMatch(x,@"^[\w.-]+$"))){
                if(parts.Length==2 && parts[0]=="topics") uri=new Uri($"https://api.github.com/search/repositories?q=topic:{parts[1]}&sort=updated&per_page=100");
                else if(parts.Length==1 && parts[0]!="search") uri=new Uri($"https://api.github.com/users/{parts[0]}/repos?per_page=100&sort=updated");
                else if(parts.Length>=2 && parts[0]!="orgs") uri=new Uri($"https://api.github.com/repos/{parts[0]}/{(parts[1].EndsWith(".git")?parts[1][..^4]:parts[1])}"+(parts.Length>2&&parts[2]=="releases"?"/releases?per_page=100":""));
            }
            if(parts.Length==2 && parts.All(x=>Regex.IsMatch(x,@"^[\w.-]+$"))){
                if(uri.Host=="gitlab.com" && parts[0]!="explore")uri=new Uri($"https://gitlab.com/api/v4/projects/{parts[0]}%2F{parts[1]}");
                if(uri.Host=="codeberg.org" && parts[0]!="explore")uri=new Uri($"https://codeberg.org/api/v1/repos/{parts[0]}/{parts[1]}");
            }
            using var timeout=CancellationTokenSource.CreateLinkedTokenSource(cancel);
            timeout.CancelAfter(15000);
            var ct=timeout.Token;
            using var client=new HttpClient(new SocketsHttpHandler{ConnectCallback=Connect,UseProxy=false,UseCookies=false,AllowAutoRedirect=false,AutomaticDecompression=DecompressionMethods.All,MaxResponseHeadersLength=64});
            client.DefaultRequestHeaders.UserAgent.ParseAdd("ModStudioVI/0.9");
            for(int i=0;i<5;i++){
                using var res=await client.GetAsync(uri,HttpCompletionOption.ResponseHeadersRead,ct);
                if((int)res.StatusCode is >=300 and <400 && res.Headers.Location is Uri loc){
                    uri=PublicUri(new Uri(uri,loc).AbsoluteUri);continue;
                }
                if(!res.IsSuccessStatusCode) throw new InvalidDataException($"HTTP {(int)res.StatusCode} · site protégé, limité ou indisponible.");
                const int limit=5*1024*1024;
                if(res.Content.Headers.ContentLength>limit) throw new InvalidDataException("Document trop volumineux (5 Mio maximum).");
                using var stream=await res.Content.ReadAsStreamAsync(ct);
                using var data=new MemoryStream();
                var buffer=new byte[32768];
                int n;
                while((n=await stream.ReadAsync(buffer,ct))>0){
                    if(data.Length+n>limit) throw new InvalidDataException("Document trop volumineux (5 Mio maximum).");
                    data.Write(buffer,0,n);
                }
                var text=Encoding.UTF8.GetString(data.ToArray()).TrimStart('\uFEFF',' ','\t','\n','\r');
                string name=label.Trim().Length>0?label.Trim():origin.Host+origin.AbsolutePath.TrimEnd('/');
                return await Task.Run(()=>Parse(op,url,name,uri,text),ct);
            }
            throw new InvalidDataException("Trop de redirections.");
        }catch(Exception ex) when (!cancel.IsCancellationRequested){
            var error=ex switch {InvalidDataException e=>e.Message,OperationCanceledException=>"Délai dépassé.",HttpRequestException=>"Serveur public inaccessible.",_=>"Format illisible. Vérifie le lien du flux ou de la page."};
            return JsonSerializer.Serialize(new {op,value=url,error});
        }
    }

    internal static string Parse(string op,string url,string name,Uri uri,string text){
        var items=new List<object>();
        var seen=new HashSet<string>();
        string kind="Web";
        static string Clean(string? s,int max=150){
            s=WebUtility.HtmlDecode(s??"").Trim();
            if(s.Length>max*5) s=s[..(max*5)];
            s=Regex.Replace(Regex.Replace(s,@"<[^>]*>"," ",RegexOptions.NonBacktracking),@"\s+"," ").Trim();
            return s.Length>max?s[..max]:s;
        }
        static string Date(string? s)=>DateTimeOffset.TryParse(s,System.Globalization.CultureInfo.InvariantCulture,System.Globalization.DateTimeStyles.AssumeUniversal,out var dt)?dt.UtcDateTime.ToString("yyyy-MM-dd"):"";
        void Add(string? link,string? title,string? desc="",string? author="",string? ver="",string? date="",string? published="",string? image=""){
            if(items.Count>=400 || string.IsNullOrWhiteSpace(link)|| !Uri.TryCreate(uri,link,out var dest))return;
            string page;
            try{page=PublicUri(dest.AbsoluteUri).AbsoluteUri;}catch(InvalidDataException){return;}
            if(Regex.IsMatch(dest.AbsolutePath,@"\.(zip|rar|7z|exe|dll|asi|png|webp|jpe?g|gif|mp4|css|js|pdf|xml)$",RegexOptions.IgnoreCase))return;
            var t=Clean(title);
            if(t.Length<2)t=Clean(Uri.UnescapeDataString(dest.AbsolutePath.TrimEnd('/').Split('/').Last()).Replace('-',' ').Replace('_',' '));
            if(t.Length<2 || !seen.Add(page))return;
            items.Add(new {page,title=t,summary=Clean(desc,420),author=Clean(author,80),release=Clean(ver,48),date=Date(date),published=Date(published),image=image?.Length<800?(image.StartsWith("/media/") && uri.Host=="vise.website"?"https://vise.website"+image:image):""});
        }
        if(text.StartsWith('{') || text.StartsWith('[')){
            kind=uri.Host switch {"api.github.com"=>"GitHub","gitlab.com"=>"GitLab","codeberg.org"=>"Codeberg",_=>"JSON"};
            static string Field(JsonElement obj,params string[] keys){
                if(obj.ValueKind!=JsonValueKind.Object)return "";
                foreach(var key in keys)if(obj.TryGetProperty(key,out var v)){
                    if(v.ValueKind is JsonValueKind.Number or JsonValueKind.String && v.ToString().Length>0)return v.ToString();
                    if(v.ValueKind==JsonValueKind.Object){var t=Field(v,"login","name","display_name","en","fr","url","href");if(t!="")return t;}
                }
                return "";
            }
            void Walk(JsonElement v,int level){
                if(level>6||items.Count>=400)return;
                if(v.ValueKind==JsonValueKind.Array){foreach(var r in v.EnumerateArray())Walk(r,level+1);return;}
                if(v.ValueKind!=JsonValueKind.Object)return;
                foreach(var key in new[]{"mods","items","results","projects","repositories","entries","posts","data","releases","records","values","packages","resources","files","hits"})
                    if(v.TryGetProperty(key,out var group) && group.ValueKind is JsonValueKind.Array or JsonValueKind.Object){Walk(group,level+1);return;}
                var link=Field(v,"html_url","web_url","external_url","source_url","page","homepage","website","link","permalink","url","project_url");
                var title=Field(v,"name","title","full_name","tag_name","slug");
                if(link=="" && title!="" && level==0)link=url;
                if(link=="" && title!="")return;
                if(link!="")Add(link,title,Field(v,"summary","description","excerpt","body","content_text"),Field(v,"author","owner","username","creator"),Field(v,"tag_name","latest_version","version","release"),Field(v,"updated_at","pushed_at","date_modified","updated","date","last_activity_at","published_at"),Field(v,"published_at","created_at","date_published","published"),Field(v,"image","thumbnail","cover","cover_url"));
                else foreach(var p in v.EnumerateObject())Walk(p.Value,level+1);
            }
            using var json=JsonDocument.Parse(text);
            Walk(json.RootElement,0);
        }else if(Regex.IsMatch(text,@"^(<\?xml|<(rss|feed|rdf:RDF|urlset)\b)",RegexOptions.IgnoreCase)){
            using var xr=XmlReader.Create(new StringReader(text),new XmlReaderSettings{DtdProcessing=DtdProcessing.Prohibit,XmlResolver=null,MaxCharactersInDocument=5242880});
            var xml=XDocument.Load(xr);
            kind=xml.Root?.Name.LocalName switch{"feed"=>"Atom","urlset"=>"Sitemap",_=>"RSS"};
            foreach(var e in xml.Descendants().Where(e=>e.Name.LocalName is "entry" or "item" or "url").Take(500)){
                string Get(params string[] keys)=>e.Elements().FirstOrDefault(x=>keys.Contains(x.Name.LocalName))?.Value??"";
                var link=e.Elements().FirstOrDefault(x=>x.Name.LocalName=="link" && x.Attribute("rel")?.Value is null or "alternate");
                Add(link?.Attribute("href")?.Value??link?.Value??Get("loc","guid"),Get("title"),Get("summary","description","content"),Get("author","creator"),Get("version"),Get("updated","lastmod","pubDate"),Get("pubDate","published"));
            }
        }else if(text.StartsWith('<')){
            using var doc=new HtmlParser().ParseDocument(text);
            string Meta(string key)=>doc.QuerySelector($"meta[property='og:{key}']")?.GetAttribute("content")??"";
            var pathPattern=new Regex(@"(/(mods?|scripts?|vehicles?|weapons?|downloads?|files?|tools?|maps?|skins?|gta-6|gta-vi|gta6|gta-6-mods)/[^/?]+|/\d+[-_][^/]+\.html)",RegexOptions.IgnoreCase);
            var skip=new Regex(@"/(categories|category|tags?|page|login|register|users?|profile|account|author|search|forum|comments?|news|help|about|community|support|guides?)(/|$)",RegexOptions.IgnoreCase);
            var liberty=uri.Host is "libertycity.net" or "libertycity.ru" or "www.libertycity.net" or "www.libertycity.ru";
            var french=uri.Host is "gta6-mods.fr" or "www.gta6-mods.fr";
            var single=Regex.IsMatch(uri.AbsolutePath,@"/(?:mods/\d+|files/gta-6/\d+[^/]+\.html)/?$") || (french && doc.QuerySelector(".mod-requirements")!=null);
            if(single){
                kind="Fiche web";
                Add(url,doc.QuerySelector("h1")?.TextContent??Meta("title"),Meta("description"),image:Meta("image"));
            }
            if(!single && french){
                foreach(var card in doc.QuerySelectorAll(".jet-listing-grid__item").Take(600)){
                    var link=card.QuerySelector("a[href]")?.GetAttribute("href");
                    if(!Uri.TryCreate(uri,link,out var u)||u.Host!=uri.Host||!Regex.IsMatch(u.AbsolutePath,@"^/(en/)?[^/]+/$"))continue;
                    Add(link,card.QuerySelector("h3")?.TextContent,author:card.QuerySelector(".user-profile-link")?.TextContent,ver:card.QuerySelector(".mod-version")?.TextContent,image:card.QuerySelector("img")?.GetAttribute("src"));
                }
            }
            if(!single && !french) foreach(var a in doc.QuerySelectorAll(liberty?"a.a_title[href]":"a[href]").Take(9000)){
                string raw=a.GetAttribute("href")??"";
                if(raw.StartsWith('#')||!Uri.TryCreate(uri,raw,out var u)||u.Host!=uri.Host||u.AbsolutePath==uri.AbsolutePath||skip.IsMatch(u.AbsolutePath))continue;
                var path=u.AbsolutePath;
                if(liberty && !Regex.IsMatch(path,@"^/files/gta-6/\d+[^/]+\.html$"))continue;
                if(uri.Host.EndsWith("nexusmods.com") && !Regex.IsMatch(path,@"/mods/\d+/?$"))continue;
                if(path.Contains("/jsf/") || a.Closest("nav,footer")!=null)continue;
                var card=a.Closest("article, .mod-card, .file-card, .mod-item, .resource-item, .mod-tile, .post-title, .file-title, h2, h3, h4");
                if(card==null&&!pathPattern.IsMatch(path))continue;
                var t=a.QuerySelector("h2,h3,h4,.title")?.TextContent??a.GetAttribute("title")??a.QuerySelector("img")?.GetAttribute("alt")??a.TextContent;
                if(t.Trim().Length<2||t.Length>300||Regex.IsMatch(t.Trim(),@"^(download|more|read more|voir plus|télécharger|next|previous|\d+)$",RegexOptions.IgnoreCase))continue;
                Add(u.AbsoluteUri,t,card?.QuerySelector("p")?.TextContent,date:card?.QuerySelector("time")?.GetAttribute("datetime"),image:a.QuerySelector("img")?.GetAttribute("src"));
            }
            if(items.Count==0 && !liberty && uri.AbsolutePath.Length>1 && (pathPattern.IsMatch(uri.AbsolutePath)||doc.QuerySelector("article, [itemtype*='SoftwareApplication']")!=null)){
                kind="Fiche web";
                Add(url,doc.QuerySelector("h1")?.TextContent??Meta("title"),Meta("description"),image:Meta("image"));
            }
        }
        if(items.Count==0)throw new InvalidDataException("Aucune fiche publique détectée. Essaie le flux, l’API JSON ou une page de liste accessible sans connexion.");
        var payload=JsonSerializer.Serialize(new {op,value=url,name,kind,items});
        if(Encoding.UTF8.GetByteCount(payload)>1900000)throw new InvalidDataException("Trop de données. Choisis une rubrique plus précise.");
        return payload;
    }
}
