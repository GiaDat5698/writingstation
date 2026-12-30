/* =====================================================================
   Bến Truyện — Client-side Story Writing Studio (Zero dependencies)
   Data stored locally in localStorage with JSON backup/restore.
   All user text is rendered safely via DOM APIs (no unsafe innerHTML).
   ===================================================================== */

(() => {
  'use strict';

  const STORAGE_KEY = 'butmuc_library_v1';
  const ACCOUNTS_KEY = 'butmuc_accounts_v1';
  const ACTIVE_ACCOUNT_KEY = 'butmuc_active_account_v1';
  const SAVE_DEBOUNCE_MS = 320;
  const READING_WPM = 220;
  const THEMES = ['light', 'sepia', 'dark', 'blue', 'yellow', 'lotus', 'green', 'orange', 'red'];
  const THEME_LABELS = {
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
  const STATUS_LABELS = {
    draft: 'Nháp',
    revising: 'Đang sửa',
    done: 'Hoàn thành',
  };
  const MOOD_LABELS = {
    empathy: 'Đồng cảm',
    warmth: 'Ấm áp',
    thanks: 'Cảm ơn đã kể',
    cheer: 'Tiếp tục nhé',
  };
  const ANONYMOUS_LABEL = 'Người kể ẩn danh';

  const LANG_LABELS = {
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

  const FONT_STACK_VARS = {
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
  const DEFAULT_GENRES = [
    'Truyện ngắn',
    'Tiểu thuyết',
    'Tình cảm',
    'Tình yêu',
    'Đời thường',
    'Kỳ ảo / Huyền huyễn',
    'Khoa học viễn tưởng',
    'Sách khoa học',
    'Bài báo khoa học',
    'Phân tích khoa học',
    'Sách tôn giáo',
    'Trinh thám / Kinh dị',
    'Lịch sử / Cổ đại',
    'Phiêu lưu',
    'Tuổi mới lớn',
    'Kinh tế',
    'Chính trị',
    'Chính trị & Quân sự',
    'Khoa học tự nhiên',
    'Khoa học xã hội',
    'Y học & Sức khỏe',
    'Tâm lý giáo dục',
    'Nấu ăn & Ẩm thực',
    'Tản văn / Hồi ký',
    'Khác',
  ];

  const CONTENT_TYPE_LABELS = {
    story: 'Truyện / Sáng tác',
    science_book: 'Sách KH – Kỹ thuật',
    science_article: 'Bài báo KH – Kỹ thuật',
    science_analysis: 'Phân tích KH – Kỹ thuật',
    religion_book: 'Sách Xã hội – Nhân văn',
  };

  // Consolidated Humanities & Social Sciences groups (merging Religions, Economics/Politics/Military, Psychology/Education, History/Philosophy, Society)
  const RELIGIONS = [
    'Tôn giáo & Tâm linh',
    'Kinh tế, Chính trị & Quân sự',
    'Tâm lý học & Giáo dục',
    'Lịch sử, Văn hóa & Triết học',
    'Xã hội học & Đời sống',
    'Liên ngành / Khác',
  ];

  // Backward-compatible mapper for older saved religion / humanities labels
  function mapLegacyHumanitiesGroup(raw) {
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
  function mapLegacyScienceField(raw) {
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

  function isScienceType(type) {
    return type === 'science_book' || type === 'science_article' || type === 'science_analysis';
  }

  function isReligionType(type) {
    return type === 'religion_book';
  }

  // Respectful, neutral introductory catalog across major world religions.
  const RELIGION_CATALOG = [
    {
      catalogId: 'rel_phat_giao',
      contentType: 'religion_book',
      religion: 'Phật giáo',
      genre: 'Sách tôn giáo',
      title: 'Dẫn nhập Kinh Pháp Cú & Con Đường Chánh Niệm',
      author: 'Góc Tôn giáo Bến Truyện',
      tags: ['Phật giáo', 'tâm từ', 'chánh niệm'],
      color: '#8a6227',
      ageDays: 0,
      synopsis: 'Giới thiệu những chủ đề cốt lõi trong Phật giáo: Tứ Diệu Đế, Bát Chánh Đạo, lòng từ bi và thực hành tỉnh thức trong đời sống hằng ngày.',
      references: 'Dhammapada (Kinh Pháp Cú), Tiểu Bộ Kinh (Khuddaka Nikaya).',
      chapterTitle: 'Tổng quan về tinh thần tự quán chiếu',
      opening: `Phật giáo khởi nguồn từ Ấn Độ cổ đại gắn với cuộc đời và lời dạy của Đức Phật Thích Ca Mâu Ni (Siddhartha Gautama). Thay vì đặt trọng tâm vào giáo điều tuyệt đối, truyền thống này khuyến khích mỗi người **tự quan sát tâm mình, nuôi dưỡng lòng từ bi và hiểu rõ nguyên nhân của khổ đau**.

Những tập kinh ngắn như *Kinh Pháp Cú* (Dhammapada) được nhiều thế hệ đọc như cẩm nang sống nhẹ nhàng, giản dị mà sâu sắc.`,
    },
    {
      catalogId: 'rel_kito_giao',
      contentType: 'religion_book',
      religion: 'Kitô giáo',
      genre: 'Sách tôn giáo',
      title: 'Tổng quan Lịch sử & Tinh thần Yêu thương trong Kitô giáo',
      author: 'Góc Tôn giáo Bến Truyện',
      tags: ['Kitô giáo', 'yêu thương', 'tha thứ'],
      color: '#4f5d95',
      ageDays: 1,
      synopsis: 'Giới thiệu ngắn gọn về các nhánh chính (Công giáo, Tin Lành, Chính thống giáo), Kinh Thánh và giá trị đức tin, hy vọng, bác ái.',
      references: 'Kinh Thánh (Cựu Ước và Tân Ước — Phúc Âm).',
      chapterTitle: 'Các nhánh chính và thông điệp chung',
      opening: `Kitô giáo là một trong những tôn giáo có số lượng tín hữu lớn nhất thế giới, hình thành từ lời dạy và cuộc đời của Chúa Giê-su Na-za-rét. Ba dòng truyền thống lớn gồm **Công giáo**, **Chính thống giáo** và **Tin Lành**.

Dù có khác biệt về phụng vụ và tổ chức giáo hội, thông điệp trung tâm được nhấn mạnh rộng rãi vẫn là **tình yêu thương, sự tha thứ và lòng thương xót đối với con người**.`,
    },
    {
      catalogId: 'rel_hoi_giao',
      contentType: 'religion_book',
      religion: 'Hồi giáo',
      genre: 'Sách tôn giáo',
      title: 'Khái lược Hồi giáo & Năm Trụ cột Đức tin',
      author: 'Góc Tôn giáo Bến Truyện',
      tags: ['Hồi giáo', 'Qur\'an', 'lịch sử'],
      color: '#4e6e48',
      ageDays: 2,
      synopsis: 'Giới thiệu Kinh Qur\'an, Năm trụ cột của Hồi giáo (tuyên xưng đức tin, cầu nguyện, bố thí, nhịn ăn tháng Ramadan, hành hương) và di sản khoa học thời Trung cổ.',
      references: 'Kinh Qur\'an (Al-Qur\'an).',
      chapterTitle: 'Cấu trúc thực hành và đóng góp văn minh',
      opening: `Hồi giáo ra đời vào thế kỷ VII tại bán đảo Ả Rập với kinh điển trung tâm là **Qur'an**. Trong lịch sử thế giới, cộng đồng Hồi giáo không chỉ lưu giữ đời sống tâm linh sâu đậm mà còn có đóng góp rực rỡ cho toán học (đại số), thiên văn học, quang học và y học thời kỳ hoàng kim Trung cổ.`,
    },
    {
      catalogId: 'rel_an_do_giao',
      contentType: 'religion_book',
      religion: 'Ấn Độ giáo',
      genre: 'Sách tôn giáo',
      title: 'Dẫn nhập Bhagavad Gita & Triết lý Bổn phận (Dharma)',
      author: 'Góc Tôn giáo Bến Truyện',
      tags: ['Ấn Độ giáo', 'Dharma', 'triết học'],
      color: '#9b3d3d',
      ageDays: 2,
      synopsis: 'Tổng quan về truyền thống Vệ-đà, Upanishad và những câu hỏi đạo đức sâu sắc trong sử thi Mahabharata (Bhagavad Gita).',
      references: 'Bhagavad Gita (thuộc sử thi Mahabharata).',
      chapterTitle: 'Đa dạng truyền thống và con đường tu tập',
      opening: `Ấn Độ giáo (Hindu giáo) là một trong những truyền thống tâm linh lâu đời nhất còn tồn tại, bao gồm nhiều trường phái triết học và hình thức thờ phụng đa dạng. Ba khái niệm nền tảng thường được nhắc tới là **Dharma** (bổn phận/lẽ phải), **Karma** (nhân quả) và **Moksha** (sự giải thoát).`,
    },
    {
      catalogId: 'rel_do_thai_giao',
      contentType: 'religion_book',
      religion: 'Do Thái giáo',
      genre: 'Sách tôn giáo',
      title: 'Kinh Torah, Ngày Sabát & Truyền thống Đối thoại',
      author: 'Góc Tôn giáo Bến Truyện',
      tags: ['Do Thái giáo', 'Torah', 'văn hóa'],
      color: '#2b547e',
      ageDays: 3,
      synopsis: 'Khái lược về Tanakh (Torah), truyền thống học hỏi Talmud và ý nghĩa nghỉ ngơi, gắn kết gia đình trong ngày Sabát.',
      references: 'Tanakh (Torah — Ngũ Kinh).',
      chapterTitle: 'Văn hóa đặt câu hỏi và ghi nhớ lịch sử',
      opening: `Do Thái giáo là tôn giáo độc thần cổ xưa có ảnh hưởng sâu rộng đến văn hóa, luật pháp đạo đức và lịch sử của nhiều khu vực trên thế giới. Một nét đặc sắc đáng chú ý của truyền thống Do Thái là **tinh thần học tập suốt đời, tranh luận ôn hòa và giữ gìn ký ức cộng đồng**.`,
    },
    {
      catalogId: 'rel_dao_nho_giao',
      contentType: 'religion_book',
      religion: 'Đạo giáo',
      genre: 'Sách tôn giáo',
      title: 'Đạo Đức Kinh & Nghịch lý của Sự Mềm Mại',
      author: 'Góc Tôn giáo Bến Truyện',
      tags: ['Đạo giáo', 'Lão Tử', 'tự nhiên'],
      color: '#2f5d62',
      ageDays: 1,
      synopsis: 'Giới thiệu tinh thần sống thuận tự nhiên (Vô vi), hình ảnh dòng nước và sự cân bằng Âm – Dương trong tư tưởng Đạo gia.',
      references: 'Lão Tử — Đạo Đức Kinh (Tao Te Ching).',
      chapterTitle: 'Hòa hợp cùng nhịp điệu tự nhiên',
      opening: `Đạo giáo nhấn mạnh mối giao hòa giữa con người và thiên nhiên. Trong *Đạo Đức Kinh*, hình ảnh **nước** được nhắc đi nhắc lại như biểu tượng của sự khiêm nhường và bền bỉ: mềm mại, không tranh giành, nhưng thấm sâu và nuôi dưỡng muôn loài.`,
    },
    {
      catalogId: 'rel_nho_giao',
      contentType: 'religion_book',
      religion: 'Nho giáo',
      genre: 'Sách tôn giáo',
      title: 'Luận Ngữ & Đạo Đức Xã Hội Trong Truyền Thống Á Đông',
      author: 'Góc Tôn giáo Bến Truyện',
      tags: ['Nho giáo', 'nhân nghĩa', 'giáo dục'],
      color: '#7a4e6b',
      ageDays: 4,
      synopsis: 'Khái lược về các giá trị Nhân – Nghĩa – Lễ – Trí – Tín, tinh thần hiếu học và vai trò của sự tu dưỡng bản thân.',
      references: 'Luận Ngữ (Tứ Thư).',
      chapterTitle: 'Từ tu thân đến trách nhiệm cộng đồng',
      opening: `Nho giáo (Khổng giáo) để lại dấu ấn sâu sắc trong văn hóa giáo dục, gia đình và ứng xử xã hội ở nhiều nước Đông Á, trong đó có Việt Nam. Trọng tâm của *Luận Ngữ* là việc **tự rèn luyện phẩm hạnh cá nhân** trước khi bàn đến quản trị gia đình và xã hội.`,
    },
    {
      catalogId: 'rel_tin_nguong_vn',
      contentType: 'religion_book',
      religion: 'Tín ngưỡng dân gian Việt Nam',
      genre: 'Sách tôn giáo',
      title: 'Thờ Cúng Tổ Tiên & Đạo Mẫu Trong Đời Sống Người Việt',
      author: 'Góc Xã hội – Nhân văn Bến Truyện',
      tags: ['Việt Nam', 'tổ tiên', 'di sản'],
      color: '#346982',
      ageDays: 0,
      synopsis: 'Tìm hiểu nét đẹp “uống nước nhớ nguồn”, lễ giỗ gia đình và Thực hành Tín ngưỡng thờ Mẫu Tam phủ của người Việt.',
      references: 'UNESCO (2016). Practices related to the Viet beliefs in the Mother Goddesses of Three Realms — Intangible Cultural Heritage of Humanity.',
      chapterTitle: 'Sự gắn kết giữa ký ức gia đình và cộng đồng',
      opening: `Bên cạnh các tôn giáo lớn từ bên ngoài, đời sống tinh thần Việt Nam được nuôi dưỡng sâu bền bởi **tín ngưỡng thờ cúng tổ tiên** và **tín ngưỡng thờ Mẫu**. Đó là cách cộng đồng gìn giữ lòng biết ơn đối với người đi trước, thiên nhiên và những người có công với quê hương.`,
    },
    {
      catalogId: 'sci_thien_kien_nhan_thuc',
      contentType: 'religion_book',
      religion: 'Tâm lý học & Giáo dục',
      genre: 'Sách Xã hội – Nhân văn',
      title: 'Vì sao chúng ta dễ ghi nhớ câu chuyện hơn là con số thống kê?',
      author: 'Góc Xã hội – Nhân văn Bến Truyện',
      tags: ['tâm lý học', 'nhận thức', 'kể chuyện'],
      color: '#7a4e6b',
      ageDays: 1,
      synopsis: 'Phân tích cơ chế xử lý thông tin của trí nhớ dài hạn và lý do kể chuyện giúp tri thức dễ tiếp cận hơn.',
      references: 'Kahneman, D. (2011). Thinking, Fast and Slow. Farrar, Straus and Giroux.\nHeath, C., & Heath, D. (2007). Made to Stick. Random House.',
      chapterTitle: 'Cầu nối giữa dữ liệu và cảm xúc',
      opening: `Khi đọc một bảng số liệu thuần túy, não bộ chủ yếu kích hoạt các vùng xử lý ngôn ngữ và logic tuyến tính. Nhưng khi dữ liệu đó gắn với **bối cảnh, nhân vật và hệ quả cụ thể**, nhiều mạng lưới cảm xúc và hình ảnh cùng hoạt động, giúp trí nhớ lưu giữ thông tin bền vững hơn.`,
    },
  ];

  // Consolidated Science & Engineering fields (8 cohesive STEM groups)
  const SCIENCE_FIELDS = [
    'Khoa học tự nhiên',
    'Toán học & Logic',
    'Công nghệ & Trí tuệ nhân tạo',
    'Kỹ thuật & Cơ khí – Điện tử',
    'Y học, Sinh học & Sức khỏe',
    'Trái Đất & Môi trường',
    'Khoa học ứng dụng & Đời sống',
    'Liên ngành / Khác',
  ];

  // Curated original science books, articles & analyses across fields.
  const SCIENCE_CATALOG = [
    {
      catalogId: 'sci_song_hap_dan',
      contentType: 'science_article',
      scienceField: 'Khoa học tự nhiên',
      genre: 'Bài báo khoa học',
      title: 'Cách giao thoa kế laser nghe được tiếng gợn của không-thời gian',
      author: 'Góc Khoa học Bến Truyện',
      tags: ['sóng hấp dẫn', 'tương đối rộng', 'thiên văn'],
      color: '#2b547e',
      ageDays: 0,
      synopsis: 'Tóm tắt trực quan nguyên lý đo biến dạng nhỏ hơn đường kính hạt proton của các đài quan sát sóng hấp dẫn thế hệ mới.',
      references: 'Einstein, A. (1918). Über Gravitationswellen. Sitzungsberichte der Königlich Preußischen Akademie der Wissenschaften zu Berlin, 154–167.\nAbbott, B. P., et al. (LIGO Scientific Collaboration and Virgo Collaboration). (2016). Observation of Gravitational Waves from a Binary Black Hole Merger. Physical Review Letters, 116(6), 061102. https://doi.org/10.1103/PhysRevLett.116.061102',
      chapterTitle: 'Từ dự đoán toán học đến tín hiệu thực nghiệm',
      opening: `## 1. Đặt vấn đề

Khi hai hố đen quay quanh nhau và hợp nhất ở khoảng cách hàng tỷ năm ánh sáng, chúng giải phóng năng lượng dưới dạng **sóng hấp dẫn** làm co giãn chính cấu trúc không-thời gian.

## 2. Nguyên lý đo lường

Một giao thoa kế hình chữ L sử dụng hai chùm tia laser vuông góc dài nhiều kilomet. Khi sóng đi qua, một nhánh dài hơn nhánh kia một khoảng vô cùng nhỏ, khiến vân giao thoa ánh sáng dịch chuyển và tạo thành tín hiệu điện tử có thể phân tích phổ tần.

> Mục tiêu của bài viết này là giúp người đọc không chuyên vẫn nắm được trực giác vật lý mà không bị choáng ngợp bởi phương trình vi phân.`,
    },
    {
      catalogId: 'sci_mang_than_kinh_hoc_may',
      contentType: 'science_analysis',
      scienceField: 'Công nghệ & Trí tuệ nhân tạo',
      genre: 'Phân tích khoa học',
      title: 'Giới hạn của suy luận thống kê trong mô hình ngôn ngữ lớn',
      author: 'Góc Khoa học Bến Truyện',
      tags: ['trí tuệ nhân tạo', 'suy luận', 'NLP'],
      color: '#2f5d62',
      ageDays: 1,
      synopsis: 'Phân tích sự khác biệt giữa khả năng tổng hợp mẫu ngôn ngữ ấn tượng và năng lực xây dựng mô hình nhân quả bền vững.',
      references: 'Pearl, J. (2009). Causality: Models, Reasoning, and Inference (2nd ed.). Cambridge University Press. ISBN 978-0-521-89560-6.\nVaswani, A., Shazeer, N., Parmar, N., Uszkoreit, J., Jones, L., Gomez, A. N., Kaiser, Ł., & Polosukhin, I. (2017). Attention Is All You Need. Advances in Neural Information Processing Systems (NeurIPS 2017), 30. https://arxiv.org/abs/1706.03762',
      chapterTitle: 'Khi xác suất gặp bài toán nhân quả',
      opening: `## Quan sát chính

Các mô hình học sâu hiện đại học cực tốt mối tương quan thống kê trên văn bản quy mô lớn. Tuy nhiên, khi gặp một tình huống **ngược trực giác hoặc chưa từng xuất hiện trong dữ liệu huấn luyện**, chúng dễ mắc lỗi tự tin sai lệch.

## Hướng cải thiện

- Kết hợp kiểm chứng hình thức (formal verification) và truy xuất tài liệu có nguồn.
- Phân tách rõ giữa việc *dự đoán từ tiếp theo* và việc *mô phỏng hệ quả nhân quả*.`,
    },
    {
      catalogId: 'sci_giai_ma_giac_ngu',
      contentType: 'science_book',
      scienceField: 'Y học, Sinh học & Sức khỏe',
      genre: 'Sách khoa học',
      title: 'Nhịp Sinh Học Và Hành Trình Tái Tạo Của Bộ Não Khi Ngủ',
      author: 'Góc Khoa học Bến Truyện',
      tags: ['giấc ngủ', 'não bộ', 'sức khỏe'],
      color: '#4e6e48',
      ageDays: 2,
      synopsis: 'Bản thảo sách phổ biến khoa học giải thích các chu kỳ ngủ REM/non-REM, cơ chế củng cố trí nhớ và ánh sáng tự nhiên.',
      references: 'Borbély, A. A. (1982). A two process model of sleep regulation. Human Neurobiology, 1(3), 195–204.\nXie, L., Kang, H., Xu, Q., Chen, M. J., Liao, Y., Thiyagarajan, M., O\'Donnell, J., Christensen, D. J., Nicholson, C., Iliff, J. J., Takano, T., Deane, R., & Nedergaard, M. (2013). Sleep drives metabolite clearance from the adult brain. Science, 342(6156), 373–377. https://doi.org/10.1126/science.1241224',
      chapterTitle: 'Chương 1: Chiếc đồng hồ bên trong tế bào',
      opening: `Mỗi buổi tối, dù không hề có chuông báo, cơ thể con người vẫn âm thầm hạ nhiệt độ lõi và tiết hormone đánh dấu giờ nghỉ ngơi.

Cuốn sách này chia nhỏ các nghiên cứu thần kinh học phức tạp thành từng câu chuyện đời thường về giấc ngủ trưa, ánh sáng màn hình và cách trí nhớ sắp xếp lại ký ức trong đêm.`,
    },
    {
      catalogId: 'sci_khi_hau_dai_duong',
      contentType: 'science_article',
      scienceField: 'Trái Đất & Môi trường',
      genre: 'Bài báo khoa học',
      title: 'Vai trò hấp thụ nhiệt của đại dương trong biến đổi khí hậu',
      author: 'Góc Khoa học Bến Truyện',
      tags: ['khí hậu', 'đại dương', 'môi trường'],
      color: '#346982',
      ageDays: 3,
      synopsis: 'Tổng hợp dữ liệu đo nhiệt dung đại dương và giải thích vì sao sự nóng lên tầng mặt biển làm thay đổi quy luật mưa bão.',
      references: 'Cheng, L., Abraham, J., Trenberth, K. E., Fasullo, J., Boyer, T., Mann, M. E., et al. (2022). Another Record: Ocean Warming Continues through 2021 despite La Niña Conditions. Advances in Atmospheric Sciences, 39, 373–385. https://doi.org/10.1007/s00376-022-1461-3\nIPCC. (2021). Climate Change 2021: The Physical Science Basis. Contribution of Working Group I to the Sixth Assessment Report of the Intergovernmental Panel on Climate Change.',
      chapterTitle: 'Bể chứa năng lượng khổng lồ của hành tinh',
      opening: `## Tổng quan

Hơn 90% lượng nhiệt dư thừa tích tụ trong hệ khí hậu kể từ thập niên 1970 được hấp thụ bởi **đại dương**. Nhờ nhiệt dung riêng cao của nước, nhiệt độ không khí tăng chậm hơn thực tế vật lý — nhưng đổi lại, mực nước biển dâng lên do giãn nở nhiệt và hệ sinh thái san hô chịu áp lực lớn.`,
    },
  ];

  // Curated original story seeds/catalog for genre-based recommendations.
  const DISCOVER_CATALOG = [
    {
      catalogId: 'cat_tiem_hoa_dem',
      title: 'Tiệm Hoa Mở Sau Nửa Đêm',
      author: 'Kho gợi ý Bến Truyện',
      genre: 'Tình cảm',
      tags: ['đô thị', 'lãng mạn', 'chữa lành'],
      color: '#9b3d3d',
      rating: 4.8,
      ageDays: 1,
      synopsis: 'Cô gái bán hoa chỉ mở cửa từ 23h đến 3h sáng cho những người mang trong lòng một lời xin lỗi chưa kịp nói.',
      chapterTitle: 'Bó cúc trắng lúc 1 giờ 15',
      opening: `Ánh đèn vàng trước con hẻm nhỏ hắt xuống mặt đường ướt sương. Đúng lúc chiếc xe buýt cuối cùng lướt qua, cánh cửa gỗ xanh rêu của tiệm hoa khẽ mở.

Chàng trai mặc áo khoác xám ngập ngừng đứng ngoài bậc thềm, tay cầm mảnh giấy ghi địa chỉ đã nhăn nhàu...`,
    },
    {
      catalogId: 'cat_can_phong_so_404',
      title: 'Căn Phòng Không Có Trên Bản Vẽ',
      author: 'Kho gợi ý Bến Truyện',
      genre: 'Trinh thám / Kinh dị',
      tags: ['bí ẩn', 'điều tra', 'hồi hộp'],
      color: '#4e4259',
      rating: 4.7,
      ageDays: 2,
      synopsis: 'Khi sửa sang khu chung cư cũ thời bao cấp, một kiến trúc sư phát hiện hành lang tầng bốn dài hơn bản thiết kế đúng ba mét.',
      chapterTitle: 'Dấu phấn sau bức tường gạch',
      opening: `Thước dây thép khựng lại ở mốc 18,4 mét. Minh nhíu mày nhìn lại bản vẽ gốc đã ố vàng trên tay — ở đây lẽ ra phải là bức tường đầu hồi kín bưng.

Khi gõ nhẹ cán búa vào lớp vôi tróc, một âm thanh rỗng vang lên rất khẽ...`,
    },
    {
      catalogId: 'cat_thu_vien_ky_uc',
      title: 'Thư Viện Lưu Trữ Mùa Hè',
      author: 'Kho gợi ý Bến Truyện',
      genre: 'Khoa học viễn tưởng',
      tags: ['tương lai', 'ký ức', 'nhẹ nhàng'],
      color: '#2f5d62',
      rating: 4.9,
      ageDays: 0,
      synopsis: 'Năm 2089, con người có thể gửi một ngày nắng đẹp vào buồng lưu trữ để mượn lại vào những mùa đông dài nhất.',
      chapterTitle: 'Phiếu mượn số 07-2026',
      opening: `Màn hình kính trong suốt trước quầy thủ thư nhấp nháy dòng chữ màu lam: *"Một buổi chiều đi dạo ven sông — độ ẩm 62%, mùi cà phê sữa đá thoang thoảng."*

Huy đặt bàn tay lên máy quét, do dự giữa việc mượn lại ký ức cũ hay giữ chỗ cho một ngày chưa từng tới...`,
    },
    {
      catalogId: 'cat_ben_do_giang_son',
      title: 'Lá Thư Từ Trạm Đò Sông Lục',
      author: 'Kho gợi ý Bến Truyện',
      genre: 'Lịch sử / Cổ đại',
      tags: ['cổ phong', 'giang hồ', 'tình bạn'],
      color: '#8a6227',
      rating: 4.6,
      ageDays: 4,
      synopsis: 'Một viên thư lại trẻ mang theo chiếc hộp sơn mài qua bảy bến đò để tìm lại người chép sử bị thất lạc.',
      chapterTitle: 'Sương sớm trên bến đò cũ',
      opening: `Con nước ròng để lộ dải bãi bồi phủ đầy lau trắng. Ông lái đò già nhấc mái chèo, liếc nhìn dấu triện đỏ trên ống trúc treo bên hông vị khách trẻ.

"Cậu đi hướng Bắc mùa này là ngược gió đấy," ông nói nhỏ, giọng lẫn vào tiếng nước vỗ mạn thuyền...`,
    },
    {
      catalogId: 'cat_ban_do_dao_gio',
      title: 'Hải Trình Qua Quần Đảo Gió Ngược',
      author: 'Kho gợi ý Bến Truyện',
      genre: 'Phiêu lưu',
      tags: ['biển cả', 'hành trình', 'khám phá'],
      color: '#346982',
      rating: 4.5,
      ageDays: 3,
      synopsis: 'Trên vùng biển nơi kim la bàn luôn xoay về hướng ngọn hải đăng đổ nát, một đoàn thủy thủ trẻ đi tìm tấm bản đồ cuối cùng.',
      chapterTitle: 'Cánh buồm đỏ lúc rạng đông',
      opening: `Khi mặt trời nhô lên khỏi đường chân trời, cả boong tàu vỡ òa trong tiếng hô. Ngọn đá đen hình vây cá mập sừng sững giữa màn sương muối — đúng như nét vẽ run rẩy trên góc phải tấm hải đồ.`,
    },
    {
      catalogId: 'cat_nhung_buoi_sang_cham',
      title: 'Ghi Chép Từ Ban Công Tầng Ba',
      author: 'Kho gợi ý Bến Truyện',
      genre: 'Tản văn / Hồi ký',
      tags: ['đời thường', 'suy ngẫm', 'mùa thu'],
      color: '#4e6e48',
      rating: 4.7,
      ageDays: 5,
      synopsis: 'Những mảnh chuyện ngắn gọn về ly cà phê phin buổi sáng, bác hàng xóm tưới lan và tiếng rao bánh mì đầu ngõ.',
      chapterTitle: 'Sáu giờ mười lăm phút sáng',
      opening: `Thành phố không thức dậy bằng tiếng chuông báo thức. Nó thức dậy bằng tiếng chổi tre quét lá sấu dọc vỉa hè, tiếng cửa sắt kéo lên lách cách và mùi khói bếp thoang thoảng qua khe cửa chớp...`,
    },
    {
      catalogId: 'cat_ngoi_den_tren_may',
      title: 'Người Gác Đèn Trên Đỉnh Đồi Thông',
      author: 'Kho gợi ý Bến Truyện',
      genre: 'Kỳ ảo / Huyền huyễn',
      tags: ['rừng thông', 'ma thuật nhẹ', 'hành trình'],
      color: '#4f5d95',
      rating: 4.8,
      ageDays: 1,
      synopsis: 'Mỗi chiếc đèn lồng được thắp sáng trên đỉnh đồi lại dẫn đường cho một ước mơ bị lạc tìm về với chủ nhân của nó.',
      chapterTitle: 'Bấc đèn màu xanh ngọc',
      opening: `Đêm nay gió thông rì rào khác thường. Linh leo lên bậc đá thứ chín mươi chín, thấy chiếc đèn lồng treo ở cành thông già nhất đang tự rung nhẹ dù chẳng có bàn tay nào chạm tới...`,
    },
    {
      catalogId: 'cat_quan_com_nho',
      title: 'Bát Canh Chua Của Bà Ngoại',
      author: 'Kho gợi ý Bến Truyện',
      genre: 'Đời thường',
      tags: ['gia đình', 'ấm áp', 'ẩm thực'],
      color: '#7a4e6b',
      rating: 4.9,
      ageDays: 0,
      synopsis: 'Sau năm năm xa nhà, Vy trở về căn bếp nhỏ và học lại công thức nấu ăn chưa từng được ghi chép trên bất kỳ tờ giấy nào.',
      chapterTitle: 'Nắm me chín và tiếng dao thớt',
      opening: `Mùi hành phi vàng rộm bay ra tận đầu ngõ khiến Vy bất giác chạy nhanh hơn vài bước. Cánh cửa gỗ vẫn kêu đúng tiếng *cót két* quen thuộc từ thuở còn bé xíu...`,
    },
  ];

  // ---------- Helpers ----------

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function uid(prefix = 'id') {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
    }
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function todayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function safeIso(val, fallback) {
    if (!val) return fallback;
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? fallback : d.toISOString();
  }

  function formatTime(isoOrDate) {
    const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  function formatShortDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  }

  function formatNumber(n) {
    return (Number(n) || 0).toLocaleString('vi-VN');
  }

  function countWords(text) {
    if (!text) return 0;
    const cleaned = String(text).replace(/[*_`>#~]/g, ' ').trim();
    if (!cleaned) return 0;
    return cleaned.split(/\s+/).filter(Boolean).length;
  }

  function countChars(text) {
    return text ? String(text).length : 0;
  }

  function estimateReadMinutes(words) {
    if (!words) return 0;
    return Math.max(1, Math.round(words / READING_WPM));
  }

  function slugifyFilename(name) {
    const base = String(name || 'truyen')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return base || 'truyen';
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function parseTags(raw) {
    if (Array.isArray(raw)) {
      return [...new Set(raw.map((t) => String(t || '').trim()).filter(Boolean))].slice(0, 12);
    }
    return [
      ...new Set(
        String(raw || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      ),
    ].slice(0, 12);
  }

  function displayAuthor(story) {
    if (!story) return ANONYMOUS_LABEL;
    if (story.anonymous) return ANONYMOUS_LABEL;
    return story.author && story.author.trim() ? story.author.trim() : ANONYMOUS_LABEL;
  }

  function avatarInitial(name) {
    const clean = String(name || 'Đ').trim();
    return clean ? clean.charAt(0).toUpperCase() : 'Đ';
  }

  function isImeConfirm(event) {
    return Boolean(event.isComposing) || event.keyCode === 229;
  }

  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (value === null || value === undefined || value === false) continue;
      if (key === 'className') {
        node.className = value;
      } else if (key === 'text') {
        node.textContent = value;
      } else if (key === 'dataset') {
        for (const [dk, dv] of Object.entries(value)) {
          node.dataset[dk] = dv;
        }
      } else if (key.startsWith('on') && typeof value === 'function') {
        node.addEventListener(key.slice(2).toLowerCase(), value);
      } else {
        node.setAttribute(key, value === true ? '' : String(value));
      }
    }
    for (const child of children) {
      if (child === null || child === undefined) continue;
      node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
    }
    return node;
  }

  // ---------- Default Sample Library ----------

  function createSampleLibrary() {
    const now = new Date().toISOString();
    const earlier = new Date(Date.now() - 3600 * 1000 * 4).toISOString();
    const muchEarlier = new Date(Date.now() - 3600 * 1000 * 26).toISOString();
    const storyId = uid('story');
    const story2Id = uid('story');
    const ch1Id = uid('ch');
    const ch2Id = uid('ch');
    const s2Ch1Id = uid('ch');

    return {
      version: 1,
      activeStoryId: storyId,
      activeChapterId: ch1Id,
      ui: {
        theme: 'light',
        mode: 'write',
        sidebarTab: 'chapters',
        sidebarCollapsed: false,
        readerScope: 'chapter',
        readerFont: 'serif',
        readerFontSize: 19,
        readerWidth: 'medium',
      },
      dailyStats: {
        date: todayKey(),
        wordsWritten: 0,
      },
      stories: [
        {
          id: storyId,
          title: 'Quán Trà Cuối Hẻm Mưa',
          author: ANONYMOUS_LABEL,
          genre: 'Truyện ngắn',
          tags: ['đời thường', 'mùa mưa', 'chữa lành'],
          color: '#2f5d62',
          dailyGoal: 1000,
          published: true,
          anonymous: true,
          allowComments: true,
          synopsis: 'Ở cuối con hẻm nhỏ chỉ hiện ra khi trời đổ mưa rào, có một quán trà không treo biển hiệu — nơi người ta đổi một kỷ niệm cũ lấy một chén trà nóng.',
          createdAt: now,
          updatedAt: now,
          chapters: [
            {
              id: ch1Id,
              title: 'Chén trà ô long lúc bảy giờ tối',
              status: 'revising',
              updatedAt: now,
              content: `Cơn mưa tháng Mười đổ ập xuống con phố cũ đúng lúc đèn đường vừa bật sáng. Minh nép vội dưới mái hiên rêu phong của một căn nhà gỗ, rũ nước mưa khỏi gấu quần rồi mới ngẩng đầu lên.

Trên ô cửa kính mờ hơi nước, một dòng chữ viết tay bằng phấn trắng hiện ra rất khẽ:

> *Uống trà không? Ở đây chỉ thu tiền bằng một câu chuyện chưa từng kể cho ai.*

Minh bật cười, nghĩ bụng chắc lại là chiêu trò của một quán cà phê mới mở. Nhưng gió lạnh thốc vào gáy khiến anh đẩy cánh cửa gỗ kêu *kẽo kẹt*. Chuông đồng nhỏ reo một tiếng thanh mảnh.

***

Phía sau quầy gỗ thấp là một ông lão đang chậm rãi tráng ấm đất nung. Mùi khói trà quyện với mùi gỗ ẩm khiến cả căn phòng nhỏ ấm hẳn lên.

"Cậu muốn uống thứ gì?" ông lão không ngẩng đầu, giọng trầm như tiếng mưa rơi trên ngói.

"Cháu... chưa biết. Quán có trà nào nóng không ạ?"

Ông lão dừng tay, đặt nắp ấm xuống bàn. Ánh đèn vàng hắt lên đôi mắt tinh anh đến lạ:

"Trà thì nóng cả. Chỉ có điều, **người ta thường mang đến những ký ức đã nguội**."`,
            },
            {
              id: ch2Id,
              title: 'Cái giá của một lời hứa cũ',
              status: 'draft',
              updatedAt: now,
              content: `Chiếc ấm đất rót ra dòng trà màu hổ phách trong vắt. Làn khói mảnh uốn lượn lên trần nhà gỗ, tan biến vào bóng tối góc phòng.

Minh cầm chén trà, hơi ấm len qua đầu ngón tay lạnh buốt. Anh nhìn ra khung cửa sổ nơi những giọt mưa kéo thành từng vệt dài loang loáng ánh đèn xe ngoài đại lộ.

"Cháu từng có một chiếc chìa khóa," Minh bắt đầu chậm rãi. "Của một căn gác nhỏ nơi hai đứa vẫn hay ngồi nghe băng cassette cũ..."

Ghi chú cho bản nháp: triển khai thêm đoạn hồi ức của Minh và phản ứng bất ngờ của ông lão chủ quán ở cuối chương.`,
            },
          ],
          characters: [
            {
              id: uid('chr'),
              name: 'Trần Quang Minh',
              tag: 'Nhân vật chính',
              extra: '26 tuổi · Kiến trúc sư trẻ',
              detail: 'Sống khép kín, hay giữ lại đồ vật cũ vì sợ quên mất những người từng đi qua đời mình. Vô tình bước vào quán trà sau một buổi tối thất nghiệp và chia tay bạn gái cũ.',
            },
            {
              id: uid('chr'),
              name: 'Ông lão chủ quán',
              tag: 'Nhân vật bí ẩn',
              extra: 'Ngoài 60 · Không rõ tên thật',
              detail: 'Điềm đạm, pha trà rất chậm và lắng nghe nhiều hơn nói. Mỗi lần khách rời đi, ông lại ghi một dòng ngắn vào cuốn sổ bìa vải nâu.',
            },
          ],
          world: [
            {
              id: uid('wld'),
              name: 'Quán Trà Cuối Hẻm',
              tag: 'Địa điểm',
              extra: 'Chỉ mở khi trời mưa sau 18h',
              detail: 'Nằm sâu cuối hẻm lát đá tổ ong. Bên trong chỉ có bốn chiếc bàn thấp, ánh đèn vàng ấm, mùi lá trà khô và tiếng nước sôi lách tách trên bếp than.',
            },
          ],
          outline: [
            {
              id: uid('out'),
              name: 'Mở đầu: Cơn mưa và cánh cửa gỗ',
              tag: 'Ý tưởng hoàn chỉnh',
              extra: '',
              chapterId: ch1Id,
              detail: 'Giới thiệu không khí u hoài, đưa Minh đến quán trà và thiết lập luật chơi kỳ lạ của quán.',
            },
            {
              id: uid('out'),
              name: 'Cao trào: Chiếc chìa khóa trong túi áo',
              tag: 'Đang viết',
              extra: '',
              chapterId: ch2Id,
              detail: 'Minh kể về lời hứa bị bỏ lỡ. Ông lão mở ngăn kéo cũ và lấy ra một chiếc hộp gỗ giống hệt ký ức của anh.',
            },
          ],
          comments: [
            {
              id: uid('cmt'),
              chapterId: ch1Id,
              author: 'Lan Anh',
              mood: 'warmth',
              body: 'Câu kết “Trà thì nóng cả. Chỉ có điều, người ta thường mang đến những ký ức đã nguội.” chạm vào lòng mình lắm. Cảm ơn bạn đã kể một câu chuyện dịu dàng như vậy.',
              likes: 4,
              likedByMe: false,
              createdAt: muchEarlier,
              replies: [
                {
                  id: uid('rpl'),
                  author: ANONYMOUS_LABEL,
                  isAuthor: true,
                  body: 'Cảm ơn Lan Anh đã lắng nghe! Mình thấy nhẹ lòng hơn khi viết tiếp chương 2.',
                  createdAt: earlier,
                },
              ],
            },
            {
              id: uid('cmt'),
              chapterId: ch2Id,
              author: 'Hoàng Nam',
              mood: 'cheer',
              body: 'Mình rất thích đoạn chiếc chìa khóa cũ. Cứ viết theo nhịp của riêng bạn nhé!',
              likes: 2,
              likedByMe: false,
              createdAt: earlier,
              replies: [],
            },
          ],
        },
        {
          id: story2Id,
          title: 'Chuyến Tàu Đêm Qua Đèo Mây',
          author: 'Bút danh của bạn',
          genre: 'Kỳ ảo / Huyền huyễn',
          tags: ['chuyến tàu', 'bí ẩn', 'đêm khuya'],
          color: '#4f5d95',
          dailyGoal: 800,
          published: false,
          anonymous: false,
          allowComments: true,
          synopsis: 'Mỗi đêm rằm, một đoàn tàu hơi nước không có trong lịch trình lặng lẽ dừng ở sân ga bỏ hoang trên đỉnh đèo.',
          createdAt: now,
          updatedAt: now,
          chapters: [
            {
              id: s2Ch1Id,
              title: 'Chiếc vé bằng đồng cũ',
              status: 'draft',
              updatedAt: now,
              content: `Sương mù phủ kín đường ray khi đồng hồ trên tháp chuông cũ điểm mười hai tiếng. An siết chặt tấm vé bằng đồng vừa nhặt được dưới bậc thềm nhà ga, lắng nghe tiếng còi tàu vọng lại từ tận sâu trong thung lũng...`,
            },
          ],
          characters: [],
          world: [],
          outline: [],
          comments: [],
        },
      ],
    };
  }

  // ---------- Storage & Anonymous Local Accounts ----------

  function activeStorageKey() {
    return currentAccountId ? `butmuc_account_data_${currentAccountId}` : STORAGE_KEY;
  }

  function loadAccountsRegistry() {
    try {
      const raw = localStorage.getItem(ACCOUNTS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((a) => a && typeof a.id === 'string') : [];
    } catch {
      return [];
    }
  }

  function saveAccountsRegistry(list) {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
  }

  function getActiveAccount() {
    if (!currentAccountId) return null;
    return accounts.find((a) => a.id === currentAccountId) || null;
  }

  function generateAnonymousHandle() {
    const prefixes = ['Người Kể', 'Bóng Mực', 'Trang Giấy', 'Gió Chiều', 'Ánh Đèn', 'Sương Sớm', 'Hạt Mưa', 'Chữ Nhỏ'];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const rand = new Uint16Array(1);
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      crypto.getRandomValues(rand);
    } else {
      rand[0] = Math.floor(Math.random() * 9999);
    }
    const num = String((rand[0] % 9000) + 1000);
    return `${prefix} #${num}`;
  }

  function bytesToHex(buf) {
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  async function hashPasswordSalted(password, saltHex) {
    if (!(typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.digest === 'function')) {
      throw new Error('Trình duyệt không hỗ trợ Web Crypto (SHA-256) trên kết nối này. Hãy bỏ trống mật khẩu hoặc mở qua http://localhost / https://.');
    }
    const enc = new TextEncoder();
    const data = enc.encode(`${saltHex}:${password}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return bytesToHex(digest);
  }

  function createRandomSaltHex() {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return bytesToHex(bytes);
  }

  function createEmptyLibrary() {
    return {
      version: 1,
      activeStoryId: null,
      activeChapterId: null,
      ui: {
        theme: state ? state.ui.theme : 'light',
        mode: 'write',
        sidebarTab: 'chapters',
        sidebarCollapsed: false,
        readerScope: 'chapter',
        readerFont: 'cambria',
        readerFontSize: 19,
        readerLeading: '1.9',
        readerAlign: 'justify',
        readerWidth: 'medium',
        editorFont: 'cambria',
        editorFontSize: 18,
        preferredGenres: [],
      },
      dailyStats: { date: todayKey(), wordsWritten: 0 },
      stories: [],
    };
  }

  function loadLibrary(storageKey = STORAGE_KEY, seedSampleIfEmpty = true) {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return seedSampleIfEmpty ? createSampleLibrary() : createEmptyLibrary();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.stories)) return seedSampleIfEmpty ? createSampleLibrary() : createEmptyLibrary();
      return normalizeLibrary(parsed);
    } catch {
      return seedSampleIfEmpty ? createSampleLibrary() : createEmptyLibrary();
    }
  }

  function normalizeComment(c) {
    const now = new Date().toISOString();
    const mood = MOOD_LABELS[c.mood] ? c.mood : 'empathy';
    return {
      id: typeof c.id === 'string' && c.id ? c.id : uid('cmt'),
      chapterId: typeof c.chapterId === 'string' ? c.chapterId : '',
      author: String(c.author || 'Người đọc ẩn danh').slice(0, 60),
      mood,
      body: String(c.body || ''),
      likes: Math.max(0, Number(c.likes) || 0),
      likedByMe: Boolean(c.likedByMe),
      createdAt: safeIso(c.createdAt, now),
      replies: Array.isArray(c.replies)
        ? c.replies
            .filter((r) => r && typeof r === 'object')
            .map((r) => ({
              id: typeof r.id === 'string' && r.id ? r.id : uid('rpl'),
              author: String(r.author || 'Người đọc ẩn danh').slice(0, 60),
              isAuthor: Boolean(r.isAuthor),
              body: String(r.body || ''),
              createdAt: safeIso(r.createdAt, now),
            }))
        : [],
    };
  }

  const COVER_SWATCHES = ['#2f5d62', '#275c94', '#4f5d95', '#633b8a', '#8c3c4b', '#9a4916', '#7a580e', '#2b663f'];
  // Categorized cover logos: classic literary symbols + weather, personal items, electronics, people, animals, emoji expressions.
  const COVER_EMBLEM_CATEGORIES = [
    {
      id: 'classic',
      label: 'Cổ điển',
      items: ['✒', '✎', '§', '¶', '❝', '❦', '✦', '✧', '❖', '◈', '◇', '◎', '⚛', '∑', '∞', '∆', '⚖', '⚑'],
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
  let activeEmblemCat = 'classic';

  const COVER_POSITIONS = ['top-left', 'top-center', 'top-right', 'bottom-left', 'center', 'bottom-right'];

  function normalizeCover(raw, fallbackColor) {
    const c = raw && typeof raw === 'object' ? raw : {};
    const validHex = (val, def) => (typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val) ? val : def);
    const parsedScale = Number(c.emblemSize);
    const emblemSize = Number.isFinite(parsedScale) ? Math.max(0.6, Math.min(2.0, parsedScale)) : 1.0;
    const emblemPos = COVER_POSITIONS.includes(c.emblemPos) ? c.emblemPos : 'center';
    return {
      primaryColor: validHex(c.primaryColor, validHex(fallbackColor, '#2f5d62')),
      accentColor: validHex(c.accentColor, '#f8eed4'),
      template: ['classic', 'minimal', 'arch', 'band', 'gradient'].includes(c.template) ? c.template : 'classic',
      spineStyle: ['solid', 'ribbed', 'contrast'].includes(c.spineStyle) ? c.spineStyle : 'solid',
      // Allow up to 16 UTF-16 code units so compound ZWJ emojis (e.g. 👩‍⚕️, 🧑‍🚀) are never truncated
      emblem: typeof c.emblem === 'string' ? c.emblem.slice(0, 16) : '',
      emblemSize,
      emblemPos,
      spineText: String(c.spineText || '').slice(0, 60),
      backBlurb: String(c.backBlurb || '').slice(0, 500),
      backFooter: String(c.backFooter || '').slice(0, 90),
    };
  }

  function normalizeStory(s) {
    const now = new Date().toISOString();
    const rawGenre = String(s.genre || 'Truyện ngắn').trim();
    const genre = rawGenre || 'Truyện ngắn';
    const color = typeof s.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(s.color) ? s.color : '#2f5d62';
    const contentType = CONTENT_TYPE_LABELS[s.contentType] ? s.contentType : 'story';
    const scienceField = isScienceType(contentType)
      ? mapLegacyScienceField(s.scienceField)
      : '';
    const religion = isReligionType(contentType)
      ? mapLegacyHumanitiesGroup(s.religion)
      : '';
    return {
      id: typeof s.id === 'string' && s.id ? s.id : uid('story'),
      contentType,
      scienceField,
      religion,
      references: String(s.references || ''),
      title: String(s.title || 'Truyện chưa đặt tên'),
      author: String(s.author || ''),
      genre,
      tags: parseTags(s.tags),
      color,
      cover: normalizeCover(s.cover, color),
      dailyGoal: Math.max(100, Math.min(50000, Number(s.dailyGoal) || 1000)),
      synopsis: String(s.synopsis || ''),
      sourceCatalogId: typeof s.sourceCatalogId === 'string' ? s.sourceCatalogId : '',
      published: Boolean(s.published),
      anonymous: Boolean(s.anonymous),
      allowComments: s.allowComments !== false,
      likes: Math.max(0, Math.floor(Number(s.likes) || 0)),
      likedByMe: Boolean(s.likedByMe),
      createdAt: safeIso(s.createdAt, now),
      updatedAt: safeIso(s.updatedAt, now),
      chapters:
        Array.isArray(s.chapters) && s.chapters.filter((c) => c && typeof c === 'object').length > 0
          ? s.chapters
              .filter((c) => c && typeof c === 'object')
              .map((c, idx) => ({
                id: typeof c.id === 'string' && c.id ? c.id : uid('ch'),
                title: String(c.title ?? `Chương ${idx + 1}`),
                status: STATUS_LABELS[c.status] ? c.status : 'draft',
                content: String(c.content ?? ''),
                updatedAt: safeIso(c.updatedAt, now),
              }))
          : [
              {
                id: uid('ch'),
                title: 'Chương 1',
                status: 'draft',
                content: '',
                updatedAt: now,
              },
            ],
      characters: Array.isArray(s.characters) ? s.characters.filter((n) => n && typeof n === 'object').map(normalizeNote) : [],
      world: Array.isArray(s.world) ? s.world.filter((n) => n && typeof n === 'object').map(normalizeNote) : [],
      outline: Array.isArray(s.outline) ? s.outline.filter((n) => n && typeof n === 'object').map(normalizeNote) : [],
      comments: Array.isArray(s.comments) ? s.comments.filter((c) => c && typeof c === 'object').map(normalizeComment) : [],
    };
  }

  function normalizeNote(n) {
    return {
      id: typeof n.id === 'string' && n.id ? n.id : uid('note'),
      name: String(n.name || 'Chưa đặt tên'),
      tag: String(n.tag || ''),
      extra: String(n.extra || ''),
      chapterId: typeof n.chapterId === 'string' ? n.chapterId : '',
      detail: String(n.detail || ''),
    };
  }

  function normalizeLibrary(data) {
    const stories = data.stories.map(normalizeStory);
    const rawUi = data.ui && typeof data.ui === 'object' ? data.ui : {};
    const ui = {
      theme: THEMES.includes(rawUi.theme) ? rawUi.theme : 'light',
      mode: ['write', 'read', 'notes', 'discover', 'science', 'religion'].includes(rawUi.mode) ? rawUi.mode : 'write',
      sidebarTab: ['chapters', 'characters', 'world', 'outline'].includes(rawUi.sidebarTab) ? rawUi.sidebarTab : 'chapters',
      sidebarCollapsed: Boolean(rawUi.sidebarCollapsed),
      readerScope: rawUi.readerScope === 'story' ? 'story' : 'chapter',
      readerFont: FONT_STACK_VARS[rawUi.readerFont] ? rawUi.readerFont : 'cambria',
      readerFontSize: Math.max(14, Math.min(28, Number(rawUi.readerFontSize) || 19)),
      readerLeading: ['1.6', '1.9', '2.15'].includes(String(rawUi.readerLeading)) ? String(rawUi.readerLeading) : '1.9',
      readerAlign: rawUi.readerAlign === 'left' ? 'left' : 'justify',
      readerWidth: ['narrow', 'medium', 'wide'].includes(rawUi.readerWidth) ? rawUi.readerWidth : 'medium',
      editorFont: FONT_STACK_VARS[rawUi.editorFont] ? rawUi.editorFont : 'cambria',
      editorFontSize: Math.max(14, Math.min(28, Number(rawUi.editorFontSize) || 18)),
      preferredGenres: Array.isArray(rawUi.preferredGenres)
        ? [...new Set(rawUi.preferredGenres.filter((g) => typeof g === 'string' && DEFAULT_GENRES.includes(g)))]
        : [],
      likedCatalogIds: Array.isArray(rawUi.likedCatalogIds)
        ? [...new Set(rawUi.likedCatalogIds.filter((id) => typeof id === 'string' && id))]
        : [],
    };

    const dailyStats =
      data.dailyStats && data.dailyStats.date === todayKey()
        ? { date: todayKey(), wordsWritten: Math.max(0, Number(data.dailyStats.wordsWritten) || 0) }
        : { date: todayKey(), wordsWritten: 0 };

    const activeStory = stories.find((s) => s.id === data.activeStoryId) || stories[0] || null;
    const activeChapter = activeStory
      ? activeStory.chapters.find((c) => c.id === data.activeChapterId) || activeStory.chapters[0] || null
      : null;

    return {
      version: 1,
      activeStoryId: activeStory ? activeStory.id : null,
      activeChapterId: activeChapter ? activeChapter.id : null,
      ui,
      dailyStats,
      stories,
    };
  }

  // ---------- Application State ----------

  let accounts = loadAccountsRegistry();
  let currentAccountId = (() => {
    try {
      const savedId = localStorage.getItem(ACTIVE_ACCOUNT_KEY) || '';
      const found = accounts.find((a) => a.id === savedId);
      // Do not auto-login into a password-protected account after reload
      if (found && !found.passwordHash) return found.id;
      return '';
    } catch {
      return '';
    }
  })();
  let pendingLoginAccountId = '';
  let state = loadLibrary(activeStorageKey(), !currentAccountId);
  let saveTimer = null;
  let toastTimer = null;
  let findLastIndex = -1;
  let editingStoryId = null;
  let editingNoteContext = { type: 'characters', id: null };
  let confirmCallback = null;
  let pendingJsonImportMode = 'merge';
  let lastEditorWordCount = 0;
  let libraryGenreFilter = 'ALL';
  let discoverGenreFilter = 'ALL';
  let scienceFieldFilter = 'ALL';
  let religionFilter = 'ALL';
  let selectedCommentMood = 'empathy';
  let activeReplyCommentId = null;
  let readerTranslationOverride = null; // { targetLang, text } when previewing translation in Reader Mode
  let lastTranslatedOutput = '';

  // Audiobook / Web Speech synthesis state
  const audioState = {
    open: false,
    playing: false,
    paused: false,
    segments: [],
    index: 0,
    rate: 1,
    voiceURI: '',
    voices: [],
    token: 0, // incremented on cancel/stop to ignore stale onend callbacks
  };

  // ---------- State Accessors ----------

  function getActiveStory() {
    return state.stories.find((s) => s.id === state.activeStoryId) || null;
  }

  function getActiveChapter() {
    const story = getActiveStory();
    if (!story) return null;
    return story.chapters.find((c) => c.id === state.activeChapterId) || story.chapters[0] || null;
  }

  function storyTotalWords(story) {
    if (!story) return 0;
    return story.chapters.reduce((sum, ch) => sum + countWords(ch.content), 0);
  }

  function syncDailyDate() {
    const key = todayKey();
    if (state.dailyStats.date !== key) {
      state.dailyStats = { date: key, wordsWritten: 0 };
    }
  }

  // ---------- Persistence ----------

  function setSaveStatus(kind, text) {
    const ind = $('#saveIndicator');
    ind.classList.remove('is-saving', 'is-error');
    if (kind === 'saving') ind.classList.add('is-saving');
    if (kind === 'error') ind.classList.add('is-error');
    ind.textContent = text;
  }

  function persistNow(silent = false) {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    try {
      localStorage.setItem(activeStorageKey(), JSON.stringify(state));
      if (!silent) {
        setSaveStatus('saved', `Đã lưu lúc ${formatTime(new Date())}`);
      } else {
        setSaveStatus('saved', 'Đã lưu');
      }
      return true;
    } catch (err) {
      setSaveStatus('error', 'Không thể lưu (bộ nhớ đầy?)');
      showToast('Không thể lưu vào trình duyệt. Hãy xuất sao lưu JSON ngay!', 4500);
      console.error('Storage save error:', err);
      return false;
    }
  }

  function scheduleSave() {
    setSaveStatus('saving', 'Đang lưu...');
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => persistNow(false), SAVE_DEBOUNCE_MS);
  }

  function showToast(message, duration = 2600) {
    const toast = $('#toast');
    toast.textContent = message;
    toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, duration);
  }

  // ---------- Safe Markdown → DOM Renderer ----------

  function appendInlineMarkdown(parent, text) {
    // Tokenizes **bold**, *italic*, __underline__, ~~strike~~, ==highlight==, and `code` safely via DOM nodes.
    const pattern = /(\*\*[^*]+\*\*|__[^_]+__|~~[^~]+~~|==[^=]+==|\*[^*\n]+\*|`[^`\n]+`)/g;
    let last = 0;
    let match;
    while ((match = pattern.exec(text)) !== null) {
      if (match.index > last) {
        parent.appendChild(document.createTextNode(text.slice(last, match.index)));
      }
      const token = match[0];
      if (token.startsWith('**') && token.endsWith('**')) {
        const strong = document.createElement('strong');
        strong.textContent = token.slice(2, -2);
        parent.appendChild(strong);
      } else if (token.startsWith('__') && token.endsWith('__')) {
        const u = document.createElement('u');
        u.textContent = token.slice(2, -2);
        parent.appendChild(u);
      } else if (token.startsWith('~~') && token.endsWith('~~')) {
        const s = document.createElement('s');
        s.textContent = token.slice(2, -2);
        parent.appendChild(s);
      } else if (token.startsWith('==') && token.endsWith('==')) {
        const mark = document.createElement('mark');
        mark.className = 'text-highlight';
        mark.textContent = token.slice(2, -2);
        parent.appendChild(mark);
      } else if (token.startsWith('*') && token.endsWith('*')) {
        const em = document.createElement('em');
        em.textContent = token.slice(1, -1);
        parent.appendChild(em);
      } else if (token.startsWith('`') && token.endsWith('`')) {
        const code = document.createElement('code');
        code.textContent = token.slice(1, -1);
        parent.appendChild(code);
      }
      last = pattern.lastIndex;
    }
    if (last < text.length) {
      parent.appendChild(document.createTextNode(text.slice(last)));
    }
  }

  function renderMarkdownInto(container, markdown) {
    const lines = String(markdown || '').replace(/\r\n/g, '\n').split('\n');
    let paraLines = [];
    let quoteLines = [];
    let listItems = [];

    const flushPara = () => {
      if (!paraLines.length) return;
      const p = document.createElement('p');
      paraLines.forEach((line, idx) => {
        if (idx > 0) p.appendChild(document.createElement('br'));
        appendInlineMarkdown(p, line);
      });
      container.appendChild(p);
      paraLines = [];
    };

    const flushQuote = () => {
      if (!quoteLines.length) return;
      const bq = document.createElement('blockquote');
      const p = document.createElement('p');
      quoteLines.forEach((line, idx) => {
        if (idx > 0) p.appendChild(document.createElement('br'));
        appendInlineMarkdown(p, line);
      });
      bq.appendChild(p);
      container.appendChild(bq);
      quoteLines = [];
    };

    const flushList = () => {
      if (!listItems.length) return;
      const ul = document.createElement('ul');
      listItems.forEach((txt) => {
        const li = document.createElement('li');
        appendInlineMarkdown(li, txt);
        ul.appendChild(li);
      });
      container.appendChild(ul);
      listItems = [];
    };

    for (const rawLine of lines) {
      const trimmed = rawLine.trim();

      if (trimmed === '') {
        flushPara();
        flushQuote();
        flushList();
        continue;
      }

      if (/^(\*\s*\*\s*\*|-\s*-\s*-|_\s*_\s*_)$/.test(trimmed)) {
        flushPara();
        flushQuote();
        flushList();
        const hr = document.createElement('hr');
        hr.className = 'scene-break';
        container.appendChild(hr);
        continue;
      }

      const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
      if (headingMatch) {
        flushPara();
        flushQuote();
        flushList();
        const level = Math.min(3, headingMatch[1].length);
        const h = document.createElement(`h${level}`);
        appendInlineMarkdown(h, headingMatch[2]);
        container.appendChild(h);
        continue;
      }

      if (trimmed.startsWith('>')) {
        flushPara();
        flushList();
        quoteLines.push(trimmed.replace(/^>\s?/, ''));
        continue;
      }

      const listMatch = trimmed.match(/^[-*]\s+(.+)$/);
      if (listMatch) {
        flushPara();
        flushQuote();
        listItems.push(listMatch[1]);
        continue;
      }

      flushQuote();
      flushList();
      paraLines.push(rawLine);
    }

    flushPara();
    flushQuote();
    flushList();
  }

  function buildStoryBookFragment(story, scope, activeChapterId) {
    const frag = document.createDocumentFragment();
    if (!story) return frag;

    if (scope === 'story') {
      const tags = Array.isArray(story.tags) ? story.tags : [];
      const isSci = isScienceType(story.contentType);
      const isRel = isReligionType(story.contentType);
      const kickerLabel = isSci
        ? `${CONTENT_TYPE_LABELS[story.contentType]}${story.scienceField ? ` · ${story.scienceField}` : ''}`
        : isRel
        ? `${CONTENT_TYPE_LABELS[story.contentType]}${story.religion ? ` · ${story.religion}` : ''}`
        : story.genre || 'Truyện';
      const cover = el('header', { className: 'reader-story-cover' }, [
        el('p', { className: 'cover-genre', text: kickerLabel }),
        el('h1', { text: story.title }),
        el('p', { className: 'cover-author', text: displayAuthor(story) }),
        tags.length
          ? el(
              'div',
              { className: 'cover-tags' },
              tags.map((t) => el('span', { className: 'story-tag-pill', text: `#${t}` }))
            )
          : null,
        story.synopsis
          ? isSci
            ? el('div', { className: 'reader-abstract-box' }, [
                el('span', { className: 'reader-abstract-label', text: 'Tóm tắt / Abstract' }),
                el('span', { text: story.synopsis }),
              ])
            : el('p', { className: 'cover-synopsis', text: story.synopsis })
          : null,
      ]);
      frag.appendChild(cover);
    }

    const chaptersToRender =
      scope === 'story'
        ? story.chapters
        : story.chapters.filter((c) => c.id === activeChapterId);

    chaptersToRender.forEach((ch) => {
      const idx = story.chapters.findIndex((item) => item.id === ch.id);
      const section = el('section', { className: 'reader-chapter' });
      section.appendChild(el('p', { className: 'reader-chapter-kicker', text: `Chương ${idx + 1}` }));
      section.appendChild(el('h2', { className: 'chapter-heading', text: ch.title || `Chương ${idx + 1}` }));
      if (ch.content.trim()) {
        renderMarkdownInto(section, ch.content);
      } else {
        section.appendChild(el('p', { text: '(Chương này chưa có nội dung.)' }));
      }
      frag.appendChild(section);
    });

    if ((isScienceType(story.contentType) || isReligionType(story.contentType)) && story.references && story.references.trim()) {
      const refs = story.references
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      if (refs.length) {
        frag.appendChild(
          el('section', { className: 'reader-references' }, [
            el('h3', { text: 'Tài liệu tham khảo & Nguồn trích dẫn' }),
            el('ol', {}, refs.map((r) => {
              const li = document.createElement('li');
              const urlMatch = r.match(/(https:\/\/[^\s<>"]+)/);
              if (urlMatch) {
                const idx = urlMatch.index;
                const cleanUrlStr = urlMatch[1].replace(/[.,;:!?)\]]+$/, '');
                let validHttpsUrl = null;
                try {
                  const parsed = new URL(cleanUrlStr);
                  if (parsed.protocol === 'https:') validHttpsUrl = parsed.href;
                } catch {
                  validHttpsUrl = null;
                }
                if (validHttpsUrl) {
                  if (idx > 0) li.appendChild(document.createTextNode(r.slice(0, idx)));
                  li.appendChild(
                    el('a', {
                      href: validHttpsUrl,
                      target: '_blank',
                      rel: 'noopener noreferrer',
                      text: cleanUrlStr,
                    })
                  );
                  const after = r.slice(idx + cleanUrlStr.length);
                  if (after) li.appendChild(document.createTextNode(after));
                  return li;
                }
              }
              li.textContent = r;
              return li;
            })),
          ])
        );
      }
    }

    if (scope === 'story' && ((story.cover && (story.cover.backBlurb || story.cover.backFooter)) || story.synopsis)) {
      const colColor = (story.cover && story.cover.primaryColor) || story.color || '#2f5d62';
      frag.appendChild(
        el('section', { className: 'reader-back-colophon', style: `--colophon-color:${colColor}` }, [
          el('p', { className: 'colophon-label', text: 'Lời tựa bìa sau' }),
          el('p', { className: 'colophon-blurb', text: story.cover && story.cover.backBlurb ? story.cover.backBlurb : story.synopsis || '' }),
          story.cover && story.cover.backFooter
            ? el('p', { className: 'colophon-footer', text: story.cover.backFooter })
            : el('p', { className: 'colophon-footer', text: `Bến Truyện · ${displayAuthor(story)}` }),
        ])
      );
    }

    return frag;
  }

  // ---------- Theme & Layout Controls ----------

  function applyTheme(theme) {
    const next = THEMES.includes(theme) ? theme : 'light';
    state.ui.theme = next;
    document.documentElement.setAttribute('data-theme', next);
    const sel = $('#themeSelect');
    if (sel) sel.value = next;
    scheduleSave();
  }

  function applySidebarCollapsed() {
    const shell = $('#appShell');
    const collapsed = Boolean(state.ui.sidebarCollapsed);
    shell.classList.toggle('sidebar-collapsed', collapsed);
    $('#btnToggleSidebar').setAttribute('aria-expanded', String(!collapsed));
    $('#sidebarBackdrop').hidden = collapsed;
  }

  function setMode(mode) {
    state.ui.mode = mode;
    $$('.mode-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.mode === mode);
    });

    const story = getActiveStory();
    const isFullPageMode = mode === 'discover' || mode === 'science' || mode === 'religion';
    $('#emptyState').hidden = isFullPageMode || Boolean(story);
    $('#editorView').hidden = !story || mode !== 'write';
    $('#readerView').hidden = !story || mode !== 'read';
    $('#notesView').hidden = !story || mode !== 'notes';
    $('#discoverView').hidden = mode !== 'discover';
    $('#scienceView').hidden = mode !== 'science';
    $('#religionView').hidden = mode !== 'religion';

    if (mode === 'read') {
      renderReader();
    } else {
      stopAudiobook(false);
      if (mode === 'notes') renderNotesView();
      else if (mode === 'discover') renderDiscover();
      else if (mode === 'science') renderScienceHub();
      else if (mode === 'religion') renderReligionHub();
      else if (mode === 'write') renderEditor();
    }
    scheduleSave();
  }

  function setFocusMode(enabled) {
    const shell = $('#appShell');
    const on = Boolean(enabled);
    shell.classList.toggle('focus-mode', on);
    $('#focusHud').hidden = !on;
    if (on) {
      if (state.ui.mode !== 'write') setMode('write');
      updateStatusStats();
      $('#chapterContentInput').focus();
    }
  }

  // ---------- Rendering ----------

  function updateAccountTopbar() {
    const acc = getActiveAccount();
    const lbl = $('#topbarAccountLabel');
    const dot = $('#topbarAccountDot');
    if (!lbl || !dot) return;
    if (acc) {
      lbl.textContent = acc.penName || acc.handle;
      dot.style.background = acc.color || 'var(--accent)';
      $('#btnAccountModal').title = `Tài khoản: ${acc.penName || acc.handle} (${acc.handle})`;
    } else {
      lbl.textContent = 'Khách';
      dot.style.background = 'var(--text-faint)';
      $('#btnAccountModal').title = 'Tạo hoặc chuyển tài khoản ẩn danh';
    }
  }

  function renderAll() {
    applyTheme(state.ui.theme);
    applySidebarCollapsed();
    updateAccountTopbar();

    const story = getActiveStory();
    $('#topbarStoryTitle').textContent = story ? story.title : 'Chưa có truyện';
    $('#topbarStoryDot').style.background = story ? story.color : 'var(--accent)';

    if (!story) {
      $('#emptyState').hidden = state.ui.mode === 'discover' || state.ui.mode === 'science' || state.ui.mode === 'religion';
      $('#editorView').hidden = true;
      $('#readerView').hidden = true;
      $('#notesView').hidden = true;
      $('#discoverView').hidden = state.ui.mode !== 'discover';
      $('#scienceView').hidden = state.ui.mode !== 'science';
      $('#religionView').hidden = state.ui.mode !== 'religion';
      if (state.ui.mode === 'discover') renderDiscover();
      if (state.ui.mode === 'science') renderScienceHub();
      if (state.ui.mode === 'religion') renderReligionHub();
      $('#sidebarStoryCard').hidden = true;
      $('#sidebarList').replaceChildren(el('div', { className: 'sidebar-empty', text: 'Hãy tạo tác phẩm mới hoặc chọn ở Khám phá / Khoa học / Tôn giáo.' }));
      $('#btnSidebarAdd').disabled = true;
      updateStatusStats();
      return;
    }

    $('#sidebarStoryCard').hidden = false;
    $('#btnSidebarAdd').disabled = false;
    renderStoryStats();
    renderSidebar();
    setMode(state.ui.mode);
    updateStatusStats();
  }

  function renderStoryStats() {
    syncDailyDate();
    const story = getActiveStory();
    if (!story) return;

    const total = storyTotalWords(story);
    $('#sidebarStoryGenre').textContent = story.genre || 'Truyện';
    $('#sidebarTotalWords').textContent = `${formatNumber(total)} từ`;
    $('#sidebarChapterCount').textContent = `${story.chapters.length} chương`;

    const goal = story.dailyGoal || 1000;
    const written = state.dailyStats.wordsWritten || 0;
    $('#goalText').textContent = `${formatNumber(written)} / ${formatNumber(goal)} từ`;
    const prog = $('#goalProgress');
    prog.max = goal;
    prog.value = Math.min(written, goal);
  }

  function renderSidebar() {
    const story = getActiveStory();
    const tab = state.ui.sidebarTab || 'chapters';

    $$('.sidebar-tab').forEach((btn) => {
      const active = btn.dataset.stab === tab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    const addLabels = {
      chapters: '+ Thêm chương mới',
      characters: '+ Thêm nhân vật',
      world: '+ Thêm bối cảnh',
      outline: '+ Thêm mục dàn ý',
    };
    $('#btnSidebarAdd').textContent = addLabels[tab] || '+ Thêm mới';

    const listEl = $('#sidebarList');
    if (!story) {
      listEl.replaceChildren();
      return;
    }

    const q = $('#sidebarSearch').value.trim().toLowerCase();

    if (tab === 'chapters') {
      const items = story.chapters
        .map((ch, index) => ({ ch, index }))
        .filter(({ ch }) => {
          if (!q) return true;
          return ch.title.toLowerCase().includes(q) || ch.content.toLowerCase().includes(q);
        });

      if (!items.length) {
        listEl.replaceChildren(el('div', { className: 'sidebar-empty', text: q ? 'Không tìm thấy chương khớp từ khóa.' : 'Chưa có chương nào.' }));
        return;
      }

      const nodes = items.map(({ ch, index }) => {
        const words = countWords(ch.content);
        const isCurrent = ch.id === state.activeChapterId;
        const canReorder = !q && story.chapters.length > 1;

        const row = el(
          'div',
          {
            className: `sidebar-item${isCurrent ? ' is-active' : ''}`,
            role: 'button',
            tabindex: '0',
            onClick: () => selectChapter(ch.id),
            onKeydown: (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                selectChapter(ch.id);
              }
            },
          },
          [
            el('div', { className: 'sidebar-item-main' }, [
              el('div', { className: 'sidebar-item-title', text: ch.title || `Chương ${index + 1}` }),
              el('div', { className: 'sidebar-item-sub' }, [
                el('span', { className: 'status-pill', dataset: { status: ch.status }, title: STATUS_LABELS[ch.status] }),
                el('span', { text: `${index + 1} · ${formatNumber(words)} từ` }),
              ]),
            ]),
            canReorder
              ? el('div', { className: 'reorder-btns' }, [
                  el('button', {
                    type: 'button',
                    className: 'reorder-btn',
                    text: '▲',
                    title: 'Đưa chương lên',
                    'aria-label': 'Đưa chương lên',
                    disabled: index === 0,
                    onClick: (e) => {
                      e.stopPropagation();
                      moveChapter(index, -1);
                    },
                  }),
                  el('button', {
                    type: 'button',
                    className: 'reorder-btn',
                    text: '▼',
                    title: 'Đưa chương xuống',
                    'aria-label': 'Đưa chương xuống',
                    disabled: index === story.chapters.length - 1,
                    onClick: (e) => {
                      e.stopPropagation();
                      moveChapter(index, 1);
                    },
                  }),
                ])
              : null,
          ]
        );
        return row;
      });
      listEl.replaceChildren(...nodes);
      return;
    }

    // Characters / World / Outline list in sidebar
    const collection = Array.isArray(story[tab]) ? story[tab] : [];
    const filtered = collection.filter((item) => {
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.tag.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q)
      );
    });

    if (!filtered.length) {
      listEl.replaceChildren(
        el('div', {
          className: 'sidebar-empty',
          text: q ? 'Không tìm thấy ghi chú khớp từ khóa.' : 'Chưa có mục nào. Bấm nút bên dưới để thêm!',
        })
      );
      return;
    }

    const nodes = filtered.map((item) =>
      el(
        'button',
        {
          type: 'button',
          className: 'sidebar-item',
          onClick: () => openNoteDialog(tab, item.id),
        },
        [
          el('div', { className: 'sidebar-item-main' }, [
            el('div', { className: 'sidebar-item-title', text: item.name }),
            el('div', { className: 'sidebar-item-sub' }, [
              el('span', { text: item.tag || item.extra || 'Chưa phân loại' }),
            ]),
          ]),
        ]
      )
    );
    listEl.replaceChildren(...nodes);
  }

  function renderEditor() {
    const story = getActiveStory();
    const ch = getActiveChapter();
    if (!story || !ch) return;

    const idx = story.chapters.findIndex((c) => c.id === ch.id);
    $('#chapterIndexLabel').textContent = `Chương ${idx + 1}`;
    $('#chapterUpdatedLabel').textContent = ch.updatedAt ? `Cập nhật ${formatShortDate(ch.updatedAt)}` : '';
    $('#chapterTitleInput').value = ch.title;
    $('#chapterContentInput').value = ch.content;
    $('#chapterStatusSelect').value = ch.status;
    applyEditorTypography();
    updatePublishButton();
    lastEditorWordCount = countWords(ch.content);
    updateStatusStats();
    updateFindMatches();
  }

  function applyEditorTypography() {
    const fontKey = FONT_STACK_VARS[state.ui.editorFont] ? state.ui.editorFont : 'cambria';
    const fontSize = Math.max(14, Math.min(28, Number(state.ui.editorFontSize) || 18));
    document.documentElement.style.setProperty('--editor-font-family', FONT_STACK_VARS[fontKey]);
    document.documentElement.style.setProperty('--editor-font-size', `${fontSize}px`);
    $('#editorFontSelect').value = fontKey === 'serif' ? 'cambria' : fontKey === 'sans' ? 'bevietnam' : fontKey;
    $('#editorFontSizeLabel').textContent = `${fontSize}px`;
  }

  function renderReader() {
    const story = getActiveStory();
    const ch = getActiveChapter();
    if (!story) return;

    const scope = state.ui.readerScope === 'story' ? 'story' : 'chapter';
    $('#btnReaderScopeChapter').setAttribute('aria-pressed', String(scope === 'chapter'));
    $('#btnReaderScopeStory').setAttribute('aria-pressed', String(scope === 'story'));

    const page = $('#readerPage');
    const rFont = FONT_STACK_VARS[state.ui.readerFont] ? state.ui.readerFont : 'cambria';
    const normalizedFont = rFont === 'serif' ? 'cambria' : rFont === 'sans' ? 'bevietnam' : rFont;
    page.dataset.font = normalizedFont;
    page.dataset.width = state.ui.readerWidth || 'medium';
    page.dataset.align = state.ui.readerAlign === 'left' ? 'left' : 'justify';
    page.dataset.contentType = story.contentType || 'story';
    page.style.setProperty('--reader-font-size', `${state.ui.readerFontSize || 19}px`);
    page.style.setProperty('--reader-line-height', String(state.ui.readerLeading || '1.9'));

    $('#readerFontSelect').value = normalizedFont;
    $('#readerWidthSelect').value = page.dataset.width;
    $('#readerLeadingSelect').value = String(state.ui.readerLeading || '1.9');
    $('#btnReaderAlign').textContent = page.dataset.align === 'left' ? 'Căn trái' : 'Căn đều';
    $('#readerFontSizeLabel').textContent = `${state.ui.readerFontSize || 19}px`;

    const banner = $('#translationBanner');
    if (readerTranslationOverride && scope === 'chapter') {
      banner.hidden = false;
      $('#translationBannerText').textContent = `Đang xem bản dịch (${LANG_LABELS[readerTranslationOverride.targetLang] || readerTranslationOverride.targetLang}) — bản gốc vẫn giữ nguyên.`;
      const sec = el('section', { className: 'reader-chapter' }, [
        el('p', { className: 'reader-chapter-kicker', text: `Bản dịch · ${LANG_LABELS[readerTranslationOverride.targetLang] || readerTranslationOverride.targetLang}` }),
        el('h2', { className: 'chapter-heading', text: ch ? ch.title : story.title }),
      ]);
      renderMarkdownInto(sec, readerTranslationOverride.text);
      page.replaceChildren(sec);
    } else {
      banner.hidden = true;
      page.replaceChildren(buildStoryBookFragment(story, scope, ch ? ch.id : null));
    }

    const nav = $('#readerNav');
    if (scope === 'chapter' && ch && story.chapters.length > 0) {
      nav.hidden = false;
      const idx = story.chapters.findIndex((c) => c.id === ch.id);
      $('#readerNavPos').textContent = `${idx + 1} / ${story.chapters.length}`;
      $('#btnReaderPrev').disabled = idx <= 0;
      $('#btnReaderNext').disabled = idx >= story.chapters.length - 1;
    } else {
      nav.hidden = true;
    }

    const scroller = $('#readerScroll');
    scroller.scrollTop = 0;
    updateReaderProgress();
    renderReaderLikeButton();
    renderComments();
    renderReaderRelated();
    if (audioState.open) refreshAudiobookSegments(false);
  }

  // ---------- Audiobook / Read-Aloud (Web Speech API) ----------

  function hasSpeechSupport() {
    return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  }

  function stripMarkdownForSpeech(md) {
    return String(md || '')
      .replace(/\r\n/g, '\n')
      .replace(/^\s*(\*\s*\*\s*\*|-\s*-\s*-|_\s*_\s*_)\s*$/gm, ' ')
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/^>\s?/gm, '')
      .replace(/^[-*]\s+/gm, '')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/__([^_]+)__/g, '$1')
      .replace(/~~([^~]+)~~/g, '$1')
      .replace(/==([^=]+)==/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .trim();
  }

  function splitSpeechSegments(text) {
    const clean = stripMarkdownForSpeech(text);
    if (!clean) return [];
    const lines = clean.split('\n').map((l) => l.trim()).filter(Boolean);
    const out = [];
    for (const line of lines) {
      // Split long lines gently at sentence punctuation while keeping chunks <= 260 chars
      const parts = line.match(/[^.!?。！？;]+[.!?。！？;]*\s*/g) || [line];
      let buf = '';
      for (const p of parts) {
        const piece = p.trim();
        if (!piece) continue;
        if ((buf + ' ' + piece).trim().length <= 260) {
          buf = (buf + ' ' + piece).trim();
        } else {
          if (buf) out.push(buf);
          buf = piece;
        }
      }
      if (buf) out.push(buf);
    }
    return out;
  }

  function populateSpeechVoices() {
    const sel = $('#audioVoiceSelect');
    if (!sel || !hasSpeechSupport()) return;
    const voices = window.speechSynthesis.getVoices() || [];
    audioState.voices = voices;

    const preferredLang = readerTranslationOverride
      ? readerTranslationOverride.targetLang.split('-')[0].toLowerCase()
      : 'vi';

    const sorted = [...voices].sort((a, b) => {
      const aMatch = a.lang.toLowerCase().startsWith(preferredLang) ? 0 : a.lang.toLowerCase().startsWith('vi') ? 1 : 2;
      const bMatch = b.lang.toLowerCase().startsWith(preferredLang) ? 0 : b.lang.toLowerCase().startsWith('vi') ? 1 : 2;
      if (aMatch !== bMatch) return aMatch - bMatch;
      return a.name.localeCompare(b.name);
    });

    if (!sorted.length) {
      sel.replaceChildren(el('option', { value: '', text: 'Giọng mặc định hệ thống' }));
      return;
    }

    sel.replaceChildren(
      ...sorted.map((v) => {
        const shortName = v.name.length > 28 ? `${v.name.slice(0, 26)}…` : v.name;
        return el('option', {
          value: v.voiceURI,
          title: `${v.name} (${v.lang})`,
          text: `${shortName} (${v.lang})`,
        });
      })
    );

    if (audioState.voiceURI && sorted.some((v) => v.voiceURI === audioState.voiceURI)) {
      sel.value = audioState.voiceURI;
    } else {
      const match = sorted.find((v) => v.lang.toLowerCase().startsWith(preferredLang));
      sel.value = match ? match.voiceURI : sorted[0].voiceURI;
      audioState.voiceURI = sel.value;
    }

    const hasPreferred = voices.some((v) => v.lang.toLowerCase().startsWith(preferredLang));
    const notice = $('#audioNotice');
    if (!hasPreferred && preferredLang === 'vi') {
      notice.textContent = 'Trình duyệt/hệ điều hành hiện chưa có giọng đọc tiếng Việt (vi-VN). Bạn vẫn có thể thử giọng khác hoặc cài gói giọng Tiếng Việt trong Cài đặt hệ thống.';
      notice.hidden = false;
    } else {
      notice.hidden = true;
    }
  }

  function buildCurrentSpeechSegments() {
    const story = getActiveStory();
    const ch = getActiveChapter();
    if (!story) return [];
    if (readerTranslationOverride && state.ui.readerScope === 'chapter') {
      const head = ch ? `${ch.title}\n\n` : '';
      return splitSpeechSegments(head + readerTranslationOverride.text);
    }
    if (state.ui.readerScope === 'story') {
      const parts = [story.title];
      if (story.synopsis) parts.push(story.synopsis);
      story.chapters.forEach((c, idx) => {
        parts.push(`Chương ${idx + 1}. ${c.title}`);
        parts.push(c.content);
      });
      return splitSpeechSegments(parts.join('\n\n'));
    }
    if (!ch) return [];
    const idx = story.chapters.findIndex((c) => c.id === ch.id);
    return splitSpeechSegments(`Chương ${idx + 1}. ${ch.title}\n\n${ch.content}`);
  }

  function updateAudioUi() {
    const total = audioState.segments.length;
    const shownIdx = total ? Math.min(audioState.index + 1, total) : 0;
    $('#audioProgress').max = Math.max(1, total);
    $('#audioProgress').value = audioState.playing || audioState.paused ? shownIdx : 0;
    $('#audioPosLabel').textContent = `${shownIdx} / ${total}`;
    $('#btnAudioPlayPause').textContent = audioState.playing && !audioState.paused ? '⏸ Tạm dừng' : '▶ Phát';
    $('#btnAudioPrev').disabled = !total || audioState.index <= 0;
    $('#btnAudioNext').disabled = !total || audioState.index >= total - 1;
    $('#btnAudioStop').disabled = !audioState.playing && !audioState.paused;

    if (!total) {
      $('#audioCaption').textContent = 'Chưa có nội dung để đọc.';
    } else if (audioState.playing || audioState.paused) {
      $('#audioCaption').textContent = audioState.segments[audioState.index] || '';
    } else {
      $('#audioCaption').textContent = 'Sẵn sàng đọc — nhấn Phát để nghe sách nói.';
    }
  }

  function refreshAudiobookSegments(keepPlaying = false) {
    if (!keepPlaying) stopAudiobook(false);
    audioState.segments = buildCurrentSpeechSegments();
    audioState.index = 0;
    populateSpeechVoices();
    updateAudioUi();
  }

  function stopAudiobook(updateBtn = false) {
    audioState.token += 1;
    audioState.playing = false;
    audioState.paused = false;
    if (hasSpeechSupport()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel errors
      }
    }
    if (updateBtn) {
      audioState.open = false;
      $('#audioPlayer').hidden = true;
      $('#btnToggleAudiobook').setAttribute('aria-expanded', 'false');
    }
    updateAudioUi();
  }

  function speakCurrentSegment() {
    if (!hasSpeechSupport()) return;
    if (audioState.index >= audioState.segments.length) {
      // Finished reading! Check auto-advance chapter when reading single chapter
      const story = getActiveStory();
      const ch = getActiveChapter();
      const autoNext = $('#audioAutoNext').checked;
      if (autoNext && state.ui.readerScope === 'chapter' && !readerTranslationOverride && story && ch) {
        const idx = story.chapters.findIndex((c) => c.id === ch.id);
        if (idx >= 0 && idx < story.chapters.length - 1) {
          selectChapter(story.chapters[idx + 1].id);
          audioState.segments = buildCurrentSpeechSegments();
          audioState.index = 0;
          if (audioState.segments.length) {
            speakCurrentSegment();
            return;
          }
        }
      }
      audioState.playing = false;
      audioState.paused = false;
      audioState.index = 0;
      updateAudioUi();
      showToast('Đã đọc xong.');
      return;
    }

    audioState.token += 1;
    const myToken = audioState.token;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }

    const text = audioState.segments[audioState.index];
    const utt = new SpeechSynthesisUtterance(text);
    const chosenVoice = audioState.voices.find((v) => v.voiceURI === audioState.voiceURI);
    if (chosenVoice) {
      utt.voice = chosenVoice;
      utt.lang = chosenVoice.lang;
    } else {
      utt.lang = readerTranslationOverride ? readerTranslationOverride.targetLang : 'vi-VN';
    }
    utt.rate = audioState.rate || 1;

    utt.onend = () => {
      if (audioState.token !== myToken) return;
      audioState.index += 1;
      speakCurrentSegment();
    };
    utt.onerror = (ev) => {
      if (audioState.token !== myToken) return;
      if (ev && ev.error === 'canceled') return;
      audioState.playing = false;
      audioState.paused = false;
      const notice = $('#audioNotice');
      notice.textContent = `Không thể phát âm thanh (${ev && ev.error ? ev.error : 'lỗi trình duyệt'}).`;
      notice.hidden = false;
      updateAudioUi();
    };

    audioState.playing = true;
    audioState.paused = false;
    updateAudioUi();
    window.speechSynthesis.speak(utt);
  }

  function toggleAudiobookPlayer() {
    if (!audioState.open) {
      audioState.open = true;
      $('#audioPlayer').hidden = false;
      $('#btnToggleAudiobook').setAttribute('aria-expanded', 'true');
      if (!hasSpeechSupport()) {
        $('#audioNotice').textContent = 'Trình duyệt này chưa hỗ trợ tính năng đọc sách nói (Web Speech API). Hãy thử trên Chrome, Edge hoặc Safari mới nhất.';
        $('#audioNotice').hidden = false;
        $('#btnAudioPlayPause').disabled = true;
        return;
      }
      refreshAudiobookSegments(false);
    } else {
      stopAudiobook(true);
    }
  }

  function updatePublishButton() {
    const story = getActiveStory();
    const btn = $('#btnTogglePublish');
    const lbl = $('#publishToggleLabel');
    if (!btn || !lbl || !story) return;
    const isPub = Boolean(story.published);
    btn.classList.toggle('is-published', isPub);
    lbl.textContent = isPub ? 'Đã đăng chia sẻ' : 'Đăng câu chuyện';
    btn.title = isPub
      ? 'Câu chuyện đang hiện trong mục Khám phá (lưu cục bộ). Nhấn để chuyển về riêng tư.'
      : 'Đăng tự do lên mục Khám phá (có thể bật ẩn danh trong Cài đặt truyện)';
  }

  // ---------- Recommendations & Discover (Judgment-Free) ----------

  function totalEmpathy(comments) {
    if (!Array.isArray(comments) || !comments.length) return 0;
    return comments.reduce((sum, c) => sum + (Number(c.likes) || 0), 0);
  }

  function inferTasteWeights() {
    const weights = new Map();
    const explicit = Array.isArray(state.ui.preferredGenres) ? state.ui.preferredGenres : [];
    explicit.forEach((g) => weights.set(g, (weights.get(g) || 0) + 10));

    state.stories.forEach((s) => {
      const g = (s.genre || 'Khác').trim();
      weights.set(g, (weights.get(g) || 0) + 2);
      if (s.published) weights.set(g, (weights.get(g) || 0) + 1);
      if (s.id === state.activeStoryId) weights.set(g, (weights.get(g) || 0) + 1);
    });
    return weights;
  }

  function buildRecommendationPool(weights) {
    const now = Date.now();
    const importedCatalogIds = new Set(
      state.stories.map((s) => s.sourceCatalogId).filter(Boolean)
    );
    const activeStory = getActiveStory();
    const activeTags = new Set(
      activeStory && Array.isArray(activeStory.tags) ? activeStory.tags.map((t) => t.toLowerCase()) : []
    );

    const mineItems = state.stories.map((s) => {
      const likes = Math.max(0, Math.floor(Number(s.likes) || 0));
      const empathy = totalEmpathy(s.comments) + likes;
      const ageDays = Math.max(0, (now - new Date(s.updatedAt || s.createdAt || now).getTime()) / 86400000);
      const tagOverlap = (s.tags || []).filter((t) => activeTags.has(t.toLowerCase())).length;
      const genreWeight = weights.get(s.genre) || 0;
      const score = genreWeight * 10 + tagOverlap * 6 + (s.published ? 6 : 0) + (ageDays <= 3 ? 8 : 0);

      let reason = s.published ? 'Đã đăng chia sẻ' : 'Bản nháp riêng tư';
      if ((state.ui.preferredGenres || []).includes(s.genre)) {
        reason = `Gần gu: ${s.genre}`;
      } else if (tagOverlap > 0 && s.id !== state.activeStoryId) {
        reason = 'Cùng chủ đề';
      } else if (ageDays <= 2 && s.published) {
        reason = 'Mới chia sẻ';
      }

      return {
        source: 'mine',
        published: Boolean(s.published),
        id: s.id,
        title: s.title,
        author: displayAuthor(s),
        anonymous: Boolean(s.anonymous),
        genre: s.genre || 'Khác',
        tags: s.tags || [],
        color: s.color || '#2f5d62',
        cover: s.cover || null,
        synopsis: s.synopsis || '',
        chaptersCount: s.chapters.length,
        wordsCount: storyTotalWords(s),
        likes,
        likedByMe: Boolean(s.likedByMe),
        empathy,
        updatedTs: new Date(s.updatedAt || s.createdAt || now).getTime(),
        isNew: ageDays <= 3,
        score,
        reason,
        alreadyImported: false,
      };
    });

    const catalogItems = DISCOVER_CATALOG
      .filter((item) => !importedCatalogIds.has(item.catalogId))
      .map((item) => {
        const tagOverlap = item.tags.filter((t) => activeTags.has(t.toLowerCase())).length;
        const genreWeight = weights.get(item.genre) || 0;
        const score = genreWeight * 10 + tagOverlap * 6 + (item.ageDays <= 2 ? 9 : 0);
        const liked = isCatalogLiked(item.catalogId);

        let reason = item.ageDays <= 1 ? 'Câu chuyện mới' : 'Gợi ý đọc thử';
        if ((state.ui.preferredGenres || []).includes(item.genre)) {
          reason = `Gần gu: ${item.genre}`;
        } else if (activeStory && activeStory.genre === item.genre) {
          reason = 'Cùng thể loại đang đọc';
        } else if (tagOverlap > 0) {
          reason = 'Cùng chủ đề';
        }

        return {
          source: 'catalog',
          published: true,
          id: item.catalogId,
          catalogItem: item,
          title: item.title,
          author: item.author,
          anonymous: false,
          genre: item.genre,
          tags: item.tags,
          color: item.color,
          synopsis: item.synopsis,
          chaptersCount: 1,
          wordsCount: countWords(item.opening),
          likes: liked ? 1 : 0,
          likedByMe: liked,
          empathy: Math.max(1, Math.round((item.rating || 4.5) * 2 - 4)) + (liked ? 1 : 0),
          updatedTs: now - item.ageDays * 86400000,
          isNew: item.ageDays <= 2,
          score,
          reason,
          alreadyImported: false,
        };
      });

    return [...mineItems, ...catalogItems];
  }

  function importCatalogStory(catalogItem, openMode = 'read') {
    const existing = state.stories.find((s) => s.sourceCatalogId === catalogItem.catalogId);
    if (existing) {
      state.activeStoryId = existing.id;
      state.activeChapterId = existing.chapters[0] ? existing.chapters[0].id : null;
      renderAll();
      setMode(openMode);
      showToast(`Đã mở "${existing.title}" trong tủ truyện.`);
      return;
    }

    const now = new Date().toISOString();
    const chId = uid('ch');
    const wasLiked = isCatalogLiked(catalogItem.catalogId);
    if (wasLiked) {
      state.ui.likedCatalogIds = state.ui.likedCatalogIds.filter((id) => id !== catalogItem.catalogId);
    }
    const newStory = {
      id: uid('story'),
      sourceCatalogId: catalogItem.catalogId,
      contentType: catalogItem.contentType || 'story',
      scienceField: catalogItem.scienceField || '',
      religion: catalogItem.religion || '',
      references: catalogItem.references || '',
      title: catalogItem.title,
      author: catalogItem.author,
      genre: catalogItem.genre,
      tags: [...catalogItem.tags],
      color: catalogItem.color,
      dailyGoal: 800,
      synopsis: catalogItem.synopsis,
      published: false,
      anonymous: false,
      allowComments: true,
      likes: wasLiked ? 1 : 0,
      likedByMe: wasLiked,
      createdAt: now,
      updatedAt: now,
      chapters: [
        {
          id: chId,
          title: catalogItem.chapterTitle,
          status: 'draft',
          content: catalogItem.opening,
          updatedAt: now,
        },
      ],
      characters: [],
      world: [],
      outline: [],
      comments: [],
    };
    state.stories.push(newStory);
    state.activeStoryId = newStory.id;
    state.activeChapterId = chId;
    state.ui.sidebarTab = 'chapters';
    persistNow(true);
    renderAll();
    setMode(openMode);
    showToast(`Đã thêm "${newStory.title}" vào tủ truyện!`);
  }

  const GENRE_EMBLEMS = {
    'Truyện ngắn': '✒',
    'Tiểu thuyết': '❦',
    'Tình cảm': '❀',
    'Tình yêu': '♡',
    'Đời thường': '☕',
    'Kỳ ảo / Huyền huyễn': '☾',
    'Khoa học viễn tưởng': '◈',
    'Trinh thám / Kinh dị': '❖',
    'Lịch sử / Cổ đại': '❈',
    'Phiêu lưu': 'compass',
    'Tuổi mới lớn': '❋',
    'Kinh tế': '◇',
    'Chính trị': '⚖',
    'Chính trị & Quân sự': '⚑',
    'Khoa học tự nhiên': '⚛',
    'Khoa học xã hội': '◎',
    'Y học & Sức khỏe': '✚',
    'Tâm lý giáo dục': '☼',
    'Nấu ăn & Ẩm thực': '♨',
    'Sách khoa học': '⌬',
    'Bài báo khoa học': '§',
    'Phân tích khoa học': '∑',
    'Sách tôn giáo': '❁',
    'Tản văn / Hồi ký': '✿',
    'Khác': '✦',
  };

  function createBookCover(story, sizeClass = 'book-cover-card') {
    const genre = story.genre || 'Truyện';
    const cover = story.cover && typeof story.cover === 'object' ? story.cover : {};
    const rawEmblem = cover.emblem !== undefined && cover.emblem !== ''
      ? cover.emblem
      : GENRE_EMBLEMS[genre] || '✦';
    const emblem = cover.emblem === '' ? '' : rawEmblem === 'compass' ? '✧' : rawEmblem;
    const rawPrimary = cover.primaryColor || story.color;
    const color = typeof rawPrimary === 'string' && /^#[0-9a-fA-F]{6}$/.test(rawPrimary) ? rawPrimary : '#2f5d62';
    const rawInk = cover.accentColor;
    const ink = typeof rawInk === 'string' && /^#[0-9a-fA-F]{6}$/.test(rawInk) ? rawInk : '#fffaf0';
    const template = ['classic', 'minimal', 'arch', 'band', 'gradient'].includes(cover.template) ? cover.template : 'classic';
    const emblemSize = Number.isFinite(Number(cover.emblemSize))
      ? Math.max(0.6, Math.min(2.0, Number(cover.emblemSize)))
      : 1.0;
    const emblemPos = COVER_POSITIONS.includes(cover.emblemPos) ? cover.emblemPos : 'center';
    const coverAuthor = story.anonymous
      ? ANONYMOUS_LABEL
      : story.author && story.author.trim()
      ? story.author.trim()
      : 'Bến Truyện';

    return el(
      'div',
      {
        className: `book-cover ${sizeClass}`,
        style: `--cover-base:${color};--cover-ink:${ink};--emblem-scale:${emblemSize}`,
        dataset: { template, emblemPos },
        'aria-hidden': 'true',
      },
      [
        el('div', { className: 'book-cover-genre', text: genre }),
        emblem ? el('div', { className: 'book-cover-emblem', text: emblem }) : el('div', { className: 'book-cover-emblem', text: ' ' }),
        el('div', { className: 'book-cover-title', text: story.title || 'Chưa đặt tên' }),
        el('div', { className: 'book-cover-author', text: coverAuthor }),
      ]
    );
  }

  // ---------- Book Heart / Like helpers ----------

  function isCatalogLiked(catalogId) {
    return Array.isArray(state.ui.likedCatalogIds) && state.ui.likedCatalogIds.includes(catalogId);
  }

  function itemLikeKey(item) {
    return `${item.source === 'mine' ? 'mine' : 'catalog'}:${item.id}`;
  }

  function getItemLikeState(item) {
    if (item.source === 'mine') {
      const s = state.stories.find((st) => st.id === item.id);
      if (!s) return { liked: Boolean(item.likedByMe), count: Math.max(0, Math.floor(Number(item.likes) || 0)) };
      return { liked: Boolean(s.likedByMe), count: Math.max(0, Math.floor(Number(s.likes) || 0)) };
    }
    const liked = isCatalogLiked(item.id);
    return { liked, count: liked ? 1 : 0 };
  }

  function createHeartSvg(filled) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '14');
    svg.setAttribute('height', '14');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('fill', filled ? 'currentColor' : 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute(
      'd',
      'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z'
    );
    svg.appendChild(path);
    return svg;
  }

  function applyHeartButtonState(btn, liked, count, variant, titleText) {
    const isHero = variant === 'hero';
    btn.classList.toggle('is-liked', liked);
    btn.setAttribute('aria-pressed', String(liked));
    btn.setAttribute(
      'aria-label',
      `${liked ? 'Bỏ thích' : 'Thả tim'} "${titleText}"${count > 0 ? ` (${count} lượt thích)` : ''}`
    );
    btn.title = liked ? 'Đã thả tim — bấm để bỏ' : 'Thả tim cho tác phẩm này';

    const nodes = [createHeartSvg(liked)];
    if (isHero) {
      nodes.push(el('span', { text: `${liked ? 'Đã thả tim' : 'Thả tim'}${count > 0 ? ` (${count})` : ''}` }));
    } else if (count > 0) {
      nodes.push(el('span', { text: String(count) }));
    }
    btn.replaceChildren(...nodes);
  }

  function triggerHeartPop(btn) {
    btn.classList.remove('is-pop');
    // Restart animation cleanly
    void btn.offsetWidth;
    btn.classList.add('is-pop');
  }

  function syncLikeButtonsForKey(key, liked, count, titleText) {
    $$('.book-like-btn').forEach((btn) => {
      if (btn.dataset.likeKey !== key) return;
      const variant = btn.classList.contains('is-hero') ? 'hero' : 'card';
      applyHeartButtonState(btn, liked, count, variant, titleText);
      if (liked) triggerHeartPop(btn);
    });
  }

  function renderReaderLikeButton() {
    const btn = $('#btnReaderLike');
    if (!btn) return;
    const story = getActiveStory();
    if (!story) return;
    const liked = Boolean(story.likedByMe);
    const count = Math.max(0, Math.floor(Number(story.likes) || 0));
    btn.classList.toggle('is-liked', liked);
    btn.setAttribute('aria-pressed', String(liked));
    btn.setAttribute(
      'aria-label',
      `${liked ? 'Bỏ thích' : 'Thả tim'} "${story.title}"${count > 0 ? ` (${count} lượt thích)` : ''}`
    );
    btn.title = liked ? 'Đã thả tim — bấm để bỏ' : 'Thả tim / Yêu thích cuốn sách này';
    const svg = btn.querySelector('svg');
    if (svg) svg.setAttribute('fill', liked ? 'currentColor' : 'none');
    const lbl = $('#readerLikeLabel');
    if (lbl) lbl.textContent = `${liked ? 'Đã thích' : 'Thả tim'}${count > 0 ? ` (${count})` : ''}`;
  }

  function toggleItemLike(item) {
    const key = itemLikeKey(item);
    let liked = false;
    let count = 0;

    if (item.source === 'mine') {
      const s = state.stories.find((st) => st.id === item.id);
      if (!s) return;
      s.likedByMe = !s.likedByMe;
      s.likes = Math.max(0, Math.floor(Number(s.likes) || 0) + (s.likedByMe ? 1 : -1));
      liked = s.likedByMe;
      count = s.likes;
    } else {
      if (!Array.isArray(state.ui.likedCatalogIds)) state.ui.likedCatalogIds = [];
      if (state.ui.likedCatalogIds.includes(item.id)) {
        state.ui.likedCatalogIds = state.ui.likedCatalogIds.filter((id) => id !== item.id);
        liked = false;
        count = 0;
      } else {
        state.ui.likedCatalogIds.push(item.id);
        liked = true;
        count = 1;
      }
    }

    persistNow(true);
    syncLikeButtonsForKey(key, liked, count, item.title);
    renderReaderLikeButton();
    if (liked) {
      const rBtn = $('#btnReaderLike');
      const active = getActiveStory();
      if (rBtn && item.source === 'mine' && active && active.id === item.id) triggerHeartPop(rBtn);
    }
    showToast(liked ? `Đã thả tim cho "${item.title}" ♥` : `Đã bỏ tim "${item.title}".`);
  }

  function createBookLikeButton(item, variant = 'card') {
    const key = itemLikeKey(item);
    const { liked, count } = getItemLikeState(item);
    const btn = el('button', {
      type: 'button',
      className: `book-like-btn${variant === 'hero' ? ' is-hero' : ''}`,
      'data-like-key': key,
      onClick: (e) => {
        e.stopPropagation();
        toggleItemLike(item);
      },
    });
    applyHeartButtonState(btn, liked, count, variant, item.title);
    return btn;
  }

  function createRecCard(item) {
    const metaParts = [item.author, item.genre];
    if (item.source === 'mine') {
      metaParts.push(`${item.chaptersCount} chương`);
      metaParts.push(`${formatNumber(item.wordsCount)} từ`);
    } else {
      metaParts.push('Mở đầu sẵn');
    }

    const originLabel =
      item.source === 'mine'
        ? item.published
          ? 'Đã đăng'
          : 'Riêng tư'
        : item.isNew
        ? 'Mới sẻ chia'
        : 'Gợi ý đọc';

    const openItem = (mode = 'read') => {
      if (item.source === 'mine') {
        selectStory(item.id);
        setMode(mode);
      } else {
        importCatalogStory(item.catalogItem, mode);
      }
    };

    const card = el(
      'article',
      { className: 'rec-card', style: `--rec-color:${item.color}` },
      [
        el('div', { className: 'rec-card-cover-wrap' }, [
          el(
            'button',
            {
              type: 'button',
              className: 'cover-action-btn',
              'aria-label': `Mở đọc "${item.title}"`,
              title: `Mở đọc "${item.title}"`,
              onClick: () => openItem('read'),
            },
            [createBookCover(item, 'book-cover-card')]
          ),
        ]),
        el('div', { className: 'rec-card-content' }, [
          el('div', { className: 'rec-card-badges' }, [
            el('span', {
              className: `rec-origin-badge${item.source === 'catalog' ? ' is-catalog' : ''}`,
              text: originLabel,
            }),
            el('span', { className: 'rec-reason-badge', text: item.reason }),
          ]),
          el('h3', { className: 'rec-title' }, [
            el('button', {
              type: 'button',
              className: 'rec-title-btn',
              text: item.title,
              onClick: () => openItem('read'),
            }),
          ]),
          el('div', { className: 'rec-meta' }, [
            el('span', { text: metaParts.join(' · ') }),
          ]),
          item.synopsis ? el('p', { className: 'rec-synopsis', text: item.synopsis }) : null,
          item.tags.length
            ? el(
                'div',
                { className: 'story-tags-row' },
                item.tags.slice(0, 2).map((t) => el('span', { className: 'story-tag-pill', text: `#${t}` }))
              )
            : null,
          el('div', { className: 'rec-footer' }, [
            item.source === 'mine'
              ? el('button', {
                  type: 'button',
                  className: 'btn btn-primary btn-sm',
                  text: 'Lắng nghe',
                  onClick: () => {
                    selectStory(item.id);
                    setMode('read');
                  },
                })
              : el('button', {
                  type: 'button',
                  className: `btn ${item.alreadyImported ? 'btn-secondary' : 'btn-primary'} btn-sm`,
                  text: item.alreadyImported ? 'Mở đọc' : 'Đọc thử',
                  onClick: () => importCatalogStory(item.catalogItem, 'read'),
                }),
            item.source === 'mine'
              ? el('button', {
                  type: 'button',
                  className: 'btn btn-secondary btn-sm',
                  text: 'Viết tiếp',
                  onClick: () => {
                    selectStory(item.id);
                    setMode('write');
                  },
                })
              : el('button', {
                  type: 'button',
                  className: 'btn btn-secondary btn-sm',
                  text: item.alreadyImported ? 'Viết tiếp' : 'Sáng tác tiếp',
                  onClick: () => importCatalogStory(item.catalogItem, 'write'),
                }),
            createBookLikeButton(item, 'card'),
          ]),
        ]),
      ]
    );
    return card;
  }

  function renderDiscoverHero(featured) {
    const hero = $('#discoverHero');
    if (!featured || !hero) return;
    hero.style.setProperty('--hero-accent', featured.color || '#2f5d62');
    $('#heroTitle').textContent = featured.title;

    const metaNodes = [
      el('span', { className: 'rec-origin-badge' + (featured.source === 'catalog' ? ' is-catalog' : ''), text: featured.source === 'mine' ? (featured.published ? 'Đã đăng chia sẻ' : 'Câu chuyện của bạn') : 'Gợi ý đọc thử' }),
      el('span', { className: 'rec-reason-badge', text: featured.reason }),
      el('span', { text: `${featured.author} · ${featured.genre}` }),
    ].filter(Boolean);
    $('#heroMeta').replaceChildren(...metaNodes);
    $('#heroSynopsis').textContent = featured.synopsis || 'Mọi câu chuyện đều xứng đáng được kể và lắng nghe mà không bị phán xét.';

    const actionNodes = [
      featured.source === 'mine'
        ? el('button', {
            type: 'button',
            className: 'btn btn-primary',
            text: 'Đọc câu chuyện',
            onClick: () => {
              selectStory(featured.id);
              setMode('read');
            },
          })
        : el('button', {
            type: 'button',
            className: 'btn btn-primary',
            text: featured.alreadyImported ? 'Mở đọc trong tủ' : 'Đọc & Thêm vào tủ',
            onClick: () => importCatalogStory(featured.catalogItem, 'read'),
          }),
      el('button', {
        type: 'button',
        className: 'btn btn-secondary',
        text: '+ Kể câu chuyện của bạn',
        onClick: () => openStoryDialog(null),
      }),
      createBookLikeButton(featured, 'hero'),
    ];
    $('#heroActions').replaceChildren(...actionNodes);
    const openHero = () => {
      if (featured.source === 'mine') {
        selectStory(featured.id);
        setMode('read');
      } else {
        importCatalogStory(featured.catalogItem, 'read');
      }
    };
    const heroCoverBtn = el(
      'button',
      {
        type: 'button',
        className: 'cover-action-btn',
        'aria-label': `Đọc câu chuyện "${featured.title}"`,
        title: `Bấm để đọc "${featured.title}"`,
        onClick: openHero,
      },
      [createBookCover(featured, 'book-cover-hero')]
    );
    // Subtle cursor-follow 3D tilt when moving mouse directly over the hero book cover
    heroCoverBtn.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const rect = heroCoverBtn.getBoundingClientRect();
      const px = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
      const py = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
      heroCoverBtn.classList.add('is-tilting');
      heroCoverBtn.style.setProperty('--tilt-ry', `${(px * 18).toFixed(1)}deg`);
      heroCoverBtn.style.setProperty('--tilt-rx', `${(-py * 14).toFixed(1)}deg`);
    });
    heroCoverBtn.addEventListener('pointerleave', () => {
      heroCoverBtn.classList.remove('is-tilting');
      heroCoverBtn.style.removeProperty('--tilt-ry');
      heroCoverBtn.style.removeProperty('--tilt-rx');
    });
    $('#discoverHeroArt').replaceChildren(heroCoverBtn);
  }

  function renderDiscover() {
    const prefs = Array.isArray(state.ui.preferredGenres) ? state.ui.preferredGenres : [];
    const weights = inferTasteWeights();
    const pool = buildRecommendationPool(weights);

    // 1. Taste selector chips
    const tasteChips = DEFAULT_GENRES.map((genre) => {
      const active = prefs.includes(genre);
      return el('button', {
        type: 'button',
        className: 'genre-chip',
        'aria-pressed': String(active),
        text: genre,
        onClick: () => {
          const cur = Array.isArray(state.ui.preferredGenres) ? [...state.ui.preferredGenres] : [];
          const idx = cur.indexOf(genre);
          if (idx >= 0) cur.splice(idx, 1);
          else cur.push(genre);
          state.ui.preferredGenres = cur;
          scheduleSave();
          renderDiscover();
        },
      });
    });
    $('#tasteGenreChips').replaceChildren(...tasteChips);
    $('#tasteHint').textContent = prefs.length
      ? `Đang ưu tiên ${prefs.length} thể loại: ${prefs.join(', ')}. Gợi ý cũng tính thêm từ truyện bạn đang đọc và đánh giá cao.`
      : 'Bạn chưa chọn thể loại ưu tiên — hệ thống đang tạm gợi ý theo truyện trong tủ của bạn và các tác phẩm mới nhất.';

    // 2. Shelf: Recommended for you (symmetric 2x2 grid, no orphan card)
    const forYou = [...pool].sort((a, b) => b.score - a.score);
    renderDiscoverHero(forYou[0] || pool[0]);
    $('#recForYouGrid').replaceChildren(...forYou.slice(0, 4).map((item) => createRecCard(item)));

    // 3. Shelf: Newest stories (symmetric 2x2 grid, no orphan card)
    const newest = [...pool].sort((a, b) => b.updatedTs - a.updatedTs).slice(0, 4);
    $('#recNewGrid').replaceChildren(...newest.map((item) => createRecCard(item)));

    // 4. Shelf: Browse by genre
    const sourceFilter = $('#discoverSourceSelect').value || 'all';
    const sortBy = $('#discoverSortSelect').value || 'match';

    const sourcePool = pool.filter((item) => {
      if (sourceFilter === 'published' && !(item.source === 'mine' && item.published)) return false;
      if (sourceFilter === 'mine' && item.source !== 'mine') return false;
      if (sourceFilter === 'catalog' && item.source !== 'catalog') return false;
      return true;
    });

    const counts = new Map();
    sourcePool.forEach((item) => counts.set(item.genre, (counts.get(item.genre) || 0) + 1));
    if (discoverGenreFilter !== 'ALL' && !counts.has(discoverGenreFilter)) {
      discoverGenreFilter = 'ALL';
    }

    const filterChips = [
      el(
        'button',
        {
          type: 'button',
          className: 'genre-chip',
          'aria-pressed': String(discoverGenreFilter === 'ALL'),
          onClick: () => {
            discoverGenreFilter = 'ALL';
            renderDiscover();
          },
        },
        [
          el('span', { text: 'Tất cả' }),
          el('span', { className: 'genre-chip-count', text: `(${sourcePool.length})` }),
        ]
      ),
    ];

    Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'vi'))
      .forEach(([genre, count]) => {
        filterChips.push(
          el(
            'button',
            {
              type: 'button',
              className: 'genre-chip',
              'aria-pressed': String(discoverGenreFilter === genre),
              onClick: () => {
                discoverGenreFilter = genre;
                renderDiscover();
              },
            },
            [
              el('span', { text: genre }),
              el('span', { className: 'genre-chip-count', text: `(${count})` }),
            ]
          )
        );
      });
    $('#discoverGenreChips').replaceChildren(...filterChips);

    let browsed = sourcePool.filter(
      (item) => discoverGenreFilter === 'ALL' || item.genre === discoverGenreFilter
    );

    browsed.sort((a, b) => {
      if (sortBy === 'newest') return b.updatedTs - a.updatedTs;
      if (sortBy === 'empathy') return b.empathy - a.empathy || b.score - a.score;
      return b.score - a.score;
    });

    if (!browsed.length) {
      $('#recBrowseGrid').replaceChildren(
        el('div', { className: 'rec-empty', text: 'Chưa có câu chuyện nào khớp bộ lọc đã chọn. Bạn có thể tự do đăng câu chuyện đầu tiên!' })
      );
    } else {
      $('#recBrowseGrid').replaceChildren(...browsed.map((item) => createRecCard(item)));
    }
  }

  function renderReaderRelated() {
    const story = getActiveStory();
    const container = $('#readerRelatedGrid');
    if (!story || !container) return;

    const weights = inferTasteWeights();
    // Strongly boost the current story's genre for related suggestions
    weights.set(story.genre, (weights.get(story.genre) || 0) + 18);

    const related = buildRecommendationPool(weights)
      .filter((item) => !(item.source === 'mine' && item.id === story.id))
      .sort((a, b) => b.score - a.score)
      .slice(0, 2);

    container.replaceChildren(...related.map((item) => createRecCard(item, 0)));
  }

  // ---------- Science Hub (Books, Articles & Analyses by Field) ----------

  function buildSciencePool() {
    const importedIds = new Set(state.stories.map((s) => s.sourceCatalogId).filter(Boolean));
    const mineSci = state.stories
      .filter((s) => isScienceType(s.contentType))
      .map((s) => ({
        source: 'mine',
        id: s.id,
        contentType: s.contentType,
        scienceField: s.scienceField || 'Liên ngành / Khác',
        title: s.title,
        author: displayAuthor(s),
        genre: CONTENT_TYPE_LABELS[s.contentType],
        tags: s.tags || [],
        color: s.color || '#2b547e',
        synopsis: s.synopsis || '',
        references: s.references || '',
        published: Boolean(s.published),
        chaptersCount: s.chapters.length,
        wordsCount: storyTotalWords(s),
        updatedTs: new Date(s.updatedAt || s.createdAt || Date.now()).getTime(),
      }));

    const catalogSci = SCIENCE_CATALOG
      .filter((item) => !importedIds.has(item.catalogId))
      .map((item) => {
        const mappedField = mapLegacyScienceField(item.scienceField);
        return {
          source: 'catalog',
          id: item.catalogId,
          catalogItem: { ...item, scienceField: mappedField },
          contentType: item.contentType,
          scienceField: mappedField,
          title: item.title,
          author: item.author,
          genre: CONTENT_TYPE_LABELS[item.contentType],
          tags: item.tags || [],
          color: item.color,
          synopsis: item.synopsis,
          references: item.references || '',
          published: true,
          chaptersCount: 1,
          wordsCount: countWords(item.opening),
          updatedTs: Date.now() - item.ageDays * 86400000,
        };
      });

    return [...mineSci, ...catalogSci];
  }

  function createScienceCard(item) {
    const metaParts = [item.author];
    if (item.source === 'mine') {
      metaParts.push(`${item.chaptersCount} phần`);
      metaParts.push(`${formatNumber(item.wordsCount)} từ`);
    } else {
      metaParts.push('Tài liệu gợi ý');
    }

    const openSci = (mode = 'read') => {
      if (item.source === 'mine') {
        selectStory(item.id);
        setMode(mode);
      } else {
        importCatalogStory(item.catalogItem, mode);
      }
    };

    return el('article', { className: 'rec-card', style: `--rec-color:${item.color}` }, [
      el('div', { className: 'rec-card-cover-wrap' }, [
        el(
          'button',
          {
            type: 'button',
            className: 'cover-action-btn',
            'aria-label': `Mở đọc "${item.title}"`,
            title: `Mở đọc "${item.title}"`,
            onClick: () => openSci('read'),
          },
          [createBookCover({ ...item, genre: item.scienceField }, 'book-cover-card')]
        ),
      ]),
      el('div', { className: 'rec-card-content' }, [
        el('div', { className: 'rec-card-badges' }, [
          el('span', {
            className: `rec-origin-badge${item.source === 'catalog' ? ' is-catalog' : ''}`,
            text: CONTENT_TYPE_LABELS[item.contentType] || 'Khoa học',
          }),
          el('span', { className: 'sci-field-pill', text: item.scienceField }),
        ]),
        el('h3', { className: 'rec-title' }, [
          el('button', {
            type: 'button',
            className: 'rec-title-btn',
            text: item.title,
            onClick: () => openSci('read'),
          }),
        ]),
        el('div', { className: 'rec-meta' }, [el('span', { text: metaParts.join(' · ') })]),
        item.synopsis ? el('p', { className: 'rec-synopsis', text: item.synopsis }) : null,
        item.tags.length
          ? el(
              'div',
              { className: 'story-tags-row' },
              item.tags.slice(0, 3).map((t) => el('span', { className: 'story-tag-pill', text: `#${t}` }))
            )
          : null,
        el('div', { className: 'rec-footer' }, [
          item.source === 'mine'
            ? el('button', {
                type: 'button',
                className: 'btn btn-primary btn-sm',
                text: 'Đọc ngay',
                onClick: () => {
                  selectStory(item.id);
                  setMode('read');
                },
              })
            : el('button', {
                type: 'button',
                className: 'btn btn-primary btn-sm',
                text: 'Đọc & Lưu vào tủ',
                onClick: () => importCatalogStory(item.catalogItem, 'read'),
              }),
          item.source === 'mine'
            ? el('button', {
                type: 'button',
                className: 'btn btn-secondary btn-sm',
                text: 'Chỉnh sửa',
                onClick: () => {
                  selectStory(item.id);
                  setMode('write');
                },
              })
            : el('button', {
                type: 'button',
                className: 'btn btn-secondary btn-sm',
                text: 'Mở để viết tiếp',
                onClick: () => importCatalogStory(item.catalogItem, 'write'),
              }),
          createBookLikeButton(item, 'card'),
        ]),
      ]),
    ]);
  }

  function renderScienceHub() {
    const pool = buildSciencePool();
    const books = pool.filter((x) => x.contentType === 'science_book').length;
    const articles = pool.filter((x) => x.contentType === 'science_article').length;
    const analyses = pool.filter((x) => x.contentType === 'science_analysis').length;
    const activeFields = new Set(pool.map((x) => x.scienceField)).size;

    $('#scienceHeroStats').replaceChildren(
      el('div', { className: 'sci-stat-card' }, [
        el('span', { className: 'sci-stat-num', text: String(books) }),
        el('span', { className: 'sci-stat-label', text: 'Sách KH–KT' }),
      ]),
      el('div', { className: 'sci-stat-card' }, [
        el('span', { className: 'sci-stat-num', text: String(articles) }),
        el('span', { className: 'sci-stat-label', text: 'Bài báo' }),
      ]),
      el('div', { className: 'sci-stat-card' }, [
        el('span', { className: 'sci-stat-num', text: String(analyses) }),
        el('span', { className: 'sci-stat-label', text: 'Phân tích' }),
      ]),
      el('div', { className: 'sci-stat-card' }, [
        el('span', { className: 'sci-stat-num', text: String(activeFields) }),
        el('span', { className: 'sci-stat-label', text: 'Nhóm lĩnh vực' }),
      ])
    );

    const typeFilter = $('#scienceTypeSelect').value || 'all';
    const sourceFilter = $('#scienceSourceSelect').value || 'all';
    const q = ($('#scienceSearchInput').value || '').trim().toLowerCase();

    const preFieldPool = pool.filter((item) => {
      if (typeFilter !== 'all' && item.contentType !== typeFilter) return false;
      if (sourceFilter !== 'all' && item.source !== sourceFilter) return false;
      if (q) {
        const hay = [item.title, item.author, item.scienceField, item.synopsis, item.references, ...(item.tags || [])]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const fieldCounts = new Map();
    preFieldPool.forEach((x) => fieldCounts.set(x.scienceField, (fieldCounts.get(x.scienceField) || 0) + 1));

    const chipNodes = [
      el(
        'button',
        {
          type: 'button',
          className: 'genre-chip',
          'aria-pressed': String(scienceFieldFilter === 'ALL'),
          onClick: () => {
            scienceFieldFilter = 'ALL';
            renderScienceHub();
          },
        },
        [
          el('span', { text: 'Tất cả lĩnh vực' }),
          el('span', { className: 'genre-chip-count', text: `(${preFieldPool.length})` }),
        ]
      ),
    ];

    SCIENCE_FIELDS.forEach((field) => {
      const count = fieldCounts.get(field) || 0;
      chipNodes.push(
        el(
          'button',
          {
            type: 'button',
            className: 'genre-chip',
            'aria-pressed': String(scienceFieldFilter === field),
            onClick: () => {
              scienceFieldFilter = field;
              renderScienceHub();
            },
          },
          [
            el('span', { text: field }),
            el('span', { className: 'genre-chip-count', text: `(${count})` }),
          ]
        )
      );
    });
    $('#scienceFieldChips').replaceChildren(...chipNodes);

    const filtered = preFieldPool
      .filter((item) => scienceFieldFilter === 'ALL' || item.scienceField === scienceFieldFilter)
      .sort((a, b) => b.updatedTs - a.updatedTs);

    $('#scienceResultSummary').textContent = `${filtered.length} tài liệu${
      scienceFieldFilter !== 'ALL' ? ` thuộc nhóm "${scienceFieldFilter}"` : ' trên tất cả lĩnh vực khoa học – kỹ thuật'
    }.`;

    if (!filtered.length) {
      $('#scienceGrid').replaceChildren(
        el('div', {
          className: 'rec-empty',
          text: 'Chưa có bài báo, sách hay phân tích nào trong lĩnh vực này. Hãy là người đầu tiên chia sẻ tri thức!',
        })
      );
    } else {
      $('#scienceGrid').replaceChildren(...filtered.map(createScienceCard));
    }
  }

  // ---------- Religion Books Hub ----------

  function buildReligionPool() {
    const importedIds = new Set(state.stories.map((s) => s.sourceCatalogId).filter(Boolean));
    const mineRel = state.stories
      .filter((s) => isReligionType(s.contentType))
      .map((s) => ({
        source: 'mine',
        id: s.id,
        contentType: 'religion_book',
        religion: s.religion || RELIGIONS[0],
        title: s.title,
        author: displayAuthor(s),
        genre: 'Sách tôn giáo',
        tags: s.tags || [],
        color: s.color || '#8a6227',
        synopsis: s.synopsis || '',
        references: s.references || '',
        chaptersCount: s.chapters.length,
        wordsCount: storyTotalWords(s),
        updatedTs: new Date(s.updatedAt || s.createdAt || Date.now()).getTime(),
      }));

    const catalogRel = RELIGION_CATALOG
      .filter((item) => !importedIds.has(item.catalogId))
      .map((item) => {
        const mappedGroup = mapLegacyHumanitiesGroup(item.religion);
        const tags = Array.isArray(item.tags) ? [...item.tags] : [];
        if (item.religion && !tags.includes(item.religion)) tags.unshift(item.religion);
        return {
          source: 'catalog',
          id: item.catalogId,
          catalogItem: { ...item, religion: mappedGroup, tags },
          contentType: 'religion_book',
          religion: mappedGroup,
          title: item.title,
          author: item.author,
          genre: 'Sách Xã hội – Nhân văn',
          tags,
          color: item.color,
          synopsis: item.synopsis,
          references: item.references || '',
          chaptersCount: 1,
          wordsCount: countWords(item.opening),
          updatedTs: Date.now() - item.ageDays * 86400000,
        };
      });

    return [...mineRel, ...catalogRel];
  }

  function createReligionCard(item) {
    const metaParts = [item.author];
    if (item.source === 'mine') {
      metaParts.push(`${item.chaptersCount} phần`);
      metaParts.push(`${formatNumber(item.wordsCount)} từ`);
    } else {
      metaParts.push('Tài liệu giới thiệu');
    }

    const openRel = (mode = 'read') => {
      if (item.source === 'mine') {
        selectStory(item.id);
        setMode(mode);
      } else {
        importCatalogStory(item.catalogItem, mode);
      }
    };

    return el('article', { className: 'rec-card', style: `--rec-color:${item.color}` }, [
      el('div', { className: 'rec-card-cover-wrap' }, [
        el(
          'button',
          {
            type: 'button',
            className: 'cover-action-btn',
            'aria-label': `Mở đọc "${item.title}"`,
            title: `Mở đọc "${item.title}"`,
            onClick: () => openRel('read'),
          },
          [createBookCover({ ...item, genre: item.religion }, 'book-cover-card')]
        ),
      ]),
      el('div', { className: 'rec-card-content' }, [
        el('div', { className: 'rec-card-badges' }, [
          el('span', {
            className: `rec-origin-badge${item.source === 'catalog' ? ' is-catalog' : ''}`,
            text: item.source === 'mine' ? 'Sách của bạn' : 'Giới thiệu',
          }),
          el('span', { className: 'sci-field-pill', text: item.religion }),
        ]),
        el('h3', { className: 'rec-title' }, [
          el('button', {
            type: 'button',
            className: 'rec-title-btn',
            text: item.title,
            onClick: () => openRel('read'),
          }),
        ]),
        el('div', { className: 'rec-meta' }, [el('span', { text: metaParts.join(' · ') })]),
        item.synopsis ? el('p', { className: 'rec-synopsis', text: item.synopsis }) : null,
        item.tags.length
          ? el(
              'div',
              { className: 'story-tags-row' },
              item.tags.slice(0, 3).map((t) => el('span', { className: 'story-tag-pill', text: `#${t}` }))
            )
          : null,
        el('div', { className: 'rec-footer' }, [
          item.source === 'mine'
            ? el('button', {
                type: 'button',
                className: 'btn btn-primary btn-sm',
                text: 'Đọc ngay',
                onClick: () => {
                  selectStory(item.id);
                  setMode('read');
                },
              })
            : el('button', {
                type: 'button',
                className: 'btn btn-primary btn-sm',
                text: 'Đọc & Lưu vào tủ',
                onClick: () => importCatalogStory(item.catalogItem, 'read'),
              }),
          item.source === 'mine'
            ? el('button', {
                type: 'button',
                className: 'btn btn-secondary btn-sm',
                text: 'Chỉnh sửa',
                onClick: () => {
                  selectStory(item.id);
                  setMode('write');
                },
              })
            : el('button', {
                type: 'button',
                className: 'btn btn-secondary btn-sm',
                text: 'Ghi chép tiếp',
                onClick: () => importCatalogStory(item.catalogItem, 'write'),
              }),
          createBookLikeButton(item, 'card'),
        ]),
      ]),
    ]);
  }

  function renderReligionHub() {
    const pool = buildReligionPool();
    const mineCount = pool.filter((x) => x.source === 'mine').length;
    const activeReligions = new Set(pool.map((x) => x.religion)).size;

    $('#religionHeroStats').replaceChildren(
      el('div', { className: 'sci-stat-card' }, [
        el('span', { className: 'sci-stat-num', text: String(pool.length) }),
        el('span', { className: 'sci-stat-label', text: 'Sách & tài liệu' }),
      ]),
      el('div', { className: 'sci-stat-card' }, [
        el('span', { className: 'sci-stat-num', text: String(activeReligions) }),
        el('span', { className: 'sci-stat-label', text: 'Nhóm có sách' }),
      ]),
      el('div', { className: 'sci-stat-card' }, [
        el('span', { className: 'sci-stat-num', text: String(RELIGIONS.length) }),
        el('span', { className: 'sci-stat-label', text: 'Nhóm nhân văn' }),
      ]),
      el('div', { className: 'sci-stat-card' }, [
        el('span', { className: 'sci-stat-num', text: String(mineCount) }),
        el('span', { className: 'sci-stat-label', text: 'Sách của bạn' }),
      ])
    );

    const sourceFilter = $('#religionSourceSelect').value || 'all';
    const q = ($('#religionSearchInput').value || '').trim().toLowerCase();

    const preRelPool = pool.filter((item) => {
      if (sourceFilter !== 'all' && item.source !== sourceFilter) return false;
      if (q) {
        const hay = [item.title, item.author, item.religion, item.synopsis, item.references, ...(item.tags || [])]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const relCounts = new Map();
    preRelPool.forEach((x) => relCounts.set(x.religion, (relCounts.get(x.religion) || 0) + 1));

    const chipNodes = [
      el(
        'button',
        {
          type: 'button',
          className: 'genre-chip',
          'aria-pressed': String(religionFilter === 'ALL'),
          onClick: () => {
            religionFilter = 'ALL';
            renderReligionHub();
          },
        },
        [
          el('span', { text: 'Tất cả' }),
          el('span', { className: 'genre-chip-count', text: `(${preRelPool.length})` }),
        ]
      ),
    ];

    RELIGIONS.forEach((rel) => {
      const count = relCounts.get(rel) || 0;
      chipNodes.push(
        el(
          'button',
          {
            type: 'button',
            className: 'genre-chip',
            'aria-pressed': String(religionFilter === rel),
            onClick: () => {
              religionFilter = rel;
              renderReligionHub();
            },
          },
          [
            el('span', { text: rel }),
            el('span', { className: 'genre-chip-count', text: `(${count})` }),
          ]
        )
      );
    });
    $('#religionChips').replaceChildren(...chipNodes);

    const filtered = preRelPool
      .filter((item) => religionFilter === 'ALL' || item.religion === religionFilter)
      .sort((a, b) => b.updatedTs - a.updatedTs);

    $('#religionResultSummary').textContent = `${filtered.length} tài liệu${
      religionFilter !== 'ALL' ? ` thuộc "${religionFilter}"` : ' trên các nhóm xã hội & nhân văn'
    }.`;

    if (!filtered.length) {
      $('#religionGrid').replaceChildren(
        el('div', {
          className: 'rec-empty',
          text: 'Chưa có sách hay ghi chép nào trong mục này. Bạn có thể tự do thêm tài liệu tham khảo của mình!',
        })
      );
    } else {
      $('#religionGrid').replaceChildren(...filtered.map(createReligionCard));
    }
  }

  // ---------- Listening & Encouragement (Judgment-Free Comments) ----------

  function setCommentMood(mood) {
    selectedCommentMood = MOOD_LABELS[mood] ? mood : 'empathy';
    $$('#commentMoodPicker .mood-btn').forEach((btn) => {
      const active = btn.dataset.mood === selectedCommentMood;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-checked', String(active));
    });
  }

  function renderComments() {
    const story = getActiveStory();
    const ch = getActiveChapter();
    if (!story) return;

    const allComments = Array.isArray(story.comments) ? story.comments : (story.comments = []);
    const allowComments = story.allowComments !== false;
    $('#readerCommentBadge').textContent = String(allComments.length);

    $('#commentsPledgeBar').hidden = !allowComments;
    $('#formComment').hidden = !allowComments;
    $('#commentsPausedBox').hidden = allowComments;

    const chIdx = ch ? story.chapters.findIndex((c) => c.id === ch.id) : -1;
    $('#commentAttachLabel').textContent = ch
      ? `Gắn với Chương ${chIdx + 1}: ${ch.title || `Chương ${chIdx + 1}`}`
      : 'Gắn với chương đang đọc';
    $('#commentAttachChapter').disabled = !ch;
    if (!ch) $('#commentAttachChapter').checked = false;

    const empathySum = totalEmpathy(allComments);
    if (!allowComments) {
      $('#commentsSummary').textContent = 'Người kể chọn giữ không gian yên lặng cho câu chuyện này.';
    } else if (allComments.length === 0) {
      $('#commentsSummary').textContent = 'Chưa có lời nhắn nào. Hãy là người đầu tiên gửi chút đồng cảm nhé!';
    } else {
      $('#commentsSummary').textContent = `${allComments.length} lời nhắn khích lệ · ${empathySum} lượt đồng cảm`;
    }

    const filter = $('#commentsFilterSelect').value || 'all';
    const sort = $('#commentsSortSelect').value || 'newest';

    let visible = allComments.filter((c) => {
      if (filter === 'chapter') return ch && c.chapterId === ch.id;
      if (filter === 'story') return !c.chapterId;
      return true;
    });

    visible = [...visible].sort((a, b) => {
      if (sort === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
      if (sort === 'likes') return (b.likes - a.likes) || (new Date(b.createdAt) - new Date(a.createdAt));
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    const listEl = $('#commentsList');
    if (!visible.length) {
      listEl.replaceChildren(
        el('div', {
          className: 'comments-empty',
          text: !allowComments
            ? 'Không có lời nhắn nào đang hiển thị.'
            : filter === 'all'
            ? 'Chưa có lời nhắn nào cho câu chuyện này.'
            : 'Chưa có lời nhắn nào trong bộ lọc đã chọn.',
        })
      );
      return;
    }

    const cards = visible.map((c) => {
      const linkedIdx = c.chapterId ? story.chapters.findIndex((x) => x.id === c.chapterId) : -1;
      const linkedCh = linkedIdx >= 0 ? story.chapters[linkedIdx] : null;
      const isReplying = activeReplyCommentId === c.id;
      const moodLabel = MOOD_LABELS[c.mood] || MOOD_LABELS.empathy;

      const card = el('article', { className: 'comment-card' }, [
        el('div', { className: 'comment-head' }, [
          el('div', { className: 'comment-author-wrap' }, [
            el('span', { className: 'comment-avatar', text: avatarInitial(c.author), 'aria-hidden': 'true' }),
            el('div', {}, [
              el('div', { className: 'comment-author-line' }, [
                el('span', { className: 'comment-author-name', text: c.author || 'Người đọc ẩn danh' }),
                linkedCh
                  ? el('span', {
                      className: 'comment-chapter-pill',
                      text: `Chương ${linkedIdx + 1}`,
                      title: linkedCh.title,
                    })
                  : el('span', { className: 'comment-chapter-pill', text: 'Cả câu chuyện' }),
              ]),
              el('div', { className: 'comment-time', text: formatShortDate(c.createdAt) }),
            ]),
          ]),
          el('span', { className: 'comment-mood-pill', text: moodLabel }),
        ]),
        el('p', { className: 'comment-body', text: c.body }),
        el('div', { className: 'comment-actions' }, [
          el('button', {
            type: 'button',
            className: `comment-action-btn${c.likedByMe ? ' is-liked' : ''}`,
            'aria-pressed': String(c.likedByMe),
            text: `${c.likedByMe ? '♥' : '♡'} Đồng cảm${c.likes > 0 ? ` (${c.likes})` : ''}`,
            onClick: () => {
              c.likedByMe = !c.likedByMe;
              c.likes = Math.max(0, c.likes + (c.likedByMe ? 1 : -1));
              persistNow(true);
              renderComments();
            },
          }),
          allowComments
            ? el('button', {
                type: 'button',
                className: 'comment-action-btn',
                text: isReplying ? 'Đóng trả lời' : `↩ Phản hồi${c.replies.length ? ` (${c.replies.length})` : ''}`,
                onClick: () => {
                  activeReplyCommentId = isReplying ? null : c.id;
                  renderComments();
                },
              })
            : null,
          el('button', {
            type: 'button',
            className: 'comment-action-btn is-danger',
            text: 'Xóa',
            onClick: () => {
              openConfirm(
                'Xóa lời nhắn',
                `Xóa lời nhắn của "${c.author}"?`,
                'Xóa',
                () => {
                  story.comments = story.comments.filter((item) => item.id !== c.id);
                  if (activeReplyCommentId === c.id) activeReplyCommentId = null;
                  persistNow(true);
                  renderComments();
                  showToast('Đã xóa lời nhắn.');
                }
              );
            },
          }),
        ]),
      ]);

      if (c.replies && c.replies.length) {
        const repliesEl = el(
          'div',
          { className: 'replies-list' },
          c.replies.map((r) =>
            el('div', { className: 'reply-item' }, [
              el('div', { className: 'comment-head' }, [
                el('div', { className: 'comment-author-wrap' }, [
                  el('span', {
                    className: `comment-avatar${r.isAuthor ? ' is-author' : ''}`,
                    text: avatarInitial(r.author),
                    'aria-hidden': 'true',
                  }),
                  el('div', {}, [
                    el('div', { className: 'comment-author-line' }, [
                      el('span', { className: 'comment-author-name', text: r.author }),
                      r.isAuthor ? el('span', { className: 'author-badge', text: 'Người kể' }) : null,
                    ]),
                    el('div', { className: 'comment-time', text: formatShortDate(r.createdAt) }),
                  ]),
                ]),
                el('button', {
                  type: 'button',
                  className: 'comment-action-btn is-danger',
                  text: 'Xóa',
                  onClick: () => {
                    c.replies = c.replies.filter((item) => item.id !== r.id);
                    persistNow(true);
                    renderComments();
                  },
                }),
              ]),
              el('p', { className: 'comment-body', text: r.body }),
            ])
          )
        );
        card.appendChild(repliesEl);
      }

      if (isReplying) {
        const replyDefaultName = displayAuthor(story);
        const replyAuthorInput = el('input', {
          type: 'text',
          maxlength: '60',
          placeholder: `Tên (mặc định: ${replyDefaultName})`,
          value: story.anonymous ? '' : story.author || '',
        });
        const replyAsAuthor = el('input', { type: 'checkbox', checked: true });
        const replyBody = el('textarea', {
          rows: '2',
          required: true,
          maxlength: '1500',
          placeholder: 'Gửi lời cảm ơn hoặc chia sẻ thêm...',
        });

        replyAuthorInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && isImeConfirm(e)) e.preventDefault();
        });

        const replyForm = el(
          'form',
          {
            className: 'reply-form',
            onSubmit: (e) => {
              e.preventDefault();
              const body = replyBody.value.trim();
              if (!body) {
                replyBody.focus();
                return;
              }
              const isAuthor = replyAsAuthor.checked;
              const authorName =
                replyAuthorInput.value.trim() || (isAuthor ? replyDefaultName : 'Người đọc ẩn danh');
              c.replies.push({
                id: uid('rpl'),
                author: authorName,
                isAuthor,
                body,
                createdAt: new Date().toISOString(),
              });
              activeReplyCommentId = null;
              persistNow(true);
              renderComments();
              showToast('Đã gửi phản hồi.');
            },
          },
          [
            el('div', { className: 'reply-form-row' }, [
              replyAuthorInput,
              el('label', { className: 'checkbox-row comment-scope-check' }, [
                replyAsAuthor,
                el('span', { text: 'Nhãn Người kể' }),
              ]),
            ]),
            replyBody,
            el('div', { className: 'comment-form-footer' }, [
              el('button', {
                type: 'button',
                className: 'btn btn-secondary btn-sm',
                text: 'Hủy',
                onClick: () => {
                  activeReplyCommentId = null;
                  renderComments();
                },
              }),
              el('button', { type: 'submit', className: 'btn btn-primary btn-sm', text: 'Gửi phản hồi' }),
            ]),
          ]
        );
        card.appendChild(replyForm);
      }

      return card;
    });

    listEl.replaceChildren(...cards);
  }

  function updateReaderProgress() {
    const scroller = $('#readerScroll');
    const max = scroller.scrollHeight - scroller.clientHeight;
    const pct = max > 0 ? Math.min(100, Math.max(0, (scroller.scrollTop / max) * 100)) : 100;
    $('#readerProgressBar').style.width = `${pct}%`;
  }

  function renderNotesView() {
    const story = getActiveStory();
    if (!story) return;

    const ntype = ['characters', 'world', 'outline'].includes(state.ui.sidebarTab)
      ? state.ui.sidebarTab
      : 'characters';

    $$('.notes-tab').forEach((btn) => {
      const active = btn.dataset.ntype === ntype;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    const addMap = {
      characters: '+ Thêm nhân vật',
      world: '+ Thêm bối cảnh',
      outline: '+ Thêm mục dàn ý',
    };
    $('#btnNotesAdd').textContent = addMap[ntype];

    const list = Array.isArray(story[ntype]) ? story[ntype] : [];
    const grid = $('#notesGrid');

    if (!list.length) {
      const emptyLabels = {
        characters: 'Chưa có hồ sơ nhân vật nào. Ghi lại tính cách, ngoại hình và xung đột để giữ truyện nhất quán!',
        world: 'Chưa có bối cảnh hoặc quy tắc thế giới nào. Thêm địa điểm, thời đại hoặc vật phẩm quan trọng.',
        outline: 'Chưa có mục dàn ý nào. Phác thảo các mốc cốt truyện trước hoặc trong khi viết.',
      };
      grid.replaceChildren(
        el('div', { className: 'notes-empty' }, [
          el('p', { text: emptyLabels[ntype] }),
          el('button', {
            type: 'button',
            className: 'btn btn-primary',
            text: addMap[ntype],
            onClick: () => openNoteDialog(ntype, null),
          }),
        ])
      );
      return;
    }

    const cards = list.map((item) => {
      let extraText = item.extra || '';
      if (ntype === 'outline' && item.chapterId) {
        const linked = story.chapters.find((c) => c.id === item.chapterId);
        if (linked) extraText = `Gắn với: ${linked.title}`;
      }
      return el(
        'button',
        {
          type: 'button',
          className: 'note-card',
          onClick: () => openNoteDialog(ntype, item.id),
        },
        [
          el('div', { className: 'note-card-top' }, [
            el('h2', { className: 'note-card-title', text: item.name }),
            item.tag ? el('span', { className: 'note-tag', text: item.tag }) : null,
          ]),
          extraText ? el('p', { className: 'note-extra', text: extraText }) : null,
          item.detail ? el('p', { className: 'note-detail', text: item.detail }) : null,
        ]
      );
    });
    grid.replaceChildren(...cards);
  }

  function updateStatusStats() {
    const ch = getActiveChapter();
    const words = ch ? countWords(ch.content) : 0;
    const chars = ch ? countChars(ch.content) : 0;
    const mins = estimateReadMinutes(words);

    $('#statusWordCount').textContent = `${formatNumber(words)} từ`;
    $('#statusCharCount').textContent = `${formatNumber(chars)} ký tự`;
    $('#statusReadTime').textContent = mins ? `${mins} phút đọc` : '0 phút đọc';
    $('#focusWordCount').textContent = `${formatNumber(words)} từ`;
  }

  // ---------- Story & Chapter Actions ----------

  function selectStory(storyId) {
    const story = state.stories.find((s) => s.id === storyId);
    if (!story) return;
    state.activeStoryId = story.id;
    state.activeChapterId = story.chapters[0] ? story.chapters[0].id : null;
    activeReplyCommentId = null;
    readerTranslationOverride = null;
    if (!state.activeChapterId) {
      addChapter(false);
    }
    renderAll();
    scheduleSave();
  }

  function selectChapter(chapterId) {
    const story = getActiveStory();
    if (!story) return;
    const exists = story.chapters.find((c) => c.id === chapterId);
    if (!exists) return;
    state.activeChapterId = chapterId;
    activeReplyCommentId = null;
    readerTranslationOverride = null;
    if (state.ui.mode === 'notes') {
      setMode('write');
    } else if (state.ui.mode === 'read') {
      renderReader();
    } else {
      renderEditor();
    }
    renderSidebar();
    // Auto-close mobile drawer
    if (window.innerWidth <= 900) {
      state.ui.sidebarCollapsed = true;
      applySidebarCollapsed();
    }
    scheduleSave();
  }

  function addChapter(switchFocus = true) {
    const story = getActiveStory();
    if (!story) return;
    const num = story.chapters.length + 1;
    const ch = {
      id: uid('ch'),
      title: `Chương ${num}`,
      status: 'draft',
      content: '',
      updatedAt: new Date().toISOString(),
    };
    story.chapters.push(ch);
    story.updatedAt = ch.updatedAt;
    state.activeChapterId = ch.id;
    state.ui.sidebarTab = 'chapters';
    renderStoryStats();
    renderSidebar();
    setMode('write');
    persistNow();
    if (switchFocus) {
      const titleInput = $('#chapterTitleInput');
      titleInput.focus();
      titleInput.select();
    }
    showToast(`Đã tạo "${ch.title}"`);
  }

  function duplicateActiveChapter() {
    const story = getActiveStory();
    const ch = getActiveChapter();
    if (!story || !ch) return;
    const idx = story.chapters.findIndex((c) => c.id === ch.id);
    const copy = {
      id: uid('ch'),
      title: `${ch.title} (bản sao)`,
      status: 'draft',
      content: ch.content,
      updatedAt: new Date().toISOString(),
    };
    story.chapters.splice(idx + 1, 0, copy);
    state.activeChapterId = copy.id;
    renderStoryStats();
    renderSidebar();
    renderEditor();
    persistNow();
    showToast('Đã nhân đôi chương');
  }

  function moveChapter(index, delta) {
    const story = getActiveStory();
    if (!story) return;
    const target = index + delta;
    if (target < 0 || target >= story.chapters.length) return;
    const [item] = story.chapters.splice(index, 1);
    story.chapters.splice(target, 0, item);
    renderSidebar();
    if (state.ui.mode === 'write') renderEditor();
    persistNow();
  }

  function confirmDeleteActiveChapter() {
    const story = getActiveStory();
    const ch = getActiveChapter();
    if (!story || !ch) return;
    if (story.chapters.length <= 1) {
      showToast('Truyện cần ít nhất 1 chương.');
      return;
    }
    openConfirm(
      'Xóa chương',
      `Bạn có chắc muốn xóa "${ch.title || 'chương này'}"? Thao tác này không thể hoàn tác.`,
      'Xóa chương',
      () => {
        const idx = story.chapters.findIndex((c) => c.id === ch.id);
        story.chapters.splice(idx, 1);
        const next = story.chapters[Math.min(idx, story.chapters.length - 1)];
        state.activeChapterId = next ? next.id : null;
        renderStoryStats();
        renderSidebar();
        renderEditor();
        persistNow();
        showToast('Đã xóa chương');
      }
    );
  }

  // ---------- Editor Formatting & Find/Replace ----------

  function applyFormat(fmt) {
    const ta = $('#chapterContentInput');
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const val = ta.value;
    const selected = val.slice(start, end);

    let insert = '';
    let cursorStart = start;
    let cursorEnd = end;

    if (fmt === 'bold') {
      const inner = selected || 'chữ đậm';
      insert = `**${inner}**`;
      cursorStart = start + 2;
      cursorEnd = start + 2 + inner.length;
    } else if (fmt === 'italic') {
      const inner = selected || 'chữ nghiêng';
      insert = `*${inner}*`;
      cursorStart = start + 1;
      cursorEnd = start + 1 + inner.length;
    } else if (fmt === 'underline') {
      const inner = selected || 'chữ gạch chân';
      insert = `__${inner}__`;
      cursorStart = start + 2;
      cursorEnd = start + 2 + inner.length;
    } else if (fmt === 'strike') {
      const inner = selected || 'chữ gạch ngang';
      insert = `~~${inner}~~`;
      cursorStart = start + 2;
      cursorEnd = start + 2 + inner.length;
    } else if (fmt === 'mark') {
      const inner = selected || 'điểm nổi bật';
      insert = `==${inner}==`;
      cursorStart = start + 2;
      cursorEnd = start + 2 + inner.length;
    } else if (fmt === 'h2') {
      const inner = selected || 'Tiêu đề phụ';
      const prefix = start > 0 && val[start - 1] !== '\n' ? '\n\n' : '';
      insert = `${prefix}## ${inner}`;
      cursorStart = start + prefix.length + 3;
      cursorEnd = cursorStart + inner.length;
    } else if (fmt === 'quote') {
      const inner = selected || 'Lời trích dẫn...';
      const prefix = start > 0 && val[start - 1] !== '\n' ? '\n' : '';
      insert = `${prefix}> ${inner}`;
      cursorStart = start + prefix.length + 2;
      cursorEnd = cursorStart + inner.length;
    } else if (fmt === 'divider') {
      const prefix = start > 0 && val[start - 1] !== '\n' ? '\n\n' : '\n';
      insert = `${prefix}***\n\n`;
      cursorStart = start + insert.length;
      cursorEnd = cursorStart;
    }

    ta.focus();
    ta.setRangeText(insert, start, end, 'select');
    ta.setSelectionRange(cursorStart, cursorEnd);
    handleContentChange();
  }

  function handleContentChange() {
    const story = getActiveStory();
    const ch = getActiveChapter();
    if (!story || !ch) return;

    const val = $('#chapterContentInput').value;
    ch.content = val;
    const now = new Date().toISOString();
    ch.updatedAt = now;
    story.updatedAt = now;

    const currentWords = countWords(val);
    const delta = currentWords - lastEditorWordCount;
    lastEditorWordCount = currentWords;
    if (delta > 0) {
      syncDailyDate();
      state.dailyStats.wordsWritten += delta;
    }

    $('#chapterUpdatedLabel').textContent = `Cập nhật ${formatShortDate(now)}`;
    updateStatusStats();
    renderStoryStats();
    updateFindMatches();
    scheduleSave();
  }

  function toggleFindBar(forceOpen) {
    const bar = $('#findBar');
    const willOpen = typeof forceOpen === 'boolean' ? forceOpen : bar.hidden;
    bar.hidden = !willOpen;
    $('#btnToggleFind').setAttribute('aria-expanded', String(willOpen));
    if (willOpen) {
      const input = $('#findInput');
      input.focus();
      input.select();
      updateFindMatches();
    } else {
      findLastIndex = -1;
    }
  }

  function updateFindMatches() {
    if ($('#findBar').hidden) return;
    const term = $('#findInput').value;
    const text = $('#chapterContentInput').value;
    if (!term) {
      $('#findCount').textContent = '0 kết quả';
      return;
    }
    const lowerText = text.toLowerCase();
    const lowerTerm = term.toLowerCase();
    let count = 0;
    let pos = 0;
    while ((pos = lowerText.indexOf(lowerTerm, pos)) !== -1) {
      count += 1;
      pos += lowerTerm.length;
    }
    $('#findCount').textContent = `${count} kết quả`;
  }

  function findNext() {
    const term = $('#findInput').value;
    if (!term) return;
    const ta = $('#chapterContentInput');
    const text = ta.value.toLowerCase();
    const lowerTerm = term.toLowerCase();
    let idx = text.indexOf(lowerTerm, findLastIndex + 1);
    if (idx === -1) idx = text.indexOf(lowerTerm, 0);
    if (idx === -1) {
      showToast('Không tìm thấy từ khóa trong chương.');
      return;
    }
    findLastIndex = idx;
    ta.focus();
    ta.setSelectionRange(idx, idx + term.length);
  }

  function replaceOne() {
    const term = $('#findInput').value;
    const replacement = $('#replaceInput').value;
    if (!term) return;
    const ta = $('#chapterContentInput');
    const sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
    if (sel.toLowerCase() === term.toLowerCase()) {
      ta.setRangeText(replacement, ta.selectionStart, ta.selectionEnd, 'end');
      handleContentChange();
      findLastIndex = ta.selectionStart - 1;
      findNext();
    } else {
      findNext();
    }
  }

  function replaceAll() {
    const term = $('#findInput').value;
    const replacement = $('#replaceInput').value;
    if (!term) return;
    const ta = $('#chapterContentInput');
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(escaped, 'gi');
    const matches = ta.value.match(re);
    if (!matches || !matches.length) {
      showToast('Không có từ nào để thay thế.');
      return;
    }
    ta.value = ta.value.replace(re, () => replacement);
    handleContentChange();
    showToast(`Đã thay thế ${matches.length} vị trí.`);
  }

  // ---------- Dialogs ----------

  function setupDialogFallbacks() {
    // Fallback for browsers without <dialog closedby="any">
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e, dialog) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      for (const dialog of $$('dialog[closedby="any"]')) {
        let pressedOutside = false;
        dialog.addEventListener('pointerdown', (e) => {
          pressedOutside = outside(e, dialog);
        });
        dialog.addEventListener('pointerup', (e) => {
          if (pressedOutside && outside(e, dialog)) dialog.close();
        });
      }
    }

    // Reset returnValue on close so stale values never leak
    // (dlgConfirm reads returnValue before resetting it in its own close listener)
    for (const dialog of $$('dialog')) {
      if (dialog.id === 'dlgConfirm') continue;
      dialog.addEventListener('close', () => {
        dialog.returnValue = '';
      });
    }

    // Header close buttons inside form dialogs use type="button" so pressing Enter
    // submits the primary Save button instead of cancelling the dialog.
    for (const btn of $$('[data-close-dialog]')) {
      btn.addEventListener('click', () => {
        const dlg = btn.closest('dialog');
        if (dlg) dlg.close('cancel');
      });
    }
  }

  function openConfirm(title, message, okLabel, onConfirm) {
    $('#dlgConfirmTitle').textContent = title;
    $('#dlgConfirmMessage').textContent = message;
    $('#btnConfirmOk').textContent = okLabel || 'Xác nhận';
    confirmCallback = onConfirm;
    $('#dlgConfirm').showModal();
  }

  function renderLibraryContent() {
    const chipsEl = $('#libraryGenreChips');
    const list = $('#libraryList');
    const query = ($('#librarySearchInput').value || '').trim().toLowerCase();

    // Count stories per genre (including any custom genres from imported data)
    const genreCounts = new Map();
    state.stories.forEach((s) => {
      const g = (s.genre || 'Khác').trim();
      genreCounts.set(g, (genreCounts.get(g) || 0) + 1);
    });

    if (libraryGenreFilter !== 'ALL' && !genreCounts.has(libraryGenreFilter)) {
      libraryGenreFilter = 'ALL';
    }

    const chipNodes = [
      el(
        'button',
        {
          type: 'button',
          className: 'genre-chip',
          'aria-pressed': String(libraryGenreFilter === 'ALL'),
          onClick: () => {
            libraryGenreFilter = 'ALL';
            renderLibraryContent();
          },
        },
        [
          el('span', { text: 'Tất cả' }),
          el('span', { className: 'genre-chip-count', text: `(${state.stories.length})` }),
        ]
      ),
    ];

    Array.from(genreCounts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'vi'))
      .forEach(([genre, count]) => {
        chipNodes.push(
          el(
            'button',
            {
              type: 'button',
              className: 'genre-chip',
              'aria-pressed': String(libraryGenreFilter === genre),
              onClick: () => {
                libraryGenreFilter = genre;
                renderLibraryContent();
              },
            },
            [
              el('span', { text: genre }),
              el('span', { className: 'genre-chip-count', text: `(${count})` }),
            ]
          )
        );
      });
    chipsEl.replaceChildren(...chipNodes);

    const filtered = state.stories.filter((story) => {
      const matchGenre = libraryGenreFilter === 'ALL' || (story.genre || 'Khác').trim() === libraryGenreFilter;
      if (!matchGenre) return false;
      if (!query) return true;
      const haystack = [
        story.title,
        displayAuthor(story),
        story.genre,
        story.scienceField || '',
        CONTENT_TYPE_LABELS[story.contentType] || '',
        story.synopsis,
        ...(story.tags || []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });

    if (!state.stories.length) {
      list.replaceChildren(el('p', { className: 'muted-text', text: 'Tủ truyện đang trống. Hãy tạo truyện mới!' }));
      return;
    }

    if (!filtered.length) {
      list.replaceChildren(el('p', { className: 'muted-text', text: 'Không tìm thấy truyện phù hợp với bộ lọc.' }));
      return;
    }

    const cards = filtered.map((story) => {
      const words = storyTotalWords(story);
      const commentCount = (story.comments || []).length;
      const likeCount = Math.max(0, Math.floor(Number(story.likes) || 0));
      const current = story.id === state.activeStoryId;
      const tags = Array.isArray(story.tags) ? story.tags : [];
      return el(
        'button',
        {
          type: 'button',
          className: `library-card${current ? ' is-current' : ''}`,
          onClick: () => {
            selectStory(story.id);
            $('#dlgLibrary').close();
          },
        },
        [
          createBookCover(story, 'book-cover-lib'),
          el('div', { className: 'library-card-body' }, [
            el('div', { className: 'library-card-title' }, [
              el('span', { text: story.title }),
            ]),
            el('div', {
              className: 'library-card-meta',
              text: `${displayAuthor(story)} · ${story.genre || 'Truyện'}${story.scienceField ? ` · ${story.scienceField}` : ''} · ${story.chapters.length} chương · ${formatNumber(words)} từ · ${commentCount} lời nhắn${likeCount > 0 ? ` · ♥ ${likeCount}` : ''}`,
            }),
            tags.length
              ? el(
                  'div',
                  { className: 'story-tags-row' },
                  tags.slice(0, 3).map((t) => el('span', { className: 'story-tag-pill', text: `#${t}` }))
                )
              : null,
            story.synopsis ? el('div', { className: 'library-card-synopsis', text: story.synopsis }) : null,
          ]),
        ]
      );
    });
    list.replaceChildren(...cards);
  }

  function openLibraryDialog() {
    renderLibraryContent();
    $('#dlgLibrary').showModal();
  }

  function syncStoryScienceFields() {
    const type = $('#storyContentTypeInput').value;
    const isSci = isScienceType(type);
    const isRel = isReligionType(type);
    $('#storyScienceFieldWrap').hidden = !isSci;
    $('#storyReligionWrap').hidden = !isRel;
    $('#storyReferencesWrap').hidden = !(isSci || isRel);
  }

  function openStoryDialog(storyId = null, defaultContentType = 'story') {
    editingStoryId = storyId;
    const story = storyId ? state.stories.find((s) => s.id === storyId) : null;
    const cType = story ? story.contentType || 'story' : defaultContentType;

    $('#dlgStoryTitle').textContent = story
      ? 'Chỉnh sửa thông tin tác phẩm'
      : isScienceType(cType) || isReligionType(cType)
      ? `Tạo ${CONTENT_TYPE_LABELS[cType].toLowerCase()}`
      : 'Tạo truyện / câu chuyện mới';
    const acc = getActiveAccount();
    $('#storyTitleInput').value = story ? story.title : '';
    $('#storyAuthorInput').value = story ? story.author : acc ? acc.penName || acc.handle : '';
    $('#storyContentTypeInput').value = cType;

    const sciSelect = $('#storyScienceFieldInput');
    sciSelect.replaceChildren(...SCIENCE_FIELDS.map((f) => el('option', { value: f, text: f })));
    sciSelect.value = story && story.scienceField ? story.scienceField : SCIENCE_FIELDS[0];

    const relSelect = $('#storyReligionInput');
    relSelect.replaceChildren(...RELIGIONS.map((r) => el('option', { value: r, text: r })));
    relSelect.value = story && story.religion ? story.religion : RELIGIONS[0];

    $('#storyReferencesInput').value = story ? story.references || '' : '';

    // Ensure any custom legacy genre stays selectable in the dropdown
    const genreSelect = $('#storyGenreInput');
    const desiredGenre = story
      ? story.genre || 'Truyện ngắn'
      : isScienceType(cType) || isReligionType(cType)
      ? CONTENT_TYPE_LABELS[cType]
      : 'Truyện ngắn';
    const known = new Set(DEFAULT_GENRES);
    const options = [...DEFAULT_GENRES];
    if (!known.has(desiredGenre)) options.push(desiredGenre);
    genreSelect.replaceChildren(...options.map((g) => el('option', { value: g, text: g })));
    genreSelect.value = desiredGenre;

    syncStoryScienceFields();

    $('#storyTagsInput').value = story && Array.isArray(story.tags) ? story.tags.join(', ') : '';
    $('#storyGoalInput').value = story ? story.dailyGoal : 1000;
    $('#storyColorInput').value = story ? story.color : isScienceType(cType) ? '#2f5d62' : '#2f5d62';
    $('#storySynopsisInput').value = story ? story.synopsis : '';
    $('#storyPublishedInput').checked = story ? Boolean(story.published) : isScienceType(cType);
    $('#storyAnonymousInput').checked = story ? Boolean(story.anonymous) : acc ? acc.defaultAnonymous !== false : false;
    $('#storyAllowCommentsInput').checked = story ? story.allowComments !== false : true;
    $('#btnStoryDelete').hidden = !story;
    $('#dlgStory').showModal();
  }

  function openNoteDialog(type, noteId = null) {
    const story = getActiveStory();
    if (!story) return;

    editingNoteContext = { type, id: noteId };
    const collection = Array.isArray(story[type]) ? story[type] : [];
    const existing = noteId ? collection.find((n) => n.id === noteId) : null;

    const cfg = {
      characters: {
        titleNew: 'Thêm nhân vật',
        titleEdit: 'Chỉnh sửa nhân vật',
        nameLabel: 'Tên nhân vật',
        namePh: 'Ví dụ: Trần Quang Minh',
        tagLabel: 'Vai trò',
        tagPh: 'Chính / Phụ / Phản diện...',
        extraLabel: 'Tuổi / Nghề nghiệp / Ngoại hình ngắn',
        extraPh: '26 tuổi · Kiến trúc sư',
        detailLabel: 'Tính cách, mục tiêu & tiểu sử',
      },
      world: {
        titleNew: 'Thêm bối cảnh / ghi chú thế giới',
        titleEdit: 'Chỉnh sửa bối cảnh',
        nameLabel: 'Tên địa điểm / Khái niệm',
        namePh: 'Ví dụ: Quán Trà Cuối Hẻm',
        tagLabel: 'Phân loại',
        tagPh: 'Địa điểm / Quy tắc / Vật phẩm...',
        extraLabel: 'Thời điểm / Đặc điểm nổi bật',
        extraPh: 'Chỉ mở khi trời mưa',
        detailLabel: 'Mô tả chi tiết & không khí',
      },
      outline: {
        titleNew: 'Thêm mục dàn ý',
        titleEdit: 'Chỉnh sửa mục dàn ý',
        nameLabel: 'Tên cảnh / Mốc cốt truyện',
        namePh: 'Ví dụ: Cao trào tại nhà ga cũ',
        tagLabel: 'Trạng thái',
        tagPh: 'Ý tưởng / Đang viết / Hoàn thành',
        extraLabel: '',
        extraPh: '',
        detailLabel: 'Diễn biến chính & ghi chú',
      },
    }[type];

    $('#dlgNoteTitle').textContent = existing ? cfg.titleEdit : cfg.titleNew;
    $('#noteNameLabel').textContent = `${cfg.nameLabel} *`;
    $('#noteNameInput').placeholder = cfg.namePh;
    $('#noteNameInput').value = existing ? existing.name : '';

    $('#noteTagLabel').textContent = cfg.tagLabel;
    $('#noteTagInput').placeholder = cfg.tagPh;
    $('#noteTagInput').value = existing ? existing.tag : '';

    const isOutline = type === 'outline';
    $('#noteExtraField').hidden = isOutline;
    $('#noteChapterLinkField').hidden = !isOutline;

    if (isOutline) {
      const sel = $('#noteChapterSelect');
      const opts = [el('option', { value: '', text: '— Không gắn chương —' })];
      story.chapters.forEach((ch, idx) => {
        opts.push(el('option', { value: ch.id, text: `Chương ${idx + 1}: ${ch.title}` }));
      });
      sel.replaceChildren(...opts);
      sel.value = existing ? existing.chapterId || '' : '';
    } else {
      $('#noteExtraLabel').textContent = cfg.extraLabel;
      $('#noteExtraInput').placeholder = cfg.extraPh;
      $('#noteExtraInput').value = existing ? existing.extra : '';
    }

    $('#noteDetailLabel').textContent = cfg.detailLabel;
    $('#noteDetailInput').value = existing ? existing.detail : '';
    $('#btnNoteDelete').hidden = !existing;
    $('#dlgNote').showModal();
  }

  // ---------- Export & Backup ----------

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function buildMarkdownExport(story, scope, includeNotes) {
    const lines = [];
    if (scope === 'chapter') {
      const ch = getActiveChapter();
      if (!ch) return '';
      lines.push(`# ${ch.title}`, '', ch.content.trim(), '');
      return lines.join('\n');
    }

    const authorText = displayAuthor(story);
    lines.push(`# ${story.title}`, '');
    lines.push(`**Tác giả:** ${authorText}`);
    if (isScienceType(story.contentType)) {
      lines.push(`**Loại tài liệu:** ${CONTENT_TYPE_LABELS[story.contentType]}`);
      if (story.scienceField) lines.push(`**Lĩnh vực khoa học:** ${story.scienceField}`);
    } else if (isReligionType(story.contentType)) {
      lines.push(`**Loại tài liệu:** ${CONTENT_TYPE_LABELS[story.contentType]}`);
      if (story.religion) lines.push(`**Tôn giáo / Truyền thống:** ${story.religion}`);
    } else if (story.genre) {
      lines.push(`**Thể loại:** ${story.genre}`);
    }
    if (story.tags && story.tags.length) lines.push(`**Thẻ:** ${story.tags.map((t) => `#${t}`).join(' ')}`);
    if (story.synopsis) lines.push('', `> ${story.synopsis.replace(/\n/g, '\n> ')}`);
    lines.push('', '---', '');

    story.chapters.forEach((ch, idx) => {
      lines.push(`## Chương ${idx + 1}: ${ch.title}`, '', ch.content.trim(), '', '---', '');
    });

    if ((isScienceType(story.contentType) || isReligionType(story.contentType)) && story.references && story.references.trim()) {
      lines.push('## Tài liệu tham khảo & Nguồn trích dẫn', '');
      story.references
        .split('\n')
        .map((r) => r.trim())
        .filter(Boolean)
        .forEach((r, idx) => lines.push(`${idx + 1}. ${r}`));
      lines.push('');
    }

    if (includeNotes) {
      if (story.characters.length) {
        lines.push('## Hồ sơ nhân vật', '');
        story.characters.forEach((c) => {
          lines.push(`### ${c.name}${c.tag ? ` (${c.tag})` : ''}`);
          if (c.extra) lines.push(`*${c.extra}*`);
          if (c.detail) lines.push('', c.detail);
          lines.push('');
        });
      }
      if (story.world.length) {
        lines.push('## Bối cảnh & Thế giới', '');
        story.world.forEach((w) => {
          lines.push(`### ${w.name}${w.tag ? ` (${w.tag})` : ''}`);
          if (w.extra) lines.push(`*${w.extra}*`);
          if (w.detail) lines.push('', w.detail);
          lines.push('');
        });
      }
      if (story.outline.length) {
        lines.push('## Dàn ý', '');
        story.outline.forEach((o) => {
          lines.push(`- **${o.name}**${o.tag ? ` [${o.tag}]` : ''}${o.detail ? `: ${o.detail}` : ''}`);
        });
        lines.push('');
      }
    }
    return lines.join('\n');
  }

  function buildTxtExport(story, scope) {
    if (scope === 'chapter') {
      const ch = getActiveChapter();
      if (!ch) return '';
      return `${ch.title.toUpperCase()}\n${'='.repeat(Math.min(50, ch.title.length))}\n\n${ch.content.trim()}\n`;
    }
    const parts = [story.title.toUpperCase()];
    parts.push(`Tác giả: ${displayAuthor(story)}`);
    if (isScienceType(story.contentType)) {
      parts.push(`Loại: ${CONTENT_TYPE_LABELS[story.contentType]}${story.scienceField ? ` · ${story.scienceField}` : ''}`);
    } else if (isReligionType(story.contentType)) {
      parts.push(`Loại: ${CONTENT_TYPE_LABELS[story.contentType]}${story.religion ? ` · ${story.religion}` : ''}`);
    } else if (story.genre) {
      parts.push(`Thể loại: ${story.genre}`);
    }
    if (story.synopsis) parts.push('', story.synopsis);
    parts.push('', '='.repeat(48), '');
    story.chapters.forEach((ch, idx) => {
      parts.push(`CHƯƠNG ${idx + 1}: ${ch.title}`, '', ch.content.trim(), '', '-'.repeat(32), '');
    });
    if ((isScienceType(story.contentType) || isReligionType(story.contentType)) && story.references && story.references.trim()) {
      parts.push('TÀI LIỆU THAM KHẢO & NGUỒN TRÍCH DẪN', '');
      story.references
        .split('\n')
        .map((r) => r.trim())
        .filter(Boolean)
        .forEach((r, idx) => parts.push(`${idx + 1}. ${r}`));
      parts.push('');
    }
    return parts.join('\n');
  }

  function buildHtmlExport(story, scope) {
    const temp = document.createElement('div');
    const ch = getActiveChapter();
    temp.appendChild(buildStoryBookFragment(story, scope, ch ? ch.id : null));
    const title = scope === 'chapter' && ch ? `${story.title} — ${ch.title}` : story.title;

    return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="referrer" content="no-referrer">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none';">
  <title>${escapeHtml(title)}</title>
  <style>
    body { margin: 0; padding: 48px 20px 80px; background: #f6f2ea; color: #24201b; font-family: Cambria, "Times New Roman", "Noto Serif", serif; line-height: 1.85; font-size: 18px; }
    main { max-width: 720px; margin: 0 auto; background: #fff; padding: 54px 60px; border-radius: 10px; box-shadow: 0 8px 30px rgba(0,0,0,0.06); }
    .reader-story-cover { text-align: center; padding-bottom: 32px; margin-bottom: 32px; border-bottom: 1px solid #dfd7c9; }
    .cover-genre { font-family: system-ui, sans-serif; font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; color: #2f5d62; font-weight: 700; }
    .cover-author { font-style: italic; color: #665f56; }
    .cover-synopsis { color: #5b544c; font-size: 0.92em; }
    .reader-abstract-box { margin: 18px auto 0; padding: 14px 18px; border-radius: 8px; background: #f8f5ef; border-left: 3px solid #2f5d62; text-align: left; font-family: system-ui, sans-serif; font-size: 14px; line-height: 1.6; }
    .reader-abstract-label { display: block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #2f5d62; margin-bottom: 4px; }
    .reader-references { margin-top: 32px; padding-top: 20px; border-top: 1px solid #dfd7c9; font-family: system-ui, sans-serif; font-size: 14px; }
    .reader-references h3 { font-size: 14px; text-transform: uppercase; letter-spacing: 0.08em; color: #2f5d62; }
    .reader-references ol { color: #554f47; line-height: 1.65; }
    .reader-chapter + .reader-chapter { margin-top: 44px; padding-top: 36px; border-top: 1px solid #dfd7c9; }
    .reader-chapter-kicker { font-family: system-ui, sans-serif; font-size: 11.5px; letter-spacing: 0.14em; text-transform: uppercase; color: #8c8276; margin: 0 0 6px; }
    h1, h2, h3 { color: #1f1b16; line-height: 1.25; }
    p { text-align: justify; margin: 0 0 1em; }
    blockquote { margin: 1.2em 0; padding: 4px 18px; border-left: 3px solid #2f5d62; color: #554f47; font-style: italic; }
    hr.scene-break { border: 0; text-align: center; margin: 2em 0; }
    hr.scene-break::before { content: "✦  ✦  ✦"; color: #8c8276; letter-spacing: 0.25em; }
    @media print {
      body { background: #fff; padding: 0; font-size: 12pt; }
      main { box-shadow: none; padding: 0; max-width: none; }
      .reader-story-cover, .reader-chapter { page-break-after: always; break-after: page; }
      .reader-chapter:last-child { page-break-after: auto; break-after: auto; }
    }
  </style>
</head>
<body>
  <main>${temp.innerHTML}</main>
</body>
</html>`;
  }

  function printCurrentSelection(scope) {
    const story = getActiveStory();
    const ch = getActiveChapter();
    if (!story) return;
    const container = $('#printContainer');
    container.replaceChildren(buildStoryBookFragment(story, scope, ch ? ch.id : null));
    window.print();
  }

  function handleJsonImportFile(file) {
    if (file.size > 10 * 1024 * 1024) {
      showToast('File JSON vượt quá giới hạn 10 MB.', 3500);
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => {
      showToast('Không thể đọc file JSON từ thiết bị.', 3500);
    };
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || typeof parsed !== 'object') {
          showToast('File JSON không hợp lệ.', 3500);
          return;
        }
        const incomingStories = Array.isArray(parsed.stories)
          ? parsed.stories.filter((s) => s && typeof s === 'object').map(normalizeStory)
          : parsed.title && Array.isArray(parsed.chapters)
          ? [normalizeStory(parsed)]
          : null;

        if (!incomingStories || !incomingStories.length) {
          showToast('File JSON không hợp lệ hoặc không chứa truyện nào.', 3500);
          return;
        }

        if (pendingJsonImportMode === 'replace') {
          openConfirm(
            'Thay thế toàn bộ thư viện?',
            `Thao tác này sẽ xóa toàn bộ truyện hiện tại trên trình duyệt và thay bằng ${incomingStories.length} truyện từ file sao lưu.`,
            'Thay thế',
            () => {
              state.stories = incomingStories;
              state.activeStoryId = incomingStories[0].id;
              state.activeChapterId = incomingStories[0].chapters[0] ? incomingStories[0].chapters[0].id : null;
              readerTranslationOverride = null;
              activeReplyCommentId = null;
              persistNow();
              renderAll();
              if ($('#dlgExport').open) $('#dlgExport').close();
              showToast(`Đã khôi phục ${incomingStories.length} truyện.`);
            }
          );
        } else {
          // Merge: assign fresh IDs if colliding
          const existingIds = new Set(state.stories.map((s) => s.id));
          incomingStories.forEach((s) => {
            if (existingIds.has(s.id)) s.id = uid('story');
            existingIds.add(s.id);
            state.stories.push(s);
          });
          state.activeStoryId = incomingStories[0].id;
          state.activeChapterId = incomingStories[0].chapters[0] ? incomingStories[0].chapters[0].id : null;
          readerTranslationOverride = null;
          activeReplyCommentId = null;
          persistNow();
          renderAll();
          if ($('#dlgExport').open) $('#dlgExport').close();
          showToast(`Đã gộp thêm ${incomingStories.length} truyện vào tủ truyện.`);
        }
      } catch {
        showToast('Không đọc được file JSON. Hãy kiểm tra định dạng file.', 3500);
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  // ---------- Multi-language Translation ----------

  function setTranslateStatus(text, isError = false) {
    const elStatus = $('#translateStatus');
    elStatus.textContent = text;
    elStatus.classList.toggle('is-error', isError);
  }

  function setTranslateResultActionsEnabled(enabled) {
    $('#btnCopyTranslation').disabled = !enabled;
    $('#btnApplyTranslationReader').disabled = !enabled;
    $('#btnSaveTranslatedChapter').disabled = !enabled;
  }

  function openTranslateDialog() {
    const ch = getActiveChapter();
    $('#translateSourcePreview').value = ch ? ch.content : '';
    $('#translateOutputPreview').value = '';
    lastTranslatedOutput = '';
    setTranslateResultActionsEnabled(false);

    const hasOnDevice =
      (typeof self !== 'undefined' && 'Translator' in self) ||
      (typeof self !== 'undefined' && self.translation && typeof self.translation.createTranslator === 'function');
    setTranslateStatus(
      hasOnDevice
        ? 'Trình duyệt hỗ trợ dịch nội bộ (on-device) hoặc trực tuyến.'
        : 'Sẽ dùng dịch trực tuyến MyMemory hoặc mở Google Dịch.'
    );
    $('#dlgTranslate').showModal();
  }

  function splitTextForTranslation(text, maxLen = 420) {
    const paragraphs = String(text || '').replace(/\r\n/g, '\n').split('\n');
    const chunks = [];
    for (const para of paragraphs) {
      if (!para.trim()) {
        chunks.push({ raw: para, translate: false });
        continue;
      }
      if (para.length <= maxLen) {
        chunks.push({ raw: para, translate: true });
      } else {
        let rest = para;
        while (rest.length > maxLen) {
          let cut = rest.lastIndexOf('. ', maxLen);
          if (cut < maxLen * 0.4) cut = rest.lastIndexOf(' ', maxLen);
          if (cut <= 0) cut = maxLen;
          chunks.push({ raw: rest.slice(0, cut + 1), translate: true });
          rest = rest.slice(cut + 1);
        }
        if (rest.length) chunks.push({ raw: rest, translate: true });
      }
    }
    return chunks;
  }

  let activeTranslateAbort = null;

  async function withTimeout(promise, ms, label) {
    let timer;
    try {
      return await Promise.race([
        promise,
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error(label || 'Hết thời gian chờ')), ms);
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function translateWithBrowserApi(text, src, tgt) {
    if (src === 'auto') return null;
    if ('Translator' in self && typeof self.Translator.create === 'function') {
      const translator = await withTimeout(
        self.Translator.create({
          sourceLanguage: src.split('-')[0],
          targetLanguage: tgt.split('-')[0],
        }),
        4500,
        'Translator API phản hồi quá lâu'
      );
      return withTimeout(translator.translate(text), 8000, 'Quá thời gian dịch nội bộ');
    }
    if (self.translation && typeof self.translation.createTranslator === 'function') {
      const translator = await withTimeout(
        self.translation.createTranslator({
          sourceLanguage: src.split('-')[0],
          targetLanguage: tgt.split('-')[0],
        }),
        4500,
        'Translator API phản hồi quá lâu'
      );
      return withTimeout(translator.translate(text), 8000, 'Quá thời gian dịch nội bộ');
    }
    return null;
  }

  async function translateChunkMyMemory(chunk, src, tgt, signal) {
    const pairSrc = src === 'auto' ? 'autodetect' : src;
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=${encodeURIComponent(`${pairSrc}|${tgt}`)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const onParentAbort = () => controller.abort();
    if (signal) {
      if (signal.aborted) {
        clearTimeout(timer);
        throw new Error('Đã hủy dịch.');
      }
      signal.addEventListener('abort', onParentAbort, { once: true });
    }
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!data || !data.responseData || typeof data.responseData.translatedText !== 'string') {
        throw new Error('Phản hồi dịch không hợp lệ');
      }
      if (Number(data.responseStatus) === 429 || /MYMEMORY WARNING/i.test(data.responseData.translatedText)) {
        throw new Error('Đã chạm giới hạn lượt dịch miễn phí hôm nay — hãy dùng nút "Mở trong Google Dịch".');
      }
      return data.responseData.translatedText;
    } catch (err) {
      if (err && err.name === 'AbortError') {
        if (signal && signal.aborted) throw new Error('Đã hủy dịch.');
        throw new Error('Kết nối tới dịch vụ dịch bị quá thời gian (9 giây).');
      }
      throw err;
    } finally {
      clearTimeout(timer);
      if (signal) signal.removeEventListener('abort', onParentAbort);
    }
  }

  async function runAutoTranslation() {
    const sourceText = $('#translateSourcePreview').value;
    if (!sourceText.trim()) {
      setTranslateStatus('Chưa có văn bản để dịch.', true);
      return;
    }

    const src = $('#translateSourceSelect').value;
    const tgt = $('#translateTargetSelect').value;
    if (src !== 'auto' && src === tgt) {
      setTranslateStatus('Ngôn ngữ gốc và ngôn ngữ đích đang giống nhau.', true);
      return;
    }

    if (activeTranslateAbort) activeTranslateAbort.abort();
    const abortCtrl = new AbortController();
    activeTranslateAbort = abortCtrl;

    const runBtn = $('#btnRunTranslate');
    runBtn.disabled = true;
    setTranslateResultActionsEnabled(false);
    setTranslateStatus('Đang kết nối trình dịch...');

    try {
      // 1. Try browser built-in on-device Translator API first (bounded timeout)
      try {
        const localRes = await translateWithBrowserApi(sourceText, src, tgt);
        if (abortCtrl.signal.aborted) return;
        if (localRes) {
          lastTranslatedOutput = localRes;
          $('#translateOutputPreview').value = localRes;
          setTranslateResultActionsEnabled(true);
          setTranslateStatus(`Đã dịch xong bằng trình dịch nội bộ (${LANG_LABELS[tgt]}).`);
          return;
        }
      } catch {
        if (abortCtrl.signal.aborted) return;
        // Fall through cleanly to public API
      }

      // 2. Fallback: MyMemory public REST API (chunked line-by-line preserving paragraphs)
      const chunks = splitTextForTranslation(sourceText, 420);
      const out = [];
      let doneCount = 0;
      const totalToTranslate = chunks.filter((c) => c.translate).length;

      for (const item of chunks) {
        if (abortCtrl.signal.aborted) return;
        if (!item.translate) {
          out.push(item.raw);
          continue;
        }
        doneCount += 1;
        setTranslateStatus(`Đang dịch đoạn ${doneCount}/${totalToTranslate} sang ${LANG_LABELS[tgt]}...`);
        const translated = await translateChunkMyMemory(item.raw, src, tgt, abortCtrl.signal);
        out.push(translated);
      }

      if (abortCtrl.signal.aborted) return;
      const finalText = out.join('\n');
      lastTranslatedOutput = finalText;
      $('#translateOutputPreview').value = finalText;
      setTranslateResultActionsEnabled(true);
      setTranslateStatus(`Đã dịch xong sang ${LANG_LABELS[tgt]} (qua MyMemory).`);
    } catch (err) {
      if (!abortCtrl.signal.aborted) {
        setTranslateStatus(`Không thể dịch tự động: ${err.message || 'lỗi mạng'}. Bạn có thể bấm "Mở trong Google Dịch".`, true);
      }
    } finally {
      if (activeTranslateAbort === abortCtrl) activeTranslateAbort = null;
      runBtn.disabled = false;
    }
  }

  // ---------- Account Dialog Helpers ----------

  function switchAccountTab(tab) {
    $$('[data-atab]').forEach((btn) => {
      const active = btn.dataset.atab === tab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    $('#accPanelCurrent').hidden = tab !== 'current';
    $('#accPanelCreate').hidden = tab !== 'create';
    $('#accPanelSwitch').hidden = tab !== 'switch';
    if (tab === 'create') {
      if (!$('#accNewHandle').value.trim()) {
        $('#accNewHandle').value = generateAnonymousHandle();
      }
      $('#accCreateStatus').textContent = '';
    }
    if (tab === 'switch') {
      renderAccountList();
    }
    if (tab === 'current') {
      renderCurrentAccountPanel();
    }
  }

  function renderCurrentAccountPanel() {
    const acc = getActiveAccount();
    if (!acc) {
      $('#accCurrentAvatar').textContent = 'K';
      $('#accCurrentAvatar').style.background = 'var(--text-faint)';
      $('#accCurrentName').textContent = 'Khách (mặc định)';
      $('#accCurrentMeta').textContent = 'Chế độ nhanh trên trình duyệt này';
      $('#formAccountProfile').hidden = true;
      $('#accGuestHint').hidden = false;
      return;
    }
    const label = acc.penName || acc.handle;
    $('#accCurrentAvatar').textContent = avatarInitial(label);
    $('#accCurrentAvatar').style.background = acc.color || 'var(--accent)';
    $('#accCurrentName').textContent = label;
    $('#accCurrentMeta').textContent = `${acc.handle} · ${acc.passwordHash ? 'Có mật khẩu bảo vệ cục bộ' : 'Không đặt mật khẩu'}`;
    $('#accEditPenName').value = acc.penName || '';
    $('#accEditDefaultAnon').checked = acc.defaultAnonymous !== false;
    $('#formAccountProfile').hidden = false;
    $('#accGuestHint').hidden = true;
  }

  function renderAccountList() {
    const listEl = $('#accList');
    $('#formAccountLogin').hidden = true;
    $('#accLoginError').textContent = '';
    pendingLoginAccountId = '';

    const items = [
      el(
        'button',
        {
          type: 'button',
          className: `acc-item-btn${!currentAccountId ? ' is-active' : ''}`,
          onClick: () => switchToAccount(''),
        },
        [
          el('div', { className: 'acc-item-left' }, [
            el('span', { className: 'acc-avatar', text: 'K', style: 'background:var(--text-faint)' }),
            el('div', {}, [
              el('div', { className: 'acc-name', text: 'Khách (mặc định)' }),
              el('div', { className: 'acc-sub', text: 'Thư viện mặc định trên trình duyệt' }),
            ]),
          ]),
          !currentAccountId ? el('span', { className: 'rec-origin-badge', text: 'Đang dùng' }) : null,
        ]
      ),
    ];

    accounts.forEach((acc) => {
      const isActive = acc.id === currentAccountId;
      const display = acc.penName || acc.handle;
      items.push(
        el(
          'button',
          {
            type: 'button',
            className: `acc-item-btn${isActive ? ' is-active' : ''}`,
            onClick: () => {
              if (isActive) {
                $('#dlgAccount').close();
                return;
              }
              if (acc.passwordHash) {
                pendingLoginAccountId = acc.id;
                $('#accLoginTargetLabel').textContent = `Nhập mật khẩu để mở "${display}":`;
                $('#accLoginPassword').value = '';
                $('#accLoginError').textContent = '';
                $('#formAccountLogin').hidden = false;
                $('#accLoginPassword').focus();
              } else {
                switchToAccount(acc.id);
              }
            },
          },
          [
            el('div', { className: 'acc-item-left' }, [
              el('span', { className: 'acc-avatar', text: avatarInitial(display), style: `background:${acc.color || 'var(--accent)'}` }),
              el('div', {}, [
                el('div', { className: 'acc-name', text: display }),
                el('div', { className: 'acc-sub', text: `${acc.handle} · ${acc.passwordHash ? '🔒 Có mật khẩu' : 'Không mật khẩu'}` }),
              ]),
            ]),
            isActive
              ? el('span', { className: 'rec-origin-badge', text: 'Đang dùng' })
              : acc.passwordHash
              ? el('span', { className: 'rec-reason-badge', text: 'Đăng nhập' })
              : el('span', { className: 'rec-reason-badge', text: 'Mở' }),
          ]
        )
      );
    });

    listEl.replaceChildren(...items);
  }

  function switchToAccount(accountId) {
    if (saveTimer) persistNow(true);
    stopAudiobook(false);
    readerTranslationOverride = null;
    activeReplyCommentId = null;

    currentAccountId = accountId || '';
    try {
      if (currentAccountId) localStorage.setItem(ACTIVE_ACCOUNT_KEY, currentAccountId);
      else localStorage.removeItem(ACTIVE_ACCOUNT_KEY);
    } catch {
      // Ignore
    }

    state = loadLibrary(activeStorageKey(), !currentAccountId);
    renderAll();
    if ($('#dlgAccount').open) $('#dlgAccount').close();
    const acc = getActiveAccount();
    showToast(acc ? `Đã chuyển sang tài khoản "${acc.penName || acc.handle}".` : 'Đã chuyển về chế độ Khách.');
  }

  function openAccountDialog(initialTab = 'current') {
    switchAccountTab(initialTab);
    $('#dlgAccount').showModal();
  }

  // ---------- Book Cover Decorator Studio (3D + Flat) ----------

  let draftCover = null;
  let cover3dState = {
    mode: '3d', // '3d' | 'flat'
    rx: -6,
    ry: -28,
    spinning: false,
  };

  function applyBook3dTransform() {
    const model = $('#book3dModel');
    if (!model) return;
    model.style.setProperty('--rx', `${cover3dState.rx.toFixed(1)}deg`);
    model.style.setProperty('--ry', `${cover3dState.ry.toFixed(1)}deg`);
    model.classList.toggle('is-spinning', cover3dState.spinning);
    $('#btnToggleAutoSpin').setAttribute('aria-pressed', String(cover3dState.spinning));
  }

  function setCoverPreviewMode(mode) {
    cover3dState.mode = mode === 'flat' ? 'flat' : '3d';
    const is3d = cover3dState.mode === '3d';
    $('#btnPreview3D').setAttribute('aria-pressed', String(is3d));
    $('#btnPreviewFlat').setAttribute('aria-pressed', String(!is3d));
    $('#book3dStage').hidden = !is3d;
    $('#book3dAngles').hidden = !is3d;
    $('#coverJacketPreview').hidden = is3d;
    $('#coverPreviewHint').textContent = is3d
      ? 'Kéo ngang/dọc để xoay sách 3D và xem bìa trước, gáy sách, bìa sau.'
      : 'Xem trước trải phẳng: Bìa sau · Gáy sách · Bìa trước.';
    if (is3d) applyBook3dTransform();
    else {
      cover3dState.spinning = false;
      $('#book3dModel').classList.remove('is-spinning');
    }
  }

  function buildBackCoverNode(story, primary, ink, blurb, footer) {
    return el(
      'div',
      { className: 'jacket-back', style: `--cover-base:${primary};--cover-ink:${ink}` },
      [
        el('div', { className: 'jacket-back-top' }, [
          el('span', { className: 'jacket-back-genre', text: story.genre || 'Truyện' }),
          el('span', { className: 'jacket-back-emblem', text: draftCover.emblem || '', 'aria-hidden': 'true' }),
        ]),
        el('p', { className: 'jacket-back-blurb', text: blurb }),
        el('div', { className: 'jacket-back-footer', text: footer }),
      ]
    );
  }

  function buildSpineNode(primary, ink, spineStyle, spineTitle) {
    return el(
      'div',
      {
        className: 'jacket-spine',
        style: `--cover-base:${primary};--cover-ink:${ink}`,
        dataset: { spine: spineStyle },
      },
      [
        el('span', { className: 'jacket-spine-text', text: spineTitle }),
        el('span', { className: 'jacket-spine-emblem', text: draftCover.emblem || '', 'aria-hidden': 'true' }),
      ]
    );
  }

  function renderCoverStudioPreview() {
    const story = getActiveStory();
    if (!story || !draftCover) return;

    const primary = /^#[0-9a-fA-F]{6}$/.test(draftCover.primaryColor) ? draftCover.primaryColor : '#2f5d62';
    const ink = /^#[0-9a-fA-F]{6}$/.test(draftCover.accentColor) ? draftCover.accentColor : '#f8eed4';
    const blurb =
      draftCover.backBlurb.trim() ||
      story.synopsis ||
      '“Mỗi trang sách là một bến đỗ bình yên cho những câu chuyện chưa kịp kể.”';
    const footer = draftCover.backFooter.trim() || `Bến Truyện · ${displayAuthor(story)}`;
    const spineTitle = draftCover.spineText.trim() || story.title;
    const spineStyle = draftCover.spineStyle || 'solid';

    $('#coverPrimaryHex').textContent = primary.toUpperCase();
    $('#coverAccentHex').textContent = ink.toUpperCase();

    // Update flat jacket spread
    const backEl = $('#previewBackCover');
    backEl.style.setProperty('--cover-base', primary);
    backEl.style.setProperty('--cover-ink', ink);
    $('#prevBackGenre').textContent = story.genre || 'Truyện';
    $('#prevBackEmblem').textContent = draftCover.emblem || '';
    $('#prevBackBlurb').textContent = blurb;
    $('#prevBackFooter').textContent = footer;

    const spineEl = $('#previewSpine');
    spineEl.style.setProperty('--cover-base', primary);
    spineEl.style.setProperty('--cover-ink', ink);
    spineEl.dataset.spine = spineStyle;
    $('#prevSpineText').textContent = spineTitle;
    $('#prevSpineEmblem').textContent = draftCover.emblem || '';

    const frontStory = {
      ...story,
      color: primary,
      cover: { ...draftCover, primaryColor: primary, accentColor: ink },
    };
    $('#previewFrontWrap').replaceChildren(createBookCover(frontStory, 'book-cover-hero'));

    // Update interactive 3D hardcover faces
    $('#book3dFront').replaceChildren(createBookCover(frontStory, 'book-cover-hero'));
    $('#book3dSpine').replaceChildren(buildSpineNode(primary, ink, spineStyle, spineTitle));
    $('#book3dBack').replaceChildren(buildBackCoverNode(story, primary, ink, blurb, footer));

    $$('#coverEmblemPicker .emblem-btn').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.emblem === draftCover.emblem));
    });
    $('#coverEmblemSizeLabel').textContent = `${Number(draftCover.emblemSize || 1).toFixed(1)}×`;
    $$('#coverEmblemPosGrid .pos-btn').forEach((btn) => {
      btn.setAttribute('aria-checked', String(btn.dataset.pos === (draftCover.emblemPos || 'center')));
    });
  }

  function openCoverDialog() {
    const story = getActiveStory();
    if (!story) {
      showToast('Hãy chọn hoặc tạo một tác phẩm trước khi trang trí bìa.');
      return;
    }

    const base = normalizeCover(story.cover, story.color);
    if (!story.cover || story.cover.emblem === undefined) {
      base.emblem = GENRE_EMBLEMS[story.genre] || '✒';
    }
    draftCover = { ...base };
    cover3dState.rx = -6;
    cover3dState.ry = -28;
    cover3dState.spinning = false;
    setCoverPreviewMode('3d');

    $('#coverPrimaryColor').value = draftCover.primaryColor;
    $('#coverAccentColor').value = draftCover.accentColor;
    $('#coverTemplateSelect').value = draftCover.template;
    $('#coverSpineSelect').value = draftCover.spineStyle;
    $('#coverEmblemSizeRange').value = String(draftCover.emblemSize || 1);
    $('#coverSpineTextInput').value = draftCover.spineText;
    $('#coverBackBlurbInput').value = draftCover.backBlurb;
    $('#coverBackFooterInput').value = draftCover.backFooter;

    // Populate quick swatches
    $('#coverPrimarySwatches').replaceChildren(
      ...COVER_SWATCHES.map((hex) =>
        el('button', {
          type: 'button',
          className: 'color-swatch-btn',
          style: `background:${hex}`,
          title: `Chọn màu ${hex}`,
          'aria-label': `Chọn màu nền ${hex}`,
          onClick: () => {
            draftCover.primaryColor = hex;
            $('#coverPrimaryColor').value = hex;
            renderCoverStudioPreview();
          },
        })
      )
    );

    // Detect which category holds the story's current emblem
    const foundCat = COVER_EMBLEM_CATEGORIES.find((c) => c.items.includes(draftCover.emblem));
    activeEmblemCat = foundCat ? foundCat.id : 'classic';

    const renderEmblemCategoryPicker = () => {
      $('#coverEmblemCats').replaceChildren(
        ...COVER_EMBLEM_CATEGORIES.map((cat) =>
          el('button', {
            type: 'button',
            className: `emblem-cat-btn${cat.id === activeEmblemCat ? ' is-active' : ''}`,
            role: 'tab',
            'aria-selected': String(cat.id === activeEmblemCat),
            text: cat.label,
            onClick: () => {
              activeEmblemCat = cat.id;
              renderEmblemCategoryPicker();
            },
          })
        )
      );

      const currentCat = COVER_EMBLEM_CATEGORIES.find((c) => c.id === activeEmblemCat) || COVER_EMBLEM_CATEGORIES[0];
      const items = [...currentCat.items, ''];
      $('#coverEmblemPicker').replaceChildren(
        ...items.map((sym) =>
          el('button', {
            type: 'button',
            className: 'emblem-btn',
            dataset: { emblem: sym },
            text: sym || '∅',
            title: sym ? `Biểu tượng ${sym}` : 'Không dùng logo',
            'aria-label': sym ? `Biểu tượng ${sym}` : 'Không dùng logo',
            'aria-pressed': String(draftCover.emblem === sym),
            onClick: () => {
              draftCover.emblem = sym;
              renderCoverStudioPreview();
            },
          })
        )
      );
    };

    renderEmblemCategoryPicker();

    renderCoverStudioPreview();
    $('#dlgCover').showModal();
  }

  // ---------- Event Wiring ----------

  function bindEvents() {
    // Top bar
    $('#btnBrandHome').addEventListener('click', () => {
      if ($('#appShell').classList.contains('focus-mode')) setFocusMode(false);
      setMode('discover');
      const scroller = $('#discoverView .discover-scroll');
      if (scroller) scroller.scrollTo({ top: 0, behavior: 'smooth' });
    });

    $('#btnPortalWrite').addEventListener('click', () => openStoryDialog(null));
    $('#btnPortalScience').addEventListener('click', () => setMode('science'));
    $('#btnPortalReligion').addEventListener('click', () => setMode('religion'));
    $('#btnPortalLibrary').addEventListener('click', openLibraryDialog);

    $('#btnToggleSidebar').addEventListener('click', () => {
      state.ui.sidebarCollapsed = !state.ui.sidebarCollapsed;
      applySidebarCollapsed();
      scheduleSave();
    });

    $('#sidebarBackdrop').addEventListener('click', () => {
      state.ui.sidebarCollapsed = true;
      applySidebarCollapsed();
    });

    $('#btnStoryMenu').addEventListener('click', openLibraryDialog);
    $('#btnEditStoryMeta').addEventListener('click', () => {
      const s = getActiveStory();
      if (s) openStoryDialog(s.id);
    });
    $('#btnOpenCoverSidebar').addEventListener('click', openCoverDialog);
    $('#btnOpenCoverEditor').addEventListener('click', openCoverDialog);

    // 3D / Flat Book Cover Preview controls + drag-to-rotate
    $('#btnPreview3D').addEventListener('click', () => setCoverPreviewMode('3d'));
    $('#btnPreviewFlat').addEventListener('click', () => setCoverPreviewMode('flat'));
    $$('#book3dAngles [data-angle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        cover3dState.spinning = false;
        const angle = btn.dataset.angle;
        if (angle === 'front') {
          cover3dState.rx = -4;
          cover3dState.ry = -12;
        } else if (angle === 'spine') {
          cover3dState.rx = -2;
          cover3dState.ry = 86;
        } else if (angle === 'back') {
          cover3dState.rx = -4;
          cover3dState.ry = 188;
        }
        applyBook3dTransform();
      });
    });
    $('#btnToggleAutoSpin').addEventListener('click', () => {
      cover3dState.spinning = !cover3dState.spinning;
      applyBook3dTransform();
    });

    const stage3d = $('#book3dStage');
    const model3d = $('#book3dModel');
    let dragActive = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragBaseRx = 0;
    let dragBaseRy = 0;

    stage3d.addEventListener('pointerdown', (e) => {
      dragActive = true;
      cover3dState.spinning = false;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragBaseRx = cover3dState.rx;
      dragBaseRy = cover3dState.ry;
      model3d.classList.remove('is-spinning');
      model3d.classList.add('is-dragging');
      $('#btnToggleAutoSpin').setAttribute('aria-pressed', 'false');
      if (stage3d.setPointerCapture) stage3d.setPointerCapture(e.pointerId);
    });
    stage3d.addEventListener('pointermove', (e) => {
      if (!dragActive) return;
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      cover3dState.ry = dragBaseRy + dx * 0.65;
      cover3dState.rx = Math.max(-38, Math.min(38, dragBaseRx - dy * 0.45));
      model3d.style.setProperty('--rx', `${cover3dState.rx.toFixed(1)}deg`);
      model3d.style.setProperty('--ry', `${cover3dState.ry.toFixed(1)}deg`);
    });
    const endDrag = () => {
      if (!dragActive) return;
      dragActive = false;
      model3d.classList.remove('is-dragging');
    };
    stage3d.addEventListener('pointerup', endDrag);
    stage3d.addEventListener('pointercancel', endDrag);
    $('#dlgCover').addEventListener('close', () => {
      cover3dState.spinning = false;
      model3d.classList.remove('is-spinning', 'is-dragging');
    });

    // Book Cover Studio controls
    $('#coverPrimaryColor').addEventListener('input', (e) => {
      if (!draftCover) return;
      draftCover.primaryColor = e.target.value;
      renderCoverStudioPreview();
    });
    $('#coverAccentColor').addEventListener('input', (e) => {
      if (!draftCover) return;
      draftCover.accentColor = e.target.value;
      renderCoverStudioPreview();
    });
    $('#coverTemplateSelect').addEventListener('change', (e) => {
      if (!draftCover) return;
      draftCover.template = e.target.value;
      renderCoverStudioPreview();
    });
    $('#coverSpineSelect').addEventListener('change', (e) => {
      if (!draftCover) return;
      draftCover.spineStyle = e.target.value;
      renderCoverStudioPreview();
    });
    $('#coverEmblemSizeRange').addEventListener('input', (e) => {
      if (!draftCover) return;
      draftCover.emblemSize = Number(e.target.value) || 1;
      renderCoverStudioPreview();
    });
    $$('#coverEmblemPosGrid .pos-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!draftCover) return;
        draftCover.emblemPos = btn.dataset.pos;
        renderCoverStudioPreview();
      });
    });
    $('#coverSpineTextInput').addEventListener('input', (e) => {
      if (!draftCover) return;
      draftCover.spineText = e.target.value;
      renderCoverStudioPreview();
    });
    $('#coverBackBlurbInput').addEventListener('input', (e) => {
      if (!draftCover) return;
      draftCover.backBlurb = e.target.value;
      renderCoverStudioPreview();
    });
    $('#coverBackFooterInput').addEventListener('input', (e) => {
      if (!draftCover) return;
      draftCover.backFooter = e.target.value;
      renderCoverStudioPreview();
    });
    $('#btnCoverReset').addEventListener('click', () => {
      const story = getActiveStory();
      if (!story) return;
      draftCover = normalizeCover({}, story.color);
      draftCover.emblem = GENRE_EMBLEMS[story.genre] || '✒';
      $('#coverPrimaryColor').value = draftCover.primaryColor;
      $('#coverAccentColor').value = draftCover.accentColor;
      $('#coverTemplateSelect').value = draftCover.template;
      $('#coverSpineSelect').value = draftCover.spineStyle;
      $('#coverEmblemSizeRange').value = '1';
      $('#coverSpineTextInput').value = '';
      $('#coverBackBlurbInput').value = '';
      $('#coverBackFooterInput').value = '';
      renderCoverStudioPreview();
    });
    $('#btnCoverSave').addEventListener('click', () => {
      const story = getActiveStory();
      if (!story || !draftCover) return;
      story.cover = normalizeCover(draftCover, draftCover.primaryColor);
      story.color = story.cover.primaryColor;
      story.updatedAt = new Date().toISOString();
      persistNow(true);
      renderAll();
      $('#dlgCover').close();
      showToast('Đã lưu thiết kế bìa sách!');
    });

    $$('.mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => setMode(btn.dataset.mode));
    });

    $('#themeSelect').addEventListener('change', (e) => {
      applyTheme(e.target.value);
      showToast(`Đã đổi giao diện: ${THEME_LABELS[e.target.value] || e.target.value}`);
    });

    $('#btnFocusMode').addEventListener('click', () => setFocusMode(true));
    $('#btnExitFocus').addEventListener('click', () => setFocusMode(false));
    $('#btnFocusTheme').addEventListener('click', () => {
      const idx = THEMES.indexOf(state.ui.theme);
      const next = THEMES[(idx + 1) % THEMES.length];
      applyTheme(next);
      showToast(`Màu hiển thị: ${THEME_LABELS[next]}`);
    });

    $('#btnAccountModal').addEventListener('click', () => openAccountDialog(currentAccountId ? 'current' : 'create'));
    $$('[data-atab]').forEach((btn) => {
      btn.addEventListener('click', () => switchAccountTab(btn.dataset.atab));
    });
    $('#btnRandomHandle').addEventListener('click', () => {
      $('#accNewHandle').value = generateAnonymousHandle();
    });
    $('#formAccountCreate').addEventListener('submit', async (e) => {
      e.preventDefault();
      const handle = $('#accNewHandle').value.trim() || generateAnonymousHandle();
      const penName = $('#accNewPenName').value.trim();
      const password = $('#accNewPassword').value;
      const color = $('#accNewColor').value || '#2f5d62';
      const statusEl = $('#accCreateStatus');

      if (password && password.length < 4) {
        statusEl.textContent = 'Mật khẩu cần tối thiểu 4 ký tự.';
        statusEl.classList.add('is-error');
        return;
      }

      let passwordSalt = '';
      let passwordHash = '';
      if (password) {
        try {
          passwordSalt = createRandomSaltHex();
          passwordHash = await hashPasswordSalted(password, passwordSalt);
        } catch (err) {
          statusEl.textContent = err.message;
          statusEl.classList.add('is-error');
          return;
        }
      }

      const newAcc = {
        id: uid('acc'),
        handle,
        penName,
        color,
        defaultAnonymous: true,
        passwordSalt,
        passwordHash,
        createdAt: new Date().toISOString(),
      };
      accounts.push(newAcc);
      try {
        saveAccountsRegistry(accounts);
      } catch {
        statusEl.textContent = 'Không thể lưu tài khoản (bộ nhớ trình duyệt đầy?).';
        statusEl.classList.add('is-error');
        return;
      }

      $('#accNewPassword').value = '';
      $('#accNewPenName').value = '';
      $('#accNewHandle').value = '';
      statusEl.classList.remove('is-error');
      switchToAccount(newAcc.id);
      openStoryDialog(null);
    });

    $('#formAccountProfile').addEventListener('submit', (e) => {
      e.preventDefault();
      const acc = getActiveAccount();
      if (!acc) return;
      acc.penName = $('#accEditPenName').value.trim();
      acc.defaultAnonymous = $('#accEditDefaultAnon').checked;
      saveAccountsRegistry(accounts);
      updateAccountTopbar();
      renderCurrentAccountPanel();
      showToast('Đã cập nhật thông tin tài khoản.');
    });

    $('#btnAccountLogout').addEventListener('click', () => switchToAccount(''));

    $('#btnAccountDelete').addEventListener('click', () => {
      const acc = getActiveAccount();
      if (!acc) return;
      const label = acc.penName || acc.handle;
      $('#dlgAccount').close();
      openConfirm(
        'Xóa tài khoản cục bộ?',
        `Xóa vĩnh viễn tài khoản "${label}" cùng toàn bộ tác phẩm lưu trong tài khoản này?`,
        'Xóa tài khoản',
        () => {
          try {
            localStorage.removeItem(`butmuc_account_data_${acc.id}`);
          } catch {
            // Ignore
          }
          accounts = accounts.filter((a) => a.id !== acc.id);
          saveAccountsRegistry(accounts);
          switchToAccount('');
          showToast('Đã xóa tài khoản cục bộ.');
        }
      );
    });

    $('#formAccountLogin').addEventListener('submit', async (e) => {
      e.preventDefault();
      const acc = accounts.find((a) => a.id === pendingLoginAccountId);
      if (!acc) return;
      const pw = $('#accLoginPassword').value;
      const errEl = $('#accLoginError');
      try {
        const hash = await hashPasswordSalted(pw, acc.passwordSalt || '');
        if (hash !== acc.passwordHash) {
          errEl.textContent = 'Mật khẩu không đúng.';
          return;
        }
        errEl.textContent = '';
        $('#accLoginPassword').value = '';
        switchToAccount(acc.id);
      } catch (err) {
        errEl.textContent = err.message;
      }
    });

    $('#btnExportModal').addEventListener('click', () => {
      if (!getActiveStory()) {
        pendingJsonImportMode = 'merge';
        $('#jsonFileInput').click();
        return;
      }
      $('#dlgExport').showModal();
    });

    $('#btnShortcuts').addEventListener('click', () => $('#dlgShortcuts').showModal());

    // Empty state
    $('#btnEmptyNewStory').addEventListener('click', () => openStoryDialog(null));
    $('#btnEmptyImport').addEventListener('click', () => {
      pendingJsonImportMode = 'merge';
      $('#jsonFileInput').click();
    });

    // Sidebar tabs & search
    $$('.sidebar-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.stab;
        state.ui.sidebarTab = tab;
        renderSidebar();
        if (state.ui.mode === 'notes' && tab !== 'chapters') {
          renderNotesView();
        }
        scheduleSave();
      });
    });

    $('#sidebarSearch').addEventListener('input', () => renderSidebar());
    $('#sidebarSearch').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && isImeConfirm(e)) {
        e.preventDefault();
      }
    });

    $('#btnSidebarAdd').addEventListener('click', () => {
      const tab = state.ui.sidebarTab || 'chapters';
      if (tab === 'chapters') addChapter(true);
      else openNoteDialog(tab, null);
    });

    // Editor toolbar
    $$('.tool-btn[data-fmt]').forEach((btn) => {
      btn.addEventListener('click', () => applyFormat(btn.dataset.fmt));
    });

    $('#chapterStatusSelect').addEventListener('change', (e) => {
      const ch = getActiveChapter();
      if (!ch) return;
      ch.status = e.target.value;
      renderSidebar();
      scheduleSave();
    });

    $('#btnToggleFind').addEventListener('click', () => toggleFindBar());
    $('#btnCloseFind').addEventListener('click', () => toggleFindBar(false));
    $('#findInput').addEventListener('input', () => {
      findLastIndex = -1;
      updateFindMatches();
    });
    $('#findInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (isImeConfirm(e)) return;
        findNext();
      }
    });
    $('#replaceInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (isImeConfirm(e)) return;
        replaceOne();
      }
    });
    $('#btnFindNext').addEventListener('click', findNext);
    $('#btnReplaceOne').addEventListener('click', replaceOne);
    $('#btnReplaceAll').addEventListener('click', replaceAll);

    $('#btnTogglePublish').addEventListener('click', () => {
      const story = getActiveStory();
      if (!story) return;
      story.published = !story.published;
      story.updatedAt = new Date().toISOString();
      updatePublishButton();
      persistNow(true);
      showToast(
        story.published
          ? 'Đã đăng câu chuyện lên mục Khám phá (lưu cục bộ trên trình duyệt này).'
          : 'Đã chuyển câu chuyện về chế độ riêng tư.'
      );
    });
    $('#btnDuplicateChapter').addEventListener('click', duplicateActiveChapter);
    $('#btnDeleteChapter').addEventListener('click', confirmDeleteActiveChapter);

    // Editor fields
    $('#chapterTitleInput').addEventListener('input', (e) => {
      const ch = getActiveChapter();
      if (!ch) return;
      ch.title = e.target.value;
      ch.updatedAt = new Date().toISOString();
      renderSidebar();
      scheduleSave();
    });

    $('#chapterTitleInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        if (isImeConfirm(e)) return;
        e.preventDefault();
        $('#chapterContentInput').focus();
      }
    });

    $('#chapterContentInput').addEventListener('input', handleContentChange);

    // Reader controls
    $('#btnReaderScopeChapter').addEventListener('click', () => {
      state.ui.readerScope = 'chapter';
      renderReader();
      scheduleSave();
    });
    $('#btnReaderScopeStory').addEventListener('click', () => {
      state.ui.readerScope = 'story';
      renderReader();
      scheduleSave();
    });
    $('#readerFontSelect').addEventListener('change', (e) => {
      state.ui.readerFont = e.target.value;
      renderReader();
      scheduleSave();
    });
    $('#readerWidthSelect').addEventListener('change', (e) => {
      state.ui.readerWidth = e.target.value;
      renderReader();
      scheduleSave();
    });
    $('#btnFontDec').addEventListener('click', () => {
      state.ui.readerFontSize = Math.max(14, (state.ui.readerFontSize || 19) - 1);
      renderReader();
      scheduleSave();
    });
    $('#btnFontInc').addEventListener('click', () => {
      state.ui.readerFontSize = Math.min(28, (state.ui.readerFontSize || 19) + 1);
      renderReader();
      scheduleSave();
    });
    $('#btnReaderPrint').addEventListener('click', () => printCurrentSelection(state.ui.readerScope));
    $('#btnToggleAudiobook').addEventListener('click', toggleAudiobookPlayer);
    $('#btnCloseAudiobook').addEventListener('click', () => stopAudiobook(true));
    $('#btnAudioPlayPause').addEventListener('click', () => {
      if (!hasSpeechSupport()) return;
      if (audioState.playing && !audioState.paused) {
        window.speechSynthesis.pause();
        audioState.paused = true;
        updateAudioUi();
      } else if (audioState.paused) {
        window.speechSynthesis.resume();
        audioState.paused = false;
        updateAudioUi();
      } else {
        if (!audioState.segments.length) audioState.segments = buildCurrentSpeechSegments();
        if (!audioState.segments.length) return;
        speakCurrentSegment();
      }
    });
    $('#btnAudioStop').addEventListener('click', () => {
      stopAudiobook(false);
      audioState.index = 0;
      updateAudioUi();
    });
    $('#btnAudioPrev').addEventListener('click', () => {
      if (!audioState.segments.length) return;
      audioState.index = Math.max(0, audioState.index - 1);
      if (audioState.playing) speakCurrentSegment();
      else updateAudioUi();
    });
    $('#btnAudioNext').addEventListener('click', () => {
      if (!audioState.segments.length) return;
      audioState.index = Math.min(audioState.segments.length - 1, audioState.index + 1);
      if (audioState.playing) speakCurrentSegment();
      else updateAudioUi();
    });
    $('#audioVoiceSelect').addEventListener('change', (e) => {
      audioState.voiceURI = e.target.value;
      if (audioState.playing && !audioState.paused) speakCurrentSegment();
    });
    $('#audioRateSelect').addEventListener('change', (e) => {
      audioState.rate = Math.max(0.5, Math.min(2.5, Number(e.target.value) || 1));
      if (audioState.playing && !audioState.paused) speakCurrentSegment();
    });
    if (hasSpeechSupport() && typeof window.speechSynthesis.addEventListener === 'function') {
      window.speechSynthesis.addEventListener('voiceschanged', () => {
        if (audioState.open) populateSpeechVoices();
      });
    }
    $('#btnOpenTranslateReader').addEventListener('click', openTranslateDialog);
    $('#btnOpenTranslateEditor').addEventListener('click', openTranslateDialog);
    $('#btnExitTranslationView').addEventListener('click', () => {
      readerTranslationOverride = null;
      renderReader();
    });

    // Editor typography controls
    $('#editorFontSelect').addEventListener('change', (e) => {
      state.ui.editorFont = e.target.value;
      applyEditorTypography();
      scheduleSave();
    });
    $('#btnEditorFontDec').addEventListener('click', () => {
      state.ui.editorFontSize = Math.max(14, (Number(state.ui.editorFontSize) || 18) - 1);
      applyEditorTypography();
      scheduleSave();
    });
    $('#btnEditorFontInc').addEventListener('click', () => {
      state.ui.editorFontSize = Math.min(28, (Number(state.ui.editorFontSize) || 18) + 1);
      applyEditorTypography();
      scheduleSave();
    });

    // Reader leading & alignment controls
    $('#readerLeadingSelect').addEventListener('change', (e) => {
      state.ui.readerLeading = e.target.value;
      renderReader();
      scheduleSave();
    });
    $('#btnReaderAlign').addEventListener('click', () => {
      state.ui.readerAlign = state.ui.readerAlign === 'left' ? 'justify' : 'left';
      renderReader();
      scheduleSave();
    });

    // Translation modal actions
    $('#dlgTranslate').addEventListener('close', () => {
      if (activeTranslateAbort) {
        activeTranslateAbort.abort();
        activeTranslateAbort = null;
      }
      $('#btnRunTranslate').disabled = false;
    });
    $('#btnRunTranslate').addEventListener('click', runAutoTranslation);
    $('#btnOpenGoogleTranslate').addEventListener('click', () => {
      const src = $('#translateSourceSelect').value || 'auto';
      const tgt = $('#translateTargetSelect').value || 'en';
      const raw = $('#translateSourcePreview').value.slice(0, 4500);
      const url = `https://translate.google.com/?sl=${encodeURIComponent(src)}&tl=${encodeURIComponent(tgt)}&text=${encodeURIComponent(raw)}&op=translate`;
      window.open(url, '_blank', 'noopener,noreferrer');
    });
    $('#btnCopySourceText').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText($('#translateSourcePreview').value);
        showToast('Đã sao chép bản gốc.');
      } catch {
        showToast('Không thể truy cập clipboard tự động.');
      }
    });
    $('#btnCopyTranslation').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(lastTranslatedOutput);
        showToast('Đã sao chép bản dịch.');
      } catch {
        showToast('Không thể truy cập clipboard tự động.');
      }
    });
    $('#btnApplyTranslationReader').addEventListener('click', () => {
      if (!lastTranslatedOutput) return;
      readerTranslationOverride = {
        targetLang: $('#translateTargetSelect').value,
        text: lastTranslatedOutput,
      };
      state.ui.readerScope = 'chapter';
      $('#dlgTranslate').close();
      setMode('read');
    });
    $('#btnSaveTranslatedChapter').addEventListener('click', () => {
      const story = getActiveStory();
      const ch = getActiveChapter();
      if (!story || !lastTranslatedOutput) return;
      const tgt = $('#translateTargetSelect').value;
      const now = new Date().toISOString();
      const newCh = {
        id: uid('ch'),
        title: `${ch ? ch.title : 'Bản dịch'} (${tgt.toUpperCase()})`,
        status: 'draft',
        content: lastTranslatedOutput,
        updatedAt: now,
      };
      story.chapters.push(newCh);
      story.updatedAt = now;
      state.activeChapterId = newCh.id;
      readerTranslationOverride = null;
      $('#dlgTranslate').close();
      renderStoryStats();
      renderSidebar();
      setMode('write');
      persistNow(true);
      showToast(`Đã lưu bản dịch thành chương "${newCh.title}".`);
    });
    $('#btnReaderLike').addEventListener('click', () => {
      const story = getActiveStory();
      if (!story) return;
      toggleItemLike({ source: 'mine', id: story.id, title: story.title });
    });
    $('#btnScrollComments').addEventListener('click', () => {
      $('#readerComments').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $('#readerScroll').addEventListener('scroll', updateReaderProgress);

    // Reader comments controls
    $('#commentsFilterSelect').addEventListener('change', renderComments);
    $('#commentsSortSelect').addEventListener('change', renderComments);

    $$('#commentMoodPicker .mood-btn').forEach((btn) => {
      btn.addEventListener('click', () => setCommentMood(btn.dataset.mood));
    });

    $('#commentAuthorInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && isImeConfirm(e)) e.preventDefault();
    });

    $('#formComment').addEventListener('submit', (e) => {
      e.preventDefault();
      const story = getActiveStory();
      const ch = getActiveChapter();
      if (!story || story.allowComments === false) return;

      const body = $('#commentBodyInput').value.trim();
      if (!body) {
        $('#commentBodyInput').focus();
        return;
      }

      const author = $('#commentAuthorInput').value.trim() || 'Người đọc ẩn danh';
      const attachChapter = $('#commentAttachChapter').checked && ch;
      if (!Array.isArray(story.comments)) story.comments = [];

      story.comments.push({
        id: uid('cmt'),
        chapterId: attachChapter ? ch.id : '',
        author,
        mood: selectedCommentMood,
        body,
        likes: 0,
        likedByMe: false,
        createdAt: new Date().toISOString(),
        replies: [],
      });

      $('#commentBodyInput').value = '';
      setCommentMood('empathy');
      persistNow(true);
      renderComments();
      showToast('Cảm ơn bạn đã gửi lời khích lệ!');
    });

    // Library search
    $('#librarySearchInput').addEventListener('input', renderLibraryContent);
    $('#librarySearchInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && isImeConfirm(e)) e.preventDefault();
    });

    // Discover / Recommendations controls
    $('#btnOpenDiscoverFromReader').addEventListener('click', () => setMode('discover'));
    const newStoryBtn = $('#btnDiscoverNewStory');
    if (newStoryBtn) newStoryBtn.addEventListener('click', () => openStoryDialog(null));
    $('#btnClearTaste').addEventListener('click', () => {
      state.ui.preferredGenres = [];
      scheduleSave();
      renderDiscover();
      showToast('Đã đặt lại sở thích thể loại.');
    });
    $('#discoverSourceSelect').addEventListener('change', renderDiscover);
    $('#discoverSortSelect').addEventListener('change', renderDiscover);

    // Science Hub controls
    $('#btnScienceNewArticle').addEventListener('click', () => openStoryDialog(null, 'science_article'));
    $('#btnScienceNewAnalysis').addEventListener('click', () => openStoryDialog(null, 'science_analysis'));
    $('#btnScienceNewBook').addEventListener('click', () => openStoryDialog(null, 'science_book'));
    $('#scienceTypeSelect').addEventListener('change', renderScienceHub);
    $('#scienceSourceSelect').addEventListener('change', renderScienceHub);
    $('#scienceSearchInput').addEventListener('input', renderScienceHub);
    $('#scienceSearchInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && isImeConfirm(e)) e.preventDefault();
    });
    $('#storyContentTypeInput').addEventListener('change', () => {
      syncStoryScienceFields();
      const t = $('#storyContentTypeInput').value;
      const gSel = $('#storyGenreInput');
      if (isScienceType(t) || isReligionType(t)) {
        gSel.value = CONTENT_TYPE_LABELS[t];
      } else if (Object.values(CONTENT_TYPE_LABELS).includes(gSel.value)) {
        gSel.value = 'Truyện ngắn';
      }
    });

    // Religion Hub controls
    $('#btnReligionNewBook').addEventListener('click', () => openStoryDialog(null, 'religion_book'));
    $('#religionSourceSelect').addEventListener('change', renderReligionHub);
    $('#religionSearchInput').addEventListener('input', renderReligionHub);
    $('#religionSearchInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && isImeConfirm(e)) e.preventDefault();
    });

    $('#btnReaderPrev').addEventListener('click', () => {
      const story = getActiveStory();
      const ch = getActiveChapter();
      if (!story || !ch) return;
      const idx = story.chapters.findIndex((c) => c.id === ch.id);
      if (idx > 0) selectChapter(story.chapters[idx - 1].id);
    });
    $('#btnReaderNext').addEventListener('click', () => {
      const story = getActiveStory();
      const ch = getActiveChapter();
      if (!story || !ch) return;
      const idx = story.chapters.findIndex((c) => c.id === ch.id);
      if (idx >= 0 && idx < story.chapters.length - 1) selectChapter(story.chapters[idx + 1].id);
    });

    // Notes view
    $$('.notes-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.ui.sidebarTab = btn.dataset.ntype;
        renderSidebar();
        renderNotesView();
        scheduleSave();
      });
    });
    $('#btnNotesAdd').addEventListener('click', () => {
      const type = ['characters', 'world', 'outline'].includes(state.ui.sidebarTab)
        ? state.ui.sidebarTab
        : 'characters';
      openNoteDialog(type, null);
    });

    // Library dialog
    $('#btnLibNewStory').addEventListener('click', () => {
      $('#dlgLibrary').close();
      openStoryDialog(null);
    });

    // Story form dialog
    $('#formStory').addEventListener('submit', (e) => {
      const submitterVal = e.submitter ? e.submitter.value : 'save';
      if (submitterVal !== 'save') return;

      const title = $('#storyTitleInput').value.trim();
      if (!title) {
        e.preventDefault();
        $('#storyTitleInput').focus();
        return;
      }
      const now = new Date().toISOString();
      const contentType = $('#storyContentTypeInput').value || 'story';
      const data = {
        contentType,
        scienceField: isScienceType(contentType) ? $('#storyScienceFieldInput').value : '',
        religion: isReligionType(contentType) ? $('#storyReligionInput').value : '',
        references: isScienceType(contentType) || isReligionType(contentType) ? $('#storyReferencesInput').value.trim() : '',
        title,
        author: $('#storyAuthorInput').value.trim(),
        genre: $('#storyGenreInput').value.trim() || 'Truyện ngắn',
        tags: parseTags($('#storyTagsInput').value),
        dailyGoal: Math.max(100, Math.min(50000, Number($('#storyGoalInput').value) || 1000)),
        color: $('#storyColorInput').value || '#2f5d62',
        synopsis: $('#storySynopsisInput').value.trim(),
        published: $('#storyPublishedInput').checked,
        anonymous: $('#storyAnonymousInput').checked,
        allowComments: $('#storyAllowCommentsInput').checked,
      };

      if (editingStoryId) {
        const story = state.stories.find((s) => s.id === editingStoryId);
        if (story) {
          Object.assign(story, data, { updatedAt: now });
          showToast('Đã cập nhật thông tin truyện.');
        }
      } else {
        const chId = uid('ch');
        const newStory = {
          id: uid('story'),
          ...data,
          createdAt: now,
          updatedAt: now,
          chapters: [
            { id: chId, title: 'Chương 1', status: 'draft', content: '', updatedAt: now },
          ],
          characters: [],
          world: [],
          outline: [],
          comments: [],
        };
        state.stories.push(newStory);
        state.activeStoryId = newStory.id;
        state.activeChapterId = chId;
        state.ui.mode = 'write';
        state.ui.sidebarTab = 'chapters';
        showToast(`Đã tạo truyện "${title}".`);
      }
      persistNow();
      renderAll();
    });

    $('#btnStoryDelete').addEventListener('click', () => {
      const story = state.stories.find((s) => s.id === editingStoryId);
      if (!story) return;
      $('#dlgStory').close();
      openConfirm(
        'Xóa truyện',
        `Xóa vĩnh viễn "${story.title}" cùng toàn bộ chương và hồ sơ nhân vật? Hãy sao lưu JSON nếu cần.`,
        'Xóa vĩnh viễn',
        () => {
          state.stories = state.stories.filter((s) => s.id !== story.id);
          const next = state.stories[0] || null;
          state.activeStoryId = next ? next.id : null;
          state.activeChapterId = next && next.chapters[0] ? next.chapters[0].id : null;
          persistNow();
          renderAll();
          showToast('Đã xóa truyện.');
        }
      );
    });

    // Note form dialog
    $('#formNote').addEventListener('submit', (e) => {
      const submitterVal = e.submitter ? e.submitter.value : 'save';
      if (submitterVal !== 'save') return;

      const story = getActiveStory();
      if (!story) return;
      const name = $('#noteNameInput').value.trim();
      if (!name) {
        e.preventDefault();
        $('#noteNameInput').focus();
        return;
      }

      const { type, id } = editingNoteContext;
      const list = Array.isArray(story[type]) ? story[type] : (story[type] = []);
      const payload = {
        name,
        tag: $('#noteTagInput').value.trim(),
        extra: type === 'outline' ? '' : $('#noteExtraInput').value.trim(),
        chapterId: type === 'outline' ? $('#noteChapterSelect').value : '',
        detail: $('#noteDetailInput').value.trim(),
      };

      if (id) {
        const existing = list.find((item) => item.id === id);
        if (existing) Object.assign(existing, payload);
        showToast('Đã cập nhật hồ sơ.');
      } else {
        list.push({ id: uid('note'), ...payload });
        showToast('Đã thêm hồ sơ mới.');
      }

      story.updatedAt = new Date().toISOString();
      persistNow();
      renderSidebar();
      if (state.ui.mode === 'notes') renderNotesView();
    });

    $('#btnNoteDelete').addEventListener('click', () => {
      const story = getActiveStory();
      if (!story) return;
      const { type, id } = editingNoteContext;
      if (!id) return;
      const item = (story[type] || []).find((n) => n.id === id);
      $('#dlgNote').close();
      openConfirm(
        'Xóa hồ sơ',
        `Bạn có chắc muốn xóa "${item ? item.name : 'mục này'}"?`,
        'Xóa',
        () => {
          story[type] = (story[type] || []).filter((n) => n.id !== id);
          persistNow();
          renderSidebar();
          if (state.ui.mode === 'notes') renderNotesView();
          showToast('Đã xóa hồ sơ.');
        }
      );
    });

    // Export & Backup buttons
    $('#btnExportMd').addEventListener('click', () => {
      const story = getActiveStory();
      if (!story) return;
      const scope = $('#exportScopeSelect').value;
      const includeNotes = $('#exportIncludeNotes').checked;
      const md = buildMarkdownExport(story, scope, includeNotes);
      const fname = scope === 'chapter' && getActiveChapter()
        ? `${slugifyFilename(story.title)}-${slugifyFilename(getActiveChapter().title)}.md`
        : `${slugifyFilename(story.title)}.md`;
      downloadFile(fname, md, 'text/markdown;charset=utf-8');
      showToast('Đã tải file Markdown (.md).');
    });

    $('#btnExportTxt').addEventListener('click', () => {
      const story = getActiveStory();
      if (!story) return;
      const scope = $('#exportScopeSelect').value;
      const txt = buildTxtExport(story, scope);
      const fname = scope === 'chapter' && getActiveChapter()
        ? `${slugifyFilename(story.title)}-${slugifyFilename(getActiveChapter().title)}.txt`
        : `${slugifyFilename(story.title)}.txt`;
      downloadFile(fname, txt, 'text/plain;charset=utf-8');
      showToast('Đã tải file TXT (.txt).');
    });

    $('#btnExportHtml').addEventListener('click', () => {
      const story = getActiveStory();
      if (!story) return;
      const scope = $('#exportScopeSelect').value;
      const html = buildHtmlExport(story, scope);
      const fname = scope === 'chapter' && getActiveChapter()
        ? `${slugifyFilename(story.title)}-${slugifyFilename(getActiveChapter().title)}.html`
        : `${slugifyFilename(story.title)}.html`;
      downloadFile(fname, html, 'text/html;charset=utf-8');
      showToast('Đã tải file HTML (.html) — mở bằng trình duyệt để đọc hoặc in PDF.');
    });

    $('#btnExportPrint').addEventListener('click', () => {
      const scope = $('#exportScopeSelect').value;
      $('#dlgExport').close();
      setTimeout(() => printCurrentSelection(scope), 80);
    });

    $('#btnBackupJson').addEventListener('click', () => {
      const stamp = todayKey();
      downloadFile(`ben-truyen-backup-${stamp}.json`, JSON.stringify(state, null, 2), 'application/json;charset=utf-8');
      showToast('Đã tải bản sao lưu cá nhân đầy đủ (.json).');
    });

    $('#btnBackupJsonPublic').addEventListener('click', () => {
      const stamp = todayKey();
      const sanitizedStories = state.stories
        .filter((s) => Boolean(s.published))
        .map((s) => ({
          ...s,
          author: s.anonymous ? ANONYMOUS_LABEL : s.author,
          likedByMe: false,
          comments: Array.isArray(s.comments)
            ? s.comments.map((c) => ({ ...c, likedByMe: false }))
            : [],
        }));
      if (!sanitizedStories.length) {
        showToast('Chưa có tác phẩm nào ở trạng thái "Đã đăng chia sẻ" để xuất.');
        return;
      }
      const payload = { version: 1, stories: sanitizedStories };
      downloadFile(`ben-truyen-shared-${stamp}.json`, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
      showToast(`Đã xuất ${sanitizedStories.length} tác phẩm công khai (đã ẩn danh hóa).`);
    });

    $('#btnWipeLocalData').addEventListener('click', () => {
      $('#dlgExport').close();
      openConfirm(
        'Xóa toàn bộ dữ liệu khỏi trình duyệt?',
        'Thao tác này sẽ xóa vĩnh viễn mọi truyện, ghi chú và lời nhắn lưu trong localStorage trên trình duyệt này. Hãy tải bản sao lưu JSON trước nếu bạn muốn giữ lại.',
        'Xóa sạch dữ liệu',
        () => {
          try {
            localStorage.removeItem(activeStorageKey());
          } catch {
            // Ignore storage errors
          }
          state = {
            version: 1,
            activeStoryId: null,
            activeChapterId: null,
            ui: {
              theme: 'light',
              mode: 'write',
              sidebarTab: 'chapters',
              sidebarCollapsed: false,
              readerScope: 'chapter',
              readerFont: 'cambria',
              readerFontSize: 19,
              readerLeading: '1.9',
              readerAlign: 'justify',
              readerWidth: 'medium',
              editorFont: 'cambria',
              editorFontSize: 18,
              preferredGenres: [],
              likedCatalogIds: [],
            },
            dailyStats: { date: todayKey(), wordsWritten: 0 },
            stories: [],
          };
          readerTranslationOverride = null;
          activeReplyCommentId = null;
          renderAll();
          showToast('Đã xóa toàn bộ dữ liệu trên trình duyệt này.');
        }
      );
    });

    $('#btnRestoreJsonMerge').addEventListener('click', () => {
      pendingJsonImportMode = 'merge';
      $('#jsonFileInput').click();
    });

    $('#btnRestoreJsonReplace').addEventListener('click', () => {
      pendingJsonImportMode = 'replace';
      $('#jsonFileInput').click();
    });

    $('#jsonFileInput').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) handleJsonImportFile(file);
      e.target.value = '';
    });

    // Confirmation dialog handler (read returnValue BEFORE resetting it)
    $('#dlgConfirm').addEventListener('close', () => {
      const dlg = $('#dlgConfirm');
      const val = dlg.returnValue;
      dlg.returnValue = '';
      const cb = confirmCallback;
      confirmCallback = null;
      if (val === 'confirm' && typeof cb === 'function') cb();
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      const ctrl = e.ctrlKey || e.metaKey;

      if (e.key === 'Escape' && $('#appShell').classList.contains('focus-mode') && !$$('dialog[open]').length) {
        setFocusMode(false);
        return;
      }

      if (ctrl && e.key.toLowerCase() === 's') {
        e.preventDefault();
        persistNow(false);
        showToast('Đã lưu bản thảo.');
        return;
      }

      if (ctrl && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setFocusMode(!$('#appShell').classList.contains('focus-mode'));
        return;
      }

      if (ctrl && e.key === '\\') {
        e.preventDefault();
        state.ui.sidebarCollapsed = !state.ui.sidebarCollapsed;
        applySidebarCollapsed();
        scheduleSave();
        return;
      }

      if (ctrl && e.key.toLowerCase() === 'h' && state.ui.mode === 'write') {
        e.preventDefault();
        toggleFindBar(true);
        return;
      }

      if (document.activeElement === $('#chapterContentInput') && ctrl && !e.shiftKey) {
        const k = e.key.toLowerCase();
        if (k === 'b') {
          e.preventDefault();
          applyFormat('bold');
        } else if (k === 'i') {
          e.preventDefault();
          applyFormat('italic');
        }
      }
    });

    // Flush pending autosave & stop speech on page hide/unload
    window.addEventListener('beforeunload', () => {
      if (saveTimer) persistNow(true);
      if (hasSpeechSupport()) {
        try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
      }
    });
  }

  // ---------- Boot ----------

  setupDialogFallbacks();
  bindEvents();
  renderAll();
  setSaveStatus('saved', 'Đã lưu');
})();
