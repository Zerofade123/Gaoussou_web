# Gaoussou Douga Keita — Portfolio

Personal portfolio and printable résumé for Gaoussou Douga Keita, focused on software engineering, applied AI, civic technology, and secure systems.

## Local preview

Build the same crawlable HTML that is deployed, then serve it locally (Node.js 22+ and Python 3):

```powershell
node scripts/build-site.mjs
node scripts/check-seo.mjs
py -m http.server 8000 --directory _site
```

Then visit `http://localhost:8000`.

## Structure

- `index.html` — concise portfolio homepage
- `about.html` — background, direction, and education
- `projects.html` — detailed project and lab case studies
- `credentials.html` — completed training and certification progress
- `resume.html` — browser-friendly and printable résumé
- `Zerofade.css` — shared portfolio styles and responsive layout
- `refinements.css` and `multipage.css` — scale and page-layout refinements
- `Script.js` — navigation, theme, and reveal interactions

Never commit passwords, API keys, private credentials, or unredacted personal documents.

## Browser content editing

Projects, credentials, and the résumé are stored in `content/*.json`. The `.pages.yml` configuration exposes those fields in [Pages CMS](https://app.pagescms.org). CMS saves create normal Git commits and trigger the Build and deploy portfolio workflow. That workflow generates static HTML before deploying; visitors and crawlers receive the complete published content without needing JavaScript or an API request. Certificate dialogs and theme controls still use JavaScript.

## Search engine optimization

`scripts/build-site.mjs` generates `_site/`, including unique titles and descriptions, canonical URLs, Open Graph and Twitter cards, Person/WebSite/page/Breadcrumb structured data, individual project pages, a sitemap, robots.txt, and a proper 404 page. Metadata uses the canonical origin `https://zerofadecloud.com`. Project and credential data remains editable through Pages CMS. Do not edit `_site/`; it is generated.

GitHub Settings → Pages must use **GitHub Actions** as its source. The deploy workflow validates local links, metadata, structured data, and the static content before publishing. No npm dependencies or CMS tokens are required.

After deployment, verify the domain in Google Search Console and submit `https://zerofadecloud.com/sitemap.xml`. Search Console verification requires the domain owner's Google account; no tracking code or unverified ownership token is embedded in this repository. Search rankings and indexing are controlled by the search engines and will not update instantly.
