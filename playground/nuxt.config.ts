import tailwindcss from '@tailwindcss/vite'
import Aura from '@primeuix/themes/aura'
import { stripIgnoredEnvironmentHooks } from './build/environment-hooks'

export default defineNuxtConfig({
  modules: ['../src/module', '@primevue/nuxt-module'],

  // SSR stays on deliberately: it is what proves the client-only boundary
  // around Cornerstone actually holds.
  ssr: true,

  devtools: { enabled: false },
  css: ['primeicons/primeicons.css', '~/assets/css/main.css'],
  compatibilityDate: '2025-09-19',

  vite: {
    plugins: [tailwindcss()],
  },

  // Development only, through Nuxt's own environment override rather than a
  // check inside the hook: a build has no reason to rewrite other people's
  // plugins. Keeps the dev log to things the developer can act on — see the
  // helper for what it removes and why that is safe.
  $development: {
    hooks: {
      'vite:extendConfig': stripIgnoredEnvironmentHooks,
    },
  },

  primevue: {
    options: {
      theme: {
        preset: Aura,
        options: {
          darkModeSelector: '.dark',
          // Keep PrimeVue in its own cascade layer so Tailwind utilities can
          // override it without `!`.
          cssLayer: { name: 'primevue', order: 'theme, base, primevue' },
        },
      },
    },
    // This allowlist is the only gate on what is available: a component not
    // named here is simply not registered.
    components: {
      include: ['Button', 'Dialog', 'Divider', 'FileUpload', 'Listbox', 'Message', 'ProgressBar', 'Select', 'SelectButton', 'Slider', 'Tag'],
    },
    directives: {
      include: ['Tooltip'],
    },
  },

  cornerstone: {
    viewer: true,
    i18n: { locale: 'fa', fallbackLocale: 'en' },
  },
})
