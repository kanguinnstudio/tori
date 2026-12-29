/* The app's icons (Ui.kt Ic): 24 grid, 1.8 stroke, square ends, mitred corners. [mirror]: turned round in Arabic. */
const P = {
  back: ['M15 18l-6-6 6-6', 1], chev: ['M9 6l6 6-6 6', 1], play: ['M7 4l13 8-13 8z', 0, 1], undo: ['M9 14L4 9l5-5M4 9h12v11h-5'], redo: ['M15 14l5-5-5-5M20 9H8v11h5'],
  bulb: ['M7 3h10v9l-3 4h-4l-3-4zM10 19h4M10.5 22h3'], book: ['M2 5h7l3 2v14l-3-2H2zM22 5h-7l-3 2v14l3-2h7z'], user: ['M8 3h8v8H8zM4 21v-4l3-3h10l3 3v4'], trio: ['M3 9h5v6H3zM9.5 9h5v6h-5zM16 9h5v6h-5z'],
  sliders: ['M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6'], check: ['M20 6L9 17l-5-5'], x: ['M18 6L6 18M6 6l12 12'], eye: ['M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z'],
  grid: ['M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18'], restart: ['M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5'], out: ['M4 12v9h16v-9M16 6l-4-4-4 4M12 2v13'], backspace: ['M22 5H9l-6 7 6 7h13zM17 9l-5 6M12 9l5 6'], pencil: ['M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4'],
  checkOne: ['M4 4h16v16H4zM8 12.5l2.7 2.7L16 9.5'], checks: ['M18 6L7 17l-5-5M22 10l-7.5 7.5L13 16'], many: ['M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4z'], eraser: ['M20 20H9L3.5 14.5 13.5 4.5l6 6L11 19'], spark: ['M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6'],
  cal: ['M3 4h18v18H3zM16 2v4M8 2v4M3 10h18'], sun: ['M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4'], shield: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'], stack: ['M12 2l10 5-10 5L2 7zM2 17l10 5 10-5M2 12l10 5 10-5'], bolt: ['M13 2L3 14h9l-1 8 10-12h-9z'], sunrise: ['M12 2v6M4.9 10.9l1.4 1.4M2 18h20M17.7 12.3l1.4-1.4M8 18a4 4 0 0 1 8 0'], moon: ['M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z'], trophy: ['M7 4h10v6l-2 4H9l-2-4zM7 6H4v3l3 2M17 6h3v3l-3 2M12 14v4M8 20h8'],
  keys: ['M2 6h20v12H2zM6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10'], lock: ['M5 11h14v10H5zM8 11V6h8v5'], wing: ['M4 20V12L12 4H20L16 8H20L14 14H18L12 20Z'],
};
const FLAME = 'M13 1.5L18.5 8.5L19.5 14.5L16.5 21H7.5L4.5 15.5L6 10L8.5 13L9.5 6.5ZM12.44 10.28L14.86 13.36L15.30 16L13.98 18.86L10.02 18.86L8.70 16.44L9.36 14.02L10.46 15.34L10.90 12.48Z';
export function icon(n, size = 22, cls = '') {
  const a = `width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"`;
  if (n === 'pause') return `<svg ${a} class="i ${cls}" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>`;
  if (n === 'more') return `<svg ${a} class="i ${cls}" fill="currentColor"><path d="M2 9.5h5v5H2zM9.5 9.5h5v5h-5zM17 9.5h5v5h-5z"/></svg>`;
  if (n === 'flame') return `<svg ${a} class="i ${cls}" fill="currentColor"><path fill-rule="evenodd" d="${FLAME}"/></svg>`;
  if (n === 'flameLine') return `<svg ${a} class="i ${cls}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="miter"><path d="${FLAME.split('ZM')[0]}Z"/></svg>`;
  if (n === 'feather') return `<svg ${a} class="i ${cls}" fill="none" stroke="currentColor"><path stroke-width="2" d="M20 4L9.6 6.4L7.2 16.8L17.6 14.4Z"/><path stroke-width="1.1" d="M3.5 20.5L20 4"/></svg>`;
  const [d, m] = P[n];
  return `<svg ${a} class="i ${m ? 'turn ' : ''}${cls}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" stroke-linejoin="miter"><path d="${d}"/></svg>`;
}
