/** Small hand-drawn SVG icons. They use `currentColor` or fixed friendly colors. */

function svg(body: string, size = 22): string {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" focusable="false">${body}</svg>`;
}

export const ICONS = {
  star: svg(
    '<path d="M12 2.8l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.6l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z" fill="#F9C846" stroke="#D9A21E" stroke-width="1.2" stroke-linejoin="round"/>',
  ),
  trophy: svg(
    '<path d="M7 3.5h10v4.2a5 5 0 0 1-10 0z" fill="#F7A93B" stroke="#C97C12" stroke-width="1.2" stroke-linejoin="round"/><path d="M7 5H4.2a3 3 0 0 0 3.2 4.3M17 5h2.8a3 3 0 0 1-3.2 4.3" fill="none" stroke="#C97C12" stroke-width="1.4" stroke-linecap="round"/><path d="M10.5 12.5h3l.6 4h-4.2z" fill="#F7A93B"/><rect x="7.5" y="16.5" width="9" height="3.5" rx="1.5" fill="#B98250"/>',
  ),
  seed: svg(
    '<path d="M12 21c-4.2-1.6-5.6-6.4-.2-12.6C17.6 14.6 16.4 19.4 12 21z" fill="#C8955A" stroke="#93622F" stroke-width="1.2"/><path d="M12 9V4.5" stroke="#5DAE5B" stroke-width="1.8" stroke-linecap="round"/><path d="M12 6c1.8-2.6 4.6-2.4 5.4-2-0.4 2.2-2.8 3.6-5.4 2z" fill="#6CC86A"/>',
  ),
  menu: svg(
    '<path d="M5 7h14M5 12h14M5 17h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/>',
  ),
  settings: svg(
    '<path d="M4 7h9M17 7h3M4 17h3M11 17h9" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/><circle cx="15" cy="7" r="2.4" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="9" cy="17" r="2.4" fill="none" stroke="currentColor" stroke-width="2.2"/>',
  ),
  flame: svg(
    '<path d="M12 21.5c-4 0-6.5-2.6-6.5-6.2 0-3.2 2.2-5 3.4-7.6.6 1.8 1.6 2.8 2.6 3.2-.2-3.4 1.2-6.4 3.6-8.4.2 3.2 1.6 5 2.8 6.8 1 1.6 1.6 3.4 1.6 5.4 0 3.8-3 6.8-7.5 6.8z" fill="#F79A4D" stroke="#D2621B" stroke-width="1.1" stroke-linejoin="round"/><path d="M12 21c-1.8 0-3-1.2-3-2.8 0-1.6 1.2-2.6 2-3.8.6 1 1.4 1.4 2.2 1.6.4-.8.8-1.4.8-2.2 1 1 1.8 2.4 1.8 3.8 0 2-1.6 3.4-3.8 3.4z" fill="#F9C846"/>',
  ),
  wateringCan: svg(
    '<path d="M5 9.5h9.5v8.2a1.8 1.8 0 0 1-1.8 1.8H6.8A1.8 1.8 0 0 1 5 17.7z" fill="#5AB0F0" stroke="#2F7FC0" stroke-width="1.2"/><path d="M14.5 11.5l5-3.5.8 1.2-4.8 4.6" fill="#5AB0F0" stroke="#2F7FC0" stroke-width="1.2" stroke-linejoin="round"/><path d="M6.5 9.5a3.5 3.5 0 0 1 6.5 0" fill="none" stroke="#2F7FC0" stroke-width="1.4"/><circle cx="21" cy="7" r=".8" fill="#5AB0F0"/><circle cx="21.8" cy="9.2" r=".7" fill="#5AB0F0"/>',
  ),
  lines: svg(
    '<rect x="3" y="5" width="18" height="5" rx="2" fill="#6CC86A" stroke="#479C47" stroke-width="1.2"/><rect x="3" y="14" width="18" height="5" rx="2" fill="#5AB0F0" stroke="#2F7FC0" stroke-width="1.2"/>',
  ),
  moves: svg(
    '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9" fill="none" stroke="#8C5A32" stroke-width="1.8" stroke-linecap="round"/><path d="M9.5 18.5h5l-2.5-2.5z" fill="#F9C846"/>',
  ),
  map: svg(
    '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="#C9E7B6" stroke="#5DAE5B" stroke-width="1.4" stroke-linejoin="round"/><path d="M9 4v14M15 6v14" stroke="#5DAE5B" stroke-width="1.4"/>',
  ),
  lock: svg(
    '<rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="#B9B3A8" stroke="#7F786D" stroke-width="1.2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="#7F786D" stroke-width="1.8"/>',
  ),
  shovel: svg(
    '<path d="M16.5 3.5l4 4-2 2-4-4z" fill="#BC8552" stroke="#8C5A32" stroke-width="1.2" stroke-linejoin="round"/><path d="M15.5 6.5l-6 6" stroke="#8C5A32" stroke-width="2.2" stroke-linecap="round"/><path d="M10.5 10.5l3 3-4.5 5.5c-1.6 1.6-4.2 1.6-5.6 0-1.6-1.6-1.6-4 0-5.6z" fill="#B5C2CC" stroke="#6F7E8A" stroke-width="1.2" stroke-linejoin="round"/>',
  ),
  rake: svg(
    '<path d="M12 21V9" stroke="#BC8552" stroke-width="2.2" stroke-linecap="round"/><path d="M4 9h16" stroke="#6F7E8A" stroke-width="2.4" stroke-linecap="round"/><path d="M5 9v4M9 9v4M13 9v4M17 9v4M20 9v4" stroke="#6F7E8A" stroke-width="1.8" stroke-linecap="round"/>',
  ),
  sunbeam: svg(
    '<circle cx="12" cy="12" r="4.6" fill="#F9C846" stroke="#D9A21E" stroke-width="1.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" stroke="#F79A4D" stroke-width="1.8" stroke-linecap="round"/>',
  ),
  replant: svg(
    '<path d="M12 21v-7" stroke="#5DAE5B" stroke-width="2" stroke-linecap="round"/><path d="M12 15c-3.6 0-5.6-2.4-5.4-5.6 3.4 0 5.4 2 5.4 5.6zM12 13c0-3.6 2-6 5.6-6 .2 3.4-2 6-5.6 6z" fill="#6CC86A" stroke="#479C47" stroke-width="1.1"/><path d="M4 21h16" stroke="#8C5A32" stroke-width="2" stroke-linecap="round"/><path d="M19 3.5a4 4 0 0 1 1.2 4.6M20.6 4.6l-.4 3.5-3.3-.9" fill="none" stroke="#5AB0F0" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
  ),
  bench: svg(
    '<rect x="3" y="9" width="18" height="3" rx="1" fill="#BC8552" stroke="#8C5A32" stroke-width="1"/><rect x="3" y="13.5" width="18" height="3" rx="1" fill="#D6A26C" stroke="#8C5A32" stroke-width="1"/><path d="M5 16.5v4M19 16.5v4" stroke="#55361F" stroke-width="2" stroke-linecap="round"/>',
  ),
  lantern: svg(
    '<path d="M12 2.5v2.5" stroke="#55361F" stroke-width="1.6" stroke-linecap="round"/><path d="M8 7h8l-1 9H9z" fill="#F9C846" stroke="#55361F" stroke-width="1.3" stroke-linejoin="round"/><path d="M7 5h10v2H7zM8.5 16h7v3h-7z" fill="#3A4A44"/><circle cx="12" cy="11.5" r="1.8" fill="#FFF4CF"/>',
  ),
  birdhouse: svg(
    '<path d="M12 3l8 6H4z" fill="#F27BA5" stroke="#C24F78" stroke-width="1.2" stroke-linejoin="round"/><rect x="6" y="9" width="12" height="9" fill="#D6A26C" stroke="#8C5A32" stroke-width="1.2"/><circle cx="12" cy="13" r="2" fill="#55361F"/><path d="M12 18v4" stroke="#8C5A32" stroke-width="2"/>',
  ),
  fountain: svg(
    '<path d="M4 15h16l-2 5H6z" fill="#B5C2CC" stroke="#6F7E8A" stroke-width="1.2" stroke-linejoin="round"/><path d="M9 15V11h6v4" fill="#C9D3DA" stroke="#6F7E8A" stroke-width="1.2"/><path d="M12 11c0-3 0-5 0-7M12 6c-2 0-4 2-4 4M12 6c2 0 4 2 4 4" fill="none" stroke="#5AB0F0" stroke-width="1.6" stroke-linecap="round"/>',
  ),
  steppingStones: svg(
    '<ellipse cx="7" cy="18" rx="4" ry="2.4" fill="#B5AFA6" stroke="#8D877E" stroke-width="1.1"/><ellipse cx="14" cy="12.5" rx="3.6" ry="2.2" fill="#C9C4BC" stroke="#8D877E" stroke-width="1.1"/><ellipse cx="18.5" cy="6.5" rx="3" ry="1.9" fill="#B5AFA6" stroke="#8D877E" stroke-width="1.1"/>',
  ),
  stoneHedgehog: svg(
    '<path d="M4 17c0-5 4-9 9-9 4 0 7 3 7 7v2z" fill="#A49E94" stroke="#6E6860" stroke-width="1.2"/><path d="M6 12l-1-2M9 9.5l-.5-2.5M12.5 8.5V6M16 9l1-2" stroke="#6E6860" stroke-width="1.3" stroke-linecap="round"/><circle cx="18" cy="14" r="1" fill="#3A3530"/><circle cx="20.6" cy="16" r="1" fill="#3A3530"/>',
  ),
  chest: svg(
    '<path d="M3 11V8.5A4.5 4.5 0 0 1 7.5 4h9A4.5 4.5 0 0 1 21 8.5V11z" fill="#F5C033" stroke="#A9720C" stroke-width="1.2"/><rect x="3" y="11" width="18" height="9" rx="2" fill="#F5C033" stroke="#A9720C" stroke-width="1.2"/><rect x="10" y="10" width="4" height="4" rx="1" fill="#FFE58A" stroke="#A9720C" stroke-width="1"/>',
  ),
} as const;

export type IconName = keyof typeof ICONS;
