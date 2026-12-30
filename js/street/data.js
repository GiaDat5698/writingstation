/* =====================================================================
   Notestory — Đường Sách World Data & Visual Configuration
   Pure immutable coordinates, palettes, kiosks, trees, statues, parasols,
   LED scenes, NPCs, resident cats, cheering crowd & lighting profiles.
   ===================================================================== */

export const WORLD_W = 1220;
export const WORLD_H = 1920;
export const ROAD_LEFT = 340;
export const ROAD_RIGHT = 880;
export const ROAD_TOP = 310;
export const ROAD_BOTTOM = 1860;
// Widened amphitheater promenade around the Grand Event Stage & LED screen
export const STAGE_PLAZA_LEFT = 224;
export const STAGE_PLAZA_RIGHT = 996;
export const STAGE_PLAZA_TOP = 1420;
export const STAGE_PLAZA_BOTTOM = 1760;

export const STREET_GATES = [
  {
    id: 'gate_north',
    y: 618,
    compact: true,
    inset: 60,
    label: 'ĐƯỜNG SÁCH NGUYỄN VĂN BÌNH',
    sub: 'Cổng Công xã Paris · Nhà thờ Đức Bà',
  },
  {
    id: 'gate_south',
    y: 1858,
    compact: false,
    inset: 0,
    label: 'KÍNH CHÀO QUÝ KHÁCH · TP.HCM',
    sub: 'Cổng Hai Bà Trưng · Không gian văn hóa đọc',
  },
];

export const AVATAR_KEY = 'notestory_street_avatar_v1';
export const GENDERS = ['female', 'male', 'neutral'];
export const OUTFITS = ['aodai', 'aodai_nam', 'casual', 'shirt', 'hoodie', 'dress', 'vest'];
export const SKIN_COLORS = ['#fce0c8', '#f2cfb3', '#e6b894', '#cfa078', '#a87650', '#7a5236'];
export const HAIR_COLORS = ['#1d1815', '#3d281c', '#6e472d', '#b8853f', '#8c2d38', '#4f5663', '#b8c0c8', '#233252', '#c97c99', '#5a3b6e'];
export const SHIRT_COLORS = ['#d94158', '#e06b52', '#2f5d62', '#3d6ea8', '#8c3c4b', '#d4a33b', '#5c7c4f', '#6b4c8c', '#d67896', '#2b2f38', '#f4ede0', '#4d9bb3'];
export const PANTS_COLORS = ['#faf7f0', '#2b303a', '#365578', '#b59d78', '#1c1e24', '#6b2b39', '#4f5d42', '#e8dec8', '#b56e7d', '#263459'];
export const HAIR_STYLES = ['short', 'long', 'bun', 'wavy', 'ponytail', 'bob', 'sidepart', 'layered', 'buzz'];
export const HAT_STYLES = ['none', 'nonla', 'khanxep', 'beret', 'cap', 'fedora', 'bow', 'headband'];
export const ACCESSORY_STYLES = ['none', 'glasses', 'sunglasses', 'scarf', 'necklace', 'watch', 'earrings'];
export const PROP_STYLES = ['none', 'book', 'coffee', 'umbrella', 'tote', 'camera', 'fan'];

export const KIOSKS = [
  {
    id: 'kiosk_short',
    side: 'left',
    x: 238,
    y: 700,
    w: 152,
    h: 118,
    color: '#285256',
    roof: '#9c3a28',
    awning: '#d4af37',
    awningAlt: '#f8eed4',
    title: 'Truyện ngắn & Đời thường',
    shortLabel: 'Truyện ngắn',
    subTag: 'Văn học Việt',
    desc: 'Góc sách mộc mạc dành cho những câu chuyện ngắn, đời thường và tản văn Sài Gòn.',
    genres: ['Truyện ngắn', 'Đời thường', 'Tản văn / Hồi ký'],
  },
  {
    id: 'kiosk_fantasy',
    side: 'left',
    x: 238,
    y: 900,
    w: 152,
    h: 118,
    color: '#3f3668',
    roof: '#8f332c',
    awning: '#8c6bd1',
    awningAlt: '#f4eefc',
    title: 'Kỳ ảo & Viễn tưởng',
    shortLabel: 'Kỳ ảo / Sci-Fi',
    subTag: 'Trí tưởng tượng',
    desc: 'Bước qua cánh cửa phép thuật, những chuyến tàu nửa đêm và tương lai xa.',
    genres: ['Kỳ ảo / Huyền huyễn', 'Khoa học viễn tưởng', 'Phiêu lưu'],
  },
  {
    id: 'kiosk_science',
    side: 'left',
    x: 238,
    y: 1100,
    w: 152,
    h: 118,
    color: '#245285',
    roof: '#7d3a2c',
    awning: '#4f8fd4',
    awningAlt: '#eaf3fc',
    title: 'Góc Khoa học – Kỹ thuật',
    shortLabel: 'KH – Kỹ thuật',
    subTag: 'Tri thức mở',
    desc: 'Sách phổ biến khoa học, bài báo nghiên cứu và phân tích kỹ thuật.',
    genres: ['Khoa học – Kỹ thuật'],
    sourceCatalog: 'science',
  },
  {
    id: 'kiosk_cafe_vot',
    side: 'left',
    x: 238,
    y: 1300,
    w: 152,
    h: 118,
    color: '#6b3f2b',
    roof: '#a63c29',
    awning: '#c95c3c',
    awningAlt: '#fcf1e8',
    title: 'Cà phê Vợt Sài Gòn',
    shortLabel: 'Cà phê Vợt',
    subTag: 'Phin · Rang mộc',
    desc: 'Ly cà phê vợt nóng thơm mùi rang mộc — nơi mọi người đọc sách sáng cùng nhau.',
    genres: ['ALL'],
    isCafe: true,
  },
  {
    id: 'kiosk_romance',
    side: 'right',
    x: 982,
    y: 700,
    w: 152,
    h: 118,
    color: '#823443',
    roof: '#9c3a28',
    awning: '#d67889',
    awningAlt: '#fcf1f3',
    title: 'Tiểu thuyết & Tình cảm',
    shortLabel: 'Tiểu thuyết',
    subTag: 'Truyện dài hay',
    desc: 'Những trang tiểu thuyết dài, chuyện tình nhẹ nhàng và trinh thám cuốn hút.',
    genres: ['Tiểu thuyết', 'Tình cảm', 'Trinh thám / Kinh dị', 'Lịch sử / Cổ đại'],
  },
  {
    id: 'kiosk_humanities',
    side: 'right',
    x: 982,
    y: 900,
    w: 152,
    h: 118,
    color: '#8c4318',
    roof: '#8c3322',
    awning: '#d88c4b',
    awningAlt: '#fdf3e9',
    title: 'Góc Xã hội – Nhân văn',
    shortLabel: 'XH – Nhân văn',
    subTag: 'Văn hóa · Sử học',
    desc: 'Không gian tri thức tôn trọng về văn hóa, lịch sử, tâm lý và tôn giáo.',
    genres: ['Xã hội – Nhân văn'],
    sourceCatalog: 'religion',
  },
  {
    id: 'kiosk_cafe_book',
    side: 'right',
    x: 982,
    y: 1100,
    w: 152,
    h: 118,
    color: '#5a3d2b',
    roof: '#a03b2a',
    awning: '#d49a4c',
    awningAlt: '#fbf4ea',
    title: 'Cà phê Sách Sài Gòn',
    shortLabel: 'Cà phê Sách',
    subTag: 'Trà sen · Phin đá',
    desc: 'Bàn gỗ dưới tán cây dầu — nhâm nhi cà phê sữa đá và chia sẻ cuốn sách bạn đang đọc.',
    genres: ['ALL'],
    isCafe: true,
  },
  {
    id: 'kiosk_tea_banhmi',
    side: 'right',
    x: 982,
    y: 1300,
    w: 152,
    h: 118,
    color: '#2c5e4e',
    roof: '#9c3a28',
    awning: '#4ea88a',
    awningAlt: '#eef9f4',
    title: 'Trà Đá & Bánh Mì Góc Phố',
    shortLabel: 'Trà Đá & BM',
    subTag: 'Đặc sản Sài Gòn',
    desc: 'Nạp năng lượng buổi sáng bằng ly trà đá mát lạnh và ổ bánh mì giòn Sài Gòn.',
    genres: ['ALL'],
    isCafe: true,
  },
];

export const TREES = [
  // Framing sentinel trees at the Heritage Plaza corners
  { x: 70, y: 286, r: 50, phase: 0.4, kind: 'banyan' },
  { x: 1150, y: 286, r: 50, phase: 1.7, kind: 'banyan' },
  // Outer park promenade — evenly spaced backdrop canopy with varied Saigon species
  { x: 88, y: 452, r: 50, phase: 0.8, kind: 'tamarind' },
  { x: 96, y: 640, r: 52, phase: 1.5, kind: 'flamboyant' },
  { x: 86, y: 830, r: 54, phase: 2.1, kind: 'banyan' },
  { x: 94, y: 1020, r: 52, phase: 2.6, kind: 'tamarind' },
  { x: 88, y: 1210, r: 54, phase: 3.3, kind: 'banyan' },
  { x: 96, y: 1400, r: 52, phase: 0.5, kind: 'flamboyant' },
  { x: 88, y: 1590, r: 52, phase: 1.1, kind: 'tamarind' },
  { x: 94, y: 1760, r: 54, phase: 0.2, kind: 'banyan' },
  { x: 1132, y: 452, r: 50, phase: 1.1, kind: 'flamboyant' },
  { x: 1124, y: 640, r: 52, phase: 2.2, kind: 'banyan' },
  { x: 1134, y: 830, r: 54, phase: 3.0, kind: 'tamarind' },
  { x: 1126, y: 1020, r: 52, phase: 3.7, kind: 'banyan' },
  { x: 1132, y: 1210, r: 54, phase: 0.7, kind: 'flamboyant' },
  { x: 1124, y: 1400, r: 52, phase: 1.8, kind: 'banyan' },
  { x: 1132, y: 1590, r: 52, phase: 2.9, kind: 'tamarind' },
  { x: 1126, y: 1760, r: 54, phase: 0.6, kind: 'flamboyant' },
  // Inner avenue canopy aligned cleanly at the exact midpoints between kiosk rows (y=800,1000,1200)
  { x: 310, y: 800, r: 42, phase: 2.3, kind: 'flamboyant' },
  { x: 910, y: 800, r: 42, phase: 0.9, kind: 'tamarind' },
  { x: 310, y: 1000, r: 42, phase: 3.1, kind: 'tamarind' },
  { x: 910, y: 1000, r: 42, phase: 4.0, kind: 'flamboyant' },
  { x: 310, y: 1200, r: 42, phase: 1.2, kind: 'banyan' },
  { x: 910, y: 1200, r: 42, phase: 2.8, kind: 'banyan' },
];

export const PLANTERS = [
  { x: 362, y: 548, flower: '#e87a90' }, { x: 858, y: 548, flower: '#f4c95d' },
  { x: 362, y: 800, flower: '#f7f3e3' }, { x: 858, y: 800, flower: '#e87a90' },
  { x: 362, y: 1000, flower: '#f4c95d' }, { x: 858, y: 1000, flower: '#d97fb8' },
  { x: 362, y: 1200, flower: '#e87a90' }, { x: 858, y: 1200, flower: '#f7f3e3' },
  { x: 362, y: 1400, flower: '#f7f3e3' }, { x: 858, y: 1400, flower: '#f4c95d' },
];

export const EVENT_STAGE = {
  id: 'stage_main',
  x: 610,
  y: 1580,
  w: 420,
  h: 164,
  title: 'Sân khấu Âm nhạc & Sự kiện',
  shortLabel: 'Sân khấu LED',
  desc: 'Phát nhạc Acoustic / Tết / Groove / Piano offline, bắn pháo hoa rực rỡ (nhạc Tết tự thả pháo hoa!), chuông Nhà thờ Đức Bà đổ mỗi giờ, pháo hoa tự động lúc 22:00 hằng ngày (20 giây) và 0h các dịp 1/1, Tết âm lịch, 30/4, 2/9, 24/11 (15 phút), chọn 15 hoạt cảnh danh lam thắng cảnh Việt Nam trên màn hình LED và trang trí Mai – Đào!',
};

export const LED_PRESETS = [
  '✦ CHÚC MỪNG NĂM MỚI · AN KHANG THỊNH VƯỢNG · WRITINGSTATION ✦',
  '✦ NGÀY HỘI VĂN HÓA ĐỌC — ĐƯỜNG SÁCH NGUYỄN VĂN BÌNH · TP.HCM ✦',
  '♫ ĐÊM NHẠC ACOUSTIC SÀI GÒN · 19:00 – 21:00 THỨ 7 ♫',
  '🇻🇳 CHÀO MỪNG ĐẾN VỚI ĐƯỜNG SÁCH TP.HCM — KHÔNG GIAN ĐỌC VĂN MINH 🇻🇳',
];

export const LED_SCENES = [
  { id: 'auto', label: 'Tự động', caption: '' },
  { id: 'benthanh', label: 'Chợ Bến Thành', caption: 'Chợ Bến Thành · TP.HCM' },
  { id: 'bitexco', label: 'Tòa Bitexco', caption: 'Tòa tháp Bitexco · TP.HCM' },
  { id: 'landmark81', label: 'Landmark 81', caption: 'Landmark 81 · Sông Sài Gòn' },
  { id: 'vanmieu', label: 'Văn Miếu', caption: 'Văn Miếu – Quốc Tử Giám · Hà Nội' },
  { id: 'langbac', label: 'Lăng Bác', caption: 'Lăng Chủ tịch Hồ Chí Minh · Hà Nội' },
  { id: 'onepillar', label: 'Chùa Một Cột', caption: 'Chùa Một Cột · Hà Nội' },
  { id: 'halong', label: 'Vịnh Hạ Long', caption: 'Vịnh Hạ Long · Quảng Ninh' },
  { id: 'hoian', label: 'Hội An', caption: 'Phố cổ Hội An · Quảng Nam' },
  { id: 'goldbridge', label: 'Cầu Vàng', caption: 'Cầu Vàng · Đà Nẵng' },
  { id: 'baden', label: 'Núi Bà Đen', caption: 'Núi Bà Đen · Tây Ninh' },
  { id: 'phuquoc', label: 'Đảo Phú Quốc', caption: 'Đảo Phú Quốc · Kiên Giang' },
  { id: 'baidinh', label: 'Chùa Bái Đính', caption: 'Chùa Bái Đính · Ninh Bình' },
  { id: 'tamcoc', label: 'Tam Cốc', caption: 'Tam Cốc – Bích Động · Ninh Bình' },
  { id: 'phongnha', label: 'Phong Nha', caption: 'Động Phong Nha – Kẻ Bàng · Quảng Bình' },
  { id: 'dalat', label: 'Đà Lạt', caption: 'Hồ Xuân Hương · Đà Lạt' },
];

export const TET_TREES = [
  // Moved far out to the widened amphitheater plaza corners so both LED side walkways stay airy & clear
  { x: 236, y: 1520, kind: 'mai', scale: 1.04, phase: 0.3 },
  { x: 984, y: 1520, kind: 'dao', scale: 1.04, phase: 1.4 },
  { x: 236, y: 1690, kind: 'dao', scale: 0.94, phase: 2.1 },
  { x: 984, y: 1690, kind: 'mai', scale: 0.94, phase: 0.8 },
  // Flanking the compact North Welcome Gate cleanly outside both pillars
  { x: 362, y: 626, kind: 'mai', scale: 0.94, phase: 1.7 },
  { x: 858, y: 626, kind: 'dao', scale: 0.94, phase: 2.8 },
  // Rhythmic blossom rows staggered between the kiosk pavilions and benches
  { x: 382, y: 870, kind: 'mai', scale: 0.9, phase: 1.9 },
  { x: 838, y: 870, kind: 'dao', scale: 0.9, phase: 0.5 },
  { x: 382, y: 1070, kind: 'dao', scale: 0.9, phase: 2.6 },
  { x: 838, y: 1070, kind: 'mai', scale: 0.9, phase: 1.2 },
  { x: 382, y: 1270, kind: 'mai', scale: 0.9, phase: 3.1 },
  { x: 838, y: 1270, kind: 'dao', scale: 0.9, phase: 0.7 },
];

export const LAMPS = [
  { x: 365, y: 468 }, { x: 855, y: 468 },
  { x: 365, y: 700 }, { x: 855, y: 700 },
  { x: 365, y: 900 }, { x: 855, y: 900 },
  { x: 365, y: 1100 }, { x: 855, y: 1100 },
  { x: 365, y: 1300 }, { x: 855, y: 1300 },
  { x: 242, y: 1600 }, { x: 978, y: 1600 },
];

export const BENCHES = [
  { x: 485, y: 800 },
  { x: 735, y: 800 },
  { x: 485, y: 1000 },
  { x: 735, y: 1000 },
  { x: 485, y: 1200 },
  { x: 735, y: 1200 },
];

// Exactly 1 color-matched scalloped café parasol evenly placed in front of each of the 8 kiosks
export const CAFE_TABLES = [
  // Left avenue kiosks (y = 700, 900, 1100, 1300)
  { x: 424, y: 716, umbrella: '#2f5d62' },
  { x: 424, y: 916, umbrella: '#5f4685' },
  { x: 424, y: 1116, umbrella: '#2e6b9e' },
  { x: 424, y: 1316, umbrella: '#c95c3c' },
  // Right avenue kiosks (y = 700, 900, 1100, 1300)
  { x: 796, y: 716, umbrella: '#b55674' },
  { x: 796, y: 916, umbrella: '#b88437' },
  { x: 796, y: 1116, umbrella: '#8c3c4b' },
  { x: 796, y: 1316, umbrella: '#3e8f79' },
];

// Open-air sculpture gallery: bronze & cream-marble figures on carved stone plinths
export const STATUES = [
  { id: 'statue_reader', kind: 'reader', x: 270, y: 472, label: 'TƯỢNG NGƯỜI ĐỌC SÁCH' },
  { id: 'statue_aodai', kind: 'aodai', x: 950, y: 472, label: 'TƯỢNG THIẾU NỮ ÁO DÀI' },
  { id: 'statue_dove', kind: 'dove', x: 478, y: 396, label: 'TƯỢNG BỒ CÂU HÒA BÌNH' },
  { id: 'statue_couple', kind: 'couple', x: 742, y: 396, label: 'TƯỢNG CẶP ĐÔI ĐỌC SÁCH' },
  { id: 'statue_lotus', kind: 'lotus', x: 478, y: 488, label: 'TƯỢNG ĐÀI SEN TRI THỨC' },
  { id: 'statue_kite', kind: 'kite', x: 742, y: 488, label: 'TƯỢNG TRẺ THƠ THẢ DIỀU' },
  { id: 'statue_writer', kind: 'writer', x: 216, y: 800, label: 'TƯỢNG NHÀ VĂN' },
  { id: 'statue_crane', kind: 'crane', x: 1004, y: 800, label: 'TƯỢNG HẠC TRI THỨC' },
  { id: 'statue_violinist', kind: 'violinist', x: 1004, y: 1552, label: 'TƯỢNG NGHỆ SĨ VĨ CẦM' },
];

// Freestanding sunshade parasols with bistro table & reading chairs
export const PARASOLS = [
  { x: 196, y: 392, r: 36, a: '#c9483a', b: '#fff3dc', tilt: -1 },
  { x: 1032, y: 392, r: 36, a: '#2f7a68', b: '#fff3dc', tilt: 1 },
  { x: 226, y: 1708, r: 35, a: '#d39a3c', b: '#fff6e6', tilt: -1 },
  { x: 1000, y: 1714, r: 35, a: '#9c4a5c', b: '#fff3ea', tilt: 1 },
];

// Ornate tiered fountain centered on the Cathedral forecourt promenade
export const CATHEDRAL_FOUNTAIN = { x: 610, y: 394 };

// Overhead festive Vietnamese flag bunting ropes crossing the balanced avenue
export const FLAG_ROPES = [
  { y1: 640, y2: 662, sag: 26 },
  { y1: 840, y2: 862, sag: 28 },
  { y1: 1040, y2: 1062, sag: 26 },
  { y1: 1240, y2: 1262, sag: 28 },
  // Harmonious festival bunting framing the widened rounded stage plaza
  { y1: 1404, y2: 1420, sag: 22, wide: true },
  { y1: 1712, y2: 1724, sag: 22, wide: true },
];

export const NPC_SEEDS = [
  {
    id: 'npc_minh',
    name: 'Minh Quân',
    shirt: '#2f5d62',
    appearance: { gender: 'male', outfit: 'shirt', skin: '#e6b894', hairColor: '#1d1815', hairStyle: 'sidepart', shirt: '#2f5d62', pants: '#2b303a', hat: 'none', accessory: 'glasses', prop: 'book' },
    x: 470,
    y: 660,
    genre: 'Truyện ngắn',
    greeting: 'Chào bạn! Sáng nay ngắm Nhà thờ Đức Bà từ Đường Sách đẹp mê hồn.',
    chatter: ['Hai tháp chuông Nhà thờ Đức Bà sáng nay rực rỡ quá!', 'Bạn đã ghé quầy Truyện ngắn chưa?', 'Mỗi người đều có một câu chuyện hay để kể.'],
  },
  {
    id: 'npc_lan',
    name: 'Lan Anh',
    shirt: '#d67896',
    appearance: { gender: 'female', outfit: 'aodai', skin: '#fce0c8', hairColor: '#1d1815', hairStyle: 'long', shirt: '#d67896', pants: '#faf7f0', hat: 'nonla', accessory: 'earrings', prop: 'camera' },
    x: 430,
    y: 430,
    genre: 'Tình cảm',
    greeting: 'Xin chào! Mình đang chụp ảnh ở quảng trường Công xã Paris ngay trước Bưu điện.',
    chatter: ['Góc này nhìn ra Bưu điện và Nhà thờ Đức Bà siêu thơ!', 'Mùi giấy mới trên đường sách thích thật!', '👋 Chào mọi người nhé!'],
  },
  {
    id: 'npc_khoa',
    name: 'Hoàng Khoa',
    shirt: '#3d6ea8',
    appearance: { gender: 'male', outfit: 'hoodie', skin: '#f2cfb3', hairColor: '#3d281c', hairStyle: 'layered', shirt: '#3d6ea8', pants: '#1c1e24', hat: 'cap', accessory: 'watch', prop: 'coffee' },
    x: 465,
    y: 900,
    genre: 'Kỳ ảo / Huyền huyễn',
    greeting: 'Này bạn! Ghé quầy Kỳ ảo chưa? Thế giới phép thuật ở đây giàu trí tưởng tượng lắm.',
    chatter: ['Cờ đỏ sao vàng ở Cột cờ Thủ Ngữ bay đẹp quá!', 'Trời mưa Sài Gòn ngồi đọc kỳ ảo hợp lắm!', '✨ Kỳ ảo & Sci-Fi muôn năm!'],
  },
  {
    id: 'npc_thao',
    name: 'Thu Thảo',
    shirt: '#4d9bb3',
    appearance: { gender: 'female', outfit: 'dress', skin: '#f2cfb3', hairColor: '#3d281c', hairStyle: 'bob', shirt: '#4d9bb3', pants: '#faf7f0', hat: 'beret', accessory: 'glasses', prop: 'tote' },
    x: 465,
    y: 1100,
    genre: 'Khoa học – Kỹ thuật',
    greeting: 'Chào bạn đọc! Mình đang xem các bài phân tích Khoa học – Kỹ thuật mở ở quầy bên trái.',
    chatter: ['Bài báo về khí hậu và AI đọc cuốn lắm.', 'Góc KH–KT trích dẫn nguồn rõ ràng ghê!', 'Tri thức chia sẻ giúp mọi người đi xa hơn.'],
  },
  {
    id: 'npc_nam',
    name: 'Trọng Nam',
    shirt: '#2b2f38',
    appearance: { gender: 'male', outfit: 'aodai_nam', skin: '#cfa078', hairColor: '#1d1815', hairStyle: 'short', shirt: '#8c3c4b', pants: '#e8dec8', hat: 'khanxep', accessory: 'watch', prop: 'fan' },
    x: 745,
    y: 902,
    genre: 'Xã hội – Nhân văn',
    greeting: 'Rất vui gặp bạn! Góc Xã hội – Nhân văn có nhiều góc nhìn sâu sắc về lịch sử Sài Gòn.',
    chatter: ['Hiểu lịch sử để trân trọng hiện tại hơn.', 'Mời bạn ghé đọc sách văn hóa & tôn giáo!', 'Không gian văn hóa đọc văn minh thật dễ chịu.'],
  },
  {
    id: 'npc_vy',
    name: 'Tường Vy',
    shirt: '#d4a33b',
    appearance: { gender: 'female', outfit: 'aodai', skin: '#fce0c8', hairColor: '#6e472d', hairStyle: 'bun', shirt: '#d4a33b', pants: '#faf7f0', hat: 'bow', accessory: 'necklace', prop: 'coffee' },
    x: 700,
    y: 1326,
    genre: 'Đời thường',
    greeting: '☕ Ngồi nghỉ uống cà phê vợt nhé! Lá cờ trên Cột cờ Thủ Ngữ nhìn tự hào quá.',
    chatter: ['☕ Ai uống cà phê sữa đá cùng không?', 'Sương mù sáng sớm làm đường sách như Đà Lạt!', 'Trà đá góc phố mát lạnh ghê!'],
  },
];

// 5 adorable resident Book Street cat NPCs (strolling, napping & purring when petted!)
export const CAT_NPC_SEEDS = [
  {
    id: 'cat_giau',
    name: 'Giàu',
    fur: '#e59a3c',
    stripe: '#a65d18',
    belly: '#fff3d6',
    collar: '#d92d36',
    bell: true,
    eye: '#2d3b22',
    x: 546,
    y: 446,
    rangeX: 90,
    rangeY: 56,
    desc: 'Mèo vàng mũm mĩm đeo chuông đỏ may mắn, thích nhất là sưởi nắng và đón khách ngay đài phun nước Nhà thờ Đức Bà.',
    meows: ['Meow~ Giàu chào bạn nha! 🐾', 'Gừ gừ~ Mang may mắn tới cho bạn đọc nè! ✨', 'Meo meo! Đài phun nước hôm nay mát quá~'],
  },
  {
    id: 'cat_muop',
    name: 'Mướp',
    fur: '#9ea3a8',
    stripe: '#535961',
    belly: '#f0f2f5',
    collar: '#2f5d62',
    bell: false,
    eye: '#5b8a42',
    x: 422,
    y: 742,
    rangeX: 70,
    rangeY: 70,
    desc: 'Chú mèo mướp hiền lành hay nằm nghe khách đọc truyện ngắn ở hàng hiên bên trái.',
    meows: ['Meo~ Ở đây có nhiều truyện ngắn hay lắm!', 'Mướp đang canh kệ sách nè~ 📚', 'Gừ gừ... cho Mướp xin một cái xoa đầu đi!'],
  },
  {
    id: 'cat_bong',
    name: 'Bông',
    fur: '#faf8f2',
    stripe: '#e8e2d4',
    belly: '#ffffff',
    collar: '#e07a9c',
    bell: false,
    eye: '#5ea4c9',
    x: 396,
    y: 468,
    rangeX: 54,
    rangeY: 42,
    desc: 'Bé mèo trắng xù như cục bông gòn, mê đuổi bướm quanh Vườn hoa Công xã Paris.',
    meows: ['Meow~ Bông vừa bắt hụt một chú bướm vàng!', 'Hoa nở thơm quá trời ơi~ 🌸', 'Meo meo! Chụp ảnh với Bông nè!'],
  },
  {
    id: 'cat_muc',
    name: 'Mực',
    fur: '#2a2d33',
    stripe: '#14161a',
    belly: '#3d414a',
    collar: '#e6b84c',
    bell: true,
    eye: '#f2c14e',
    x: 740,
    y: 1185,
    rangeX: 65,
    rangeY: 80,
    desc: 'Mèo đen mắt vàng lanh lợi, chuyên gia nằm cạnh mấy quán cà phê vợt hóng nhạc acoustic.',
    meows: ['Meow~ Đêm nay sân khấu LED lên nhạc hay lắm!', 'Đừng thấy Mực đen mà ngại, Mực rất quấn người nhé! 💛', 'Cà phê thơm quá, cho Mực ngửi ké với~'],
  },
  {
    id: 'cat_tamthe',
    name: 'Tam Thể',
    fur: '#f7f1e6',
    stripe: '#d97a36',
    patch: '#38302c',
    belly: '#ffffff',
    collar: '#4ea88a',
    bell: false,
    eye: '#3e6e58',
    x: 516,
    y: 1475,
    rangeX: 85,
    rangeY: 60,
    desc: 'Cô mèo tam thể lanh chanh thích chạy lon ton quanh sân khấu sự kiện và cây mai đào.',
    meows: ['Meo~ Sân khấu hôm nay sáng lung linh quá! ✨', 'Tam Thể thích hoa mai và hoa đào lắm!', 'Gừ gừ~ Chơi với Tam Thể chút nha! 🐾'],
  },
];

export const LIGHTING = {
  morning: {
    skyTop: '#9cd2f5',
    skyBottom: '#f2e8cf',
    tint: 'rgba(255, 248, 224, 0.06)',
    shadowAlpha: 0.22,
    lampGlow: 0,
    treeTop: '#5c9652',
    treeMid: '#43753d',
    treeDeep: '#2d522b',
    treeLight: '#93c474',
    trunk: '#6d4c35',
    brickA: '#c6886f',
    brickB: '#b97a61',
    sidewalk: '#ded4c2',
    lawn: '#6c9d5c',
  },
  sunset: {
    skyTop: '#4e3f6e',
    skyBottom: '#f4a261',
    tint: 'rgba(240, 136, 62, 0.16)',
    shadowAlpha: 0.3,
    lampGlow: 0.58,
    treeTop: '#6b7e46',
    treeMid: '#4b5c34',
    treeDeep: '#2d3a24',
    treeLight: '#a8ad68',
    trunk: '#5c412f',
    brickA: '#b5745d',
    brickB: '#a4644e',
    sidewalk: '#c9b8a1',
    lawn: '#5b7d48',
  },
  night: {
    skyTop: '#0f1726',
    skyBottom: '#23314a',
    tint: 'rgba(14, 22, 42, 0.38)',
    shadowAlpha: 0.42,
    lampGlow: 1,
    treeTop: '#2e4e44',
    treeMid: '#213832',
    treeDeep: '#152522',
    treeLight: '#3f6558',
    trunk: '#3a2c24',
    brickA: '#7d564b',
    brickB: '#6f4b41',
    sidewalk: '#7f786d',
    lawn: '#2f4d3a',
  },
};

export const STAGE_AUDIENCE_SEEDS = [
  {
    id: 'aud_tram',
    name: 'Bảo Trâm',
    shirt: '#d67896',
    stickColor: '#ff7fb6',
    appearance: { gender: 'female', outfit: 'aodai', skin: '#fce0c8', hairColor: '#1d1815', hairStyle: 'long', shirt: '#d67896', pants: '#faf7f0', hat: 'bow', accessory: 'earrings', prop: 'none' },
    x: 446,
    y: 1702,
    cheers: ['Hay quá chị ơi!! 👏', 'Gậy sáng hồng lên nào! 💕', 'Giọng hát ngọt ngào quá trời!'],
  },
  {
    id: 'aud_huy',
    name: 'Gia Huy',
    shirt: '#3d6ea8',
    stickColor: '#5ce1e6',
    appearance: { gender: 'male', outfit: 'hoodie', skin: '#e6b894', hairColor: '#1d1815', hairStyle: 'layered', shirt: '#3d6ea8', pants: '#2b303a', hat: 'cap', accessory: 'none', prop: 'none' },
    x: 498,
    y: 1694,
    cheers: ['Cổ vũ nhiệt tình nào!! ♫', 'Sân khấu hôm nay cháy quá! ✨', 'Bravo! Hát thêm bài nữa đi chị!'],
  },
  {
    id: 'aud_vy',
    name: 'Khánh Vy',
    shirt: '#d4a33b',
    stickColor: '#ffe066',
    appearance: { gender: 'female', outfit: 'dress', skin: '#fce0c8', hairColor: '#3d281c', hairStyle: 'bob', shirt: '#d4a33b', pants: '#faf7f0', hat: 'beret', accessory: 'necklace', prop: 'none' },
    x: 548,
    y: 1702,
    cheers: ['Bài này hợp Đường Sách ghê! ♥', 'Đèn LED lung linh quá nè! ✨', 'Vỗ tay theo nhịp nào mọi người! 👏'],
  },
  {
    id: 'aud_kiet',
    name: 'Tuấn Kiệt',
    shirt: '#5c7c4f',
    stickColor: '#7bf2b3',
    appearance: { gender: 'male', outfit: 'shirt', skin: '#e6b894', hairColor: '#1d1815', hairStyle: 'sidepart', shirt: '#5c7c4f', pants: '#2b303a', hat: 'none', accessory: 'glasses', prop: 'none' },
    x: 672,
    y: 1702,
    cheers: ['Hay tuyệt vời luôn! 🎵', 'Không khí ấm áp quá trời!', 'Thương áo dài Việt Nam ghê! ♥'],
  },
  {
    id: 'aud_han',
    name: 'Ngọc Hân',
    shirt: '#2f5d62',
    stickColor: '#5ce1e6',
    appearance: { gender: 'female', outfit: 'aodai', skin: '#f2cfb3', hairColor: '#1d1815', hairStyle: 'ponytail', shirt: '#2f5d62', pants: '#faf7f0', hat: 'nonla', accessory: 'earrings', prop: 'none' },
    x: 724,
    y: 1694,
    cheers: ['Cả nhà cùng nhún nhảy nào! ♫', 'Quay clip kỉ niệm ngay thôi! ✨', 'Đêm nhạc quá đỉnh luôn! 👏'],
  },
  {
    id: 'aud_anh',
    name: 'Đức Anh',
    shirt: '#8c3c4b',
    stickColor: '#ffba52',
    appearance: { gender: 'male', outfit: 'vest', skin: '#cfa078', hairColor: '#1d1815', hairStyle: 'short', shirt: '#8c3c4b', pants: '#1c1e24', hat: 'none', accessory: 'watch', prop: 'none' },
    x: 774,
    y: 1702,
    cheers: ['Tuyệt vời Sài Gòn ơi! ✨', 'Hát nữa đi chị ơi!! 👏', 'Đèn sân khấu đẹp xỉu luôn! 🎶'],
  },
];

