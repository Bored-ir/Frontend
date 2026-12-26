import type { Plugin } from 'vite';

export function publicOrigin(value = process.env.PUBLIC_SITE_ORIGIN || 'https://karboard.fpna.ir') {
  const url = new URL(value);
  if (url.protocol !== 'https:' || (value !== url.origin && value !== url.origin + '/'))
    throw new Error(
      'PUBLIC_SITE_ORIGIN must be an HTTPS origin without credentials, path, query or fragment',
    );
  return url.origin;
}

export function seo(): Plugin {
  const origin = publicOrigin();
  return {
    name: 'karboard-seo',
    enforce: 'post',
    generateBundle(_, bundle) {
      const index = bundle['index.html'];
      if (index?.type !== 'asset' || typeof index.source !== 'string')
        throw new Error('Expected Vite index.html');
      const html = index.source;
      const icon = html.match(/<link rel="icon"[^>]*href="(\/assets\/[^"]+\.png)"/)?.[1];
      if (!icon) throw new Error('Missing KarBoard sharing image');
      const emit = (fileName: string, source: string) =>
        this.emitFile({ type: 'asset', fileName, source });
      // Keep route-independent bootstrap, theme and preload scripts in both documents.
      const app = html
        .replace(/<meta\s+(?:name="(?:description|twitter:[^"]+)"|property="og:[^"]+")[^>]*>/g, '')
        .replace(
          /<title>.*?<\/title>/,
          '<meta name="robots" content="noindex" /><title>KarBoard</title>',
        );
      if (!app.includes('content="noindex"'))
        throw new Error('Private app shell must be non-indexable');
      emit('app.html', app);
      index.source = html.replace(
        '</head>',
        `<link rel="canonical" href="${origin}/" />
 <meta property="og:url" content="${origin}/" />
 <meta property="og:image" content="${origin}${icon}" />
 <meta property="og:image:alt" content="KarBoard" />
 <meta name="twitter:image" content="${origin}${icon}" />
 <meta name="twitter:image:alt" content="KarBoard" />
 </head>`,
      );
      emit('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
      emit(
        'sitemap.xml',
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${origin}/</loc></url></urlset>\n`,
      );
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        const path = req.url?.split('?')[0];
        if (
          path &&
          path !== '/' &&
          req.headers.accept?.includes('text/html') &&
          !path.startsWith('/ui-kit') &&
          !/^\/(assets\/|api\/|captcha\/|robots\.txt$|sitemap\.xml$|index\.html$)/.test(path)
        )
          req.url = '/app.html';
        next();
      });
    },
  };
}
