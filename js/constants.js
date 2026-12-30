export const STORAGE_KEY = 'butmuc_library_v1';
export const ACCOUNTS_KEY = 'butmuc_accounts_v1';
export const ACTIVE_ACCOUNT_KEY = 'butmuc_active_account_v1';
export const SAVE_DEBOUNCE_MS = 320;
export const READING_WPM = 220;
export const THEMES = ['light', 'sepia', 'dark', 'blue', 'yellow', 'lotus', 'green', 'orange', 'red'];
export const THEME_LABELS = {
  light: 'Tuyết trắng',
  sepia: 'Sen hồng',
  dark: 'Đêm muộn',
  blue: 'Băng xanh',
  yellow: 'Nắng mai',
  lotus: 'Tím chiều',
  green: 'Rừng thẳm',
  orange: 'Hoàng hôn',
  red: 'Lửa đỏ',
};
export const STATUS_LABELS = {
  draft: 'Nháp',
  revising: 'Đang sửa',
  done: 'Hoàn thành',
};
export const MOOD_LABELS = {
  empathy: 'Đồng cảm',
  warmth: 'Ấm áp',
  thanks: 'Cảm ơn đã kể',
  cheer: 'Tiếp tục nhé',
};
export const ANONYMOUS_LABEL = 'Người kể ẩn danh';

export const LANG_LABELS = {
  auto: 'Tự động nhận diện',
  vi: 'Tiếng Việt',
  en: 'Tiếng Anh',
  ja: 'Tiếng Nhật',
  ko: 'Tiếng Hàn',
  'zh-CN': 'Tiếng Trung Giản thể',
  'zh-TW': 'Tiếng Trung Phồn thể',
  fr: 'Tiếng Pháp',
  de: 'Tiếng Đức',
  it: 'Tiếng Ý',
  es: 'Tiếng Tây Ban Nha',
  pt: 'Tiếng Bồ Đào Nha',
  ru: 'Tiếng Nga',
  th: 'Tiếng Thái',
};

export const FONT_STACK_VARS = {
  cambria: 'var(--font-stack-cambria)',
  lora: 'var(--font-stack-lora)',
  merriweather: 'var(--font-stack-merriweather)',
  palatino: 'var(--font-stack-palatino)',
  bevietnam: 'var(--font-stack-bevietnam)',
  humanist: 'var(--font-stack-humanist)',
  mono: 'var(--font-stack-mono)',
  // Legacy aliases
  serif: 'var(--font-stack-cambria)',
  sans: 'var(--font-stack-bevietnam)',
};
export const DEFAULT_GENRES = [
  'Truyện ngắn',
  'Tiểu thuyết',
  'Tình cảm',
  'Đời thường',
  'Kỳ ảo / Huyền huyễn',
  'Khoa học viễn tưởng',
  'Trinh thám / Kinh dị',
  'Lịch sử / Cổ đại',
  'Phiêu lưu',
  'Tản văn / Hồi ký',
  'Khoa học – Kỹ thuật',
  'Xã hội – Nhân văn',
  'Khác',
];

// Backward-compatible mapper that merges overlapping / legacy genre names into DEFAULT_GENRES
export function normalizeGenre(raw) {
  const val = String(raw || '').trim();
  if (!val) return 'Truyện ngắn';
  if (DEFAULT_GENRES.includes(val)) return val;
  if (/^(Tình yêu|Lãng mạn|Ngôn tình)$/i.test(val)) return 'Tình cảm';
  if (/^(Tuổi mới lớn|Học đường|Nấu ăn & Ẩm thực|Ẩm thực|Chữa lành)$/i.test(val)) return 'Đời thường';
  if (/^(Sách khoa học|Bài báo khoa học|Phân tích khoa học|Khoa học tự nhiên|Y học & Sức khỏe|Công nghệ)$/i.test(val)) {
    return 'Khoa học – Kỹ thuật';
  }
  if (/^(Sách tôn giáo|Sách Xã hội – Nhân văn|Kinh tế|Chính trị|Chính trị & Quân sự|Khoa học xã hội|Tâm lý giáo dục|Tâm lý|Triết học)$/i.test(val)) {
    return 'Xã hội – Nhân văn';
  }
  return val;
}

export const CONTENT_TYPE_LABELS = {
  story: 'Truyện / Sáng tác',
  science_book: 'Sách KH – Kỹ thuật',
  science_article: 'Bài báo KH – Kỹ thuật',
  science_analysis: 'Phân tích KH – Kỹ thuật',
  religion_book: 'Sách Xã hội – Nhân văn',
};

// Consolidated Humanities & Social Sciences groups (merging Religions, Economics/Politics/Military, Psychology/Education, History/Philosophy, Society)
export const RELIGIONS = [
  'Tôn giáo & Tâm linh',
  'Kinh tế, Chính trị & Quân sự',
  'Tâm lý học & Giáo dục',
  'Lịch sử, Văn hóa & Triết học',
  'Xã hội học & Đời sống',
  'Liên ngành / Khác',
];

// Backward-compatible mapper for older saved religion / humanities labels
export function mapLegacyHumanitiesGroup(raw) {
  const val = String(raw || '').trim();
  if (!val) return RELIGIONS[0];
  if (RELIGIONS.includes(val)) return val;
  if (/Phật|Kitô|Hồi|Ấn Độ|Do Thái|Đạo giáo|Nho giáo|Thần đạo|Sikh|Tín ngưỡng|Tôn giáo/i.test(val)) return 'Tôn giáo & Tâm linh';
  if (/Kinh tế|Chính trị|Quân sự|Chính sách/i.test(val)) return 'Kinh tế, Chính trị & Quân sự';
  if (/Tâm lý|Giáo dục|Nhận thức/i.test(val)) return 'Tâm lý học & Giáo dục';
  if (/Lịch sử|Văn hóa|Triết học/i.test(val)) return 'Lịch sử, Văn hóa & Triết học';
  if (/Xã hội|Đời sống/i.test(val)) return 'Xã hội học & Đời sống';
  return 'Liên ngành / Khác';
}

// Backward-compatible mapper for older saved science fields
export function mapLegacyScienceField(raw) {
  const val = String(raw || '').trim();
  if (!val) return SCIENCE_FIELDS[0];
  if (SCIENCE_FIELDS.includes(val)) return val;
  if (/Vật lý|Thiên văn|Hóa học|Vật liệu|Khoa học tự nhiên/i.test(val)) return 'Khoa học tự nhiên';
  if (/Toán|Logic/i.test(val)) return 'Toán học & Logic';
  if (/Công nghệ|Trí tuệ nhân tạo|AI|CNTT/i.test(val)) return 'Công nghệ & Trí tuệ nhân tạo';
  if (/Kỹ thuật|Cơ khí|Điện/i.test(val)) return 'Kỹ thuật & Cơ khí – Điện tử';
  if (/Sinh học|Y học|Sức khỏe/i.test(val)) return 'Y học, Sinh học & Sức khỏe';
  if (/Trái Đất|Môi trường|Khí hậu/i.test(val)) return 'Trái Đất & Môi trường';
  return 'Liên ngành / Khác';
}

export function isScienceType(type) {
  return type === 'science_book' || type === 'science_article' || type === 'science_analysis';
}

export function isReligionType(type) {
  return type === 'religion_book';
}


// Consolidated Science & Engineering fields (8 cohesive STEM groups)
export const SCIENCE_FIELDS = [
  'Khoa học tự nhiên',
  'Toán học & Logic',
  'Công nghệ & Trí tuệ nhân tạo',
  'Kỹ thuật & Cơ khí – Điện tử',
  'Y học, Sinh học & Sức khỏe',
  'Trái Đất & Môi trường',
  'Khoa học ứng dụng & Đời sống',
  'Liên ngành / Khác',
];


export const COVER_SWATCHES = [
  '#2f5d62', '#1e4d5e', '#275c94', '#1d3557', '#35457a', '#4f5d95',
  '#633b8a', '#7c2d5c', '#8c3c4b', '#9e2a2b', '#b5542b', '#9a4916',
  '#7a580e', '#b08948', '#2b663f', '#4f6d5a', '#4a3f35', '#1f242c',
];

export const COVER_ACCENT_SWATCHES = [
  '#f8eed4', '#ffffff', '#e8d5a3', '#d4af37', '#e6c2b4', '#c9d6e3',
  '#d8e8dc', '#f5d0c5', '#c8a982', '#3a322c', '#1f2630', '#0f172a',
];
// Categorized cover logos: classic literary symbols + weather, personal items, electronics, people, animals, emoji expressions.
export const COVER_EMBLEM_CATEGORIES = [
  {
    id: 'elements',
    label: 'Tự nhiên',
    items: [
      'svg:fire', 'svg:wind', 'svg:water', 'svg:wave', 'svg:lightning', 'svg:rain',
      'svg:snow', 'svg:mountain', 'svg:leaf', 'svg:tree', 'svg:sprout', 'svg:rainbow',
      'svg:tornado', 'svg:aurora', 'svg:volcano', 'svg:mist',
    ],
  },
  {
    id: 'stylized',
    label: 'Cách điệu',
    items: [
      'svg:quill', 'svg:sun', 'svg:moon', 'svg:star', 'svg:lotus', 'svg:treble',
      'svg:crown', 'svg:compass', 'svg:infinity', 'svg:fleur', 'svg:dragon_seal', 'svg:phoenix',
      'svg:key', 'svg:anchor', 'svg:heart', 'svg:hourglass',
    ],
  },
  {
    id: 'classic',
    label: 'Cổ điển',
    items: [
      // Writing & literary ornaments
      '✒', '✎', '§', '¶', '❝', '❦', '※', '✠', '⚜', '♛',
      // Stars & geometry
      '✦', '✧', '★', '☆', '✶', '✸', '✺', '❖', '◈', '◇', '◎', '∞',
      // Sun, moon & celestial
      '☼', '☀︎', '☽', '☾', '◐', '☄',
      // Music notes & treble clef
      '♪', '♫', '♬', '𝄞', '♭', '♯',
      // Classic floral, heart & motifs
      '❀', '✿', '❁', '✾', '♡', '♥︎', '⚛', '∑', '∆', '⚖', '⚑', '⚓︎',
    ],
  },
  {
    id: 'weather',
    label: 'Thời tiết',
    items: ['☀', '🌤', '⛅', '🌧', '⛈', '🌈', '❄', '☁', '☾', '⭐', '🌊', '🍂', '🌸', '🌺', '🍀', '🌿', '🌲', '⛰'],
  },
  {
    id: 'personal',
    label: 'Vật dụng',
    items: ['📚', '📖', '📝', '☕', '🍵', '🔑', '🎒', '👓', '⌚', '🕯', '🧭', '✉️', '🎁', '☂️', '🎸', '🎨', '📷', '💍'],
  },
  {
    id: 'tech',
    label: 'Điện tử',
    items: ['💻', '📱', '🖥', '⌨️', '🎧', '🎤', '🎮', '🕹', '📺', '📻', '🔋', '💡', '🔌', '🛰', '🚀', '🤖', '💾', '📡'],
  },
  {
    id: 'people',
    label: 'Con người',
    items: ['🧑', '👧', '👦', '👩', '👨', '👵', '👴', '👨‍🎓', '👩‍⚕️', '👨‍🔬', '👩‍🎨', '👨‍🍳', '🧑‍🚀', '🤝', '🙌', '👏', '🧠', '❤'],
  },
  {
    id: 'animals',
    label: 'Động vật',
    items: ['🐱', '🐶', '🦊', '🐻', '🐼', '🐰', '🦋', '🐦', '🦉', '🐬', '🐳', '🐢', '🦌', '🐴', '🐺', '🐝', '🦚', '🐉'],
  },
  {
    id: 'mood',
    label: 'Biểu cảm',
    items: ['😊', '🥰', '😂', '😌', '🤔', '😮', '😢', '🥺', '😴', '😎', '😇', '🤗', '🤩', '😭', '🥳', '🙏', '✨', '🔥'],
  },
];

export const COVER_POSITIONS = ['top-left', 'top-center', 'top-right', 'bottom-left', 'center', 'bottom-right'];

// Display typefaces for cover titles (Google Fonts, all with Vietnamese glyphs).
export const COVER_TITLE_FONTS = [
  'default',
  'playfair-sc',
  'cormorant-sc',
  'playfair',
  'cormorant',
  'oswald',
  'anton',
  'bungee',
  'paytone',
  'dancing',
  'greatvibes',
  'lobster',
];
