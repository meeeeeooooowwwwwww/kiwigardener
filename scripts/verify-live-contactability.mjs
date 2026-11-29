#!/usr/bin/env node
import {providers} from "../src/independent-garden-providers.mjs";
/** Independent public-only proof of the native contactability visibility cut. */
import {verifySource,GRID,SITE} from "./verify-live-153-gardeners.mjs";
import {selectApprovedDirectory,CONTACTABLE_IDS,RELEASE_ID} from "../src/gardener-contactability.mjs";
import {CONTACT_SNAPSHOT_SHA,CONTACT_SOURCE_SHA,CONTACT_PHONE_COUNT} from "../src/gardener-contact-snapshot.js";
const hold=c=>{throw Error("KIWI_CONTACTABILITY_"+c+"_HOLD");};
async function get(url,status=200,accept="text/html"){
 const res=await fetch(url,{method:"GET",redirect:"manual",headers:{accept},signal:AbortSignal.timeout(20000)});
 if(res.status!==status)hold("HTTP_"+res.status+"_EXPECTED_"+status);
 const bytes=Buffer.from(await res.arrayBuffer());
 if(bytes.length>1500000)hold("BYTES");
 return bytes;
}
const source=verifySource(await get(GRID,200,"application/json"));
const selected=selectApprovedDirectory(source);
import {researchedPhoneIds} from "../src/researched-phones.js";
const accepted=new Set([...CONTACTABLE_IDS,...[...researchedPhoneIds].filter(id=>id.startsWith("afnz-"))]);
const listingOnly=source.records.filter(r=>!accepted.has(r.id));
const [hubRaw,siteRaw,statusRaw,phonesRaw,configRaw]=await Promise.all([
 get(SITE+"/gardeners/"),get(SITE+"/sitemap.xml",200,"application/xml"),
 get(SITE+"/assets/gardener-directory-status.json",200,"application/json"),
 get(SITE+"/api/gardeners/phones",410,"application/json"),
 get(SITE+"/api/gardeners/contact/config",200,"application/json")
]);
const hub=hubRaw.toString("utf8"),sitemap=siteRaw.toString("utf8"),status=JSON.parse(statusRaw),phones=JSON.parse(phonesRaw),config=JSON.parse(configRaw);
if(status.releaseId!==RELEASE_ID||status.publishedListings!==selected.records.length||status.approvedForKiwi!==true||status.contactSnapshotSha256!==CONTACT_SNAPSHOT_SHA||status.sourceSha256!==CONTACT_SOURCE_SHA)hold("STATUS");
const cardIds=[...hub.matchAll(/data-directory-id="(afnz-\d{13})"/g)].map(m=>m[1]);
if(cardIds.length!==selected.records.length||new Set(cardIds).size!==selected.records.length||selected.records.some(r=>!cardIds.includes(r.id)))hold("CARDS");
const locs=[...sitemap.matchAll(/<loc>https:\/\/kiwigardeners\.com\/gardeners\/([^<]+)\/<\/loc>/g)].map(m=>m[1]);
if(locs.length!==selected.records.length+providers.length||new Set(locs).size!==locs.length||providers.some(p=>!locs.includes(p.slug)||!hub.includes('data-directory-id="kiwi-'+p.slug+'"'))||selected.records.some(r=>!locs.includes(r.slug)))hold("SITEMAP");
if(!hub.includes("Dallas Timpson")||config.enabled!==true||phones.error!=="contact_verification_required"||phones.phones)hold("CONTACT_BOUNDARY");
if(/data-kiwi-public-phone|gardener-public-phone\.js|data-reveal-email/.test(hub))hold("CARD_CONTACT_LEAK");
for(const row of selected.records.filter(r=>accepted.has(r.id)).slice(0,3)){
 const profile=(await get(SITE+"/gardeners/"+row.slug+"/")).toString("utf8");
 if(!profile.includes("Show contact details (Turnstile)")||profile.includes("data-kiwi-public-phone"))hold("PROFILE_CONTACT");
 const getOnly=await get(SITE+"/api/gardeners/"+row.id+"/contact",405,"application/json");
 if(JSON.parse(getOnly).phone||JSON.parse(getOnly).email)hold("GET_BYPASS");
}
for(const row of listingOnly.slice(0,3)){
 const profile=(await get(SITE+"/gardeners/"+row.slug+"/")).toString("utf8");
 if(profile.includes("data-reveal-email")||!profile.includes(row.sourcePage))hold("LISTING_ONLY_PROFILE");
}
console.log("Verified "+cardIds.length+" listings, "+accepted.size+" with staged contact access.");
