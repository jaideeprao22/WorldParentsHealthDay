const drawings = {
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4m8-4v4M3 10h18M8 14h2m4 0h2m-8 3h2"/>',
  time: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  list: '<rect x="5" y="4" width="14" height="18" rx="2"/><rect x="9" y="2" width="6" height="4" rx="1.3" fill="var(--paper,white)"/><path d="M9 11h6m-6 4h4"/>',
  arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  back: '<path d="M20 12H4m7 7-7-7 7-7"/>',
  down: '<path d="M12 4v16m-7-7 7 7 7-7"/>',
  away: '<path d="M6 18 18 6M7 6h11v11"/>',
  caret: '<path d="m6 9 6 6 6-6"/>',
  print: '<path d="M6.5 8V3h11v5M6 17H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6.5 14h11v7h-11zM17.5 11h1"/>',
  heart: '<path d="M12 21C7 17 2 13.4 2 8.3a5.4 5.4 0 0 1 10-2.7 5.4 5.4 0 0 1 10 2.7c0 5.1-5 8.7-10 12.7Z"/>',
  phone: '<path d="m6 3 3 5-2 2.5a16 16 0 0 0 6.5 6.5l2.5-2 5 3-.5 2a2 2 0 0 1-2 1.5C10 21 3 14 2.5 5.5a2 2 0 0 1 1.5-2Z"/>',
  chat: '<path d="M12 3c-5.5 0-10 3.7-10 8.5 0 2.2 1 4.2 2.6 5.7L4 21l4.9-1.4c1 .3 2 .4 3.1.4 5.5 0 10-3.7 10-8.5S17.5 3 12 3Z"/><path d="M7.8 11.5h.1m4.1 0h.1m4.1 0h.1" stroke-width="2.5"/>',
  people: '<path d="M2 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1M16 4a4 4 0 0 1 0 7.7M18.5 14.5Q22 16 22 20"/><circle cx="9" cy="7.5" r="4"/>',
  world: '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.5" ry="9.5"/><path d="M2.5 12h19"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  plus: '<path d="M12 4v16m-8-8h16"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  shield: '<path d="M12 2q4 3 9 3v5c0 6-4 10-9 12-5-2-9-6-9-12V5q5 0 9-3Z"/><path d="m8.5 11.5 2.5 2.4 4.5-4.8"/>',
  alert: '<path d="M10.2 4 2 18a2 2 0 0 0 1.8 3h16.4a2 2 0 0 0 1.8-3L13.8 4a2 2 0 0 0-3.6 0ZM12 9v4m0 4h.01"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2"/>',
  share: '<path d="M4 13v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6M12 16V3m-5 5 5-5 5 5"/>',
  download: '<path d="M3 16v3a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3M12 3v12m-5-5 5 5 5-5"/>',
  pill: '<path d="M4 12 12 4a5.7 5.7 0 0 1 8 8l-8 8a5.7 5.7 0 0 1-8-8Zm4-4 8 8"/>',
  bin: '<path d="M3 6h18m-15 0 1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7"/>',
  edit: '<path d="m15 5 4 4M4 16 17 3a2.8 2.8 0 0 1 4 4L8 20l-5 1Z"/>',
  menuClose: '<path d="m6 6 12 12M18 6 6 18"/>'
};
export function icon(name, extra = '') {
  return `<svg class="icon ${extra}" aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${drawings[name]}</svg>`;
}
