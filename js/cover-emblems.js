/* =====================================================================
   Notestory — Stylized Vector Cover Emblems (Natural Phenomena & Classics)
   Crisp inline SVG inheriting currentColor (--cover-ink) for foil look.
   Zero external dependencies, CSP-safe, backward-compatible with Unicode.
   ===================================================================== */

const SVG_OPEN =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="1em" height="1em" shape-rendering="geometricPrecision" class="cover-emblem-svg" aria-hidden="true">';

export const SVG_EMBLEMS = [
  // ---- Natural Phenomena (Tự nhiên) ----
  {
    id: 'svg:fire',
    cat: 'elements',
    label: 'Lửa',
    body:
      '<path d="M16 3c1.6 4.4 6.8 7.5 6.8 14.1a6.8 6.8 0 0 1-13.6 0c0-2.6 1.1-4.8 2.4-6.4.2 2 1.2 3.1 2.2 3.4-.6-3.7.7-7.8 2.2-11.1z" fill="currentColor" opacity="0.92"/>' +
      '<path d="M16 14.2c1.2 2.2 3 3.8 3 6.2a3 3 0 0 1-6 0c0-1.9 1.2-3.7 3-6.2z" fill="var(--cover-base, #1f2630)" opacity="0.58"/>' +
      '<path d="M16 26.8c2.6 0 4.6-1.4 5.5-3.4" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" opacity="0.55"/>',
  },
  {
    id: 'svg:wind',
    cat: 'elements',
    label: 'Gió',
    body:
      '<path d="M4 12.2h16.6a3.2 3.2 0 1 0-3-4.3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M4 17.2h20.4a3.4 3.4 0 1 1-3.1 4.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M7.5 22.2h8.2a2.2 2.2 0 1 1-2.1 2.9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity="0.82"/>',
  },
  {
    id: 'svg:water',
    cat: 'elements',
    label: 'Nước',
    body:
      '<path d="M16 3.5c3.8 6 8.5 11.2 8.5 16a8.5 8.5 0 0 1-17 0c0-4.8 4.7-10 8.5-16z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M12.2 18.8a4.2 4.2 0 0 0 3.8 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
      '<path d="M16 8.6c2.2 3.4 4.8 6.4 4.8 9.2a4.8 4.8 0 0 1-1.5 3.5" fill="currentColor" opacity="0.22"/>',
  },
  {
    id: 'svg:wave',
    cat: 'elements',
    label: 'Sóng biển',
    body:
      '<path d="M3 16c2.8-5.5 6.8-8.2 10.6-7.6 3.2.5 5 3.4 3.2 5.4-1.4 1.5-3.8.5-3.6-1.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M3 20.5c3.2-2.6 6.4-2.6 9.6 0s6.4 2.6 9.6 0c2.2-1.8 4.5-2.2 6.8-.9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M4.5 25c2.9-1.8 5.8-1.8 8.7 0s5.8 1.8 8.7 0c1.9-1.2 3.7-1.6 5.6-1" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.72"/>',
  },
  {
    id: 'svg:lightning',
    cat: 'elements',
    label: 'Sấm sét',
    body:
      '<path d="M18.6 3.2 8.2 17h6.9l-2 11.8L24.2 14h-7.2l1.6-10.8z" fill="currentColor" stroke="currentColor" stroke-width="0.9" stroke-linejoin="round"/>' +
      '<path d="M7 9.5 4.8 11.7M25 20.5l2.2-2.2M24.2 7.5 26.8 6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity="0.7"/>',
  },
  {
    id: 'svg:rain',
    cat: 'elements',
    label: 'Mưa',
    body:
      '<path d="M8.5 17.5h15.2a4.3 4.3 0 0 0 .5-8.6 6 6 0 0 0-11.5-1.5A4.6 4.6 0 0 0 8.5 17.5z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>' +
      '<path d="M11 21l-1.5 4.2M16.5 21L15 26.2M22 21l-1.5 4.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  },
  {
    id: 'svg:snow',
    cat: 'elements',
    label: 'Bông tuyết',
    body:
      '<path d="M16 3v26M4.7 9.5l22.6 13M27.3 9.5l-22.6 13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
      '<path d="M13 6.2L16 9l3-2.8M13 25.8L16 23l3 2.8M6.5 14l3.5-.7-1-3.4M25.5 18l-3.5.7 1 3.4M23 10l-.8 3.5 3.4 1M9 22l.8-3.5-3.4-1" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  {
    id: 'svg:mountain',
    cat: 'elements',
    label: 'Núi non',
    body:
      '<path d="M3 24.5l8.8-14 4.8 7 3.4-5 9 12z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>' +
      '<path d="M9.6 14l2.2 1.8 2.4-1.6M18 15.6l2 1.6 2-1.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>' +
      '<circle cx="22.8" cy="7.2" r="2.6" fill="none" stroke="currentColor" stroke-width="1.5"/>',
  },
  {
    id: 'svg:leaf',
    cat: 'elements',
    label: 'Lá cây',
    body:
      '<path d="M26 6C14 6 6.8 11.4 6.8 21.8c0 1.4.2 2.8.6 4.2 1.4.4 2.8.6 4.2.6C22 26.6 26 18.8 26 6z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>' +
      '<path d="M5.5 26.5C11 21 17 15 24 8.2M12.5 19.6l4.8-.6M15.8 16.2l.4-4.6M11.6 14.8l4.5.4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
  },
  {
    id: 'svg:tree',
    cat: 'elements',
    label: 'Rừng thông',
    body:
      '<path d="M16 4l6.2 8.2h-3l4.6 6.4h-3.4l4.4 6.2H7.2l4.4-6.2H8.2l4.6-6.4h-3z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>' +
      '<path d="M16 24.8v4M12.5 28.8h7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  },
  {
    id: 'svg:sprout',
    cat: 'elements',
    label: 'Mầm xanh',
    body:
      '<path d="M16 27V14.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>' +
      '<path d="M16 15.5c0-5-3.8-8.2-9-8.2 0 5.2 3.2 8.2 9 8.2z" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>' +
      '<path d="M16 17.8c0-4.4 3.4-7.4 8.5-7.4 0 4.6-3 7.4-8.5 7.4z" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>' +
      '<path d="M10.5 27h11" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  },
  {
    id: 'svg:rainbow',
    cat: 'elements',
    label: 'Cầu vồng',
    body:
      '<path d="M4.5 22.5a11.5 11.5 0 0 1 23 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M8.5 22.5a7.5 7.5 0 0 1 15 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity="0.82"/>' +
      '<path d="M12.2 22.5a3.8 3.8 0 0 1 7.6 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity="0.65"/>',
  },
  {
    id: 'svg:tornado',
    cat: 'elements',
    label: 'Lốc xoáy',
    body:
      '<ellipse cx="16" cy="7.5" rx="10.5" ry="2.8" fill="none" stroke="currentColor" stroke-width="1.8"/>' +
      '<path d="M7.5 12.6c3.2 1.8 13.8 1.8 17 0M10.2 17.6c2.6 1.4 9 1.4 11.6 0M12.6 22.4c1.6 1 5.2 1 6.8 0M15.4 26.8c1.2.4 2.4.2 3-.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  },
  {
    id: 'svg:aurora',
    cat: 'elements',
    label: 'Cực quang',
    body:
      '<path d="M4 21.5c3.5-8 7.5-9.5 11-4.5s7 3 13-8.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M4.5 26c4.2-6 8.5-7 11.5-2.6s6.5 1.8 11.5-6.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.65"/>' +
      '<path d="M10 8l.7 1.8L12.5 10l-1.8.7L10 12.5l-.7-1.8L7.5 10l1.8-.7zM21.5 5l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5z" fill="currentColor"/>',
  },
  {
    id: 'svg:volcano',
    cat: 'elements',
    label: 'Núi lửa',
    body:
      '<path d="M4.2 26l7.6-12.2h8.4L27.8 26z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>' +
      '<path d="M13 13.8c.8 2.2 1.6 3.8 1.6 5.6M18.6 13.8c-.6 1.8-1 3.4-.6 5.2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>' +
      '<path d="M16 10.6V6M12.6 11l-2.4-3M19.4 11l2.4-3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  },
  {
    id: 'svg:mist',
    cat: 'elements',
    label: 'Sương mù',
    body:
      '<path d="M11 13.5a5 5 0 0 1 10 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
      '<path d="M4.5 16.5h23M7.5 21h17M10.5 25.5h11" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>' +
      '<path d="M16 4.8v2.2M8.8 7.8l1.6 1.6M23.2 7.8l-1.6 1.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity="0.72"/>',
  },

  // ---- Stylized Classics (Cách điệu) ----
  {
    id: 'svg:quill',
    cat: 'stylized',
    label: 'Bút lông cách điệu',
    body:
      '<path d="M25.5 5.2c-6.8.4-12.8 4.4-15.4 11.4l-.9 2.6 4.2-1.2c6.8-2.2 11.5-6.6 12.1-12.8z" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M6.2 26.8 22.8 8.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
      '<path d="M14.2 17.8l-1-3.2M18.2 13.6l-.8-3" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" opacity="0.72"/>' +
      '<path d="M5.5 27.2h12.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" opacity="0.58"/>',
  },
  {
    id: 'svg:sun',
    cat: 'stylized',
    label: 'Mặt trời cách điệu',
    body:
      '<circle cx="16" cy="16" r="5.6" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.8"/>' +
      '<circle cx="16" cy="16" r="2.2" fill="currentColor"/>' +
      '<path d="M16 3.2v4M16 24.8v4M3.2 16h4M24.8 16h4M7 7l2.8 2.8M22.2 22.2L25 25M25 7l-2.8 2.8M9.8 22.2L7 25" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>' +
      '<path d="M16 6.2l.8 2.2-.8 0zM16 25.8l.8-2.2-.8 0z" fill="currentColor" opacity="0.6"/>',
  },
  {
    id: 'svg:moon',
    cat: 'stylized',
    label: 'Trăng lưỡi liềm cách điệu',
    body:
      '<path d="M21.8 20.6A8.8 8.8 0 0 1 11.4 10.2 9.2 9.2 0 1 0 21.8 20.6z" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M21.8 7.2l.9 2.2 2.3.9-2.3.9-.9 2.3-.9-2.3-2.2-.9 2.2-.9z" fill="currentColor"/>' +
      '<circle cx="24.2" cy="16.2" r="1.1" fill="currentColor" opacity="0.75"/>',
  },
  {
    id: 'svg:star',
    cat: 'stylized',
    label: 'Sao tám cánh',
    body:
      '<path d="M16 2.8l2.5 8.8 8.7 2.4-8.7 2.5-2.5 8.7-2.5-8.7-8.7-2.5 8.7-2.4z" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M16 6.5l1.4 5.2 5.2 1.4-5.2 1.4-1.4 5.2-1.4-5.2-5.2-1.4 5.2-1.4z" fill="currentColor" opacity="0.72"/>' +
      '<path d="M8.8 7.2l1.8 1.8M23.2 7.2l-1.8 1.8M8.8 21.8l1.8-1.8M23.2 21.8l-1.8-1.8" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" opacity="0.65"/>',
  },
  {
    id: 'svg:lotus',
    cat: 'stylized',
    label: 'Hoa sen cách điệu',
    body:
      '<path d="M16 6.2c3.2 4.2 3.8 8.8 0 14.2-3.8-5.4-3.2-10 0-14.2z" fill="currentColor" fill-opacity="0.26" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>' +
      '<path d="M16 20.4c-5.4-.4-9.2-3.6-10.2-9 4.2.8 7.6 3.2 10.2 9zM16 20.4c5.4-.4 9.2-3.6 10.2-9-4.2.8-7.6 3.2-10.2 9z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M5 23.6c3.8-.6 7.4-.2 11 1.4 3.6-1.6 7.2-2 11-1.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  },
  {
    id: 'svg:treble',
    cat: 'stylized',
    label: 'Khóa son cách điệu',
    body:
      '<path d="M16.8 27.6c-1.8 0-3-1.1-3-2.5 0-1.2.9-2 2.1-2s2 .8 2 1.8M17.2 25.4V5.6c0-1.6 2.8-2.2 2.8.8 0 3.2-6.6 6.4-6.6 11.4 0 3.2 2.6 5.2 5.4 5.2 2.6 0 4.4-1.8 4.4-4 0-2.4-1.8-4-4-4-1.6 0-2.8.8-3.4 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  {
    id: 'svg:crown',
    cat: 'stylized',
    label: 'Vương miện cách điệu',
    body:
      '<path d="M4.8 22.8L3.6 10.4l6.8 5.4L16 6.8l5.6 9 6.8-5.4-1.2 12.4z" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M6.4 26h19.2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>' +
      '<circle cx="16" cy="18.2" r="1.4" fill="currentColor"/>',
  },
  {
    id: 'svg:compass',
    cat: 'stylized',
    label: 'La bàn cổ điển',
    body:
      '<circle cx="16" cy="16" r="11" fill="none" stroke="currentColor" stroke-width="1.6"/>' +
      '<path d="M16 7.2l2.6 7.4L24.8 16l-6.2 1.4L16 24.8l-2.6-7.4L7.2 16l6.2-1.4z" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>' +
      '<path d="M16 7.2l2.6 7.4L16 16z" fill="currentColor"/>' +
      '<circle cx="16" cy="16" r="1.5" fill="var(--cover-base, #1f2630)" stroke="currentColor" stroke-width="1"/>',
  },
  {
    id: 'svg:infinity',
    cat: 'stylized',
    label: 'Vô cực cách điệu',
    body:
      '<path d="M16 16c-2.6-3.8-4.8-5.4-7.6-5.4a5.4 5.4 0 0 0 0 10.8c2.8 0 5-1.6 7.6-5.4s4.8-5.4 7.6-5.4a5.4 5.4 0 0 1 0 10.8c-2.8 0-5-1.6-7.6-5.4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
      '<circle cx="16" cy="7.2" r="1.2" fill="currentColor" opacity="0.7"/><circle cx="16" cy="24.8" r="1.2" fill="currentColor" opacity="0.7"/>',
  },
  {
    id: 'svg:fleur',
    cat: 'stylized',
    label: 'Hoa bách hợp',
    body:
      '<path d="M16 4c2.8 4.4 3 9 0 14-3-5-2.8-9.6 0-14z" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M16 18c-3.8-4.4-9-4.6-9.8 0-.4 2.4 1.8 4 4.2 3.2M16 18c3.8-4.4 9-4.6 9.8 0 .4 2.4-1.8 4-4.2 3.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>' +
      '<path d="M10.5 21.8h11M16 18v9.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  },
  {
    id: 'svg:dragon_seal',
    cat: 'stylized',
    label: 'Ấn tròn Phương Đông',
    body:
      '<circle cx="16" cy="16" r="11.2" fill="none" stroke="currentColor" stroke-width="1.8"/>' +
      '<circle cx="16" cy="16" r="8.4" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="2.4 2.4"/>' +
      '<path d="M10.8 18.8c0-4.2 2.8-7.4 6.6-7.4 2.4 0 3.8 1.6 3.8 3.6 0 2.4-2.2 3.8-4.8 3.8h-2.8M14 12.2v10.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  },
  {
    id: 'svg:phoenix',
    cat: 'stylized',
    label: 'Đôi cánh văn chương',
    body:
      '<path d="M16 22.8C11.4 19 6 14 4.5 7.4c4 1.8 7.2 4.6 9.4 8.2M16 22.8c4.6-3.8 10-8.8 11.5-15.4-4 1.8-7.2 4.6-9.4 8.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M6.2 13.6c2.6.8 4.8 2.2 6.8 4.4M25.8 13.6c-2.6.8-4.8 2.2-6.8 4.4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>' +
      '<path d="M16 9.2l1.6 5.2-1.6 8.4-1.6-8.4z" fill="currentColor" opacity="0.72"/>',
  },
  {
    id: 'svg:key',
    cat: 'stylized',
    label: 'Chìa khóa cổ',
    body:
      '<circle cx="10.2" cy="16" r="5" fill="none" stroke="currentColor" stroke-width="1.9"/>' +
      '<circle cx="10.2" cy="16" r="1.6" fill="currentColor"/>' +
      '<path d="M15.2 16h12M23 16v4.6M26.2 16v3.4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  },
  {
    id: 'svg:anchor',
    cat: 'stylized',
    label: 'Mỏ neo cổ điển',
    body:
      '<circle cx="16" cy="7.2" r="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/>' +
      '<path d="M16 9.8v16.4M10.4 13.6h11.2M6.2 19.6a9.8 9.8 0 0 0 19.6 0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>' +
      '<path d="M4.8 20.6l1.4-2.8 2.6 1.6M27.2 20.6l-1.4-2.8-2.6 1.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  {
    id: 'svg:heart',
    cat: 'stylized',
    label: 'Trái tim cách điệu',
    body:
      '<path d="M16 26.2C9.6 21.8 4.8 17.6 4.8 12.2a5.8 5.8 0 0 1 11.2-2.2 5.8 5.8 0 0 1 11.2 2.2c0 5.4-4.8 9.6-11.2 14z" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M16 22.4c-3.8-2.8-6.4-5.4-6.4-8.8" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" opacity="0.72"/>',
  },
  {
    id: 'svg:hourglass',
    cat: 'stylized',
    label: 'Đồng hồ cát',
    body:
      '<path d="M8.5 5.2h15M8.5 26.8h15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M10.2 5.2v4.6c0 3 2.8 5 5.8 6.2 3-1.2 5.8-3.2 5.8-6.2V5.2M10.2 26.8v-4.6c0-3 2.8-5 5.8-6.2 3 1.2 5.8 3.2 5.8 6.2v4.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M12.2 25.4h7.6l-3.8-4.4z" fill="currentColor" opacity="0.78"/>',
  },
];

const EMBLEM_MAP = new Map(SVG_EMBLEMS.map((e) => [e.id, e]));

export function isSvgEmblem(val) {
  return typeof val === 'string' && val.startsWith('svg:') && EMBLEM_MAP.has(val);
}

export function getEmblemLabel(val) {
  const found = EMBLEM_MAP.get(val);
  if (found) return found.label;
  return val ? `Biểu tượng ${val}` : 'Không dùng logo';
}

export function renderEmblemNode(targetEl, emblemValue) {
  if (!targetEl) return;
  if (isSvgEmblem(emblemValue)) {
    const entry = EMBLEM_MAP.get(emblemValue);
    targetEl.replaceChildren();
    const tpl = document.createElement('template');
    tpl.innerHTML = `${SVG_OPEN}${entry.body}</svg>`;
    const svg = tpl.content.firstElementChild;
    if (svg) targetEl.appendChild(svg);
    targetEl.dataset.emblemKind = 'svg';
  } else {
    targetEl.replaceChildren();
    targetEl.textContent = emblemValue || '';
    delete targetEl.dataset.emblemKind;
  }
}

export function createEmblemElement(className, emblemValue, extraAttrs = {}) {
  const node = document.createElement(extraAttrs.tag || 'div');
  node.className = className;
  if (extraAttrs['aria-hidden']) node.setAttribute('aria-hidden', extraAttrs['aria-hidden']);
  if (emblemValue) {
    renderEmblemNode(node, emblemValue);
  } else {
    node.textContent = extraAttrs.emptyText ?? '';
  }
  return node;
}
