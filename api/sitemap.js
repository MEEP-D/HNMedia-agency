// /sitemap.xml -- chỉ liệt kê các bài tin tức đã tới giờ đăng
const news = require('../content/news.json');
const portfolio = require('../content/portfolio.json');

const SITE = 'https://digitalhnmedia.com/';
const PAGES = ['', 'about.html', 'services.html', 'courses.html', 'portfolio.html', 'news.html', 'careers.html', 'contact.html'];
const escapeXml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

module.exports = (req, res) => {
  const now = Date.now();
  const articles = (news.items || []).filter((n) => {
    const t = Date.parse(n.publish_at || '');
    return n.slug && (Number.isNaN(t) || t <= now);
  });
  const projects = (portfolio.items || []).filter((p) => p.slug && p.article && p.article.length);

  const urls = [
    ...PAGES.map((p) => ({ loc: SITE + p })),
    ...projects.map((p) => ({ loc: `${SITE}portfolio.html?page=portfolio-detail&id=${encodeURIComponent(p.slug)}` })),
    ...articles.map((n) => {
      const [d, m, y] = (n.date || '').split('/');
      return { loc: `${SITE}news.html?page=news-detail&id=${encodeURIComponent(n.slug)}`, lastmod: y ? `${y}-${m}-${d}` : '' };
    }),
  ];

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=3600');
  res.end(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${escapeXml(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`);
};
