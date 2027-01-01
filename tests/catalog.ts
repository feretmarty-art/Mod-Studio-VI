// Mod Studio VI - Copyright (C) 2026 Aktarus. GNU GPL version 3 only. Section 7 terms: see ADDITIONAL-TERMS.md at the project root.
// Bundle with esbuild for Node. No Windows profile, local files or network needed.
import { buildFeed, filterFeed } from '../interface/catalog'
import { versionOrder } from '../interface/variants'
import type { Mod } from '../interface/studio'
function check(ok:boolean){if(!ok)throw new Error("Catalog invariant failed")}
const make=(id:string,title:string,source:string,page:string,author:string,photos:string[]=[]):Mod=>({
  id,title,source,page,author,photos,category:'Divers',hash:'',url:'',search:'',keys:[],deps:[]
} as Mod)
const home='https://github.com/author/drive-view'
const feed=buildFeed([
 make('drive-view','DriveView','aVIary',home,'A-uthor',['https://example.org/img.jpg']),
 make('fr:drive','DriveView – Driving Camera','France','https://example.org/drive','author'),
 make('git:author/drive-view','drive-view','GitHub',home,'author'),
 make('port:menu','Menu extension','Portwatch',home,'author'),
 make('git:fork/drive-view','DriveView','GitHub','https://github.com/fork/drive-view','fork'),
 make('feed:x','DriveView','Perso','https://example.org/drive/?utm_source=test','other'),
])
const view={scope:'all',sort:'Ajouts',page:1,cat:'Tous',src:'Toutes',group:true,query:'driveview',favorites:[],authors:[],queue:[],direct:false,followed:false,illustrated:false}
check(feed.discover.length===3)
check(filterFeed(feed,view).mods.length===2)
check(filterFeed(feed,{...view,group:false}).mods.length===4)
check(feed.sources.get('drive-view')!.length===4)
check(filterFeed(feed,{...view,src:'France'}).mods[0].id==='fr:drive')
check(feed.byId.get('feed:x')!.m.photos.length===1)
check(feed.byId.get('feed:x')!.m.url==='')
check(filterFeed(feed,{...view,page:2,favorites:['feed:x']}).mods[0].id==='feed:x')
check(versionOrder('v0.11.0','0.9.9')!>0&&versionOrder('1.0','v1.0.0')===0)
check(versionOrder('v1.0-beta','1.0')===null)
console.log('Catalog checks passed')
