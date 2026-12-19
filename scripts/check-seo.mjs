import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const out=path.join(root,'_site');
const read=file=>readFile(path.join(out,file),'utf8');
async function walk(folder) {
  const entries=await readdir(folder,{withFileTypes:true});
  return (await Promise.all(entries.map(e=>e.isDirectory()?walk(path.join(folder,e.name)):[path.join(folder,e.name)]))).flat();
}
const pages=(await walk(out)).filter(p=>p.endsWith('.html'));
const titles=new Set(), canonicals=new Set();
const sitemap=await read('sitemap.xml');
for(const file of pages) {
  const html=await readFile(file,'utf8');
  const rel=path.relative(out,file);
  const title=html.match(/<title>([^<]+)<\/title>/)?.[1];
  assert(title && !titles.has(title),`Missing or duplicate title: ${rel}`); titles.add(title);
  const canonical=html.match(/rel="canonical" href="([^"]+)"/)?.[1];
  assert(canonical?.startsWith('https://zerofadecloud.com/'),`Wrong canonical: ${rel}`);
  assert(!canonicals.has(canonical),`Duplicate canonical: ${rel}`); canonicals.add(canonical);
  assert.equal((html.match(/<h1\b/g)||[]).length,1,`Exactly one H1 required: ${rel}`);
  assert(html.includes('name="description" content="'),`Description missing: ${rel}`);
  assert(html.includes('name="twitter:card"'),`Social metadata missing: ${rel}`);
  for(const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(match[1]);
  assert(html.includes('application/ld+json'),`Structured data missing: ${rel}`);
  if(!rel.endsWith('404.html')) assert(sitemap.includes(`<loc>${canonical}</loc>`),`Not in sitemap: ${rel}`);
  for(const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    let target=match[1].replaceAll('&amp;','&');
    if(/^(?:[a-z]+:|#|\/\/)/i.test(target)) continue;
    const clean=decodeURIComponent(target.split(/[?#]/)[0]);
    if(!clean) continue;
    const local=clean.startsWith('/')?path.join(out,clean):path.resolve(path.dirname(file),clean);
    try { await stat(local.endsWith(path.sep)?path.join(local,'index.html'):local); }
    catch { assert.fail(`Broken local asset/link in ${rel}: ${target}`); }
  }
}
const projects=JSON.parse(await read('content/projects.json')).projects;
const projectsHtml=await read('projects.html');
for(const project of projects) if(project.published === true) assert(projectsHtml.includes(project.title.replaceAll('&','&amp;')),`Project absent from static HTML: ${project.title}`);
assert(!projectsHtml.includes('Loading projects'), 'Projects must be available without JavaScript');
assert(!(await read('credentials.html')).includes('Loading credentials'), 'Credentials must be available without JavaScript');
assert(!(await read('resume.html')).includes('Loading résumé'), 'Resume must be available without JavaScript');
assert((await read('404.html')).includes('noindex,follow'),'404 must not be indexed');
assert((await read('robots.txt')).includes('Sitemap: https://zerofadecloud.com/sitemap.xml'));
assert(!sitemap.includes('www.zerofadecloud.com'),'Sitemap must use canonical host');
console.log(`SEO checks passed: ${pages.length} pages; unique titles/canonicals, JSON-LD, static content, sitemap, local links and images.`);
