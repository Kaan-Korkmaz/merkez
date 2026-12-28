// Tek renkli çizgi ikonlar (currentColor) — proje kimliğine göre.
const yol = {
  korkmazgider: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18"/><path d="M16 14.5h2"/><path d="M6 6l9-3 1.5 3"/>',
  bpt: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  wtiffy: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M3 8l2.5-4h13L21 8"/><path d="M8 4l-2 4M13 4l-2 4M18 4l-2 4"/>',
  awkward: '<path d="M6 3h11a2 2 0 0 1 2 2v13"/><path d="M6 3a2 2 0 0 0-2 2v1h3"/><path d="M7 6v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-1H10"/><path d="M10 9h6M10 12.5h6"/>',
  eticaret: '<path d="M3 4h2.5l2.2 10.5h10.3L20 7H6.6"/><circle cx="9.5" cy="19" r="1.4"/><circle cx="16.5" cy="19" r="1.4"/>',
  mailer: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3.5 7l8.5 6 8.5-6"/>',
  oyun: '<path d="M7 8h10a4 4 0 0 1 4 4.5l-.6 3.4a2.5 2.5 0 0 1-4.3 1.2L14.5 15h-5l-1.6 2.1a2.5 2.5 0 0 1-4.3-1.2L3 12.5A4 4 0 0 1 7 8z"/><path d="M8 11v3M6.5 12.5h3"/><circle cx="15.5" cy="12" r=".6"/><circle cx="17.2" cy="13.6" r=".6"/>',
  apptech: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M10.5 9.5v5l4.5-2.5z"/><path d="M10.5 18.5h3"/>',
  sistem: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M9 20h6M12 16v4"/>',
  molam: '<circle cx="12" cy="12" r="8.5" stroke-dasharray="4.9 1.77"/><path d="M12 7.5V12l3 1.8"/>',
  sekreter: '<path d="M4 13.5V7a2.5 2.5 0 0 1 2.5-2.5h11A2.5 2.5 0 0 1 20 7v6.5"/><path d="M4 13.5h4.5l1.5 2.5h4l1.5-2.5H20V17a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17z"/><path d="M8.5 8.5h7"/>',
  gm: '<rect x="3" y="7.5" width="18" height="12" rx="2.5"/><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5"/><path d="M3 12.5h18"/>',
  ara: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  mik: '<path d="M12 3.5a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0v-5a3 3 0 0 0-3-3zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.8"/>',
  klasor: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  terminal: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M7 9.5l3 2.5-3 2.5M12.5 15h4.5"/>',
  ev: '<path d="M4 11l8-7 8 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
  oynat: '<path d="M8 5.5v13l10.5-6.5z"/>',
  hepsi: '<path d="M5 6v12l7-6z"/><path d="M12 6v12l7-6z"/>',
  sohbet: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 3.5V16A2.5 2.5 0 0 1 4 13.5z"/>',
  nabiz: '<path d="M3 12h4l2.5-6 4 12 2.5-6h5"/>',
  rapor: '<path d="M6 3.5h9l3 3V20.5H6z"/><path d="M9 10h6M9 13.5h6M9 17h3.5"/>',
  atac: '<path d="M20 11.5l-7.8 7.8a5 5 0 0 1-7.1-7.1l8.2-8.2a3.4 3.4 0 0 1 4.8 4.8l-8.1 8.1a1.8 1.8 0 0 1-2.5-2.5l7.3-7.3"/>',
  oneri: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5.9 1.2.9 2V16h5.4v-.2c0-.8.3-1.5.9-2A6 6 0 0 0 12 3z"/>',
};

// Merkez logosu: ortasında buluşan M; nokta merkezin kendisi.
export const LOGO = '<svg class="logo" viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="altin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6d98f"/><stop offset="1" stop-color="#c8923c"/></linearGradient></defs><g fill="none" stroke="url(#altin)" stroke-width="5" stroke-linejoin="miter"><path d="M5.5 43V20.5L24 36l18.5-15.5V43"/><path d="M5.5 14V8L24 23.5 42.5 8v6"/></g></svg>';

export function ikon(ad, sinif = '') {
  const ic = yol[ad] ?? '<circle cx="12" cy="12" r="8"/>';
  return `<svg class="ikon ${sinif}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ic}</svg>`;
}
