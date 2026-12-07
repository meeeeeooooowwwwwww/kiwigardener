import {addRegionalPages,regionLinks} from "./src/regional-gardening.mjs";
import {providers as independentProviders} from "./src/independent-garden-providers.mjs";
import { mkdir, writeFile, copyFile, rm, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import {newAreas,newGuides,images,localProfiles} from "./src/local-editorial.mjs";
import {addPlantPages} from "./src/plant-pages.mjs";
import {addGardenerDirectoryPages,loadGridEaterPublicGardeners} from "./src/gardener-directory.mjs";
import {selectApprovedDirectory,CONTACTABLE_IDS,SOURCE_SHA as CONTACT_SOURCE_SHA} from "./src/gardener-contactability.mjs";
import {CONTACT_SNAPSHOT_SHA} from "./src/gardener-contact-snapshot.js";
import {buildGardenDirectoryFilterData} from "./src/directory-filter-data.mjs";
import {loadReviewedSuppliers,addReviewedSupplierPages} from "./src/reviewed-supplier-directory.mjs";
import {loadFirstPartyServices,addFirstPartyServiceReferencePages} from "./src/reviewed-gardening-service-directory.mjs";
import {councilNewsSection} from "./src/council-news.mjs";
import {fetchCouncilImageAssets} from "./scripts/council-news-images.mjs";
import {fetchCouncilNews,validateStoredNews} from "./scripts/council-news-feed.mjs";
import {downloadPlantPhotos} from "./scripts/download-plant-photos.mjs";
import {plants} from "./src/plant-catalogue.mjs";
import {plantEditorial} from "./src/plant-editorial.mjs";
import { dirname } from "node:path";
import { writeIconSet } from "./scripts/icon-kit.mjs";
// A content-addressed stylesheet URL ensures new layouts never use a week-old browser cache.
const stylesheetBytes = await readFile("assets/styles.css");
const stylesheetUrl = "/assets/styles."+createHash("sha256").update(stylesheetBytes).digest("hex").slice(0,12)+".css";
// Fetch once at build time, never from every visitor's browser.
// Keep a committed last-known-good snapshot when the Council site is slow or unavailable.
let councilNews=[];
try{
  councilNews=await fetchCouncilNews({timeout:7500});
  console.log("Newsline RSS: "+councilNews.length+" recent gardening-related stories available");
}catch(error){
  console.warn("Newsline RSS unavailable: "+String(error.message||error)+". Using last saved snapshot.");
  try{councilNews=validateStoredNews(JSON.parse(await readFile("src/council-news.json","utf8")))}
  catch{councilNews=[]}
}
const councilImageAssets=await fetchCouncilImageAssets();
const councilImageKeys=new Set(Object.keys(councilImageAssets));
// One gated, read-only GRID EATER public feed load at build time, never per visitor.
// KG-DIR-02: source-reviewed GRID EATER release is live at the fixed approved URL.
 // This default is an explicit site-owned build policy, not a per-visitor API.
 // An explicitly configured KG_GRID_EATER_PUBLIC_FEED_URL can override it.
 const GRID_APPROVED_GARDENERS_FEED_URL="https://grideater.com/feeds/gardeners/v1.json";
 const gardenersFeedUrl=process.env.KG_GRID_EATER_PUBLIC_FEED_URL || GRID_APPROVED_GARDENERS_FEED_URL;
 const upstreamGardenersSnapshot=await loadGridEaterPublicGardeners({readFile,feedUrl:gardenersFeedUrl,expectedSha256:CONTACT_SOURCE_SHA});
 if(gardenersFeedUrl && (upstreamGardenersSnapshot.approvedForKiwi!==true ||
    upstreamGardenersSnapshot.records.length===0))
   throw new Error("KG_DIR_02_APPROVED_REMOTE_FEED_EMPTY_OR_WITHDRAWN");
 const gardenersSnapshot=selectApprovedDirectory(upstreamGardenersSnapshot);
// Stats NZ 2026 places and gardening vocabulary compiled ONCE at build time.
const gardenerFilterData=buildGardenDirectoryFilterData();
// Finite first-party supplier references; never infer contractor service areas.
const supplierSnapshot=await loadReviewedSuppliers({readFile});
const serviceEditorialSnapshot=await loadFirstPartyServices({readFile});
const generateSite = function generateSite(){
  const domain="https://kiwigardeners.com";
  const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  const a=(href,text,cls="")=>`<a href="${href}"${cls?` class="${cls}"`:""}>${esc(text)}</a>`;
  const services=[
    {slug:"garden-maintenance",name:"Garden maintenance",summary:"Plan regular visits, seasonal tidy-ups and the jobs that keep a section manageable.",intro:"Routine garden maintenance in Christchurch works best when the work changes with the seasons. This guide explains what to include in a sensible maintenance plan and what to check before engaging a gardener.",chapters:[
      ["What a regular maintenance visit might cover","Routine maintenance may combine weeding, shrub pruning, removal of dead growth, edging, sweeping and checking mulch. The exact task list depends on the property, planting and the time of year.",["Agree which garden beds, borders and paths are included.","Decide whether lawns and hedge trimming are separate jobs.","Check who removes the green waste and how often visits are needed."]],
      ["Christchurch seasonal priorities","Spring growth can make weeds, lawns and hedges more demanding. In summer, water stress and dry conditions may change how frequently cutting or planting is appropriate. Autumn leaf fall and winter pruning call for different tools and timing.",["Plan heavier garden resets before peak spring growth.","Review irrigation, mulch and plant health during dry periods.","Match pruning to the species rather than using one rule for every plant."]],
      ["Questions to ask before booking","A clear scope is more useful than a vague hourly promise. Ask whether the quote includes equipment, travel, disposal, follow-up visits and photos of completed work."]],faqs:[
      ["How often should a Christchurch garden be maintained?","It depends on plant growth, season, section size and the standard of finish you want. Fortnightly visits suit some gardens in active growing seasons; others can be maintained less often."],
      ["Does garden maintenance include lawn mowing?","Not always. Confirm whether lawns, edging, waste disposal and hedge work are included in the quoted scope."]]},
    {slug:"lawn-mowing",name:"Lawn mowing",summary:"Understand mowing frequency, edging, grass health and what affects a local quote.",intro:"A well-kept Christchurch lawn needs more than a quick cut. Height, moisture, season and edging all affect the finished result. Use this guide to prepare for lawn mowing around Christchurch and nearby Canterbury districts.",chapters:[
      ["What to include in a lawn mowing quote","Ask whether edges, trimming around obstacles, blowing clippings from paths and grass collection are included. The number of lawns, gates, slopes and access all affect time on site.",["Note the approximate lawn area and access width.","Identify steep sections, garden edging and obstacles.","Specify whether clippings can stay on site or need removal."]],
      ["Mowing through the Canterbury seasons","Rapid spring growth can call for more frequent mowing. Hot and dry summer spells can slow growth, and cutting too short can stress grass. A mower height appropriate to the grass and weather matters more than a fixed schedule.",["Avoid scalping a stressed lawn during dry weather.","Keep mower blades sharp for a cleaner cut.","Consider shaded areas and heavy foot traffic separately."]],
      ["When mowing is not enough","Patchy turf, compacted soil and persistent moss may need lawn care beyond mowing. Ask for a clear diagnosis before paying for extra treatments."]],faqs:[
      ["How often should lawns be mown in spring?","Growth can accelerate in spring. The right interval depends on rainfall, turf species and the preferred finish; avoid removing too much length in one cut."],
      ["Does lawn mowing include taking grass away?","It varies by provider. Check collection and disposal arrangements before work begins."]]},
    {slug:"hedge-trimming",name:"Hedge trimming",summary:"Shape boundary hedges safely and account for access, waste and seasonal growth.",intro:"For hedge trimming in Christchurch, the best result starts with identifying the plant, deciding the finished height and checking safe access. This guide covers the details that are easy to miss.",chapters:[
      ["Scope a hedge before trimming","A long straight hedge is different from a tall boundary hedge, topiary or one growing against fences. A good brief states the approximate height, length, sides to be reached and amount of reduction needed.",["Take a wide photo and note the approximate dimensions.","Confirm access to both sides and any neighbouring property issues.","Ask whether cuttings are removed and included in the price."]],
      ["Timing and plant health","Many hedges respond well to maintenance trimming, but severe reduction and pruning times depend on species. Check for nesting birds before cutting and avoid damaging plants during weather stress.",["Identify the hedge species if possible.","Separate light shaping from major height reduction.","Consider power lines, height and ladder safety."]],
      ["Keep the boundary tidy","After trimming, fallen leaves and clippings can collect along paths, drains and fence lines. Agree who clears these so the job is actually complete."]],faqs:[
      ["Can every hedge be cut right back?","No. The amount of regrowth after hard pruning varies by species and plant condition."],
      ["Can a gardener trim a very tall hedge?","Some work may need specialist access or an arborist. Height and site safety should be assessed before booking."]]},
    {slug:"garden-tidy-ups",name:"Garden tidy-ups",summary:"Prepare overgrown sections, rentals and pre-sale gardens with a realistic scope.",intro:"A one-off garden tidy-up is often the quickest way to make an untidy section manageable again. Whether it is a rental, an overgrown backyard or a property being prepared for sale, prioritise the jobs with the biggest practical effect.",chapters:[
      ["Start with a simple work order","Photograph the section and split the work into urgent access, safety, overgrowth and appearance. A tidy-up can involve weeding, pruning, edging, mowing and collecting green waste.",["Clear paths, gates and access to bins first.","Identify plants to retain before heavy cutting.","Estimate how much material will need removal."]],
      ["Rental and pre-sale priorities","For handover, concentrate on clear access, grass length, visible weeds, edges and waste removal. For presentation, work from the street-facing areas inward and allow enough time to finish properly.",["Ask for before-and-after photographs when useful.","Set a fixed list of work rather than assuming every task is included.","Account for additional trips if disposal volume is high."]],
      ["Avoid repeat problems","After a major clean-up, mulch, sensible plant spacing and planned follow-up work can help keep regrowth under control."]],faqs:[
      ["What does an overgrown garden clean-up usually include?","It depends on the brief. Common tasks are cutting back, weeding, mowing, edging, clearing paths and green-waste handling."],
      ["Can a garden tidy-up be quoted from photos?","Photos can help with an estimate, but access, waste volume and hidden work may require an on-site assessment."]]},
    {slug:"weeding",name:"Weeding & garden beds",summary:"Deal with weeds in paths and beds without damaging plants you want to keep.",intro:"Weeding is often the most persistent part of maintaining a Christchurch garden. The best approach depends on the weed, the surrounding plants and whether the area is a bed, path or lawn.",chapters:[
      ["Choose the right method","Hand removal, hoeing and carefully selected treatment all have different roles. Some weeds regrow from roots or fragments. Identify the plant before assuming one treatment will solve the problem.",["Remove weeds before they set seed when practical.","Protect desirable plants and avoid disturbing roots unnecessarily.","Follow product labels and local requirements for any chemicals."]],
      ["Reduce future growth","Mulch, healthy groundcover and dense planting can suppress many weeds. Bare soil often invites more growth, so finishing the job matters as much as removing what's visible.",["Recheck the area after rain and seasonal growth.","Top up suitable mulch without burying plant stems.","Make repeated light maintenance part of the plan."]],
      ["Agree what is included","Ask whether hand weeding, path treatment, garden-bed edging, removal and repeat visits are included. Distinguish spraying from manual work when requesting a quote."]],faqs:[
      ["Is spraying always necessary for weeds?","No. Physical removal, mulch and good planting can manage many situations; the best method depends on the plants and site."],
      ["Will one visit remove weeds permanently?","Usually not. Weed seeds and remaining roots can cause regrowth, making follow-up important."]]},
    {slug:"green-waste-removal",name:"Green waste removal",summary:"Plan for clippings, branches and what can go in Christchurch's organics bin.",intro:"Kiwi Gardeners removes green waste from gardening jobs, including lawn clippings, pulled weeds and pruned branches. Dallas Timpson can collect and take away garden waste so your section is left tidy. This guide explains how to estimate waste and confirm disposal in your quote.",chapters:[
      ["Estimate the material","Grass, soft weeds, hedge clippings and woody branches take up very different amounts of space. Waste volume, loading time and disposal arrangements can materially change the cost.",["Separate ordinary organics from treated timber, soil and rubbish.","Ask whether loading, transport and disposal are all included.","Check that access for a vehicle or trailer is practical."]],
      ["Christchurch green bin basics","Christchurch City Council says its green organics bin takes most garden waste, including many leaves, grass clippings and pruned branches, subject to restrictions. Check the council's current list before filling the bin.",["Use the official Christchurch City Council green bin guidance for item-specific rules.","Do not assume contaminated materials or every type of plant is accepted.","For a big clear-out, plan collection rather than overfilling the household bin."]],
      ["Combine jobs wisely","If a gardener is already pruning or mowing, agreeing on the waste plan beforehand can avoid a second visit."]],faqs:[
      ["Can all garden waste go into the council green bin?","No. The council has item-specific restrictions. Always check its current guidance."],
      ["Is green-waste removal normally included in a gardening quote?","Kiwi Gardeners offers green-waste removal, including clippings, weeds and branches. Confirm the quantity, collection and disposal charge in your quote so you know exactly what is included."]]},
    {"slug":"rental-property-garden-maintenance","name":"Rental property garden maintenance","summary":"Garden care for property managers, tenancy changeovers and recurring rental maintenance.","intro":"Dallas Timpson already carries out contract gardening work for property managers in Christchurch and welcomes new rental-property maintenance enquiries. Discuss lawn mowing, edging, weeding, garden tidy-ups and regular visit schedules for managed properties.","chapters":[["Routine maintenance for rental properties","Keeping lawns, access paths and planted areas maintained can help avoid larger seasonal tidy-ups. Agree the scope, frequency and who authorises additional work.",["List the properties and the suburb for each.","Agree mowing, edges, garden beds and waste handling.","Discuss reporting and access arrangements for occupied properties."]],["Between-tenancy garden tidy-ups","Tenancy transitions may call for a one-off lawn mow, weeding, pruning and garden waste removal. Share photos, timing and access details for a clear quote.",["Explain any handover deadline.","Mark plants or areas that should not be disturbed.","Confirm the scope before work begins."]],["Discuss your portfolio","Property managers can call Dallas directly on 022 315 0813 to discuss contract gardening, availability and quotations."]],"faqs":[["Does Dallas work with property managers?","Yes. Dallas already carries out contract work for property managers and welcomes new enquiries."],["Can I request ongoing rental garden maintenance?","Call Dallas to discuss the properties, tasks and preferred visit frequency."]]}
,
    {"slug":"landscaping-yard-restoration","name":"Landscaping & yard restoration","summary":"Reclaim overgrown sections, reshape garden beds and plan a practical outdoor transformation.","intro":"Kiwi Gardeners offers yard restoration and landscaping work across Christchurch and wider Canterbury. Dallas Timpson can discuss clearing overgrowth, restoring neglected outdoor areas, adjusting planting and shaping the garden layout to suit your property and budget.","chapters":[["From neglected section to usable garden","Start by identifying access problems, weeds, unwanted growth and features you want to retain. A staged restoration plan can prioritise clearing and garden-bed preparation before planting and finishing.",["Share photos showing the whole section and access.","Identify plants, paths and features to keep.","Ask for a written scope and green-waste allowance."]],["Garden redesign and layout shaping","Some gardens need a simpler layout, adjusted beds or refreshed planting rather than a complete rebuild. Explain the intended use of the space and the level of ongoing maintenance you prefer.",["Consider sunlight, drainage and access.","Discuss practical planting changes and bed edges.","Confirm whether any specialist structural work requires separate trades."]],["Get a yard-restoration quote","Call Dallas on 022 315 0813. Describe the area, how overgrown it is, access for removal, and the result you want."]],"faqs":[["Can Kiwi Gardeners help with an overgrown section?","Yes. Overgrown section clearing and full-yard restoration are among the services described for Kiwi Gardeners. Confirm the exact work and availability with Dallas."],["Does landscaping include retaining walls or major earthworks?","Major structural work is not confirmed. Ask Dallas about the particular project before assuming these services are available."]]},
    {"slug":"tree-pruning","name":"Tree pruning & basic tree care","summary":"Discuss pruning and manageable tree maintenance, with specialist work assessed separately.","intro":"Kiwi Gardeners offers pruning and basic tree maintenance around Christchurch and Canterbury. For smaller garden trees, a clear brief covers access, branch growth, garden clearance and removal of prunings. Large or hazardous trees may require a qualified arborist.","chapters":[["Basic pruning for garden trees","Identify the tree, desired clearance and any branches affecting paths or nearby planting. Pruning methods and timing depend on the species and its condition.",["Provide photos of the whole tree and surrounding space.","Explain any overhanging branches and access constraints.","Avoid assuming heavy reduction is suitable for every tree."]],["Safety and specialist tree work","Work near power lines, significant heights, unstable trunks or complex dismantling requires specialist assessment. Kiwi Gardeners' general tree-care offering should not be confused with certified arborist services."],["Pruning waste and clean-up","Ask whether branch collection, loading and disposal are included in the quote."]],"faqs":[["Does Kiwi Gardeners remove large trees?","Large tree felling is not confirmed. Contact Dallas to discuss the job and whether a specialist is required."],["Can pruning waste be taken away?","Yes. Dallas removes lawn clippings, weeds and branches. Confirm the volume and disposal cost when arranging the work."]]},
    {"slug":"outdoor-rubbish-removal","name":"Outdoor rubbish & section clearing","summary":"Clear outdoor clutter and overgrowth, with disposal requirements agreed in advance.","intro":"Kiwi Gardeners provides outdoor rubbish disposal and overgrown section clearing alongside garden maintenance. For Christchurch rentals, home gardens and neglected yards, the first step is separating green waste from other outdoor materials and agreeing what can be removed.","chapters":[["Plan an outdoor clean-up","A clear list of unwanted materials, photographs and an access description make estimating easier. Green waste, branches and mixed outdoor rubbish may require different handling.",["Photograph rubbish and vegetation separately.","Point out heavy, hazardous or restricted items before quoting.","Check vehicle access and parking."]],["Green waste versus general rubbish","Grass clippings and hedge cuttings are different from household waste, treated timber, soil or hazardous materials. Do not assume every item can be collected; agree permitted items and disposal charges."],["Rental and property tidy-ups","A combined garden tidy-up and outdoor clearing visit can be useful when preparing a rental property or neglected section for its next use."]],"faqs":[["Will Kiwi Gardeners take all kinds of rubbish?","General outdoor rubbish disposal is listed as a service, but accepted material and any exclusions must be confirmed with Dallas."],["Can I combine garden clearing with rubbish removal?","Yes, ask for both tasks in the same enquiry so they can be scoped and quoted together."]]}
  ];
  const areas=[
    {slug:"linwood",name:"Linwood",lead:"Linwood gardens can include compact front plots, established shrubs and sections with older paths or boundaries. A clear maintenance plan helps keep the parts of a property visible from the street looking tidy without losing the planting that gives the garden character.",focus:"For Linwood sections, start with paths, front borders, hedge lines and any areas where weeds grow between paving. If a property has mature planting, identify what should stay before any heavy clean-up.",points:["Allow time for hand weeding around established plants and paving.","Include boundary hedge access in a trimming quote.","Prioritise a tidy entrance and clear paths for rental or pre-sale work."],faq:"What should I ask a Linwood gardener to check first?",answer:"Ask for a walk-through of paths, beds, lawn edges, hedges and green-waste volume, then agree what fits the budget."},
    {slug:"woolston",name:"Woolston",lead:"In Woolston, a garden brief should consider the actual layout: narrow side access, boundary planting and how clippings will be taken out of the section can matter as much as the cutting itself.",focus:"A tidy garden with limited access needs a practical waste and equipment plan. Measure narrow gates, note retained plants and decide whether garden beds or lawn edges need attention first.",points:["Check gate widths and where green waste can be loaded.","Separate light hedge shaping from major reductions.","Consider maintenance that can be repeated without large clear-outs."],faq:"Does narrow access affect Woolston garden tidy-ups?",answer:"It can. Tight gates, paths and parking can add handling time, especially when cuttings must be carried out by hand."},
    {slug:"phillipstown",name:"Phillipstown",lead:"Small and medium-sized city sections still need thoughtful gardening. In Phillipstown, a practical plan may focus on compact lawns, tidy paths, low-maintenance beds and clear entrances.",focus:"For a compact property, repeatable jobs usually make the biggest difference: lawn edges, paved areas, pruning that keeps walkways clear, and a simple plan for weeds.",points:["Keep garden beds contained so they do not spread into paths.","Ask for precise scope around courtyards and shared boundaries.","Choose simple maintenance routines that suit rental turnovers."],faq:"Can a small Phillipstown garden be maintained efficiently?",answer:"Often yes. Photograph the whole space, list the jobs and group tasks into one visit rather than booking several isolated small jobs."},
    {slug:"bromley",name:"Bromley",lead:"Gardening in Bromley benefits from matching the plan to the individual site, especially where a section is exposed to wind or has large open edges and fast-growing weeds.",focus:"Before selecting replacement plants or reducing a hedge, observe wind exposure, available shelter and the condition of the soil. For maintenance, start with perimeter growth and any areas obstructing access.",points:["Check wind exposure before choosing plants or tall screening.","Include fence-line weeds and edges in the work list.","Plan for the volume of cuttings from bigger boundary shrubs."],faq:"What matters most for an exposed Bromley garden?",answer:"Shelter, soil condition, irrigation and appropriate plant choice are important. The best work plan depends on the property rather than the suburb alone."},
    {slug:"avonside",name:"Avonside",lead:"An Avonside garden can have varied light, soil and drainage conditions. The best approach begins with a walk around the site, especially after wet weather, before deciding on planting or heavy work.",focus:"Look for shaded corners, water-collecting spots and paths where weeds and leaves gather. Careful trimming and sensible mulching can make ongoing maintenance simpler.",points:["Observe drainage and soil before major planting.","Leave space for paths, edges and inspection of fences.","Agree how seasonal leaves and cuttings will be cleared."],faq:"Should drainage be checked before replanting in Avonside?",answer:"Yes, especially if the site has shown pooling or prolonged wetness. Assess the actual property before choosing plants or landscaping changes."},
    {slug:"new-brighton",name:"New Brighton",lead:"Near the coast, gardens may face salt-laden wind, sandy ground and drying conditions. A New Brighton gardening plan should respond to the actual degree of exposure rather than relying on a generic planting list.",focus:"Look closely at shelter, mulch, watering and the condition of boundary planting. Coastal-tolerant species and a sensible maintenance schedule can reduce avoidable replacement work.",points:["Check how exposed the garden is to coastal wind.","Review soil moisture and mulching needs before planting.","Ask whether a hedge requires gentle shaping or recovery work."],faq:"Do all New Brighton gardens need coastal plants?",answer:"No. Exposure varies from street to street and site to site. Choose plants based on the garden's wind, sun, soil and shelter."},
    {"slug":"cashmere","name":"Cashmere","lead":"Cashmere gardens can have sloping sections, mature trees and established planting. Dallas Timpson can discuss lawn mowing, weeding and general garden maintenance for properties in Cashmere.","focus":"Walkways, sloped lawns, established beds and access for equipment are worth discussing before a quote.","points":["Mention slopes and steps when requesting a quote.","List established plants that should be retained.","Agree on clipping and green-waste removal."],"faq":"Can I get a garden maintenance quote in Cashmere?","answer":"Call Dallas Timpson on 022 315 0813 to explain the property and request a quote."},
    {"slug":"beckenham","name":"Beckenham","lead":"For Beckenham lawns and gardens, routine care can include mowing, edging, weeding and seasonal tidy-ups. Dallas Timpson welcomes enquiries from local homeowners and property managers.","focus":"Describe lawn size, access, beds and whether you need a one-off tidy-up or repeat visits.","points":["Include garden edges and paths in your job list.","Say whether the property is a rental or private home.","Discuss ongoing maintenance frequency."],"faq":"Does Dallas take gardening enquiries in Beckenham?","answer":"Yes. Call 022 315 0813 to discuss the work, availability and a quote."},
    {"slug":"christchurch-central","name":"Christchurch Central","lead":"Christchurch Central properties, rentals and townhouses may have compact lawns, courtyards and shared boundaries. Dallas Timpson welcomes enquiries for practical garden care and tidy-ups.","focus":"For inner-city gardens, access, parking and green-waste handling can affect the work involved.","points":["Describe access and parking arrangements.","Include courtyard, garden beds and lawn edges.","Tell Dallas if a tenancy handover is approaching."],"faq":"Can property managers request garden maintenance in Christchurch Central?","answer":"Yes. Call Dallas on 022 315 0813 to discuss rental-property and contract garden maintenance."},
    {"slug":"st-martins","name":"St Martins","lead":"St Martins homeowners can request garden care, lawn mowing and one-off tidy-ups from Dallas Timpson.","focus":"Agree which lawns, paths, garden beds and shrubs need attention.","points":["Identify weeding and mowing needs.","Ask about waste removal.","Explain if regular visits are preferred."],"faq":"How do I request St Martins gardening work?","answer":"Call Dallas on 022 315 0813 to request a quote."}
,
    {"slug":"christchurch","name":"Christchurch","lead":"From regular garden maintenance to overgrown section clearing, Kiwi Gardeners welcomes enquiries throughout Christchurch. The right plan depends on lawn size, access, planting and the amount of waste to remove.","focus":"For Christchurch properties, Kiwi Gardeners can discuss weeding, garden maintenance, hedge trimming, yard restoration and outdoor waste removal. Confirm the exact address and project scope before booking.","points":["Share the town or suburb and access information.","Explain whether this is regular maintenance or a one-off clean-up.","Ask what green-waste and rubbish disposal is included."],"faq":"Does Kiwi Gardeners cover Christchurch?","answer":"Christchurch is listed in Kiwi Gardeners' service coverage. Contact Dallas Timpson on 022 315 0813 to confirm availability for your property."},
    {"slug":"banks-peninsula","name":"Banks Peninsula","lead":"Kiwi Gardeners lists Banks Peninsula among its service areas. For rural or hillside sections, describe the site, travel location, slope and access when asking Dallas for a quote.","focus":"For Banks Peninsula properties, Kiwi Gardeners can discuss weeding, garden maintenance, hedge trimming, yard restoration and outdoor waste removal. Confirm the exact address and project scope before booking.","points":["Share the town or suburb and access information.","Explain whether this is regular maintenance or a one-off clean-up.","Ask what green-waste and rubbish disposal is included."],"faq":"Does Kiwi Gardeners cover Banks Peninsula?","answer":"Banks Peninsula is listed in Kiwi Gardeners' service coverage. Contact Dallas Timpson on 022 315 0813 to confirm availability for your property."},
    {"slug":"selwyn","name":"Selwyn","lead":"Kiwi Gardeners lists Selwyn among its service areas. Homeowners and rental managers can enquire about garden care, pruning and yard clean-ups, subject to travel and scheduling.","focus":"For Selwyn properties, Kiwi Gardeners can discuss weeding, garden maintenance, hedge trimming, yard restoration and outdoor waste removal. Confirm the exact address and project scope before booking.","points":["Share the town or suburb and access information.","Explain whether this is regular maintenance or a one-off clean-up.","Ask what green-waste and rubbish disposal is included."],"faq":"Does Kiwi Gardeners cover Selwyn?","answer":"Selwyn is listed in Kiwi Gardeners' service coverage. Contact Dallas Timpson on 022 315 0813 to confirm availability for your property."},
    {"slug":"waimakariri","name":"Waimakariri","lead":"Kiwi Gardeners lists Waimakariri among its service areas. Share the exact town, property size and job details to discuss availability and pricing.","focus":"For Waimakariri properties, Kiwi Gardeners can discuss weeding, garden maintenance, hedge trimming, yard restoration and outdoor waste removal. Confirm the exact address and project scope before booking.","points":["Share the town or suburb and access information.","Explain whether this is regular maintenance or a one-off clean-up.","Ask what green-waste and rubbish disposal is included."],"faq":"Does Kiwi Gardeners cover Waimakariri?","answer":"Waimakariri is listed in Kiwi Gardeners' service coverage. Contact Dallas Timpson on 022 315 0813 to confirm availability for your property."}
  ];
  const guides=[
    {slug:"christchurch-gardening-calendar",name:"Christchurch gardening calendar",lead:"A seasonal planning guide for lawns, hedges, planting and routine garden care in Christchurch.",chapters:[
      ["Spring: prepare for faster growth","Check lawn growth, edge beds, remove early weeds and assess winter damage. Review irrigation before warmer weather and avoid rushing major pruning without identifying the plant.",["Catch early weed growth before seed production.","Check stakes, ties, paths and garden borders.","Book work by tasks and growth rate rather than habit."]],
      ["Summer: manage water and heat","Dry spells call for careful mowing height, mulch management and attention to plant stress. Watering needs vary by plant, soil and any restrictions in force.",["Avoid overly short cuts on stressed grass.","Apply mulch appropriately to conserve moisture.","Watch for pest pressure and sun damage."]],
      ["Autumn: reduce the backlog","Collect fallen leaves where they block drains or paths, reassess garden beds and prepare for the cooler months. Some planting and pruning tasks can be planned for later in the season."],
      ["Winter: inspect and plan","Winter is useful for observing structure, shelter, drainage and the work you want completed before spring. Pruning depends on the species; avoid blanket advice for all plants."]]},
    {slug:"garden-clean-up-checklist",name:"Garden clean-up checklist",lead:"A practical checklist for overgrown gardens, tenancy handovers and getting a Christchurch section presentable.",chapters:[
      ["Before the first cut","Photograph the whole property, mark plants to keep and decide which areas are out of scope. Confirm access, pets, fragile items and whether the green-waste bin has capacity.",["List front lawn, back lawn, borders and hard surfaces separately.","Identify obstacles or hazards before using tools.","Decide whether weeds will be hand-pulled or treated."]],
      ["Prioritise the jobs","Clear paths first, then address visible overgrowth, weeds, edging and mowing. Keep a separate disposal task so piles of cuttings are not left behind."],
      ["Confirm the result","Take final photos, check gates and paths, and arrange follow-up maintenance if regrowth is likely. A good brief sets expectations about what one visit can realistically achieve."]]},
    {slug:"how-to-choose-a-gardener",name:"How to choose a gardener in Christchurch",lead:"Know what to compare when asking a local gardener for lawn mowing, hedge trimming or garden maintenance quotes.",chapters:[
      ["Compare scope, not just price","Ask every provider to quote against the same list of tasks. One price may include waste disposal and edging while another covers only the main cutting work.",["Request a written description of the work.","Check liability cover, equipment and safe-working approach where relevant.","Ask how changes or unforeseen waste will be priced."]],
      ["Ask about service area and timing","Confirm that the gardener works in your suburb, can access the property and has availability for the type of job. Do not assume every Christchurch provider covers all suburbs."],
      ["Check evidence of previous work","Relevant before-and-after examples, genuine reviews and clear communication are useful. For more complex tree work, ask about specialist expertise and safety arrangements."],
      ["Set the next-visit plan","For maintenance, document the frequency and which seasonal tasks are included. For a one-off tidy-up, agree how completion will be checked."]]}
  ];
  areas.push(...newAreas);
  guides.push(...newGuides);
  const PHONE="022 315 0813", TEL_URL="tel:+64223150813", EMAIL="dallas@kiwigardeners.com", EMAIL_URL="mailto:dallas@kiwigardeners.com";
  const CALL_BUTTON=`<a class="button" href="${TEL_URL}">Call Dallas now for a quote · ${PHONE} ↗</a>`;
  const SERVICE_AREAS="Christchurch (including Linwood, Woolston, Cashmere and surrounding suburbs), Banks Peninsula, Selwyn and Waimakariri";
  const ENQUIRY_URL="mailto:dallas@kiwigardeners.com?subject=Kiwi%20Gardeners%20Christchurch%20enquiry&body=Hello%2C%0A%0AMy%20suburb%3A%20%0AThe%20gardening%20work%20needed%3A%20%0AMy%20preferred%20timeframe%3A%20%0A%0AThanks";
  const GARDEN_PHOTO="/assets/maintained-lawn.webp";
  const MOWER_PHOTO="https://images.unsplash.com/photo-1748893790747-fc2646924cbe?auto=format&fit=crop&w=900&q=78";
  const LAWN_PHOTO="https://images.unsplash.com/photo-1764208637294-49d0eccacf40?auto=format&fit=crop&w=900&q=78";
  const servicePhotos={"garden-maintenance":GARDEN_PHOTO,"lawn-mowing":MOWER_PHOTO,"hedge-trimming":"https://images.unsplash.com/photo-1707844941144-b54f6cc40ada?auto=format&fit=crop&w=900&q=78","garden-tidy-ups":"https://images.unsplash.com/photo-1634081727680-fa43e3237d5a?auto=format&fit=crop&w=900&q=78","weeding":"https://images.unsplash.com/photo-1591643126735-674e8ec57f51?auto=format&fit=crop&w=900&q=78","green-waste-removal":"/green-waste-removal.jpg","rental-property-garden-maintenance":LAWN_PHOTO,"landscaping-yard-restoration":"https://images.unsplash.com/photo-1757918929794-937c431ef18b?auto=format&fit=crop&w=900&q=78","tree-pruning":"https://images.unsplash.com/photo-1709560723503-538158e48db8?auto=format&fit=crop&w=900&q=78","outdoor-rubbish-removal":"/rubbish-removal.jpg"};
  const eyebrow=(s)=>`<div class="eyebrow">${esc(s)}</div>`;
  const navigation=national=>`<header class="site-header"><div class="container header-inner"><a class="brand brand-logo" href="/" aria-label="Kiwi Gardeners home"><img src="/assets/kiwi-gardeners-logo.svg?v=1" alt="Kiwi Gardeners dot com" width="110" height="117" loading="eager"></a><nav class="main-nav" aria-label="Main navigation">${a("/services/","Services")}${a("/regions/","Regions")}${a("/guides/","Garden guides")}${a("/plants/","Plants")}${national?"":a("/gardeners/","Find gardeners")}${a("/about/","About")}${a("/contact/","Contact","header-contact")}${national?a("/gardeners/","Find gardeners","nav-call"):`<a class="nav-call" href="${TEL_URL}" aria-label="Call Dallas Timpson on ${PHONE}">☎ Call ${PHONE}</a>`}</nav>${national?a("/gardeners/","Find gardeners","header-cta"):`<a class="header-cta" href="${TEL_URL}">Call Dallas · ${PHONE} ↗</a>`}<details class="mobile-nav"><summary>Menu ☰</summary><nav class="mobile-links" aria-label="Mobile navigation">${a("/services/","Services")}${a("/regions/","Regions")}${a("/guides/","Garden guides")}${a("/plants/","Plants")}${a("/gardeners/","Find gardeners")}${a("/about/","About")}${a("/contact/","Contact")}${national?"":`<a href="${TEL_URL}">☎ Call Dallas · ${PHONE}</a>`}</nav></details></div></header>`;
  const nationalNav=navigation(true),nav=navigation(false);
  const footer=`<footer class="site-footer"><div class="container"><div class="footer-grid"><div><a class="brand brand-logo" href="/" aria-label="Kiwi Gardeners home"><img src="/assets/kiwi-gardeners-logo.svg?v=1" alt="Kiwi Gardeners dot com" width="132" height="140" loading="lazy"></a><p>Find gardeners, planting guides and local resources across New Zealand.</p><div class="footer-contact" aria-label="Dallas Timpson contact details"><strong class="footer-contact-name">Dallas Timpson Garden Services</strong><a class="footer-contact-phone" href="${TEL_URL}" aria-label="Call Dallas on ${PHONE}">☎ <span>${PHONE}</span></a><a class="footer-contact-email" href="${EMAIL_URL}">✉ <span>${EMAIL}</span></a></div><p class="footer-note">For Christchurch garden work, call or email Dallas.</p></div><div><h3>Explore services</h3>${services.slice(0,5).map(s=>a("/services/"+s.slug+"/",s.name)).join("")}</div><div><h3>Gardening regions</h3><nav class="footer-regions" aria-label="Gardening regions">${regionLinks(a)}</nav></div><div><h3>Gardening guides</h3>${a("/areas/christchurch/","Christchurch gardeners")}${a("/areas/","Christchurch suburbs and Canterbury districts")}${a("/guides/","Gardening guides")}${a("/plants/","Plant directory")}${a("/gardeners/","Find gardeners")}${a("/garden-service-providers/","Source-reviewed services")}${a("/suppliers/","Garden suppliers")}${a("/contact/","Contact us")}</div></div><div class="footer-bottom"><span>© ${new Date().getUTCFullYear()} kiwigardeners.com. New Zealand gardening directory.</span><nav class="footer-credits" aria-label="Website credits and related links"><span>Website and related links:</span><a href="https://davidaruck.com/" target="_blank" rel="noopener noreferrer">David Ruck</a><a href="https://americafirst.co.nz/" target="_blank" rel="noopener noreferrer">America First Limited</a><a href="https://americafirst.nz/" target="_blank" rel="noopener noreferrer">America First NZ</a><a href="https://grideater.com/" target="_blank" rel="noopener noreferrer">GRID EATER</a><a href="/privacy/">Privacy</a></nav></div></div></footer>`;
  // Truthful entity markup: Dallas is the independent gardener; this site is an information and enquiry website.
  const schema=(path,trail,type)=>{
    const siteId=domain+"/#website", gardenerId=domain+"/#gardener", pageId=domain+path+"#webpage";
    const graph=[
      {"@type":"WebSite","@id":siteId,"name":"Kiwi Gardeners","alternateName":"kiwigardeners.com","url":domain+"/","inLanguage":"en-NZ","description":"New Zealand gardeners, plant guides and regional gardening information."},
      {"@type":"Person","@id":gardenerId,"name":"Dallas Timpson","jobTitle":"Independent gardener","telephone":"+64 22 315 0813","email":"dallas@kiwigardeners.com","areaServed":["Christchurch","Banks Peninsula","Selwyn","Waimakariri"].map(name=>({"@type":"Place",name:name+", Canterbury, New Zealand"}))},
      {"@type":type||"WebPage","@id":pageId,"name":trail.at(-1).name,"url":domain+path,"isPartOf":{"@id":siteId},"inLanguage":"en-NZ"},
      {"@type":"BreadcrumbList","@id":domain+path+"#breadcrumb","itemListElement":trail.map((t,i)=>({"@type":"ListItem","position":i+1,"name":t.name,"item":domain+t.path}))}
    ];
    if(path==="/plants/"){
      const reviewed=plants.filter(p=>Object.hasOwn(plantEditorial,p.slug));
      graph[2].mainEntity={"@type":"ItemList","name":"Christchurch plant guides with locally reviewed care notes","numberOfItems":reviewed.length,"itemListElement":reviewed.map((p,i)=>({"@type":"ListItem","position":i+1,"name":p.common||p.name,"url":domain+"/plants/"+p.slug+"/"}))};
      graph[2].about={"@type":"Thing","name":"Garden plants for Christchurch and Canterbury"};
    }
    if(path==="/gardeners/"&&gardenersSnapshot.records.length){
      graph[2].mainEntity={"@type":"ItemList","numberOfItems":gardenersSnapshot.records.length,
        "itemListElement":gardenersSnapshot.records.map((r,i)=>({"@type":"ListItem","position":i+1,"name":r.name,"url":domain+"/gardeners/"+r.slug+"/"}))};
    }
    if(type==="Article"){
      graph[2].headline=trail.at(-1).name;
      graph[2].about={"@type":"Thing","name":trail.at(-1).name};
    } else if(path.startsWith("/services/")||["/about/","/contact/"].includes(path)){
      graph[2].about={"@id":gardenerId};
    } else if(path.startsWith("/areas/")&&path!=="/areas/"){
      graph[2].about={"@type":"Place","name":trail.at(-1).name+", Canterbury, New Zealand"};
    }
    if(path.startsWith("/services/") && path!=="/services/"){
      const service=services.find(x=>path==="/services/"+x.slug+"/");
      if(service) graph.push({"@type":"Service","@id":domain+path+"#service","name":service.name,"description":service.summary,"provider":{"@id":gardenerId},"areaServed":["Christchurch","Banks Peninsula","Selwyn","Waimakariri"].map(name=>({"@type":"Place","name":name+", Canterbury, New Zealand"})),"url":domain+path});
    }
    return JSON.stringify({"@context":"https://schema.org","@graph":graph});
  };
  // Google Analytics 4: inject once in the shared layout for every page.
  const googleTag = `<script async src="https://www.googletagmanager.com/gtag/js?id=G-CVKT89LFE7"></script><script src="/assets/analytics.js" defer></script><script src="/assets/image-fallback.js?v=20261030" defer></script>`;
  const layout=({path,title,description,content,trail=[{name:"Home",path:"/"}],type,indexable=true})=>{
    const url=domain+path;
    const slug=path.split("/")[2];
    const areaImage=path.startsWith("/areas/")?images[localProfiles[slug]?.photo]:null;
    const guideImage=path.startsWith("/guides/")?images[{"historic-christchurch-gardens":"mona","native-plants-christchurch":"harakeke","caring-for-christchurch-garden-plants":"botanic","coastal-gardening-christchurch":"dunes","port-hills-gardens":"hills","christchurch-garden-soils":"hills","christchurch-gardening-calendar":"botanic"}[slug]]:null;
    const shareImageSource=areaImage?.src||guideImage?.src||(path.startsWith("/services/")?servicePhotos[slug]:null)||GARDEN_PHOTO;
    const shareImage=shareImageSource.startsWith("/")?domain+shareImageSource:shareImageSource;
    const shareAlt=shareImageSource===GARDEN_PHOTO?"Illustrative garden with a freshly mown lawn, trimmed hedges and curved flower beds":areaImage?.alt||guideImage?.alt||(path.startsWith("/services/")?"Illustrative image relating to "+(services.find(x=>x.slug===slug)?.name||"Christchurch gardening") :path.startsWith("/plants/")?"Illustrative Christchurch garden photograph; not a species identification photo":"Christchurch garden photography");
    return `<!doctype html><html lang="en-NZ"><head>${googleTag}<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#18382c"><meta name="robots" content="${(path==="/404/"||!indexable)?"noindex,follow":"index,follow,max-image-preview:large"}"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${url}"><link rel="icon" href="/assets/kiwi-favicon-v2.svg" type="image/svg+xml"><link rel="icon" href="/favicon-32-v2.png" sizes="32x32" type="image/png"><link rel="alternate icon" href="/favicon.ico" type="image/x-icon"><link rel="apple-touch-icon" href="/apple-touch-icon-v2.png" sizes="180x180"><meta name="apple-mobile-web-app-title" content="Kiwi Gardeners"><link rel="manifest" href="/site.webmanifest?v=20261102"><link rel="preconnect" href="https://images.unsplash.com"><link rel="preconnect" href="https://thumb.wikimedia.org" crossorigin><link rel="stylesheet" href="${stylesheetUrl}"><meta property="og:type" content="${type==="Article"?"article":"website"}"><meta property="og:locale:alternate" content="en_AU"><meta property="og:locale" content="en_NZ"><meta property="og:site_name" content="Kiwi Gardeners"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${esc(shareImage)}"><meta property="og:image:alt" content="${esc(shareAlt)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${esc(shareImage)}"><script type="application/ld+json">${schema(path,trail,type)}</script>${path==="/contact/"?`<script src="/assets/contact.js" defer></script>`:""}${path==="/plants/"?'<script src="/assets/plant-search.js" defer></script>':""}${path==="/gardeners/"?'<script type="application/json" id="gardener-search-index">'+JSON.stringify(gardenerFilterData).replace(/</g,"\\u003c")+'</script><script src="/assets/gardener-search.js?v=20261130-regions" defer></script>':""}${path.startsWith("/gardeners/")&&path!=="/gardeners/"?'<script src="/assets/gardener-email-reveal.js?v=20261130-phones" defer></script>':""}</head><body><a class="skip" href="#main-content">Skip to main content</a>${path==="/"||path==="/plants/"||path.startsWith("/regions/")||path.startsWith("/gardeners/")?nationalNav:nav}<main id="main-content">${content}${(path.startsWith("/regions/")||path==="/"? "":councilNewsSection(path,councilNews,councilImageKeys))}</main>${footer}</body></html>\n`;
  };
  const crumbs=(trail)=>`<nav aria-label="Breadcrumb" class="breadcrumbs">${trail.map((t,i)=>i===trail.length-1?`<span aria-current="page">${esc(t.name)}</span>`:a(t.path,t.name)).join(" / ")}</nav>`;
  const articleHero=(kicker,title,lead,trail,{compact=false}={})=>`<header class="article-hero${compact?" article-hero-compact":""}"><div class="container">${crumbs(trail)}<div class="article-hero-kicker" style="margin-top:${compact?14:27}px">${eyebrow(kicker)}</div><h1>${esc(title)}</h1>${lead?`<p>${esc(lead)}</p>`:""}</div></header>`;
  const articleBody=(chapters,faqs=[])=>chapters.map(c=>`<section id="${chapterId(c)}"><h2>${esc(c[0])}</h2><p>${esc(c[1])}</p>${c[2]?`<ul>${c[2].map(p=>`<li>${esc(p)}</li>`).join("")}</ul>`:""}</section>`).join("")+(faqs.length?`<section class="faq"><h2>Frequently asked questions</h2>${faqs.map(f=>`<details><summary>${esc(f[0])}</summary><p>${esc(f[1])}</p></details>`).join("")}</section>`:"");
  const side=(title,items)=>`<aside class="sidebar"><h3>${esc(title)}</h3>${items.map(i=>a(i.href,i.name)).join("")}<p>Need garden work? <a href="${TEL_URL}">Call Dallas on ${PHONE} for a quote ↗</a>. You can also <a href="${ENQUIRY_URL}">email an enquiry</a>.</p></aside>`;
  // Instant photo coverage without requiring a new image service. These are real
  // illustrative photographs already used elsewhere on the site, not Dallas work.
  const areaStockPhotos={
    linwood:GARDEN_PHOTO,
    woolston:servicePhotos["hedge-trimming"],
    phillipstown:servicePhotos["garden-tidy-ups"],
    bromley:servicePhotos["weeding"],
    avonside:GARDEN_PHOTO,
    beckenham:LAWN_PHOTO,
    "christchurch-central":servicePhotos["landscaping-yard-restoration"],
    "st-martins":servicePhotos["garden-maintenance"],
    papanui:images.botanic.src,
    christchurch:images.botanic.src,
    "banks-peninsula":images.hills.src,
    selwyn:LAWN_PHOTO,
    waimakariri:MOWER_PHOTO
  };
  const cardPhoto=(item,kind)=>kind==="services"?(servicePhotos[item.slug]||GARDEN_PHOTO)
    :kind==="areas"?(images[localProfiles[item.slug]?.photo]?.src||areaStockPhotos[item.slug]||GARDEN_PHOTO)
    :images[{"historic-christchurch-gardens":"mona","coastal-gardening-christchurch":"dunes","native-plants-christchurch":"travis","caring-for-christchurch-garden-plants":"botanic","christchurch-garden-soils":"hills","christchurch-gardening-calendar":"botanic","port-hills-gardens":"hills"}[item.slug]]?.src||null;
  const cards=(items,kind)=>'<div class="cards">'+items.map((item,i)=>{
    const photo=cardPhoto(item,kind);
    const specific=Object.values(images).find(p=>p.src===photo);
    const alt=specific?specific.alt:'Illustrative garden photograph for '+item.name+' (not a photograph of Dallas\u2019s work)';
    const fallback=photo===GARDEN_PHOTO?LAWN_PHOTO:GARDEN_PHOTO;
    return '<a class="card" href="/'+kind+'/'+item.slug+'/">'+
      (photo?'<img class="card-image" src="'+esc(photo)+'" alt="'+esc(alt)+
        '" data-fallback-src="'+esc(fallback)+'" loading="lazy" width="600" height="400">'
        :'<span class="number">'+String(i+1).padStart(2,"0")+'</span>')+
      '<h3>'+esc(item.name)+'</h3><p>'+esc(item.summary||item.lead)+'</p>'+
      '<span class="arrow">'+(kind==="services"?"Explore service details ↗":"Explore local advice ↗")+'</span></a>';
  }).join('')+'</div>';
  function localPhoto(key){
   const p=images[key];
   if(!p)return "";
   return '<figure class="local-figure"><img src="'+esc(p.src)+'" alt="'+esc(p.alt)+'" data-fallback-src="'+esc(GARDEN_PHOTO)+'" loading="lazy" width="960" height="640"><figcaption>'+esc(p.alt)+'. Photo: <a href="'+esc(p.file)+'" target="_blank" rel="noopener noreferrer">'+esc(p.credit)+'</a>, <a href="'+esc(p.licenceUrl)+'" target="_blank" rel="noopener noreferrer">'+esc(p.licence)+'</a>. Wikimedia Commons.</figcaption></figure>';
  }
  function sourceLinks(refs){
   if(!refs?.length)return "";
   return '<section class="evidence"><h2>Local references and further reading</h2><p>Official sources for the local history, ecology and planting guidance above. General maps do not replace an assessment of your own section.</p><ul>'+refs.map(r=>'<li><a href="'+esc(r[1])+'" target="_blank" rel="noopener noreferrer">'+esc(r[0])+' ↗</a></li>').join('')+'</ul></section>';
  }
  function localHighlights(slug){
   const profile=localProfiles[slug];if(!profile)return "";
   return localPhoto(profile.photo)+'<section class="local-highlight" id="local-story"><h2>'+esc(profile.heading)+'</h2><p>'+esc(profile.text)+'</p><p>For more detail, read the <a href="/guides/'+esc(profile.guide)+'/">related Christchurch gardening guide</a>.</p></section>'+sourceLinks(profile.refs);
  }
  function guidePhoto(slug){
   const photoKey={"historic-christchurch-gardens":"mona","coastal-gardening-christchurch":"dunes","native-plants-christchurch":"harakeke","caring-for-christchurch-garden-plants":"botanic","christchurch-gardening-calendar":"botanic","port-hills-gardens":"hills","christchurch-garden-soils":"hills"}[slug];
   return localPhoto(photoKey);
  }
  function featuredGallery(){
   const picks=[["mona","Fendalton gardens","/areas/fendalton/"],["travis","Burwood wetland history","/areas/burwood/"],["dunes","New Brighton coast","/areas/new-brighton/"]];
   return '<section class="feature-gallery" aria-label="Christchurch garden and landscape history"><div class="gallery-intro"><h2>Discover the gardens behind the suburbs</h2><p>Real Christchurch locations with credited, openly licensed photographs. Explore their history, then use the practical tips to plan your own garden.</p></div><div class="gallery-grid">'+picks.map(([key,label,href])=>'<div class="gallery-entry">'+localPhoto(key)+'<a class="gallery-link" href="'+href+'">'+esc(label)+' ↗</a></div>').join('')+'</div></section>';
  }
  function editorialSidebar(currentSlug,kind){
    const isArea=kind==="area",p=localProfiles[currentSlug];
    const relevant= isArea?plantGuideForArea(currentSlug):["native-plants-christchurch","coastal-gardening-christchurch","christchurch-garden-soils","port-hills-gardens"].includes(currentSlug)?currentSlug:"native-plants-christchurch";
    const nearby=isArea?areas.filter(x=>x.slug!==currentSlug&&localProfiles[x.slug]).slice(0,4):[];
    const navGroup=(heading,items)=>'<section class="sidebar-group"><h3>'+esc(heading)+'</h3><nav aria-label="'+esc(heading)+'">'+items.map(x=>'<a href="'+x.href+'">'+esc(x.text)+' ↗</a>').join('')+'</nav></section>';
    const topics=[
      {text:"1. Local garden history",href:"/guides/historic-christchurch-gardens/"},
      {text:"2. Plants & soil",href:"/guides/"+relevant+"/"},
      {text:"3. Plant care",href:"/guides/caring-for-christchurch-garden-plants/"},
      {text:"4. Garden services",href:"/services/"}
    ];
    const adjacent=isArea?nearby.map(x=>({text:x.name,href:"/areas/"+x.slug+"/"})):[{text:"All Christchurch suburbs",href:"/areas/"},{text:"Seasonal garden calendar",href:"/guides/christchurch-gardening-calendar/"},{text:"Garden tidy-up checklist",href:"/guides/garden-clean-up-checklist/"}];
    return '<aside class="sidebar editorial-sidebar" aria-label="Explore local garden advice">'+navGroup("Read by topic",topics)+navGroup(isArea?"Explore other suburbs":"More practical advice",adjacent)+'<div class="sidebar-cta"><strong>Dallas Timpson Garden Services</strong><p>Need garden maintenance, lawn mowing, weeding or a tidy-up?</p><a class="button" href="'+TEL_URL+'">Call '+PHONE+'</a><a href="'+ENQUIRY_URL+'">Email Dallas for a quote ↗</a></div></aside>';
  }
  const makeSlug=(s)=>s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9\s-]/g,"").trim().replace(/\s+/g,"-");
  const chapterId=(chapter)=>"topic-"+makeSlug(chapter[0]);
  const plantGuideForArea=(slug)=>({
    "new-brighton":"coastal-gardening-christchurch",southshore:"coastal-gardening-christchurch",
    cashmere:"port-hills-gardens",huntsbury:"port-hills-gardens",
    burwood:"native-plants-christchurch",parklands:"native-plants-christchurch",
    fendalton:"historic-christchurch-gardens",ilam:"historic-christchurch-gardens",
    riccarton:"native-plants-christchurch",papanui:"native-plants-christchurch",
    avonside:"christchurch-garden-soils"
  }[slug]||"christchurch-garden-soils");
  function learningPath(kind,slug){
    const area=areas.find(x=>x.slug===slug), isArea=kind==="area";
    const plantSlug=isArea?plantGuideForArea(slug):["coastal-gardening-christchurch","native-plants-christchurch","christchurch-garden-soils","port-hills-gardens"].includes(slug)?slug:"native-plants-christchurch";
    const active=isArea?0:(slug==="historic-christchurch-gardens"?0:slug===plantSlug?1:["caring-for-christchurch-garden-plants","christchurch-gardening-calendar","garden-clean-up-checklist"].includes(slug)?2:slug==="how-to-choose-a-gardener"?3:-1);
    const steps=[
      {title:"Local garden history",desc:"How Christchurch gardens developed",url:isArea&&localProfiles[slug]?"#local-story":"/guides/historic-christchurch-gardens/"},
      {title:"Plants & growing conditions",desc:"What suits your environment",url:"/guides/"+plantSlug+"/"},
      {title:"Care for your plants",desc:"Pruning, watering and upkeep",url:"/guides/caring-for-christchurch-garden-plants/"},
      {title:"Get gardening help",desc:"Services, quotes and contact",url:"/contact/"}
    ];
    return '<nav class="learning-path" aria-label="Garden learning pathway"><div class="learning-path-head"><span class="eyebrow">Explore further</span><h2>From local history to a well-kept garden</h2><p>Follow the topics in order, or jump straight to what you need.</p></div><ol>'+steps.map((x,i)=>'<li><a href="'+x.url+'"'+(i===active?' aria-current="step"':'')+'><span class="path-copy"><strong class="path-title">'+esc(x.title)+'</strong> <small class="path-desc">'+esc(x.desc)+'</small></span> <span class="path-arrow" aria-hidden="true">↗</span></a></li>').join('')+'</ol></nav>';
  }
  function articleToc(chapters){
    if(!chapters?.length)return "";
    return '<nav class="article-toc" aria-label="On this page"><h2>On this page</h2><ul>'+chapters.map(ch=>'<li><a href="#'+chapterId(ch)+'">'+esc(ch[0])+'</a></li>').join('')+'</ul></nav>';
  }
  function topicGallery(slug){
    const keys={
      "historic-christchurch-gardens":["ilam","riccarton","botanic"],
      "native-plants-christchurch":["harakeke","pukio","kowhai"],
      "caring-for-christchurch-garden-plants":["botanic","harakeke"],
      "coastal-gardening-christchurch":["harakeke"],
      "christchurch-gardening-calendar":["botanic"]
    }[slug];
    if(!keys)return "";
    return '<section class="plant-gallery" aria-label="Related local plant and garden photographs"><h2>See the plants and places</h2><p>Photographs are identified and credited individually. Plant examples may be photographed outside Christchurch and are not examples of work carried out by Dallas.</p><div class="plant-gallery-grid">'+keys.map(key=>localPhoto(key)).join('')+'</div></section>';
  }
  function readNext(slug,kind){
    const guideSlug=kind==="area"?plantGuideForArea(slug):slug==="historic-christchurch-gardens"?"native-plants-christchurch":slug==="caring-for-christchurch-garden-plants"?null:"caring-for-christchurch-garden-plants";
    const guide=guides.find(x=>x.slug===guideSlug);
    const href=guide?"/guides/"+guide.slug+"/":"/services/garden-maintenance/";
    return '<section class="next-reading" aria-label="What to read next"><div><span class="eyebrow">Continue learning</span><h2>'+esc(guide?"Next: "+guide.name:"Next: Get help looking after your garden")+'</h2><p>'+esc(guide?"Move from local information to practical next steps for plants in your own garden.":"Compare ongoing garden maintenance and one-off tidy-up services before requesting a quote.")+'</p></div><a class="button" href="'+href+'">Read the next topic ↗</a></section>';
  }
  // Link visible contact details while leaving anchors, HTML attributes and structured data alone.
  function linkifyContactText(html){
    let inAnchor=false,inScript=false,inStyle=false;
    return html.split(/(<[^>]+>)/g).map(piece=>{
      if(piece.startsWith("<")){
        if(/^<a\b/i.test(piece))inAnchor=true;
        if(/^<\/a\b/i.test(piece))inAnchor=false;
        if(/^<script\b/i.test(piece))inScript=true;
        if(/^<\/script\b/i.test(piece))inScript=false;
        if(/^<style\b/i.test(piece))inStyle=true;
        if(/^<\/style\b/i.test(piece))inStyle=false;
        return piece;
      }
      if(inAnchor||inScript||inStyle)return piece;
      return piece.replace(/dallas@kiwigardeners\.com/gi,'<a href="'+EMAIL_URL+'">'+EMAIL+'</a>').replace(/022[ ]315[ ]0813/g,'<a href="'+TEL_URL+'">'+PHONE+'</a>');
    }).join("");
  }


  const areaGroups=[
    {title:"Eastern suburbs and the coast",intro:"From everyday garden tidy-ups to coastal wind and the historic eastern wetlands.",slugs:["linwood","woolston","phillipstown","bromley","avonside","new-brighton","southshore","burwood","parklands"]},
    {title:"Historic and established gardens",intro:"Local heritage gardens, established neighbourhoods and the city's original forest.",slugs:["fendalton","ilam","riccarton","papanui","beckenham","st-martins","christchurch-central"]},
    {title:"Port Hills and hillside gardens",intro:"Planting, maintenance and access on slopes with different aspects and soil conditions.",slugs:["cashmere","huntsbury"]},
    {title:"Greater Christchurch and Canterbury",intro:"Start with the wider region, then confirm the job and property address with Dallas.",slugs:["christchurch","banks-peninsula","selwyn","waimakariri"]}
  ];
  function groupedAreas(){
    const seen=new Set();
    const sections=areaGroups.map(g=>{
      const entries=g.slugs.map(slug=>areas.find(a=>a.slug===slug)).filter(Boolean);
      for(const x of entries){if(seen.has(x.slug))throw Error("Duplicate area in navigation: "+x.slug);seen.add(x.slug);}
      return '<section class="directory-group"><div class="hub-heading"><h2>'+esc(g.title)+'</h2><p>'+esc(g.intro)+'</p></div>'+cards(entries,"areas")+'</section>';
    });
    const missing=areas.filter(x=>!seen.has(x.slug));
    if(missing.length)throw Error("Missing area navigation: "+missing.map(x=>x.slug).join(", "));
    return sections.join("");
  }
  const guideGroups=[
    {title:"Discover Christchurch garden history and landscapes",intro:"Learn why gardens differ across the city before choosing plants.",slugs:["historic-christchurch-gardens","christchurch-garden-soils","coastal-gardening-christchurch","port-hills-gardens"]},
    {title:"Choose suitable plants",intro:"Native species, where they grow naturally, and what to check in your own garden.",slugs:["native-plants-christchurch"]},
    {title:"Look after your garden",intro:"Plant care, seasonal maintenance and realistic garden clean-up plans.",slugs:["caring-for-christchurch-garden-plants","christchurch-gardening-calendar","garden-clean-up-checklist"]},
    {title:"Plan professional gardening work",intro:"Make a clearer job brief and understand what to ask a gardener.",slugs:["how-to-choose-a-gardener"]}
  ];
  function groupedGuides(){
    const seen=new Set();
    const blocks=guideGroups.map(g=>{
      const entries=g.slugs.map(slug=>guides.find(x=>x.slug===slug)).filter(Boolean);
      for(const x of entries){if(seen.has(x.slug))throw Error("Duplicate guide in navigation: "+x.slug);seen.add(x.slug);}
      return '<section class="directory-group"><div class="hub-heading"><h2>'+esc(g.title)+'</h2><p>'+esc(g.intro)+'</p></div>'+cards(entries,"guides")+'</section>';
    });
    const missing=guides.filter(x=>!seen.has(x.slug));
    if(missing.length)throw Error("Missing guide navigation: "+missing.map(x=>x.slug).join(", "));
    return blocks.join("");
  }

  const files={};
  const home=`<section class="article-hero"><div class="container hero-grid"><div>${eyebrow("New Zealand gardening directory")}<h1>Find a gardener in New Zealand</h1><p>Find lawn mowing, garden maintenance and nursery suppliers near you. Explore what grows in your region and where to get local advice.</p><div class="hero-action-buttons"><div class="button-row">${a("/gardeners/","Find gardeners","button")}${a("/plants/","Explore plants","button secondary")}</div></div></div><img src="/assets/maintained-lawn.webp" width="1200" height="800" style="width:100%;height:auto;align-self:center;border-radius:1rem" alt="Illustrative garden with a freshly mown lawn, trimmed hedges and curved flower beds" fetchpriority="high"></div></section>
<section class="section"><div class="container"><h2>Explore your region</h2><nav class="location-grid" aria-label="Regional gardening guides">${regionLinks(a)}</nav></div></section>
<section class="section soft-bg hero-photographic"><div class="container hero-grid"><div><h2>Christchurch and Canterbury gardening</h2><p>Dallas Timpson offers lawn mowing, hedge trimming, garden maintenance and tidy-ups in Christchurch. Explore local soil and planting advice for your suburb, or contact Dallas about a job.</p><div class="button-row">${a("/areas/christchurch/","Gardening in Christchurch","button")}${a("/services/","Christchurch garden services","button secondary")}</div><p>${a("/areas/","Christchurch suburb and Canterbury district guides")} · ${a("/regions/canterbury/","Canterbury planting and council guide")}</p></div><div class="hero-side"><figure class="hero-art hero-photo-art hero-dallas-portrait"><img src="/assets/dallas-timpson-portrait.webp" width="1122" height="1402" alt="Dallas Timpson, Christchurch gardener, wearing his Kiwi Gardeners uniform" fetchpriority="high"></figure><section class="hero-action-contact" aria-label="Contact Dallas Timpson"><div class="hero-contact-heading"><span class="hero-contact-icon" aria-hidden="true">☎</span><div><strong>Speak with Dallas Timpson</strong><p>Ready to discuss your next gardening job.</p></div></div><div class="hero-contact-methods"><div class="hero-contact-method"><span>Call Dallas</span><a href="${TEL_URL}">${PHONE}</a></div><div class="hero-contact-method"><span>Email Dallas</span><a href="${ENQUIRY_URL}">dallas@kiwigardeners.com</a></div></div><p class="hero-contact-note">Private homeowners and property managers welcome.</p></section></div></div></section>`;
  files["index.html"]=layout({path:"/",title:"Find Gardeners in New Zealand | Christchurch & Canterbury | Kiwi Gardeners",description:"Find gardeners and gardening supplies across New Zealand. Explore regional planting guides, council services and local Christchurch and Canterbury garden care.",content:home});
  const baseTrail=[{name:"Home",path:"/"}];
  const serviceHubTrail=[...baseTrail,{name:"Services",path:"/services/"}];
  const serviceHub=`${articleHero("What needs doing?","Gardening services in Christchurch","Dallas Timpson is available for one-off and recurring gardening work. Explore the main gardening jobs, what they involve and the details to agree before requesting a quote. Dallas Timpson is available for lawn mowing, garden maintenance and tidy-ups for homeowners and property managers. Call for a quote.",serviceHubTrail)}<section class="section"><div class="container">${cards(services,"services")}<div class="empty-state" style="margin-top:30px"><strong>Available now for private gardens and property managers.</strong><p>Call Dallas Timpson on <a href="${TEL_URL}">${PHONE}</a> to discuss your job and request a quote. Or email dallas@kiwigardeners.com.</p></div></div></section>`;
  files["services/index.html"]=layout({path:"/services/",title:"Garden Maintenance, Lawn Mowing & Tidy-Ups | Christchurch",description:"Browse practical Christchurch guides to garden maintenance, lawn mowing, hedge trimming, weeding, tidy-ups and green waste removal.",content:serviceHub,trail:serviceHubTrail});
  for(const s of services){
    const path=`/services/${s.slug}/`,trail=[...serviceHubTrail,{name:s.name,path}];
    let content=articleHero("Christchurch service guide",`${s.name} in Christchurch`,s.intro,trail)+`<div class="container text-layout"><article class="prose"><figure class="article-photo"><img src="${servicePhotos[s.slug] || GARDEN_PHOTO}" alt="Illustrative stock photography related to ${esc(s.name.toLowerCase())}" loading="lazy" width="1200" height="700"></figure><div class="callout"><strong>Planning a ${esc(s.name.toLowerCase())} job?</strong><p>Use this guide to define the work. Call Dallas Timpson on ${PHONE} to discuss your project and request a quote.</p></div>${articleBody(s.chapters,s.faqs)}${s.slug==="hedge-trimming"?`<p>Choosing a new boundary plant? <a href="/plants/?use=Hedging%20%26%20screening">Browse the hedging plant directory</a> and compare the mature plant before committing to a maintenance schedule.</p>`:""}${s.slug==="garden-maintenance"?`<p>Planning a new bed or refreshing tired planting? <a href="/plants/">Search Christchurch plants by colour, type and garden use</a> before arranging routine maintenance.</p>`:""}${s.slug==="green-waste-removal"?`<p>Official local reference: <a class="inline-link" href="https://www.ccc.govt.nz/services/rubbish-and-recycling/greenbin" rel="noopener noreferrer">Christchurch City Council's green bin guidance</a>.</p>`:""}<h2>Gardening in your suburb</h2><p>Dallas Timpson welcomes garden maintenance, lawn mowing and tidy-up enquiries in eastern Christchurch, Cashmere and Beckenham. <a href="${TEL_URL}">Call ${PHONE} for a quote</a>, or explore the local guides below.</p><p>Start with ${a("/areas/linwood/","Linwood")}, ${a("/areas/woolston/","Woolston")} or ${a("/areas/new-brighton/","New Brighton")} for local planning notes. A good quote still depends on the actual property.</p><div class="callout"><strong>Tell us about your garden</strong><p><a href="${TEL_URL}">Call Dallas on ${PHONE} for a quote ↗</a>, or <a href="${ENQUIRY_URL}">email dallas@kiwigardeners.com</a> with details and photos.</p></div></article>${side("Other garden guides",services.filter(x=>x.slug!==s.slug).map(x=>({name:x.name,href:`/services/${x.slug}/`})))}</div>`;
    files[`services/${s.slug}/index.html`]=layout({path,title:`${s.name} Christchurch | Kiwi Gardeners Guide`,description:`${s.name} in Christchurch. ${s.summary} Call Dallas Timpson for a quote.`,content,trail});
  }
  const areaHubTrail=[...baseTrail,{name:"Local areas",path:"/areas/"}];
  const areasHub=articleHero("Local gardens and landscapes","Gardening across Christchurch suburbs","Explore real Christchurch garden histories, planting environments and practical advice for individual properties. Call Dallas Timpson to confirm service availability for your address.",areaHubTrail)+`<section class="section"><div class="container">${learningPath("hub","")}${featuredGallery()}<div class="hub-topic-links"><a href="/plants/">Find plants for Christchurch gardens ↗</a><a href="/services/">Gardening services and quotes ↗</a></div><div class="hub-heading"><h2>Browse Christchurch gardening areas</h2><p>Different suburbs have different stories, but your own garden still needs an individual assessment.</p></div>${groupedAreas()}<div class="empty-state" style="margin-top:30px"><strong>Looking for another nearby suburb?</strong><p>Sydenham, Somerfield, Richmond, Waltham, Opawa, Aranui, Wainoni and surrounding neighbourhoods are also in our Christchurch editorial focus. We will add detailed pages where we can provide distinct, useful local advice.</p></div></div></section>`;
  files["areas/index.html"]=layout({path:"/areas/",title:"Christchurch Suburb Gardening Guides | Gardens, Soils & Plants",description:"Explore Christchurch suburb gardening guides: local soil, native plants, coastal gardens, heritage landscapes and practical tips. Call Dallas Timpson for garden work.",content:areasHub,trail:areaHubTrail});
  for(const ar of areas){
    const path=`/areas/${ar.slug}/`,trail=[...areaHubTrail,{name:ar.name,path}];
    const isRegional=["banks-peninsula","selwyn","waimakariri"].includes(ar.slug);
    const placeName=ar.slug==="christchurch"?"Christchurch":isRegional?`${ar.name}, Canterbury`:`${ar.name}, Christchurch`;
    const areaLabel=isRegional?"Canterbury garden care":ar.slug==="christchurch"?"Christchurch garden care":ar.slug==="cashmere"||ar.slug==="huntsbury"?"Port Hills gardening":ar.slug==="new-brighton"||ar.slug==="southshore"?"Coastal Christchurch gardening":"Christchurch suburb gardens";
    const content=articleHero(areaLabel,`Gardening in ${placeName}`,ar.lead,trail)+`<div class="container text-layout"><article class="prose">${learningPath("area",ar.slug)}${localHighlights(ar.slug)}<section id="garden-care"><h2>Planning a garden tidy-up in ${esc(ar.name)}</h2><p>${esc(ar.focus)}</p><ul>${ar.points.map(p=>`<li>${esc(p)}</li>`).join("")}</ul></section><section><h2>Common jobs to consider</h2><p>Garden maintenance, lawn mowing, hedge trimming and one-off garden clean-ups all benefit from a detailed brief. What is appropriate depends on the size, plants, access and condition of the property.</p><div class="subnav">${services.slice(0,5).map(s=>a(`/services/${s.slug}/`,s.name,"tag")).join("")}</div></section><section><h2>Before comparing gardening quotes</h2><p>Share a few photos and explain which areas need work, whether the garden waste needs removing and how quickly you need the job completed. Confirm the provider covers ${esc(ar.name)} and can meet the scope before you book.</p></section><section class="faq"><h2>Local questions</h2><details open><summary>${esc(ar.faq)}</summary><p>${esc(ar.answer)}</p></details><details><summary>Are gardeners available through this website in ${esc(ar.name)}?</summary><p>Call Dallas on ${PHONE} to check availability and request a quote for your garden.</p></details></section>${readNext(ar.slug,"area")}<div class="callout conversion-cta"><strong>Dallas Timpson Garden Services in ${esc(ar.name)}</strong><p>Need your garden done? Ask Dallas about garden maintenance, lawn mowing, pruning, hedge trimming, weeding, green waste removal and section clean-ups. Confirm availability and an exact quote for your address.</p><p><a class="button" href="${TEL_URL}">Call Dallas · ${PHONE}</a> <a href="${ENQUIRY_URL}">Email for a garden quote ↗</a></p></div></article>${editorialSidebar(ar.slug,"area")}</div>`;
    files[`areas/${ar.slug}/index.html`]=layout({path,title:`${ar.slug==="christchurch"?"Gardening in Christchurch":isRegional?`Gardening in ${ar.name}, Canterbury`:`${ar.name} Gardening, Christchurch`} | Kiwi Gardeners`,description:`Gardening advice for ${placeName}: local conditions, plants, garden care and maintenance. Ask Dallas Timpson about lawn mowing, tidy-ups and a quote.`,content,trail});
  }
  const guidesHubTrail=[...baseTrail,{name:"Garden guides",path:"/guides/"}];
  const guidesHub=articleHero("Gardening knowledge","Christchurch gardening guides","Learn about the city\u0027s soils, coastal planting, Port Hills, native species and garden history alongside seasonal advice and practical job planning.",guidesHubTrail)+`<section class="section"><div class="container">${learningPath("hub","")}<div class="hub-topic-links"><a href="/areas/">Explore suburb garden guides ↗</a><a href="/plants/">Browse plants and flowers ↗</a><a href="/services/">Find gardening services ↗</a><a href="tel:+64223150813">Call Dallas for a quote ↗</a></div>${featuredGallery()}<div class="hub-heading"><h2>Local growing conditions and practical garden care</h2></div>${groupedGuides()}<div class="empty-state" style="margin-top:30px"><strong>Need a garden tidy-up or regular gardener?</strong><p>Call Dallas Timpson on <a href="${TEL_URL}">${PHONE}</a> or <a href="${ENQUIRY_URL}">email a garden enquiry</a>. Explain your suburb, access and the work you need.</p></div></div></section>`;
  files["guides/index.html"]=layout({path:"/guides/",title:"Christchurch Gardening Guides & Seasonal Tips | Kiwi Gardeners",description:"Christchurch gardening guides for local soils, coastal gardens, native plants, Port Hills, historic gardens and seasonal maintenance. Call Dallas for a quote.",content:guidesHub,trail:guidesHubTrail});
  for(const g of guides){
    const path=`/guides/${g.slug}/`,trail=[...guidesHubTrail,{name:g.name,path}];
    const content=articleHero("Local gardening advice",g.name,g.lead,trail)+`<div class="container text-layout"><article class="prose">${learningPath("guide",g.slug)}${guidePhoto(g.slug)}${articleToc(g.chapters)}${articleBody(g.chapters)}${topicGallery(g.slug)}${sourceLinks(g.refs)}${readNext(g.slug,"guide")}<div class="callout conversion-cta"><strong>Dallas Timpson Garden Services: ready to get your garden done?</strong><p>For garden maintenance, lawn mowing, weeding, hedge trimming, green waste removal and one-off Christchurch garden tidy-ups, call Dallas on ${PHONE} to discuss the job and request a quote.</p><p><a class="button" href="${TEL_URL}">Call Dallas · ${PHONE}</a> <a href="${ENQUIRY_URL}">Email a gardening enquiry ↗</a></p><p>Browse ${a("/areas/","Christchurch suburb advice")} and ${a("/services/","all gardening services")} to help plan the work.</p></div></article>${editorialSidebar(g.slug,"guide")}</div>`;
    files[`guides/${g.slug}/index.html`]=layout({path,title:`${g.name} | Christchurch Garden Advice`,description:g.lead,content,trail,type:"Article"});
  }
  // Generate the independently authored plant directory and individual species profiles.
  addRegionalPages({a,esc,articleHero,layout,files,baseTrail});
  addPlantPages({esc,a,articleHero,layout,files,baseTrail,TEL_URL,PHONE,ENQUIRY_URL});
  addGardenerDirectoryPages({esc,a,articleHero,layout,files,baseTrail,TEL_URL,PHONE,ENQUIRY_URL,independentProviders,contactableIds:new Set(CONTACTABLE_IDS)},gardenersSnapshot);
  files["assets/garden-directory-filter-data.json"]=JSON.stringify(gardenerFilterData);
  addReviewedSupplierPages({esc,articleHero,layout,files,baseTrail},supplierSnapshot);
  addFirstPartyServiceReferencePages({esc,articleHero,layout,files,baseTrail},serviceEditorialSnapshot);
  files["assets/gardener-directory-status.json"]=JSON.stringify({schemaVersion:1,source:"grideater.com",
    releaseId:gardenersSnapshot.releaseId,approvedForKiwi:gardenersSnapshot.approvedForKiwi,
    publishedListings:gardenersSnapshot.records.length,
    independentListings:independentProviders.length,
    totalListings:gardenersSnapshot.records.length+independentProviders.length,
    sourceSha256:CONTACT_SOURCE_SHA,contactSnapshotSha256:CONTACT_SNAPSHOT_SHA,
    contactableBusinessIds:CONTACTABLE_IDS,
    publishedBusinessIds:gardenersSnapshot.records.map(r=>r.id)},null,2)+"\n";
  const contactPath="/contact/",contactTrail=[{name:"Home",path:"/"},{name:"Contact",path:contactPath}];
  const contactContent=articleHero("Get in touch","Tell us about your Christchurch garden","Need lawn care, hedge trimming or a garden tidy-up in eastern Christchurch, Cashmere or Beckenham? Call Dallas Timpson for a quote.",contactTrail)+`<div class="container text-layout"><article class="prose"><section class="contact-form-wrap" id="enquiry-form" hidden>
<h2>Send your gardening enquiry</h2>
<p>Tell us about the job. Your details go directly to Kiwi Gardeners' contact inbox.</p>
<form class="contact-form" action="/api/contact" method="post">
<div class="form-grid">
<label>Your name <input type="text" name="name" autocomplete="name" maxlength="100" required></label>
<label>Email address <input type="email" name="email" autocomplete="email" maxlength="254" required></label>
<label>Christchurch suburb <input type="text" name="suburb" autocomplete="address-level2" maxlength="90" required></label>
<label>Type of garden work <select name="service" required><option value="">Choose a service</option><option>Garden maintenance</option><option>Lawn mowing</option><option>Hedge trimming</option><option>Garden tidy-ups</option><option>Weeding &amp; garden beds</option><option>Green waste removal</option><option>Other gardening enquiry</option></select></label>
</div>
<label>What needs doing? <textarea name="message" minlength="15" maxlength="3000" rows="6" required placeholder="Describe the garden, approximate size, preferred timing and access."></textarea></label>
<div class="spam-trap" aria-hidden="true"><label>Leave this blank <input name="company" tabindex="-1" autocomplete="off"></label></div>
<label class="consent"><input type="checkbox" name="consent" value="yes" required> I agree to the <a href="/privacy/">privacy notice</a> and understand this is an enquiry, not a confirmed booking.</label>
<div class="cf-turnstile"></div>
<button type="submit" class="button">Send garden enquiry ↗</button>
<p id="form-feedback" class="form-feedback" role="status" aria-live="polite" tabindex="-1"></p>
</form></section>
<div id="email-fallback" class="email-fallback"><p><strong>Email enquiries are available now.</strong> While the secure online form is being activated, you can email Dallas directly.</p><a class="button" href="mailto:dallas@kiwigardeners.com?subject=Kiwi%20Gardeners%20Christchurch%20enquiry">Email dallas@kiwigardeners.com ↗</a></div><div class="contact-highlight"><div>${eyebrow("Call Dallas Timpson")}<h2>Prefer to talk to Dallas?</h2>${CALL_BUTTON}<p>Call or email Dallas to discuss your garden and arrange a quote.</p><p><a class="contact-email" href="mailto:dallas@kiwigardeners.com">dallas@kiwigardeners.com</a></p></div></div><h2>Three things that help us understand the work</h2><ol><li><strong>Your suburb:</strong> ${SERVICE_AREAS} or another nearby area (check availability by phone).</li><li><strong>What needs attention:</strong> mowing, hedge work, weeds, planting, removal of lawn clippings and branches, or a larger tidy-up.</li><li><strong>Photos and timing:</strong> include a few pictures and when you would ideally like to get started.</li></ol><div class="callout"><strong>About the gardener</strong><p>Dallas Timpson is an independent sole trader. Call him directly for availability and a quote; the website owner receives email enquiries.</p></div><h2>Useful starting points</h2><p>${a("/services/","Explore gardening services")}, ${a("/areas/linwood/","read about Linwood gardens")} or ${a("/guides/how-to-choose-a-gardener/","learn what to ask a gardener")}.</p></article>${side("Get ready for a conversation",[{name:"Garden maintenance",href:"/services/garden-maintenance/"},{name:"Lawn mowing",href:"/services/lawn-mowing/"},{name:"Hedge trimming",href:"/services/hedge-trimming/"}])}</div>`;
  files["contact/index.html"]=layout({path:contactPath,title:"Contact Dallas Timpson | Christchurch Gardening Quotes",description:"Contact Dallas Timpson for Christchurch garden maintenance, lawn mowing, weeding and tidy-up quotes. Call 022 315 0813 or send a gardening enquiry.",content:contactContent,trail:contactTrail});
  const privacyPath="/privacy/",privacyTrail=[{name:"Home",path:"/"},{name:"Privacy",path:privacyPath}];
  const privacyContent=articleHero("Information","Privacy & enquiries","How we handle information when you contact KiwiGardeners.com by email.",privacyTrail)+`<div class="container text-layout"><article class="prose"><h2>What we receive</h2><p>When you email dallas@kiwigardeners.com, we receive your email address and any garden details, photographs or contact information you choose to share. When enabled, the secure website enquiry form collects your name, email, suburb, type of gardening work and message. There are no customer accounts or card payments.</p><h2>Why we use it</h2><p>We use enquiries to respond to your request and understand possible Christchurch gardening services. We do not publish your photos or contact details as examples without permission.</p><h2>Sharing with a service partner</h2><p>Dallas Timpson is the independent gardener promoted on this site. We will seek your approval before passing personally identifying email enquiry information to him.</p><h2>Analytics and external links</h2><p>This site uses Google Analytics 4 to understand page visits and navigation. Google Analytics may use cookies and collect information about your browser, device and pages visited. We do not send the contents of customer enquiries to Google Analytics. You can restrict cookies in your browser settings. We do not display third-party advertising. When the form is enabled, Cloudflare Turnstile helps protect submissions and Cloudflare Email Service delivers enquiries. Photographs are served from a mixture of local site assets, Unsplash and Wikimedia Commons. Wikimedia photographs have individual credit and licence links. These image providers and other external websites have their own privacy policies. External links open separate websites.</p><h2>Contact and corrections</h2><p>To ask about an email enquiry, request correction or request deletion where applicable, write to <a href="mailto:dallas@kiwigardeners.com">dallas@kiwigardeners.com</a>.</p></article>${side("More information",[{name:"Contact",href:"/contact/"},{name:"About",href:"/about/"},{name:"Garden services",href:"/services/"}])}</div>`;
  files["privacy/index.html"]=layout({path:privacyPath,title:"Privacy & Enquiry Information | Kiwi Gardeners",description:"How Kiwi Gardeners handles email and contact enquiries, website analytics, and photographs used in Christchurch gardening guides.",content:privacyContent,trail:privacyTrail});
  const aboutPath="/about/",aboutTrail=[...baseTrail,{name:"About",path:aboutPath}];
  const about=articleHero("The project","About KiwiGardeners.com","A New Zealand gardening directory with regional planting guides and independent Christchurch gardener Dallas Timpson.",aboutTrail)+`<div class="container text-layout"><article class="prose"><figure class="dallas-portrait" style="margin:0 0 2rem"><img src="/assets/dallas-timpson-portrait.webp" alt="Dallas Timpson, Christchurch gardener, wearing Kiwi Gardeners workwear" width="1122" height="1402" loading="eager" decoding="async" style="display:block;max-width:100%;width:min(100%,540px);height:auto;border-radius:20px;object-fit:cover"><figcaption style="font-size:.9rem;color:#59665e;margin-top:.6rem">Dallas Timpson, Christchurch gardener</figcaption></figure><h2>Garden information for Christchurch and Canterbury</h2><p>Explore <a href="/regions/">New Zealand’s regional gardening guides</a> or <a href="/gardeners/">find a gardener near you</a>. Our local Christchurch collection brings together gardening advice for Christchurch suburbs, the eastern coast, the Port Hills and nearby Canterbury districts. Dallas Timpson provides gardening services to private customers and already undertakes contract gardening work for property managers. The site also offers practical guidance on lawn care, maintenance, hedge trimming, garden clean-ups and green waste.</p><h2>What's available now?</h2><p>Gardening articles, seasonal advice and suburb guides are live. For gardening quotes, call Dallas Timpson directly on ${PHONE}. Email enquiries to dallas@kiwigardeners.com still reach the website owner.</p><h2>For property managers and homeowners</h2><p>Dallas operates as an independent sole trader, is available for new enquiries, and welcomes conversations about ongoing grounds maintenance for rental properties and private homes. Call <a href="${TEL_URL}">${PHONE}</a> to discuss the work.</p><h2>Website development and editorial credit</h2><p>KiwiGardeners.com was developed by <a href="https://davidaruck.com/">David Ruck</a>, a Christchurch-based website and digital systems developer. David maintains the website and its gardening information. For other examples of his web work, see <a href="https://grideater.com/our-work">GRID EATER’s selected live websites</a>. <strong>Dallas Timpson</strong> is the independent gardener to contact for quotes and gardening work.</p><h2>Independent project</h2><p>KiwiGardeners.com is independent of the Hamilton/Waikato business using a similar name and a different domain. There is no partnership or shared operation being claimed.</p></article>${side("Start exploring",[{name:"Garden services",href:"/services/"},{name:"Linwood gardening",href:"/areas/linwood/"},{name:"Garden guides",href:"/guides/"}])}</div>`;
  files["about/index.html"]=layout({path:aboutPath,title:"About Kiwi Gardeners & Dallas Timpson | Christchurch",description:"Learn about Kiwi Gardeners, local Christchurch gardening guides and independent gardener Dallas Timpson. Find advice and ways to request garden maintenance.",content:about,trail:aboutTrail});
  files["404.html"]=layout({path:"/404/",title:"Page not found | Kiwi Gardeners",description:"The requested gardening page could not be found. Browse local gardening guides and Christchurch area pages.",content:`<section class="section"><div class="container">${eyebrow("404 · Not found")}<h1>That page has gone to seed.</h1><p class="lead" style="margin:22px 0">Try our ${a("/services/","gardening services guide")} or ${a("/areas/","local Christchurch pages")} instead.</p>${a("/","Return home","button")}</div></section>`});
  // Give crawlers and customers a useful way to navigate between related services.
  // The links are contextual, not repeated suburb/keyword doorway combinations.
  const relatedServiceLinks=services.map(x=>`<li><a href="/services/${x.slug}/">${esc(x.name)}</a></li>`).join("");
  const relatedRegionLinks=["christchurch","banks-peninsula","selwyn","waimakariri"].map(slug=>areas.find(x=>x.slug===slug)).filter(Boolean).map(x=>`<li><a href="/areas/${x.slug}/">${esc(x.name)}</a></li>`).join("");
  for(const [file,html] of Object.entries(files)){
    if(!file.startsWith("services/") || !file.endsWith("/index.html"))continue;
    const slug=file.split("/")[1], current=services.find(x=>x.slug===slug);
    if(!current)continue;
    const related=services.filter(x=>x.slug!==slug).slice(0,6).map(x=>`<li><a href="/services/${x.slug}/">${esc(x.name)}</a></li>`).join("");
    files[file]=html.replace('</main>',`<section class="section" aria-label="Related gardening services and service regions"><div class="container"><h2>Other gardening services</h2><ul>${related}</ul><h2>Areas served</h2><ul>${relatedRegionLinks}</ul><p>Call Dallas on <a href="${TEL_URL}">${PHONE}</a> to discuss your property and confirm the work.</p></div></section></main>`);
  }
  for(const file of Object.keys(files)) if(file.endsWith(".html")) files[file]=linkifyContactText(files[file]);
  const pageUrls=Object.keys(files).filter(x=>(x==="index.html"||x.endsWith("/index.html"))&&!files[x].includes('<meta name="robots" content="noindex,follow">')).map(x=>x==="index.html"?"/":"/"+x.replace(/index.html$/,"")).sort((a,b)=>a==="/"?-1:b==="/"?1:a.localeCompare(b));
  files["sitemap.xml"]=`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pageUrls.map(p=>`  <url><loc>${domain}${p}</loc></url>`).join("\n")}\n</urlset>\n`;
  files["site.webmanifest"]=JSON.stringify({name:"Kiwi Gardeners",short_name:"Kiwi Gardeners",description:"New Zealand gardening directory",start_url:"/",display:"standalone",theme_color:"#18382c",background_color:"#f8f7f1",icons:[{src:"/assets/kiwi-favicon-v2.svg",sizes:"any",type:"image/svg+xml",purpose:"any"},{src:"/icon-192-v2.png",sizes:"192x192",type:"image/png",purpose:"any"},{src:"/icon-512-v2.png",sizes:"512x512",type:"image/png",purpose:"any"},{src:"/icon-maskable-512-v2.png",sizes:"512x512",type:"image/png",purpose:"maskable"}]},null,2);
  files["robots.txt"]=`User-agent: *\nAllow: /\nSitemap: ${domain}/sitemap.xml\n`;
  return files;
};
const files = generateSite();
await rm("dist",{force:true,recursive:true});
for (const [path,body] of Object.entries(files)) { await mkdir(dirname("dist/"+path),{recursive:true}); await writeFile("dist/"+path,body,"utf8"); }
for (const path of ["assets/styles.css","assets/favicon.svg","assets/kiwi-favicon-v2.svg","assets/dallas-timpson-portrait.webp","assets/maintained-lawn.webp","assets/kiwi-gardeners-logo.svg","assets/green-waste.svg","assets/cleared-section.svg","assets/contact.js","assets/analytics.js","assets/image-fallback.js","assets/plant-search.js","assets/gardener-search.js","assets/gardener-email-reveal.js","assets/gardener-public-phone.js","_headers"]) { await mkdir(dirname("dist/"+path),{recursive:true}); await copyFile(path,"dist/"+path); }
await copyFile("assets/styles.css","dist"+stylesheetUrl);
for (const path of ["green-waste-removal.jpg","rubbish-removal.jpg"]) await copyFile(path,"dist/"+path);
await writeIconSet("dist");
for(const [key,bytes] of Object.entries(councilImageAssets)){
  const file="dist/assets/council-news/"+key+".jpg";
  await mkdir(dirname(file),{recursive:true});
  await writeFile(file,bytes);
}
await downloadPlantPhotos({dist:"dist"});
console.log("Built "+Object.keys(files).filter(x=>x.endsWith(".html")).length+" static pages and SEO files into dist/");
