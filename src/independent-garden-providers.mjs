import {directoryFilterLinks} from "./gardener-search-links.mjs";
import providers from "./independent-garden-providers.json" with {type:"json"};

import {researchedPhoneIds} from "./researched-phones.js";
export {providers};

export function addProviderProfiles({esc, a, articleHero, layout, files}, rows, trail, gridRecords) {
  const names = new Set(gridRecords.map(row => row.name.trim().toLowerCase()));
  const ids = new Set(gridRecords.map(row => row.id));
  const hosts = new Set();
  return rows.map((row, index) => {
    const {name, slug, summary, services, areas, url, supplier, nzbn} = row;
    const website = new URL(url);
    const path = "/gardeners/"+slug+"/";
    const file = "gardeners/"+slug+"/index.html";
    const key = name.trim().toLowerCase();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !name || !summary || !services.length || !areas.length ||
        website.protocol !== "https:" || website.username || website.password ||
        hosts.has(website.hostname) || names.has(key) || files[file] ||
        gridRecords.some(record => record.slug === slug) ||
        (nzbn && (!/^\d{13}$/.test(nzbn) || ids.has("afnz-"+nzbn)))) {
      throw new Error("Invalid or duplicate independent business: "+name);
    }
    names.add(key);
    hosts.add(website.hostname);
    if (nzbn) ids.add("afnz-"+nzbn);
    const label = supplier ? "Garden supplier" : "Gardening service";
    const areaLabel = supplier ? "Shop location" : "Service area";
    const profileTrail = [...trail, {name, path}];
    files[file] = layout({
      path, title: name+" | "+areas[0]+" | Kiwi Gardeners",
      description: name+" in "+areas[0]+". "+summary,
      type:"WebPage", trail:profileTrail, indexable:true,
      content:articleHero(label, name, summary, profileTrail, {compact:true})+
        '<section class="section provider-profile"><div class="container provider-profile-layout"><aside class="provider-contact" aria-label="Business contact"><h2>Contact '+esc(name)+'</h2>'+
        (researchedPhoneIds.has("kiwi-"+slug)?'<div class="gardener-email-reveal" data-business-id="kiwi-'+esc(slug)+'"><button type="button" class="button" data-reveal-email style="display:none">Show business phone number</button><p role="status" aria-live="polite" data-reveal-status></p><div data-turnstile-container></div><div data-contact-details></div></div>':'')+
        a(url,"Visit business website","provider-website")+'</aside><article class="prose">'+
        '<h2>'+areaLabel+'</h2><p>'+directoryFilterLinks(a,"area",areas)+'</p>'+
        '<h2>'+(supplier?'Products':'Services')+'</h2><p>'+directoryFilterLinks(a,"q",services)+'</p>'+
        '<p class="micro">Source: the provider’s website, reviewed 30 November 2026.'+
        (nzbn?' NZBN: '+esc(nzbn)+'.':'')+'</p><p>'+a("/gardeners/","Browse all gardeners")+'</p></article></div></section>'
    });
    return '<article class="card gardener-directory-card" data-gardener-card'+
      (gridRecords.length+index>=15?' hidden':'')+' data-directory-id="kiwi-'+esc(slug)+'" data-source-grade="reviewed"'+
      ' data-keywords="'+esc(services.join("|"))+'" data-areas="'+esc(supplier?'':areas.join("|"))+
      '" data-locations="'+esc(supplier?areas.join("|"):'')+'"><div class="gardener-card-meta"><span class="tag">'+label+
      '</span></div><h3>'+a(path,name)+'</h3><p>'+esc(summary)+'</p><p class="gardener-card-fields"><strong>'+
      areaLabel+':</strong> '+directoryFilterLinks(a,"area",areas.slice(0,4))+(areas.length>4?' and '+(areas.length-4)+' more':'')+'</p>'+a(path,"View business profile ↗","gardener-card-link")+'</article>';
  }).join("");
}
