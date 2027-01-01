import type { Plugin } from 'vite';

// Start route-specific downloads while the entry module is loading. Session and
// permission checks still own rendering and all API requests.
export function boardPreload(): Plugin {
  return {
    name: 'board-preload',
    apply: 'build',
    transformIndexHtml(html, { bundle }) {
      if (!bundle) return;
      const files = Object.values(bundle);
      function dependencies(name: string) {
        const assets = new Set<string>();
        function visit(file: string) {
          const chunk = bundle?.[file];
          if (
            !chunk ||
            chunk.type !== 'chunk' ||
            assets.has(file) ||
            html.includes('"/' + file + '"')
          )
            return;
          assets.add(file);
          for (const css of chunk.viteMetadata?.importedCss ?? []) assets.add(css);
          for (const dependency of chunk.imports) visit(dependency);
        }
        const entry = files.find((file) => file.type === 'chunk' && file.name === name);
        if (entry) visit(entry.fileName);
        return [...assets];
      }
      const landing = dependencies('LandingPage');
      const api = dependencies('ApiSprintBoardPage');
      const demo = dependencies('DemoSprintBoardPage');
      return [
        {
          tag: 'script',
          injectTo: 'head',
          children: `
{
  // These private views share the board entry.
  const path = location.pathname.replace(/^([/]boards[/][0-9]+)[/](info|csv-to-card)[/]?$/, '$1');
  const legacy = path === '/sprint-board';
  if (path === '/' || legacy || /^[/]boards[/][0-9]+([/](burndown|retrospective|logs|csv-to-card))?[/]?$/.test(path)) {
    const demo = legacy && new URLSearchParams(location.search).get('mode') === 'demo';
    const files = path === '/' ? ${JSON.stringify(landing)} : demo ? ${JSON.stringify(demo)} : ${JSON.stringify(api)};
    for (const file of files) {
      const link = document.createElement('link');
      if (file.endsWith('.css')) {
        link.rel = 'preload';
        link.as = 'style';
      } else {
        link.rel = 'modulepreload';
      }
      link.crossOrigin = 'anonymous';
      link.href = '/' + file;
      document.head.append(link);
    }
  }
}`,
        },
      ];
    },
  };
}
