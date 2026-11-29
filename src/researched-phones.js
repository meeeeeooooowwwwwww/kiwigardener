// Only IDs and the digest travel through Git. The reviewed numbers and their
// public source URLs live in a separate, Kiwi-owned immutable R2 object.
import ids from "./researched-phone-ids.json" with {type:"json"};
export const researchedPhoneIds=new Set(ids);
export const researchDigest="6c3e7d85b5b46650a733141dfa28d055ce559f7090d297246ac9eeef5c4ab8e0";
const key="verticals/kiwigardeners.com/v1/kiwi-phone-research/"+researchDigest+".json";
async function digest(bytes){
 const hash=await crypto.subtle.digest("SHA-256",bytes);
 return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,"0")).join("");
}
export async function researchPhone(bucket,id){
 if(!researchedPhoneIds.has(id))return null;
 const object=await bucket.get(key);
 if(!object||object.size>65536)throw Error("research_unavailable");
 const bytes=await object.arrayBuffer();
 if(await digest(bytes)!==researchDigest)throw Error("research_integrity");
 return JSON.parse(new TextDecoder().decode(bytes)).contacts[id].phone;
}
// Accept only the exact operator-reviewed release, including its random nonce.
// A request cannot select the key, change a record or retrieve the object.
export async function installResearch(request,env,loadExisting){
 const reply=(status,obj)=>Response.json(obj,{status,headers:{"cache-control":"no-store"}});
 if(request.method!=="POST")return reply(405,{error:"method_not_allowed"});
 if(new URL(request.url).hostname!=="kiwigardeners.com")return reply(403,{error:"invalid_host"});
 const length=Number(request.headers.get("content-length"));
 if(!length||length>65536)return reply(413,{error:"invalid_size"});
 if(!(await env.CONTACT_LIMIT.limit({key:"phone-release:"+request.headers.get("CF-Connecting-IP")})).success)
   return reply(429,{error:"rate_limited"});
 const raw=await request.arrayBuffer();
 if(raw.byteLength!==length||await digest(raw)!==researchDigest)return reply(403,{error:"unapproved_release"});
 await env.KIWI_PRIVATE_CONTACTS.put(key,raw,{onlyIf:{etagDoesNotMatch:"*"}});
 const existing=await loadExisting(new URL(request.url),env);
 const covered=new Set(researchedPhoneIds);
 if(existing.ok)for(const id of Object.keys(existing.data.phones))covered.add(id);
 return reply(200,{installed:researchedPhoneIds.size,existingChecked:existing.ok,covered:[...covered]});
}
