function generateStaticSiteMap(urlPrefix) {
  // Terms of Use temporarily disabled: 'terms' is left out of the list below
  // so the sitemap doesn't point at a 404. Re-add it after 'privacy' to restore.
  return `<?xml version="1.0" encoding="UTF-8"?>
   <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
     ${['', 'apps', 'packs', 'category', 'about', 'express', 'privacy', 'eli5', 'compare', 'compare-ninite', 'compare-unigetui', 'compare-chocolatey', 'compare-wingetly']
       .map((page) => {
         const loc = page ? `${urlPrefix}/${page}` : `${urlPrefix}/`;
         return `
       <url>
           <loc>${loc}</loc>
       </url>
     `;
       })
       .join('')}
   </urlset>
 `;
}

function StaticSiteMap() {
}

export async function getServerSideProps({ req, res }) {
  const protocol = req.headers['x-forwarded-proto'] || 'http';
  const host = req.headers['host'];
  const urlPrefix = protocol + "://" + host;

  const sitemap = generateStaticSiteMap(urlPrefix);

  res.setHeader('Content-Type', 'text/xml');
  res.write(sitemap);
  res.end();

  return {
    props: {},
  };
}

export default StaticSiteMap;
