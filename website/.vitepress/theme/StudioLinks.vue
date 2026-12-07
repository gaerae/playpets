<script setup>
import { withBase } from 'vitepress';
import { computed } from 'vue';
import { creationCopy } from './creation-copy.js';

// The guide's way into the two studios: each a button that names the tool it opens, what you do
// there, and that it is a page of its own rather than more of the guide.
const props = defineProps({ lang: { type: String, default: 'en' } });
const t = computed(() => creationCopy[props.lang] || creationCopy.en);
const prefix = computed(() => (props.lang === 'en' ? '' : `${props.lang}/`));
const studios = computed(() => [
  { page: 'creator-kit', open: t.value.openPetStudio, does: t.value.petStudioDoes },
  { page: 'background-kit', open: t.value.openBackgroundStudio, does: t.value.backgroundStudioDoes },
]);
</script>
<template>
  <div class="studio-links">
    <div v-for="studio in studios" :key="studio.page" class="studio-link">
      <p>{{ studio.does }}</p>
      <a class="studio-open" :href="withBase(`/${prefix}guide/${studio.page}`)">{{ studio.open }} <span aria-hidden="true">→</span></a>
    </div>
    <p class="studio-tool-note">{{ t.opensTool }}</p>
  </div>
</template>
<style scoped>
/* Two cards on the guide's paper, each ending in the app's honey button. */
.studio-links { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin: 18px 0 8px; }
.studio-link { display: flex; flex-direction: column; justify-content: space-between; gap: 14px; padding: 16px 18px; border: 1px solid var(--pp-line, var(--vp-c-divider)); border-radius: 14px; background: var(--vp-c-bg-elv); }
.studio-link p { margin: 0; font-size: 14px; line-height: 1.7; color: var(--vp-c-text-2); }
.vp-doc .studio-open, .studio-open { align-self: flex-start; display: inline-flex; align-items: center; gap: 12px; min-height: 44px; padding: 0 18px; border: 1.5px solid var(--pp-wood-edge, var(--vp-c-brand-1)); border-radius: 100px; background: linear-gradient(180deg, var(--pp-honey, var(--vp-c-brand-1)), var(--pp-honey-deep, var(--vp-c-brand-2))); color: var(--pp-on-honey, var(--vp-c-bg)); font-size: 14px; font-weight: 700; text-decoration: none; box-shadow: inset 0 1px 0 rgba(255, 246, 214, 0.7), 0 3px 0 var(--pp-wood-lo, transparent); transition: background 0.15s ease, transform 0.15s ease; }
.vp-doc .studio-open:hover, .studio-open:hover { background: linear-gradient(180deg, var(--pp-honey-light, var(--vp-c-brand-2)), var(--pp-honey, var(--vp-c-brand-1))); color: var(--pp-on-honey, var(--vp-c-bg)); text-decoration: none; }
.studio-open:active { transform: translateY(2px); }
.studio-open:focus-visible { outline: 3px solid var(--vp-c-brand-1); outline-offset: 3px; }
.studio-tool-note { grid-column: 1 / -1; margin: 0; font-size: 13px; line-height: 1.6; color: var(--vp-c-text-2); }
@media (prefers-reduced-motion: reduce) { .studio-open { transition: none; } .studio-open:active { transform: none; } }
@media (max-width: 640px) { .studio-links { grid-template-columns: 1fr; } }
</style>
