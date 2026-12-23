const SUPABASE_URL = "https://tlgtwyrlwwphqbolaulm.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_RjPya1snbOPiRhQQEXFDVw_ra7VitVL";
const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const REGIONS = ["德奥","俄罗斯","法国","意大利","美国","匈牙利","北欧"];
const $ = id => document.getElementById(id);
function slugId(value){return "classical-"+Array.from(value).map(ch=>ch.codePointAt(0).toString(16)).join("-");}
function node(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;}
async function loadClassical(){
 const status=$("classicalStatus"),index=$("classicalRegionIndex"),content=$("classicalContent");
 const {data:artists,error}=await client.from("classical_artists").select("id,region,name,introduction,sort_order").order("sort_order",{ascending:true}).order("name",{ascending:true});
 if(error){status.textContent="古典乐推荐暂时无法载入，请稍后刷新。";console.error("Classical artists:",error.message);return;}
 const {data:works, error:workError}=await client.from("classical_works").select("id,artist_id,title,sort_order,recommendation_stars").order("sort_order",{ascending:true}).order("title",{ascending:true});
 if(workError){status.textContent="作品列表暂时无法载入，请稍后刷新。";console.error("Classical works:",workError.message);return;}
 index.replaceChildren();content.replaceChildren();
 REGIONS.forEach(region=>{
  const link=node("a","",region);link.href="#"+slugId(region);index.append(link);
 });
 let artistCount=0,workCount=0;
 REGIONS.forEach(region=>{
  const groups=(artists||[]).filter(a=>a.region===region);
  const section=node("section","classical-region");section.id=slugId(region);
  const heading=node("h2","classical-region-title",region);const count=node("span","classical-count",groups.length+" 位艺人");heading.append(count);section.append(heading);
  if(!groups.length){section.append(node("p","classical-empty-note","暂无收录"));content.append(section);return;}
  const artistIndex=node("nav","classical-artist-index");
  groups.forEach(artist=>{const jump=node("a","",artist.name);jump.href="#classical-artist-"+artist.id;artistIndex.append(jump);});
  section.append(artistIndex);
  groups.forEach(artist=>{
   artistCount++;
   const block=node("article","classical-artist");block.id="classical-artist-"+artist.id;
   block.append(node("h3","classical-artist-name",artist.name));
   if(artist.introduction?.trim())block.append(node("p","classical-artist-intro",artist.introduction));
   const list=node("ul","classical-work-list");
   const items=(works||[]).filter(w=>w.artist_id===artist.id).sort((a,b)=>(Number(b.recommendation_stars)||0)-(Number(a.recommendation_stars)||0)||(a.sort_order||0)-(b.sort_order||0)||a.title.localeCompare(b.title));
   items.forEach(work=>{const item=node("li","");const title=node("span","classical-work-title",work.title);item.append(title);const stars=Number(work.recommendation_stars)||0;if(stars>0)item.append(node("span","classical-work-stars","★".repeat(stars)));list.append(item);workCount++;});
   if(items.length)block.append(list);else block.append(node("p","classical-empty-note","作品待补充"));
   section.append(block);
  });
  content.append(section);
 });
 status.textContent="共 "+artistCount+" 位艺人 · "+workCount+" 部作品";
 if(!artistCount)status.textContent="推荐内容正在整理中。";
}
loadClassical();
