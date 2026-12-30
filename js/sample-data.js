import { ANONYMOUS_LABEL } from './constants.js';
import { todayKey, uid } from './utils.js';

// ---------- Default Sample Library ----------

export function createSampleLibrary() {
  const now = new Date().toISOString();
  const earlier = new Date(Date.now() - 3600 * 1000 * 4).toISOString();
  const muchEarlier = new Date(Date.now() - 3600 * 1000 * 26).toISOString();
  const storyId = uid('story');
  const story2Id = uid('story');
  const story3Id = uid('story');
  const story4Id = uid('story');
  const ch1Id = uid('ch');
  const ch2Id = uid('ch');
  const s2Ch1Id = uid('ch');
  const s3Ch1Id = uid('ch');
  const s3Ch2Id = uid('ch');
  const s4Ch1Id = uid('ch');
  const s4Ch2Id = uid('ch');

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
      {
        id: story3Id,
        title: 'Mùa Hoa Đào Trên Đỉnh Hoàng Liên',
        author: 'An Nhiên · writingstation',
        genre: 'Phiêu lưu',
        tags: ['tây bắc', 'mùa xuân', 'hành trình'],
        color: '#8c3c4b',
        dailyGoal: 900,
        published: true,
        anonymous: false,
        allowComments: true,
        synopsis: 'Hành trình đi tìm bức ảnh cũ của người ông đã vẽ trên tấm bưu thiếp bạc màu dẫn Hà lên bản nhỏ ngập hoa đào hồng giữa sương sớm Hoàng Liên Sơn.',
        createdAt: earlier,
        updatedAt: now,
        chapters: [
          {
            id: s3Ch1Id,
            title: 'Tấm bưu thiếp góc núi mù sương',
            status: 'done',
            updatedAt: earlier,
            content: `Gió lạnh vùng cao luồn qua khung cửa sổ xe khách mang theo mùi nhựa thông tươi mát. Hà mở tấm bưu thiếp cũ kẹp trong nhật ký của ông nội, ngắm lại nét vẽ chì mờ mờ hình cây đào già đứng lẻ loi cạnh ngôi nhà trình tường vàng.

> *Nơi mây sà xuống mái ngói, hoa đào nở muộn nhất nhưng cũng lâu tàn nhất.*

Khi chuyến xe dừng lại ở thị trấn phố núi, sương mù còn quấn quanh từng gốc cây ven đường. Hà siết lại quai ba lô, bước vào con dốc nhỏ dẫn lên sườn núi phía đông.`,
          },
          {
            id: s3Ch2Id,
            title: 'Chén trà mật ong bên bếp lửa hồng',
            status: 'revising',
            updatedAt: now,
            content: `Càng lên cao, mây càng trôi ngay dưới gót giày. Sau hai giờ men theo lối mòn lát đá, một khoảng sân đất bằng phẳng bất ngờ hiện ra sau khúc cua — giữa sân là **cây đào rừng cổ thụ đang bung nở rực rỡ**, cánh hoa hồng phai rơi lất phất xuống mái hiên gỗ.

Một bà lão tóc bạc vấn khăn chàm mỉm cười rót ra chén trà mật ong nghi ngút khói:

"Cháu tìm người vẽ tấm hình này hả? Vào sưởi ấm đi, câu chuyện năm xưa còn dài lắm..."`,
          },
        ],
        characters: [],
        world: [],
        outline: [],
        comments: [],
      },
      {
        id: story4Id,
        title: 'Tiệm Sách Dưới Tán Phượng Vĩ',
        author: 'Minh Quân · writingstation',
        genre: 'Đời thường',
        tags: ['Sài Gòn', 'mùa hè', 'học đường'],
        color: '#2f5d62',
        dailyGoal: 800,
        published: true,
        anonymous: false,
        allowComments: true,
        synopsis: 'Một nhóm học sinh cuối cấp lập lại góc đổi sách miễn phí dưới tán phượng đỏ trước cổng trường và bất ngờ giữ được tình bạn qua cả mùa thi đầy áp lực.',
        createdAt: muchEarlier,
        updatedAt: now,
        chapters: [
          {
            id: s4Ch1Id,
            title: 'Chiếc kệ gỗ bốn tầng và chậu phượng đỏ',
            status: 'done',
            updatedAt: earlier,
            content: `Tháng Năm đến không báo trước bằng lịch treo tường mà bằng tiếng ve râm ran trên vòm cây phượng vĩ trước sân trường. Những cánh hoa đỏ rơi rải rác lên chiếc kệ sách gỗ bốn tầng mà bốn đứa bạn vừa hì hục đóng suốt buổi chiều thứ Bảy.

Quy tắc của góc đổi sách chỉ vỏn vẹn một dòng viết bằng phấn màu:

> *Để lại một cuốn sách bạn từng yêu, mang về một câu chuyện bạn chưa đọc.*

Chỉ sau hai buổi sáng, từ mười hai cuốn truyện tranh và tiểu thuyết ban đầu, chiếc kệ đã đầy ắp gần năm mươi cuốn sách đủ màu — cuốn nào cũng có ít nhất một mảnh giấy nhắn lời chúc thi tốt kẹp bên trong.`,
          },
          {
            id: s4Ch2Id,
            title: 'Mùa hè ở lại giữa những trang giấy',
            status: 'revising',
            updatedAt: now,
            content: `Buổi chiều cuối cùng trước kỳ thi, cơn mưa đầu mùa bất ngờ ập xuống làm cả sân trường bóng loáng nước. Bốn đứa bạn vội phủ tấm bạt xanh lên chiếc kệ sách, ngồi trú dưới mái hiên nhìn từng giọt mưa rơi xuyên qua tán hoa phượng đỏ rực.

Chẳng ai biết vài tháng nữa mỗi người sẽ rẽ sang một thành phố nào. Nhưng khi Khang rút bút ghi lên mặt sau của kệ gỗ dòng chữ *"Hẹn gặp lại nhau ở mùa phượng năm sau"*, cả nhóm đều bật cười — nhẹ nhõm như thể **mùa hè đẹp nhất vẫn luôn nằm yên giữa những trang sách đã kịp trao nhau**.`,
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
