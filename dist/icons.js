const paths = {
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.8 8.2-2.1 5.5-5.5 2.1 2.1-5.5z"/>',
  bookmark: '<path d="M6 5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v15l-6-4-6 4z"/>',
  shuffle: '<path d="M3 6h2c4 0 5 12 10 12h6m-4-4 4 4-4 4M3 18h2c2 0 3-2 4-5m4-4c1-2 2-3 4-3h4m-4-4 4 4-4 4"/>',
  search: '<circle cx="10.6" cy="10.6" r="5.6"/><path d="m15 15 4.4 4.4"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  locate: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  pin: '<path d="M19 10c0 5-7 10-7 10s-7-5-7-10a7 7 0 1 1 14 0z"/><circle cx="12" cy="10" r="2.25"/>',
  mountain: '<path d="m2 19 6-10 3 4 4-7 7 13z"/><path d="m13.4 9 1.7 2 1.6-2"/>',
  monument: '<path d="m3 8 9-5 9 5v2H3zm2 12h14M7 10v7m5-7v7m5-7v7M3 20h18"/>',
  city: '<path d="M3 21h18M5 21V8h6v13m0-18h7v18m-4-14h1m-1 4h1m-1 4h1M7.5 12h1m-1 4h1"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M17 5a3 3 0 0 1 0 6m2 9v-2a4 4 0 0 0-1-2.7"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M12 7v10m2.5-7.1C14 9 13 8.7 12 8.7c-1.2 0-2.3.6-2.3 1.6 0 2.3 4.6 1 4.6 3.4 0 1-1 1.7-2.3 1.7-1 0-2.2-.5-2.7-1.2"/>',
  language: '<path d="M4 5h11M9 3v2m3 0c-.4 5-4 8-8 10m2-7c1 3 3 5 6 6m1 6 4-9 4 9m-6.7-3h5.4"/>'
};

export function icon(name) {
  return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths[name] + "</svg>";
}

export function hydrateIcons(root = document) {
  for (const node of root.querySelectorAll("[data-icon]")) node.innerHTML = icon(node.dataset.icon);
}
