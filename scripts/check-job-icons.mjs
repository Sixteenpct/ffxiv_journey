#!/usr/bin/env node
/**
 * Ensure all 21 job names use distinct, correctly identified NIN/PLD/etc
 * self-hosted transparent SVGs. No external modules.
 * Run: node scripts/check-job-icons.mjs
 */
import { readFile, access } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const jobs = [
  { role:"tank", name:"騎士", code:"PLD", iconId:"062401", slug:"paladin", color:"#2686b5" },
  { role:"tank", name:"戰士", code:"WAR", iconId:"062403", slug:"warrior", color:"#2686b5" },
  { role:"tank", name:"暗黑騎士", code:"DRK", iconId:"062412", slug:"dark-knight", color:"#2686b5" },
  { role:"tank", name:"絕槍戰士", code:"GNB", iconId:"062417", slug:"gunbreaker", color:"#2686b5" },
  { role:"melee", name:"武僧", code:"MNK", iconId:"062402", slug:"monk", color:"#b8554b" },
  { role:"melee", name:"龍騎士", code:"DRG", iconId:"062404", slug:"dragoon", color:"#b8554b" },
  { role:"melee", name:"忍者", code:"NIN", iconId:"062410", slug:"ninja", color:"#b8554b" },
  { role:"melee", name:"武士", code:"SAM", iconId:"062414", slug:"samurai", color:"#b8554b" },
  { role:"melee", name:"奪魂者", code:"RPR", iconId:"062419", slug:"reaper", color:"#b8554b" },
  { role:"melee", name:"毒蛇劍士", code:"VPR", iconId:"062421", slug:"viper", color:"#b8554b" },
  { role:"healer", name:"白魔道士", code:"WHM", iconId:"062406", slug:"white-mage", color:"#258c71" },
  { role:"healer", name:"學者", code:"SCH", iconId:"062409", slug:"scholar", color:"#258c71" },
  { role:"healer", name:"占星術師", code:"AST", iconId:"062413", slug:"astrologian", color:"#258c71" },
  { role:"healer", name:"賢者", code:"SGE", iconId:"062420", slug:"sage", color:"#258c71" },
  { role:"ranged", name:"吟遊詩人", code:"BRD", iconId:"062405", slug:"bard", color:"#ac7c2e" },
  { role:"ranged", name:"機工士", code:"MCH", iconId:"062411", slug:"machinist", color:"#ac7c2e" },
  { role:"ranged", name:"舞者", code:"DNC", iconId:"062418", slug:"dancer", color:"#ac7c2e" },
  { role:"caster", name:"黑魔道士", code:"BLM", iconId:"062407", slug:"black-mage", color:"#c77c56" },
  { role:"caster", name:"召喚士", code:"SMN", iconId:"062408", slug:"summoner", color:"#c77c56" },
  { role:"caster", name:"赤魔道士", code:"RDM", iconId:"062415", slug:"red-mage", color:"#c77c56" },
  { role:"caster", name:"繪靈法師", code:"PCT", iconId:"062422", slug:"pictomancer", color:"#c77c56" }
];
const html = await readFile(path.join(root,"pve/courses/index.html"),"utf8");
const lectureHTML = await readFile(path.join(root,"pve/courses/lectures/index.html"),"utf8");
const problems = [];
const groups = [...html.matchAll(/<section class="group role-([\w-]+)"[^>]*>([\s\S]*?)<\/section>/g)];
const expects = ["tank","melee","healer","ranged","caster"];
if (groups.length !== 5 || groups.map(m => m[1]).join(",") !== expects.join(",")) problems.push("Wrong group count/order");
const entries = [];
for (const group of groups) {
  const rows = [...group[2].matchAll(/<a class="job open" href="([^"]+)" target="_blank" rel="noopener noreferrer" aria-label="([^"]+)"><span class="job-name"><img class="job-icon" src="([^"]+)" alt="" aria-hidden="true" width="27" height="27" decoding="async"><span class="job-label">([^<]+)<\/span><\/span><\/a>/g)];
  for (const row of rows) entries.push({role:group[1],href:row[1],aria:row[2],src:row[3],name:row[4]});
}
if (entries.length !== 21) problems.push("Expected 21 job entries, found "+entries.length);
/* The native grouped select must match the academy's exact role headings and roster. */
const roleSelect = lectureHTML.match(/<select id="job-course-filter" aria-label="篩選職業">([\s\S]*?)<\/select>/)?.[1] ?? "";
const expectedRoleSelect = '<option value="">全部</option>' +
  groups.map(g => {
    const name = g[2].match(/<h2>([^<]+)<\/h2>/)?.[1] ?? "";
    const members = entries.filter(entry => entry.role === g[1]).map(entry => entry.name);
    return '<optgroup label="'+name+'">' +
      members.map(job => '<option value="'+job+'">'+job+'</option>').join('') +
      '</optgroup>';
  }).join('');
if (roleSelect !== expectedRoleSelect)
  problems.push("Lecture-index optgroups must match the academy's 5 roles / 21 jobs");
if (!/class="[^"]*\blibrary-cross-portal\b[^"]*"/.test(lectureHTML) ||
    !lectureHTML.includes('href="../../content/"'))
  problems.push("Lecture-index PvE content portal is missing");

if (!html.includes("<h1>職業養成學院‧入口</h1>") || !html.includes(">JOB ACADEMY · ENTRANCE</p>")) problems.push("Academy H1 is missing");
if (html.includes('class="job-picker"')) problems.push("Academy job choices must not be collapsed");
if (!html.includes('id="job-learning"') || !html.includes('href="lectures/?job=') ||
    html.includes('href="lectures/"') || html.includes('id="lecture-index"') ||
    !lectureHTML.includes('id="lecture-index"'))
  problems.push("Keep the separate filtered lecture catalogue reachable by all job tiles, without an independent index shortcut");
if (!lectureHTML.includes('id="job-course-filter"') || !lectureHTML.includes('id="job-course-rows"') ||
    !lectureHTML.includes('href="../r005/"') || !lectureHTML.includes('href="../r022/"'))
  problems.push("Separate lecture index lost its existing filter or course links");
if (!/class="[^"]*\blibrary-cross-portal\b[^"]*"/.test(html) || !html.includes('class="job-grid"') ||
    html.indexOf('class="job-grid"') < html.indexOf('id="job-learning"'))
  problems.push("Academy must show the real career-selection grid beneath its compact navigation");
const academyCSS = await readFile(path.join(root,"pve/courses/courses.css"),"utf8");
const readerCSS = await readFile(path.join(root,"pve/reader.css"),"utf8");
const portalCSS = await readFile(path.join(root,"assets/library-portals.css"),"utf8");
const contentHTML = await readFile(path.join(root,"pve/content/index.html"),"utf8");
// The lecture catalogue is a child of the Job Academy, not another academy.
for (const label of ["<h1>職業養成學院</h1>","<p class=\"eyebrow\">JOB ACADEMY</p>","從操作基礎到實戰應用，逐步建立對職業的理解。","id=\"lecture-index-heading\">職業養成講義</h2>",">返回學院入口<svg class=\"portal-crystal portal-crystal-m\""]) {
  if (!lectureHTML.includes(label)) problems.push("Job lecture catalogue identity: "+label);
}
if (!contentHTML.includes('id="content-library-heading">副本攻略講義</h2>')) problems.push("Keep parallel lecture table names");
if (lectureHTML.includes("講義總索引") || html.includes("講義總索引")) problems.push("Legacy lecture-index label remains on academy pages");
// t3: native tables retain exactly one real title link per course row.
for (const [name, page, columns] of [["lectures",lectureHTML,5],["content",contentHTML,4]]) {
  const table = page.match(/<table class="course-table">([\s\S]*?)<\/table>/)?.[1] ?? "";
  const header = table.match(/<thead>([\s\S]*?)<\/thead>/)?.[1] ?? "";
  const colgroup = table.match(/<colgroup>([\s\S]*?)<\/colgroup>/)?.[1] ?? "";
  const rows = [...table.matchAll(/<tr\b[^>]*data-(?:job|version)="[^"]+"[^>]*>([\s\S]*?)<\/tr>/g)];
  if ((header.match(/<th\b/g)||[]).length !== columns ||
      (colgroup.match(/<col\b/g)||[]).length !== columns ||
      !table.includes('colspan="'+columns+'" class="table-empty"') ||
      /<th[^>]*>講義<\/th>|>閱讀 ↗<\/a>/.test(table) || !rows.length)
    problems.push(name+": old reading column or incorrect table geometry");
  for (const [, row] of rows) {
    const links = [...row.matchAll(/<a class="course-row-link" href="([^"]+)" target="_blank" rel="noopener noreferrer" aria-label="[^"]+">([^<]+)<\/a>/g)];
    const id = row.match(/<(?:th|td)\b[^>]*>([A-Z]\d+)<\/(?:th|td)>/)?.[1];
    const expected = id && (name === "lectures" ? "../" : "") + id.toLowerCase() + "/";
    if ((row.match(/<(?:td|th)\b/g)||[]).length !== columns ||
        (row.match(/<a\b/g)||[]).length !== 1 || links.length !== 1 ||
        links[0][1] !== expected || !links[0][2].trim())
      problems.push(name+": invalid title link or row layout for "+id);
    else {
      const folder = name === "lectures" ? "pve/courses/lectures" : "pve/content";
      try { await access(path.join(root,folder,links[0][1],"index.html")); }
      catch { problems.push(name+": missing course destination "+links[0][1]); }
    }
  }
}
for (const [name, page] of [["academy",html],["content",contentHTML],["lectures",lectureHTML]]) {
  if (/data-learning-destination="journal"|href="[^"]*\/journal\/"/.test(page)) problems.push(name+": paused journal portal must remain absent");
  if (page.includes(">講義總索引 ↗</a>") || page.includes(">職業養成講義 ↗</a>")) problems.push(name+": independent lecture-index shortcut must remain removed");
}
// c1: crystal icons replace only cross-page portal arrows.
for (const [name,page,count] of [["academy",html,1],["content",contentHTML,1],["lectures",lectureHTML,2]]) {
  if ((page.match(/class="portal-crystal portal-crystal-m"/g)||[]).length !== count || !page.includes("portal-crystal.css?v=20261203-c1")) problems.push(name+": missing shared M crystal portals");
}
const homepage = await readFile(path.join(root,"index.html"),"utf8");
if ((homepage.match(/class="portal-crystal portal-crystal-l"/g)||[]).length !== 6 || !homepage.includes("portal-crystal.css?v=20261203-c1")) problems.push("Homepage must use six L crystals");
for (const file of ["pve/content/d029/index.html", "pve/courses/r001/index.html","pve/courses/r003/index.html","pve/courses/r005/index.html","pve/courses/r007/index.html","pve/courses/r014/index.html","pve/courses/r022/index.html"]) {
  const page = await readFile(path.join(root,file),"utf8");
  if (!page.includes("portal-crystal.css?v=20261203-c1") || !page.includes('class="portal-crystal portal-crystal-s"')) problems.push(file+": missing S crystal portals");
  for (const a of page.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>[\s\S]*?<\/a>/g)) {
    if (a[1].startsWith("#") && a[0].includes("portal-crystal")) problems.push(file+": same-page link must not use crystal");
    if (!a[1].startsWith("#") && a[0].includes("↗")) problems.push(file+": old cross-page arrow remains");
  }
}
const p7 = portalCSS.split("/* p7 |")[1]?.split("/* p8 |")[0] ?? "";
if (!html.includes('href="../content/"') || !contentHTML.includes('href="../courses/"') ||
    !html.includes('<span>想學副本？</span><strong>副本攻略學院<svg class="portal-crystal portal-crystal-m"') ||
    !contentHTML.includes('<span>想練職業？</span><strong>職業養成學院‧入口<svg class="portal-crystal portal-crystal-m"') ||
    !lectureHTML.includes('<span>想學副本？</span><strong>副本攻略學院<svg class="portal-crystal portal-crystal-m"') ||
    !p7.includes("background:linear-gradient(110deg,#b7def3") ||
    !p7.includes('a[href$="/journal/"]') ||
    !p7.includes("body.page-academy .job{min-height:35px") ||
    !p7.includes("body.page-academy .jobs{padding:7px 8px;column-gap:18px;row-gap:12px}") ||
    !p7.includes("body.page-academy .job{min-height:33px") ||
    !p7.includes("body.page-academy .jobs{padding:6px 7px;column-gap:16px;row-gap:11px}") ||
    p7.includes(".banner"))
  problems.push("Approved p7 B2/T3 capsule + marshmallow-purple journal or spacious compact academy layout missing; fixed hero must not be changed");

/* p8: preserve the approved palette CSS, including dormant journal styling for restoration. */
const p8 = portalCSS.split("/* p8 |")[1]?.split("/* p9 |")[0] ?? "";
const p8Rules = p8.replace(/\/\*[\s\S]*?\*\//g, "");
const expectedFlatColors = ["#D5EFFB","#93C7DE","#245E7B","#F1E5FB","#CDB4E7","#74558F"];
if (!expectedFlatColors.every(color => p8Rules.includes(color)) ||
    !p8Rules.includes(".page-course-library.page-journal .library-shortcuts a{") ||
    !p8Rules.includes('a[href$="/journal/"]') ||
    !p8Rules.includes("box-shadow:none") ||
    /(?:linear|radial|conic)-gradient|\.banner\b|body\.page-academy \.job\b/.test(p8Rules) ||
    [html,contentHTML,lectureHTML].some(page => !page.includes("library-portals.css?v=20261203-p11")))
  problems.push("Approved flat A sky-blue/marshmallow-purple palette, including journal-page return buttons, is missing or unexpectedly changes layout");

/* p9: all active navigation buttons must take color from their destination,
   never the page hosting them; old p8 visual rule is historical only. */
const p9 = portalCSS.split("/* p9 |")[1] ?? "";
const desiredColors = {
  career:["#D8F0F1","#95C9CE","#276D70","#C8E7E9","#7BB8BE"],
  pve:["#E8EFD8","#B5C79B","#396E4B","#DCE7C6","#A0B67F"],
  journal:["#F1E5FB","#CDB4E7","#74558F","#EADAF8","#B896D4"]
};
for(const [destination,colors] of Object.entries(desiredColors)){
  const selector = '.page-course-library [data-learning-destination="'+destination+'"]{';
  const block = p9.split(selector)[1]?.split("}")[0] ?? "";
  const keys = ["bg","border","text","hover-bg","hover-border"];
  if(!block || colors.some((color,i) => !block.includes("--portal-"+keys[i]+":"+color+";"))){
    problems.push("Incorrect/missing destination color tokens: "+destination);
  }
}
const mapping = [
  ["academy",html,[["pve","../content/"]]],
  ["content",contentHTML,[["career","../courses/"]]],
  ["lectures",lectureHTML,[["pve","../../content/"],["career","../"]]]
];
for(const [pageName,page,expected] of mapping){
  const actual = [...page.matchAll(/<a\b[^>]*data-learning-destination="([^"]+)"[^>]*href="([^"]+)"[^>]*>/g)].map(m=>[m[1],m[2]]);
  if(JSON.stringify(actual)!==JSON.stringify(expected))
    problems.push(pageName+": portal destination identity or URL mismatch");
}
const p9Rules = p9.replace(/\/\*[\s\S]*?\*\//g,"");
if(/(?:linear|radial|conic)-gradient|\.banner\b|body\.page-academy \.job\b|height\s*:|padding\s*:|margin\s*:/.test(p9Rules) ||
   !p9Rules.includes("background:var(--portal-bg)") ||
   !p9Rules.includes("color:var(--portal-text)") ||
   !p9Rules.includes(".library-shortcuts a[data-learning-destination]")){
  problems.push("Destination palette layer must remain flat, specific and free of layout changes");
}


if (/\.academy-hall\s+\.(?:job|jobs|group|job-grid|group-stack)/.test(academyCSS) ||
    !readerCSS.includes(".page-atlas .jobs{column-gap:16px;row-gap:15px}") ||
    !readerCSS.includes(".page-atlas .job{min-height:48px;padding:8px 11px}"))
  problems.push("Approved job atlas button spacing or geometry was overridden/lost");
if ([...html.matchAll(/class="job-icon"/g)].length !== 21) problems.push("Wrong total icon count");
const used = new Set();
for (const j of jobs) {
  const exact = entries.filter(e => e.name === j.name);
  if (exact.length !== 1) { problems.push(j.code+": missing/duplicate job entry"); continue; }
  const entry = exact[0];
  const expectedSrc = "../../assets/job-"+j.slug+".svg";
  if (entry.role !== j.role || entry.src !== expectedSrc) problems.push(j.code+": role/icon route mismatch");
  if (used.has(entry.src)) problems.push(j.code+": duplicate icon source");
  used.add(entry.src);
  if (entry.href !== "lectures/?job="+encodeURIComponent(j.name) ||
      !entry.aria.includes("依此職業篩選"))
    problems.push(j.code+": direct lecture-index route missing or wrong");
  if (!lectureHTML.includes('<option value="'+j.name+'">'+j.name+'</option>'))
    problems.push(j.code+": lecture filter is missing this job");
  const asset = path.join(root,"assets","job-"+j.slug+".svg");
  try {
    await access(asset);
    const content = await readFile(asset,"utf8");
    if (!content.includes('viewBox="0 0 100 100"') || !content.includes(j.code+" "+j.iconId)) problems.push(j.code+": source code/id mismatch");
    if (!content.includes('fill="'+j.color+'"')) problems.push(j.code+": wrong role color");
    if ((content.match(/<path\s/g)||[]).length !== 1 || !content.includes('fill-rule="evenodd"')) problems.push(j.code+": not one solid emblem");
    if (/<(?:rect|image|foreignObject|text|canvas)\b/i.test(content)) problems.push(j.code+": icon has non-transparent backing or foreign object");
    if (!content.includes("FINAL FANTASY XIV © SQUARE ENIX")) problems.push(j.code+": copyright credit missing");
    // Source-specific geometry matters: Scholar uses 1000-unit path coords
    // and needs its original 0.1 scale when displayed in a 100-unit viewBox.
    // Check out-of-range opening coordinates for future imports as well.
    const pathTag = content.match(/<path\b[^>]*\/>/s)?.[0] ?? "";
    const opening = pathTag.match(/\bd="\s*[mM]\s*([-+]?\d+(?:\.\d+)?)[,\s]+([-+]?\d+(?:\.\d+)?)/);
    const tr = pathTag.match(/\btransform="([^"]+)"/)?.[1] ?? "";
    if (!opening) problems.push(j.code+": SVG initial path coordinates missing");
    else if ((Math.abs(Number(opening[1])) > 125 || Math.abs(Number(opening[2])) > 125) &&
              !/^scale\(0\.1\)$/.test(tr) && !/^matrix\(0\.099/.test(tr)) {
      problems.push(j.code+": path starts outside viewBox without source scale transform");
    }
    if (j.code === "SCH" && tr !== "scale(0.1)") {
      problems.push("SCH: required source scale(0.1) lost (invisible icon regression)");
    }
  } catch(e) { problems.push(j.code+": missing/unreadable SVG "+String(e)); }
}
if (used.size !== 21) problems.push("SVG filenames aren't all distinct");
if (/<small>\d+ 職<\/small>/.test(html)) problems.push("Role counts must remain hidden");
if (/<small>(?:籌備中|閱讀 →)<\/small>/.test(html)) problems.push("Job status labels must remain hidden");
if (!html.includes("<h2>➕ 治療</h2>")) problems.push("Healer must use medical-cross emoji");
if (html.includes('href="../jobs/ninja/"')) problems.push("Academy must not route through retired Ninja map");
const libraryJS = await readFile(path.join(root,"pve/courses/library.js"),"utf8");
if (!libraryJS.includes("new URLSearchParams(location.search)") ||
    !libraryJS.includes("history.replaceState"))
  problems.push("Job filter must honor query defaults and shareable URLs");
for (const retired of ["pve/jobs/index.html", "pve/jobs/ninja/index.html"]) {
  try { await access(path.join(root, retired)); problems.push("Retired route must remain removed: " + retired); }
  catch (e) { if (e.code !== "ENOENT") throw e; }
}
if (problems.length) {
  console.error("FAIL job atlas icons:");
  for (const problem of problems) console.error(" - "+problem);
  process.exitCode = 1;
} else {
  console.log("PASS: 21 visible-geometry job SVGs, correct unlock states, and clean atlas labels.");
}
