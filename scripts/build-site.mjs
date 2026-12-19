import { readFile, writeFile, mkdir, cp } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = path.join(root, '_site');
const origin = 'https://zerofadecloud.com';
const read = name => readFile(path.join(root, name), 'utf8');
const json = async name => JSON.parse(await read(name));
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const scriptJson = data => JSON.stringify(data).replace(/</g, '\\u003c');
const safeUrl = value => {
  try { const u = new URL(value); return ['https:', 'http:'].includes(u.protocol) ? u.href : ''; }
  catch { return ''; }
};
const media = value => typeof value === 'string' && value && !value.includes('..') && !value.includes(':') && !value.startsWith('//') ? encodeURI('/' + value.replace(/^\/+/, '')) : '';
const slug = title => title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const projects = (await json('content/projects.json')).projects.filter(p => p.published === true);
const credentials = (await json('content/credentials.json')).credentials.filter(p => p.published === true);
const resume = await json('content/resume.json');
const name = resume.profile.name;
const projectPath = p => `/projects/${slug(p.title)}/`;
if (new Set(projects.map(projectPath)).size !== projects.length) throw new Error('Published project titles must have unique URL slugs.');
const person = {
  '@type':'Person', '@id':`${origin}/#person`, name, url:origin+'/',
  sameAs:[resume.profile.github, resume.profile.linkedin].filter(safeUrl),
  description:'Computer Information Systems student and emerging software engineer building useful software with a security mindset.'
};
const website = {'@type':'WebSite','@id':origin+'/#website',url:origin+'/',name:`${name} — Software Engineering Portfolio`,publisher:{'@id':person['@id']}};
const pages = [
  ['index.html','/',`${name} | Software Engineering Portfolio`,'Explore Gaoussou Douga Keita’s software engineering portfolio: AI tools, civic technology, secure platforms, projects, credentials, and résumé.','WebPage'],
  ['about.html','/about.html',`About ${name} | Software & Secure Systems`,'Meet Gaoussou Douga Keita, a BMCC CIS student in New York interested in software engineering, cloud infrastructure, applied AI, and secure systems.','ProfilePage'],
  ['projects.html','/projects.html',`Software & AI Projects | ${name}`,'Explore CUNY NYC Open Data Lab, LANG, Bridge, and other software projects by Gaoussou Douga Keita, with technologies, screenshots, and project details.','CollectionPage'],
  ['credentials.html','/credentials.html',`Credentials & Technical Training | ${name}`,'View Gaoussou Douga Keita’s completed training and certificates, including the NSF AI Mobile Game Development Bootcamp and CUNY Career Launch.','CollectionPage'],
  ['resume.html','/resume.html',`Software Engineering Résumé | ${name}`,'Read and print Gaoussou Douga Keita’s software engineering résumé, including education, Java skills, selected projects, technical training, and experience.','ProfilePage']
];

function metadata(urlPath, title, description, type='WebPage', entity) {
  const url = origin + urlPath;
  const page = {'@type':type,'@id':url+'#page',url,name:title,description,inLanguage:'en',isPartOf:{'@id':website['@id']},about:{'@id':person['@id']}};
  if (entity) page.mainEntity = entity;
  else if (type === 'ProfilePage') page.mainEntity = {'@id':person['@id']};
  const graph = [person,website,page];
  if (urlPath !== '/') graph.push({'@type':'BreadcrumbList',itemListElement:[
    {'@type':'ListItem',position:1,name:'Home',item:origin+'/'},
    {'@type':'ListItem',position:2,name:title.split(' | ')[0],item:url}
  ]});
  return `<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="author" content="${escape(name)}">
<link rel="canonical" href="${url}">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<meta property="og:site_name" content="${escape(name)}">
<meta property="og:locale" content="en_US">
<meta property="og:type" content="${type === 'ProfilePage' ? 'profile' : 'website'}">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${origin}/assets/social-preview.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${escape(name)} — Software Engineering Portfolio">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escape(title)}">
<meta name="twitter:description" content="${escape(description)}">
<meta name="twitter:image" content="${origin}/assets/social-preview.png">
<meta name="twitter:image:alt" content="${escape(name)} — Software Engineering Portfolio">
<script type="application/ld+json">${scriptJson({'@context':'https://schema.org','@graph':graph})}</script>`;
}
function transform(html, entry, entity) {
  const [,urlPath,title,description,type] = entry;
  html = html.replace(/<title>[\s\S]*?<\/title>/gi,'')
    .replace(/<meta\b[^>]*(?:name="(?:description|robots|author|twitter:[^"]+)"|property="og:[^"]+")[^>]*>/gi,'')
    .replace(/<link\b[^>]*rel="canonical"[^>]*>/gi,'')
    .replace('</head>',metadata(urlPath,title,description,type,entity)+'\n</head>')
    .replaceAll('https://www.zerofadecloud.com','https://zerofadecloud.com')
    .replace(/href="index.html(?=["#])/g,'href="/')
    .replace(/(href|src)="((?:about|projects|credentials|resume)\.html|(?:Zerofade|refinements|multipage)\.css|(?:Script|Resume)\.js)([^"\s]*)"/g,'$1="/$2$3"')
    .replace(/<nav class="nav" id="main-nav">/g,'<nav class="nav" id="main-nav" aria-label="Primary navigation">')
    .replace(/(Script\.js|multipage\.css|Resume\.js)\?v=[^"\s]+/g,'$1?v=seo-static-1')
    .replace(/<div class="[^"<>]*reveal[^"<>]*"/g, match => match.replace(/\breveal\b/,'reveal visible'));
  return html;
}
const tags = values => `<div class="tags">${(values||[]).map(v=>`<em>${escape(v)}</em>`).join('')}</div>`;
function projectCard(p) {
  const img = media(p.image), link = safeUrl(p.link);
  const visual = img ? `<img src="${escape(img)}" alt="${escape(p.title)} project screenshot" loading="lazy" decoding="async" width="720" height="450">` : `<span aria-hidden="true">${escape(p.category.split(/[\s/]+/).slice(0,2).map(x=>x[0]).join(''))}</span><code>${escape(p.status)}</code>`;
  return `<article class="project-square"><a class="project-square-media${img?'':' project-placeholder'}" href="${projectPath(p)}" aria-label="Explore ${escape(p.title)}">${visual}</a><div class="project-square-body"><p class="project-number">${escape(p.category)} · ${escape(p.status)}</p><h2><a href="${projectPath(p)}">${escape(p.title)}</a></h2><p>${escape(p.summary)}</p>${tags(p.technologies)}<a class="text-link" href="${projectPath(p)}">Project details →</a>${link?`<a class="text-link" href="${escape(link)}" target="_blank" rel="noopener noreferrer">${escape(p.linkLabel||'Visit project')} ↗</a>`:''}</div></article>`;
}
function credentialCard(c) {
  const img=media(c.image);
  const data=`data-certificate-image="${escape(img)}" data-certificate-title="${escape(c.title)}" data-certificate-meta="${escape(c.type)}${c.year?' · '+escape(c.year):''}" data-certificate-issuer="${escape(c.issuer)}"`;
  return `<article class="credential-page-card${img?'':' credential-progress'}">${img?`<button class="certificate-trigger" type="button" ${data} aria-label="View ${escape(c.title)} certificate"><img src="${escape(img)}" alt="${escape(c.title)} certificate" loading="lazy" decoding="async" width="640" height="480"></button>`:'<div class="credential-icon" aria-hidden="true">◎</div>'}<div><p class="credential-type">${escape(c.status)}${c.year?' · '+escape(c.year):''}</p><h2>${escape(c.title)}</h2><p>${escape(c.summary)}</p>${img?`<button class="button button-small" type="button" ${data}>View certificate</button><noscript><a class="text-link" href="${escape(img)}">Open certificate image</a></noscript>`:''}</div></article>`;
}
function renderResume() {
  const profile=resume.profile;
  const link=(label,value)=>safeUrl(value)?`<a href="${escape(value.replace('https://www.zerofadecloud.com',origin))}">${escape(label)}</a>`:'';
  const section=(title,content)=>`<section><h2>${title}</h2>${content}</section>`;
  const item=(title,date,description,bullets=[])=>`<article class="item"><div class="item-head"><div><h3>${escape(title)}</h3>${description?`<p class="project-meta">${escape(description)}</p>`:''}</div><span>${escape(date)}</span></div>${bullets.length?`<ul>${bullets.map(t=>`<li>${escape(t)}</li>`).join('')}</ul>`:''}</article>`;
  return `<header><div><h1>${escape(profile.name)}</h1><p class="headline">${escape(profile.headline)}</p></div><div class="contact"><div>${escape(profile.location)}</div><a href="mailto:${escape(profile.email)}">${escape(profile.email)}</a>${link('LinkedIn',profile.linkedin)}${link('GitHub',profile.github)}${link('Portfolio',profile.website)}</div></header>`
    +section('Professional summary',`<p>${escape(resume.summary)}</p>`)
    +section('Technical skills',`<div class="skills">${resume.skillGroups.map(g=>`<p><strong>${escape(g.label)}:</strong> ${escape(g.items.join(', '))}</p>`).join('')}</div>`)
    +section('Experience & programs',resume.experience.map(e=>item(e.role,e.date,e.organization,e.bullets)).join(''))
    +section('Selected projects',projects.filter(p=>resume.selectedProjects.includes(p.title)).map(p=>item(p.title,'',p.category+' · '+p.status,[p.summary,p.details].filter(Boolean).slice(0,resume.projectBulletLimit||2))).join(''))
    +section('Education',resume.education.map(e=>item(e.school,e.date,e.program)).join(''))
    +section('Certifications & training',`<p class="credential-list">${credentials.filter(c=>resume.selectedCredentials.includes(c.title)).map(c=>`<strong>${escape(c.title)}</strong> — ${escape(c.status)}${c.year?', '+escape(c.year):''}`).join(' • ')}</p>`);
}

await mkdir(out,{recursive:true});
for (const asset of ['assets','content','Zerofade.css','refinements.css','multipage.css','Script.js','Resume.js','CNAME','Zerofade no background.jpeg','Zerofade tech background .jpeg','AI mobile game developement CERT.jpeg']) await cp(path.join(root,asset),path.join(out,asset),{recursive:true});
const sitemap=[];
for(const entry of pages) {
  let html=await read(entry[0]);
  let entity;
  if(entry[0]==='projects.html') {
    html=html.replace('id="projects-grid" aria-live="polite"><p class="content-loading">Loading projects…</p>','id="projects-grid" data-rendered="true">'+projects.map(projectCard).join('\n'))
      .replace(/<noscript><p class="content-error">[^<]*<\/p><\/noscript>/g,'');
    entity={'@type':'ItemList',itemListElement:projects.map((p,i)=>({'@type':'ListItem',position:i+1,url:origin+projectPath(p),name:p.title}))};
  }
  if(entry[0]==='credentials.html') html=html.replace('id="credentials-grid" aria-live="polite"><p class="content-loading">Loading credentials…</p>','id="credentials-grid" data-rendered="true">'+credentials.map(credentialCard).join('\n')).replace(/<noscript><p class="content-error">[^<]*<\/p><\/noscript>/g,'');
  if(entry[0]==='resume.html') html=html.replace('id="resume"><p class="loading">Loading résumé…</p>','id="resume" data-rendered="true">'+renderResume());
  if(entry[0]==='index.html') html=html.replace('<h1 id="hero-title">','<h1 id="hero-title"><span class="sr-only">Gaoussou Douga Keita — Software Engineering Portfolio. </span>');
  html=transform(html,entry,entity);
  await writeFile(path.join(out,entry[0]),html);
  sitemap.push(entry[1]);
}
const projectTemplate=await read('projects.html');
for(const p of projects) {
  const urlPath=projectPath(p), img=media(p.image), link=safeUrl(p.link);
  const entry=['',urlPath,`${p.title} | ${name}`,p.summary,'WebPage'];
  const entity={'@type':'CreativeWork',name:p.title,description:p.summary,url:origin+urlPath,creator:{'@id':person['@id']},keywords:p.technologies.join(', ')};
  const main=`<main id="main-content"><section class="page-hero"><div class="shell"><a class="text-link" href="/projects.html">← All projects</a><p class="section-kicker">${escape(p.category)} · ${escape(p.status)}</p><h1>${escape(p.title)}</h1><p>${escape(p.summary)}</p></div></section><section class="section"><article class="shell project-case-study">${img?`<img class="case-study-image" src="${escape(img)}" alt="${escape(p.title)} screenshot" width="1200" height="750" decoding="async">`:''}<h2>Project overview</h2><p>${escape(p.details||p.summary)}</p><h2>Technologies used</h2>${tags(p.technologies)}${link?`<p><a class="button" href="${escape(link)}" target="_blank" rel="noopener noreferrer">${escape(p.linkLabel||'Visit project')} ↗</a></p>`:''}<p>Built by <a href="/about.html">${escape(name)}</a>. <a href="/projects.html">Explore more projects</a> or <a href="/resume.html">view the résumé</a>.</p></article></section></main>`;
  const html=transform(projectTemplate.replace(/<main[\s\S]*?<\/main>/,main),entry,entity).replace('href="/projects.html" aria-current="page"','href="/projects.html"');
  const folder=path.join(out,urlPath);
  await mkdir(folder,{recursive:true});
  await writeFile(path.join(folder,'index.html'),html);
  sitemap.push(urlPath);
}
const errorEntry=['404.html','/404.html',`Page not found | ${name}`,'This page could not be found. Explore the portfolio, projects, and credentials.','WebPage'];
let error=transform(projectTemplate.replace(/<main[\s\S]*?<\/main>/,'<main id="main-content"><section class="page-hero"><div class="shell"><h1>Page not found</h1><p>The address may have changed. <a href="/">Return to the portfolio</a> or <a href="/projects.html">explore projects</a>.</p></div></section></main>'),errorEntry).replace('index,follow,max-image-preview:large','noindex,follow');
await writeFile(path.join(out,'404.html'),error);
await writeFile(path.join(out,'robots.txt'),`User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);
await writeFile(path.join(out,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.map(url=>`  <url><loc>${origin}${url}</loc></url>`).join('\n')}\n</urlset>\n`);
await writeFile(path.join(out,'.nojekyll'),'');
console.log(`Built ${sitemap.length} indexable pages with static CMS content, canonical URLs, and structured data.`);
