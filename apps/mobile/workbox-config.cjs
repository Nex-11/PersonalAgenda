// Gera dist/sw.js depois do "expo export -p web" (ver docs/arquitetura.md › PWA)
module.exports = {
  globDirectory: "dist/",
  globPatterns: ["**/*.{js,html,ttf,ico,json,png,css}"],
  // Só a fonte de ícones usada (MaterialCommunityIcons) entra na cache offline
  globIgnores: ["**/Fonts/!(MaterialCommunityIcons)*.ttf"],
  swDest: "dist/sw.js",
  // SPA: qualquer navegação offline cai no index.html
  navigateFallback: "/index.html",
  navigateFallbackDenylist: [/^\/api\//, /^\/admin/],
  maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
  ignoreURLParametersMatching: [/.*/],
  clientsClaim: true,
  skipWaiting: true,
  cleanupOutdatedCaches: true,
};
