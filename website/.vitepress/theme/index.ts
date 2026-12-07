import type { Theme } from 'vitepress';
import DefaultTheme from 'vitepress/theme';
import { h } from 'vue';
import generated from '../generated.json';
import Downloads from './Downloads.vue';
import Landing from './Landing.vue';
import Mermaid from './Mermaid.vue';
import Only from './Only.vue';
import ReleaseLinks from './ReleaseLinks.vue';
import ReleaseList from './ReleaseList.vue';
import ReleaseMeta from './ReleaseMeta.vue';
import SceneChips from './SceneChips.vue';
import SectionHere from './SectionHere.vue';
import Shot from './Shot.vue';
import Since from './Since.vue';
import { seedReleases, setupSiteLocale } from './site-runtime.mjs';
import Sprite from './Sprite.vue';
import StudioLinks from './StudioLinks.vue';
import './style.css';
import './studio.css';

export default {
  extends: DefaultTheme,
  // Every page with an outline names the section being read in the bar under the menu.
  Layout: () => h(DefaultTheme.Layout, null, { 'doc-before': () => h(SectionHere) }),
  enhanceApp({ app, router, siteData }) {
    // The developer docs exist only in English, under /dev/. On a /dev/ page the language menu
    // offers translated /dev/ paths, which have no pages; this sends them to the English
    // page, whether typed, linked or clicked in the site, so the menu keeps working there.
    const base = siteData.value.base;
    // The download links come from the releases the site was built with, in the page as served.
    seedReleases(generated.slug, generated.releases, generated.version);
    const moved = (to: string) =>
      to.startsWith(base) ? base + to.slice(base.length).replace(/^(?:ko|ja|zh-hans)\/dev(\/|$)/, 'dev$1') : to;
    if (typeof window !== 'undefined') {
      setupSiteLocale({ base });
      const now = moved(location.pathname);
      if (now !== location.pathname) location.replace(now + location.search + location.hash);
      router.onBeforeRouteChange = to => {
        const next = moved(to);
        if (next === to) return;
        router.go(next);
        return false;
      };
    }
    app.component('Mermaid', Mermaid);
    app.component('Shot', Shot);
    app.component('Sprite', Sprite);
    app.component('Landing', Landing);
    app.component('Since', Since);
    app.component('Only', Only);
    app.component('Downloads', Downloads);
    app.component('ReleaseMeta', ReleaseMeta);
    app.component('ReleaseLinks', ReleaseLinks);
    app.component('ReleaseList', ReleaseList);
    app.component('SceneChips', SceneChips);
    app.component('StudioLinks', StudioLinks);
  },
} satisfies Theme;
