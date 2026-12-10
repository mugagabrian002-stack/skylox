// The browser-tab mark: the same red Star of Life with a pulse line used on the
// card, drawn inline so the tab never falls back to a platform placeholder.
const svg = [
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">',
  '<defs><clipPath id="s">',
  '<rect x="14" y="42" width="72" height="16" rx="8"/>',
  '<rect x="14" y="42" width="72" height="16" rx="8" transform="rotate(60 50 50)"/>',
  '<rect x="14" y="42" width="72" height="16" rx="8" transform="rotate(120 50 50)"/>',
  "</clipPath></defs>",
  '<rect width="100" height="100" rx="22" fill="#D71920"/>',
  '<g clip-path="url(#s)" fill="#ffffff">',
  '<rect x="14" y="42" width="72" height="16" rx="8"/>',
  '<rect x="14" y="42" width="72" height="16" rx="8" transform="rotate(60 50 50)"/>',
  '<rect x="14" y="42" width="72" height="16" rx="8" transform="rotate(120 50 50)"/>',
  "</g>",
  '<path d="M26 50h11l4.5-8 6 16 5-11 3.5 6H74" fill="none" stroke="#D71920" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>',
  "</svg>"
].join("");

export const BRAND_ICON = `data:image/svg+xml,${encodeURIComponent(svg)}`;