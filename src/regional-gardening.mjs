import regions from "./gardening-regions.json" with {type:"json"};
import {plants} from "./plant-catalogue.mjs";

const plantingNotes={
  "astelia-fragrans":"Give this clumping forest plant shelter and shade beneath taller planting.",
  "coprosma-robusta":"Karamū is useful as an early shelter shrub. Allow room for it to branch.",
  "griselinia-littoralis":"Broadleaf can form a shelter hedge. Allow enough width for the mature hedge and trimming access.",
  "carex-virgata":"Use this sedge on a damp margin where its arching foliage has room to spread.",
  "cordyline-australis":"Tī kōuka grows into a tree. Choose an open spot clear of overhead lines.",
  "phormium-tenax":"Harakeke makes a large fan of leaves. Set it back from paths and give it moisture while establishing.",
  "pittosporum-tenuifolium":"Kōhūhū can form a tall screen. Plan its eventual height before planting near a window.",
  "carex-secta":"Pūkio forms a substantial tussock on wet ground. Reserve it for a damp bed or pond margin.",
  "sophora-microphylla":"Give small-leaved kōwhai sun, drainage and space for a spreading canopy.",
  "pseudopanax-arboreus":"Five-finger suits a sheltered edge where there is space for a small tree.",
  "phormium-cookianum":"Wharariki has arching leaves. Leave room for the fans on a bank or slope.",
  "pittosporum-eugenioides":"Tarata becomes a sizeable tree. Use it for taller shelter where there is room.",
  "sophora-prostrata":"Prostrate kōwhai suits a sunny, well-drained spot where its low, branching form can spread."
};
export const regionPath=r=>"/regions/"+r.slug+"/";
export const regionLinks=a=>regions.map(r=>a(regionPath(r),r.name)).join("");
export function addRegionalPages({a,esc,articleHero,layout,files,baseTrail}){
  const trail=[...baseTrail,{name:"Gardening regions",path:"/regions/"}];
  const localLinks=a("/areas/christchurch/","Christchurch gardening guide")+" · "+a("/areas/","Christchurch suburbs and Canterbury districts")+" · "+a("/services/","Christchurch garden maintenance and lawn mowing");
  files["regions/index.html"]=layout({path:"/regions/",title:"Gardening by Region in New Zealand | Kiwi Gardeners",
    description:"Choose a New Zealand region to find gardeners, compare plants for local growing conditions, check council guidance and plan a garden visit.",trail,type:"CollectionPage",
    content:articleHero("New Zealand","Gardening by region","Choose your region for plant ideas, gardener listings, council services and places to visit.",trail,{compact:true})+
    '<section class="section"><div class="container"><nav class="location-grid" aria-label="Choose a gardening region">'+regionLinks(a)+'</nav></div></section>'});
  for(const r of regions){
    const path=regionPath(r),name=r.name,heading="Gardening in "+name;
    const pageTrail=[...trail,{name,path}];
    const area=name.replace("’","'")+" Region";
    const suggestions=r.plants.map(slug=>{
      const plant=plants.find(p=>p.slug===slug);
      if(!plant||!plantingNotes[slug])throw Error("Missing regional plant "+slug);
      return '<li><img src="/assets/plant-photos/'+slug+'.jpg" alt="" width="80" height="80" loading="lazy"><div>'+a("/plants/"+slug+"/",plant.common?plant.common+" ("+plant.name+")":plant.name)+'<p>'+esc(plantingNotes[slug])+'</p></div></li>';
    }).join("");
    const content=articleHero("Regional garden guide",heading,r.advice,pageTrail,{compact:true})+
      '<section class="section"><div class="container regional-body"><article class="prose"><h2>Plants to consider</h2><ul class="regional-plants">'+suggestions+'</ul><p>Match your soil, shelter and drainage to the planting guide before buying. For restoration planting, ask your nursery about locally sourced stock.</p><p>'+a(esc(r.guide),"Read the planting guide for "+name)+'</p>'+
      '<h2>Council rules and local services</h2><p>Look up a plant before buying, moving or disposing of it. '+a(esc(r.rules),r.council+" pest management guidance")+' explains which species and controls apply locally.</p><p>'+a(esc(r.service.url),r.service.label)+'</p>'+
      '<h2>Places to visit</h2><p>'+a(esc(r.garden),r.visit)+' — check visitor access and opening times when planning your trip.</p>'+
      (r.slug==="canterbury"?'<h2>Christchurch and Canterbury guides</h2><p>'+localLinks+'</p>':'')+
      '</article><aside class="provider-contact"><h2>Gardeners in '+esc(name)+'</h2><p>Browse businesses by listed service area or shop location.</p>'+a("/gardeners/?area="+encodeURIComponent(area),"Find gardeners in "+name,"button")+'</aside></div></section>';
    files["regions/"+r.slug+"/index.html"]=layout({path,title:heading+" | Plants, Gardeners & Council Resources",description:"Find gardeners in "+name+", compare plants for your site, check council resources and plan a visit to "+r.visit+".",content,trail:pageTrail,type:"Article"});
  }
}
