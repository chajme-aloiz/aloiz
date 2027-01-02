// Časté otázky – vi (překlad 23. 12. 2026; má pročíst rodilý mluvčí)
import type { FaqCat } from "../data";

const FAQ: FaqCat[] = [
 {
  "id": "aloiz",
  "title": "Aloiz là gì và làm được gì",
  "items": [
   {
    "id": "co-je-aloiz",
    "q": "Aloiz là gì?",
    "a": [
     "Aloiz là trợ lý cho việc trường và việc nhà. Bạn gửi cho Aloiz ảnh tờ thông báo, ảnh chụp màn hình, email của trường, tin nhắn hoặc tin nhắn thoại, Aloiz sẽ chọn ra khi nào có gì, ai phải đi đâu và cần lo việc gì. Tất cả được ghi vào lịch và danh sách việc cần làm cho cả gia đình."
    ]
   },
   {
    "id": "pro-koho-je",
    "q": "Aloiz dành cho ai?",
    "a": [
     "Cho bố mẹ có con đi mẫu giáo và đi học, và cho tất cả những người giúp đỡ: chồng, vợ, ông bà hay người trông trẻ. Bố mẹ sống riêng cùng nuôi con cũng dùng được."
    ]
   },
   {
    "id": "jake-zaznamy-aloiz-vytvari",
    "q": "Aloiz tạo những loại mục nào?",
    "a": [
     "Chỉ hai loại, để mọi thứ thật đơn giản:",
     "- **Sự kiện** = có gì diễn ra, ai phải ở đâu và khi nào (học bơi, buổi biểu diễn ở trường, cuộc họp). Nếu không có giờ thì kéo dài cả ngày, và có thể kéo dài nhiều ngày.",
     "- **Việc** = điều cần lo (ký, trả tiền, mang theo, mua, đưa đón). Việc có thể vào một ngày cụ thể (“Vào ngày”), có hạn chót (“Trước hạn”), hoặc không có ngày.",
     "Ví dụ: “thứ Hai lúc 5 giờ chiều đưa Minh đi bơi” = sự kiện Học bơi cho Minh + việc Đưa đi cho bạn."
    ]
   },
   {
    "id": "co-dalsiho-umi",
    "q": "Aloiz còn làm được gì nữa?",
    "a": [
     "- Tìm khoản cần trả trong thư mời và chuẩn bị **mã QR** cho ứng dụng ngân hàng (Séc và Slovakia).",
     "- Nhận ra việc **nhận kiện hàng** và lưu hãng chuyển phát, mã kiện hàng và mã nhận hàng.",
     "- Để ý các mục **trùng lặp, thay đổi, hủy lịch và trùng giờ** (hai việc cùng lúc).",
     "- **Con bị ốm**: chỉ một lần nhấn là ghi lại, soạn sẵn đơn xin nghỉ học để sao chép và hủy bữa trưa ở căng tin đã kết nối.",
     "- **Kỳ nghỉ của trường và ngày lễ** theo quận/huyện của con bạn (Séc và Slovakia).",
     "- **Hỏi Aloiz**: “Khi nào Lan lại học bơi?”, “Tuần này tôi phải trả những khoản nào?” (cả bằng giọng nói hoặc qua WhatsApp).",
     "- Hoạt động **cả khi không có mạng** (hiển thị trạng thái gần nhất, gửi các thay đổi sau).",
     "- Nói 15 thứ tiếng."
    ]
   },
   {
    "id": "musim-si-neco-instalovat",
    "q": "Tôi có phải cài đặt gì không?",
    "a": [
     "Không. Aloiz chạy trong trình duyệt tại aloiz.vercel.app. Trên điện thoại, bạn thêm Aloiz vào màn hình chính (trong Safari: Chia sẻ > Thêm vào MH chính, trong Chrome: menu > Thêm vào màn hình chính), sau đó dùng như một ứng dụng. Với Android, Aloiz sắp có cả trên Google Play."
    ]
   },
   {
    "id": "funguje-na-iphonu-i-androidu-a",
    "q": "Aloiz có chạy trên iPhone và Android không? Còn máy tính?",
    "a": [
     "Có, trên mọi thiết bị có trình duyệt hiện đại. Trên iPhone, thông báo chỉ hoạt động khi bạn mở Aloiz từ biểu tượng trên màn hình chính."
    ]
   }
  ]
 },
 {
  "id": "pridavani-zaznamu",
  "title": "Thêm mục",
  "items": [
   {
    "id": "pridani",
    "q": "Làm sao để thêm một mục?",
    "a": [
     "Nhấn **Thêm** rồi chọn:",
     "- **Chụp ảnh** – tờ thông báo, bảng tin, vở (tối đa 3 ảnh một lần),",
     "- **Tải lên** – ảnh, ảnh chụp màn hình, PDF hoặc Word (.docx),",
     "- **Tự viết** – dán tin nhắn đã sao chép,",
     "- **Tin nhắn thoại** – nhấn vào micrô rồi nói (“Minh khám răng lúc mười giờ sáng thứ Tư”),",
     "- **Nhập tay** – tự điền vào mẫu, không dùng AI.",
     "Chỉ cần một câu: “sinh nhật bà là 14 tháng 3”, “Ema bị sốt, ở nhà đến thứ Sáu”, “căn cước của tôi có hạn đến tháng 5”, “Kuba thích Lego”, “Ema được cho 50 nghìn” hoặc “tôi đã nộp đơn rồi”. Sau khi thêm, tôi cho bạn thấy ở phía trên đã ghi vào **mô-đun nào**, và bạn chạm để mở."
    ]
   },
   {
    "id": "co-je-pole-dalsi-kontext",
    "q": "Ô “Thông tin thêm” là gì?",
    "a": [
     "Là ghi chú không bắt buộc cho Aloiz, vd. “Chỉ dành cho Lan” hoặc “Đã trả tiền rồi”. Ghi chú này được ưu tiên hơn nội dung trong tin nhắn."
    ]
   },
   {
    "id": "musim-kazdy-zaznam-schvalovat",
    "q": "Tôi có phải duyệt từng mục không?",
    "a": [
     "Không. Trong **Cài đặt**, với từng loại mục bạn chọn riêng: Aloiz thêm vào không có dấu chấm, đánh dấu chấm cho đến khi bạn mở lần đầu, hay chờ bạn duyệt. Các lựa chọn trước đây của bạn được giữ nguyên. Các mục từ ứng dụng trường học luôn chờ bạn duyệt."
    ]
   },
   {
    "id": "jak-aloiz-pozna-pro-koho-to",
    "q": "Làm sao Aloiz biết mục đó cho ai?",
    "a": [
     "Theo tên, tên gọi khác, lớp và trường bạn điền cho các thành viên gia đình. Nếu không nhận ra, Aloiz để mục đó cho bạn (“Tôi”) và bạn có thể chuyển sang người khác."
    ]
   },
   {
    "id": "muzu-sdilet-fotku-primo-z-galerie",
    "q": "Tôi có thể chia sẻ ảnh thẳng từ thư viện hoặc từ Messenger không?",
    "a": [
     "Có. Trong thư viện ảnh hoặc ứng dụng khác, nhấn **Chia sẻ > Aloiz**, thêm thông tin nếu muốn rồi gửi. Aloiz đọc trong nền và báo cho bạn đã thêm bao nhiêu mục. (Trên Android, khi Aloiz đã được thêm vào màn hình chính hoặc cài từ Google Play.)"
    ]
   },
   {
    "id": "muzu-poslat-zpravu-e-mailem-nebo",
    "q": "Tôi có thể gửi tin qua email hoặc WhatsApp không?",
    "a": [
     "Có, xem phần về kết nối căng tin, email, WhatsApp và lịch."
    ]
   },
   {
    "id": "jak-dlouhou-zpravu-aloiz-precte",
    "q": "Aloiz đọc được tin dài bao nhiêu?",
    "a": [
     "Mỗi lần tối đa 3 ảnh, PDF tối đa 5 trang và 3 MB, hoặc văn bản tối đa 8.000 ký tự. Với nội dung dài hơn, bạn chỉ gửi phần có ngày giờ thôi nhé."
    ]
   },
   {
    "id": "co-znamena-x-dni-predem-ve",
    "q": "“Trước X ngày” trong tin nhắn nghĩa là gì?",
    "a": [
     "Nếu trường viết, chẳng hạn, “nộp giấy tờ trước 3 ngày”, Aloiz đặt ngày của việc đó là 3 ngày trước sự kiện."
    ]
   },
   {
    "id": "pozna-aloiz-opakovane-akce",
    "q": "Aloiz có nhận ra sự kiện lặp lại không?",
    "a": [
     "Có: hằng ngày, hằng tuần, 2 tuần một lần, hằng tháng (chẳng hạn thứ Ba đầu tiên hoặc thứ Sáu cuối cùng của tháng) và hằng năm. Bạn cũng có thể tự đặt lặp lại, kể cả “Lặp lại đến”."
    ]
   }
  ]
 },
 {
  "id": "uprava-a-mazani",
  "title": "Sửa, xóa, đánh dấu đã xong",
  "items": [
   {
    "id": "uprava",
    "q": "Làm sao để sửa một mục?",
    "a": [
     "Nhấn vào bất cứ đâu trên dòng của mục đó. Màn hình sửa sẽ mở ra, ở đó bạn đổi được tên, loại, cho ai, ngày, giờ, địa điểm, lặp lại, nhắc nhở và ghi chú. Sau đó nhấn **Lưu**."
    ]
   },
   {
    "id": "mazani",
    "q": "Làm sao để xóa một mục?",
    "a": [
     "Có hai cách:",
     "- **Vuốt dòng đó sang ngang** (trái hoặc phải) rồi xác nhận xóa.",
     "- Hoặc mở mục đó và nhấn **Xóa mục** ở dưới cùng.",
     "Ngay sau khi xóa, bạn có thể nhấn **Hoàn tác**."
    ]
   },
   {
    "id": "smazal-jsem-omylem-jde-to-vratit",
    "q": "Tôi lỡ xóa nhầm. Có lấy lại được không?",
    "a": [
     "Có. Các mục đã xóa nằm trong **Thùng rác** 30 ngày (menu ≡ > Thùng rác). Nhấn **Khôi phục**. Sau 30 ngày chúng tự biến mất."
    ]
   },
   {
    "id": "jak-smazu-jen-jeden-termin-opakovane",
    "q": "Làm sao để xóa chỉ một ngày của sự kiện lặp lại?",
    "a": [
     "Khi bạn xóa sự kiện lặp lại, Aloiz hỏi bạn muốn xóa chỉ ngày này hay toàn bộ sự kiện lặp lại."
    ]
   },
   {
    "id": "jak-oznacim-ukol-jako-hotovy",
    "q": "Làm sao để đánh dấu một việc đã xong?",
    "a": [
     "Nhấn vào vòng tròn cạnh việc đó. Việc sẽ chuyển vào **Đã xong** (bạn có thể nhấn Hoàn tác). Trong màn hình sửa việc cũng có nút gạt **Đã xong**. Với việc lặp lại, chỉ ngày đó được đánh dấu đã xong."
    ]
   },
   {
    "id": "kde-najdu-hotove-ukoly-a-jak",
    "q": "Tôi tìm các việc đã xong ở đâu và làm sao đưa chúng trở lại?",
    "a": [
     "Trên màn hình **Việc cần làm**, nhấn **Đã xong** ở dưới cùng (hoặc trên thẻ của thành viên gia đình). Nhấn vào vòng tròn để đưa việc trở lại. Nút **Xóa các mục đã xong** sẽ xóa chúng."
    ]
   },
   {
    "id": "kde-vidim-z-ceho-zaznam-vznikl",
    "q": "Tôi xem ở đâu một mục được tạo từ cái gì?",
    "a": [
     "Trong màn hình sửa mục, nhấn **Nguồn** ở góc trên bên phải. Bạn sẽ thấy ảnh, email hoặc văn bản gốc và mọi thứ được tạo từ đó. Nếu Aloiz đọc sai, nhấn **Đọc lại**."
    ]
   },
   {
    "id": "proc-u-zdroje-vidim-zdroj-je",
    "q": "Vì sao ở phần nguồn tôi thấy “Nguồn này đã được mã hóa”?",
    "a": [
     "Tin nhắn và ảnh gốc được mã hóa bằng khóa chỉ có trên thiết bị nơi bạn tải chúng lên (xem phần về dữ liệu và quyền riêng tư). Vì vậy bạn không mở được trên điện thoại hoặc trình duyệt khác. Bản thân các mục (sự kiện và việc cần làm) thì thấy được ở mọi nơi."
    ]
   },
   {
    "id": "jak-smazu-clena-rodiny",
    "q": "Làm sao để xóa một thành viên gia đình?",
    "a": [
     "Cài đặt > Gia đình > nhấn vào thành viên > xóa. Các mục của người đó cũng bị xóa. Nếu ai đó có hai lần trong gia đình, dùng **Gộp với…** và các mục sẽ chuyển sang một trong hai."
    ]
   }
  ]
 },
 {
  "id": "seznamy-a-obrazovky",
  "title": "Danh sách và màn hình",
  "items": [
   {
    "id": "seznamy",
    "q": "Aloiz có những danh sách và màn hình nào?",
    "a": [
     "- **Hôm nay** – hôm nay có gì, thẻ **Cho ngày mai**, những việc sắp đến hạn (3 ngày trở xuống) và bên dưới là **Những ngày tới** theo từng ngày. Cuộn xuống để tải thêm các tuần sau.",
     "- **Lịch** – tổng quan theo tháng. Nhấn vào một ngày để xem có gì và thêm mục vào ngày đó.",
     "- **Việc cần làm** – tất cả việc chưa xong: vào một ngày cụ thể, có hạn (“Có hạn chót”) và **Không có ngày**. Chọn thành viên gia đình ở trên cùng.",
     "- **Mua sắm** – danh sách mua sắm, nằm ở thanh dưới cùng hoặc khi kéo thanh đó lên. Những việc như “Mua đồ bơi” tự gom về đây, và bạn có thể tự thêm những thứ khác.",
     "- **Cho ngày mai / Cần chuẩn bị** – cần gói ghém hoặc chuẩn bị gì cho ngày mai. Xong gì thì đánh dấu.",
     "- **Đã xong** – những việc đã hoàn thành.",
     "- **Cần kiểm tra** – những mục có dấu chấm mà bạn chưa kiểm tra.",
     "- **Thẻ thành viên gia đình** – người đó có gì trong tuần này và 3 tuần tới, cùng các việc cần làm. Bạn có thể sao chép tổng quan này và gửi cho bố hoặc mẹ kia.",
     "- **Bữa trưa** – ai đã đặt bữa trưa ngày nào (khi bạn kết nối căng tin).",
     "- **Lưu trữ** – tất cả ảnh, tệp và email Aloiz đã đọc, theo tháng.",
     "- **Thùng rác** – các mục đã xóa trong 30 ngày qua.",
     "- **Tìm kiếm** – kính lúp ở dưới cùng: tìm trong các mục và tin nhắn đã tải lên."
    ]
   },
   {
    "id": "kronika",
    "q": "Nhật ký là gì?",
    "a": [
     "Nhật ký gia đình hoặc cá nhân theo từng ngày. Mỗi ngày bạn lưu một tấm ảnh và vài dòng để sau này xem lại. Bạn tìm thấy ở thanh dưới cùng hoặc khi kéo thanh đó lên.",
     "Nhật ký cá nhân chỉ mình bạn thấy, nhật ký gia đình thì những người bạn chọn thấy được. Bạn có thể nhập các mục từ ứng dụng Day One và tải về toàn bộ Nhật ký.",
     "Từ gói Gia đình bạn có một nhật ký cá nhân và một nhật ký gia đình, mỗi mục một ảnh. Với gói Gia đình+ bạn có bao nhiêu nhật ký tùy thích và tối đa 5 ảnh mỗi mục."
    ]
   },
   {
    "id": "vydaje",
    "q": "Chi tiêu, Hóa đơn và Gói đăng ký làm được gì?",
    "a": [
     "Ở màn hình Hôm nay, chạm **Hôm nay** ở dưới thêm lần nữa và trong ngăn kéo, mở **Chi tiêu**. Ở một nơi bạn thấy gia đình thu vào bao nhiêu, chi ra bao nhiêu và chi cho gì. Bạn tải sao kê ngân hàng lên dạng CSV hoặc PDF; không có gì kết nối với ngân hàng.",
     "- **Hóa đơn**: chụp hoặc chuyển tiếp hóa đơn, Aloiz đọc (1 Lojzík), lưu lại và nhắc bạn trước khi hết bảo hành.",
     "- **Gói đăng ký**: bạn trả bao nhiêu, khi nào đến kỳ thanh toán tiếp theo và khi nào nên hủy. Hóa đơn điện, ga cũng nằm ở đây.",
     "**Hóa đơn** có trong mọi gói trả phí; **Chi tiêu** và **Gói đăng ký** có từ gói Gia đình."
    ]
   },
   {
    "id": "auto",
    "q": "Mô-đun Ô tô làm được gì?",
    "a": [
     "Nó ghi nhớ việc bảo dưỡng, đăng kiểm, dầu và lốp, theo dõi các mốc thời gian và cộng xem ô tô tốn của bạn bao nhiêu. Chỉ cần chụp hóa đơn sửa xe hoặc biên bản đăng kiểm, hoặc tự nhập tất cả. Bạn tìm thấy ở thanh dưới cùng hoặc khi kéo thanh đó lên. Có từ gói Gia đình.",
     "Trong mục **Mức tiêu thụ** bạn ghi lần đổ xăng hoặc sạc, hoặc gửi biên lai của trạm. Từ hai lần đổ đầy và số km, tôi tính mức tiêu thụ và chi phí nhiên liệu mỗi 1 km."
    ]
   },
   {
    "id": "rozvrh",
    "q": "Làm sao đưa thời khóa biểu của con vào Aloiz?",
    "a": [
     "Ở màn hình Hôm nay, chạm **Hôm nay** ở dưới thêm lần nữa và trong ngăn kéo, mở **Thời khóa biểu** và chọn con. Tôi tải thời khóa biểu từ Bakaláři, EduPage hoặc Škola OnLine đã kết nối (không tốn Lojzík, có cả tiết dạy thay và tiết bị hủy), đọc từ ảnh hoặc PDF (1 Lojzík), hoặc bạn nhập tay.",
     "Bạn thấy ai bắt đầu và tan học lúc nào và giờ đang học gì. Ghi những gì cần mang cho môn học, tôi sẽ nhắc vào tối hôm trước. Khi giờ vào học hoặc tan học của hôm nay hay ngày mai thay đổi, tôi sẽ báo (chỉ với thời khóa biểu tải từ trường). Bạn gửi cho con dưới dạng ảnh.",
     "Bạn cũng có thể thêm bài kiểm tra hoặc bài tập về nhà bằng **+**: đưa vào ảnh chụp màn hình, ảnh hoặc tin nhắn, mình sẽ ghi vào Thời khóa biểu đúng môn (1 Lojzík).",
     "**Thời khóa biểu** có từ gói Gia đình trở lên."
    ]
   },
   {
    "id": "navyky",
    "q": "Thói quen hoạt động thế nào?",
    "a": [
     "Ở màn hình Hôm nay, chạm **Hôm nay** ở dưới thêm lần nữa và trong ngăn kéo, mở **Thói quen**. Với **+** bạn thêm thói quen mới: **Hoàn thành** (tập thể dục, đọc sách), **Số lượng** (8 cốc nước) hoặc **Giảm bớt** (đồ ngọt tối đa hai lần một tuần). Chọn ngày hoặc số lần mỗi tuần và giờ nhắc nếu muốn. Trong thông báo chỉ cần chạm Đã xong. Với **Tránh**, bạn theo dõi điều mình không muốn làm trong một thời gian, ví dụ một tháng không mua đồ ngọt, và chỉ ghi lại ngày không giữ được.",
     "Mỗi ngày bạn chỉ cần đánh dấu. Trong thói quen bạn thấy tỷ lệ hoàn thành, chuỗi dài nhất và từng ngày trong tháng, trong menu **≡** còn có tổng kết năm. Ngày ốm không tính, còn kỳ nghỉ thì bỏ qua bằng **Không tính những ngày**. Bạn cũng có thể viết “hôm nay đã tập thể dục” vào **+** hoặc qua WhatsApp, mình sẽ ghi lại (1 Lojzík). Bạn cũng có thể tạo thói quen mới như vậy, ví dụ “thói quen: tập thể dục ba lần một tuần”.",
     "Bạn cũng có thể theo dõi thói quen của con và thêm phần thưởng cho một tuần hoàn thành trong Tiền tiêu vặt (Tiền tiêu vặt có từ gói Gia đình). Ở Hôm nay chỉ có một dòng nhắc ngắn rằng hôm đó có thói quen. **Thói quen** có trong mọi gói trả phí, ngay từ gói Tiêu chuẩn."
    ]
   },
   {
    "id": "kapesne",
    "q": "Tiền tiêu vặt và Ngân hàng Bố hoạt động thế nào?",
    "a": [
     "Ở màn hình Hôm nay, chạm **Hôm nay** ở dưới thêm lần nữa và trong ngăn kéo, mở **Tiền tiêu vặt** và đặt con nhận bao nhiêu, khi nào. Đến ngày phát tiền mình nhắc bạn vào buổi sáng, bạn chỉ cần chạm Phát tiền. Bạn chọn tiền để ở đâu. **Đưa tận tay**: con cầm luôn. **Vào két sắt**: bạn giữ và ghi lại đã đưa để làm gì. **Vào ngân hàng** (Ngân hàng Bố): bạn giữ và còn trả lãi. Mức lãi do bạn quyết định: tính mỗi ngày theo số dư, cộng hằng tuần hoặc hằng tháng rồi tiếp tục sinh lãi. Với mỗi mục tiêu, mình cho thấy còn bao lâu nữa.",
     "Ở ngân hàng có thể khóa tiền một thời gian với lãi cao hơn (Tiền gửi có kỳ hạn). **Cho con xem** ẩn các nút dành cho bố mẹ để bạn đưa điện thoại cho con. Tiền chỉ được ghi lại, tiền thật bạn giữ. **Tiền tiêu vặt** có từ gói Gia đình.",
     "Bạn cũng có thể thêm **Thưởng cho việc nhà**. Con làm việc, bạn chạm Xong và tiền thưởng được cộng vào lần tiền tiêu vặt tới, hoặc bạn trả ngay. Với **Liên kết cho con**, con xem được tiền tiết kiệm, mục tiêu và việc nhà trên điện thoại của mình mà không cần tài khoản. Bạn có thể hủy liên kết bất cứ lúc nào."
    ]
   },
   {
    "id": "zakaznicke-karty",
    "q": "Mình có thể lưu thẻ khách hàng của cửa hàng trong Aloiz không?",
    "a": [
     "Có. Mở **Mua sắm** và chuyển sang **Thẻ khách hàng** ở phía trên, chụp thẻ hoặc tải ảnh chụp màn hình từ ứng dụng của cửa hàng, mình sẽ lấy mã vạch hoặc mã QR từ đó. Bạn cũng có thể nhập số. Ở quầy thu ngân, bạn mở thẻ và để họ quét mã, không có sóng vẫn dùng được.",
     "Bạn có thể lưu bao nhiêu thẻ tùy thích, miễn phí. Chỉ bạn thấy các thẻ, gia đình thì không. Nếu cửa hàng thường xuyên đổi mã trong ứng dụng của họ, thẻ đã lưu sẽ không dùng được ở đó."
    ]
   },
   {
    "id": "hlidac-terminu",
    "q": "Theo dõi hạn giấy tờ làm được gì?",
    "a": [
     "Ở màn hình Hôm nay, chạm **Hôm nay** ở dưới thêm lần nữa và trong ngăn kéo, mở **Theo dõi hạn giấy tờ** và ghi căn cước, hộ chiếu hoặc bằng lái còn hạn đến khi nào, hoặc khi nào đến lúc khám sức khỏe, đi nha sĩ hay tiêm chủng. Dùng được cho cả trẻ em và người lớn. Tôi sẽ chuẩn bị sẵn việc cần làm cho bạn kịp lúc. Tôi cũng có thể đọc ngày từ ảnh giấy tờ (1 Lojzík); tôi không lưu ảnh và số giấy tờ.",
     "Tôi chỉ lưu các mốc sức khỏe khi bạn đồng ý, và bạn có thể rút lại bất cứ lúc nào. Người trông trẻ hoặc bà chỉ có quyền xem sẽ không thấy mô-đun này. **Theo dõi hạn giấy tờ** có từ gói Gia đình.",
     "Mình cũng theo dõi các hạn của nhà cửa: bảo hiểm nhà, bảo dưỡng nồi hơi, vệ sinh ống khói và các đợt kiểm tra. Khi bạn đánh dấu xong việc, mình sẽ hỏi ngày tiếp theo."
    ]
   },
   {
    "id": "narozeniny",
    "q": "Làm sao để thêm sinh nhật và ngày kỷ niệm?",
    "a": [
     "Mở **Lịch**, chạm vào menu ≡ và chọn **Sinh nhật**. Chạm vào tên để sửa, hoặc chạm vào menu ≡ ở màn hình Sinh nhật và ngày kỷ niệm và chọn **Sinh nhật từ danh bạ** để nhập từ tệp danh bạ. Tôi sẽ nhắc bạn mỗi năm, và nếu bạn điền năm, tôi hiện cả số năm. Bạn có thể xếp các ngày vào nhóm và chọn nhóm đó cả nhà thấy hay chỉ mình bạn. Miễn phí. Với mỗi người, bạn có thể bật **Nhắc mua quà**, tôi sẽ tạo việc cần làm trước vài ngày; hãy ghi ý tưởng quà tặng trong cả năm. Thêm ngày sinh của con trong phần cài đặt gia đình. Cách nhanh nhất để ghi ý tưởng là biểu tượng **Quà** ở màn hình thêm, kể cả khi bạn không biết sinh nhật của người đó."
    ]
   },
   {
    "id": "jak-vidim-jen-veci-jednoho-ditete",
    "q": "Làm sao để chỉ xem việc của một bé?",
    "a": [
     "Ở Hôm nay, trong Lịch và trong Việc cần làm, bạn chọn thành viên gia đình ở menu phía trên."
    ]
   },
   {
    "id": "pro-koho-muze-byt-ukol",
    "q": "Một việc có thể dành cho ai?",
    "a": [
     "Cho một thành viên cụ thể, cho **Bố mẹ** (mọi người lớn đều thấy), cho **Các con** hoặc cho **Cả gia đình**."
    ]
   },
   {
    "id": "jak-skryju-co-nechci-videt",
    "q": "Làm sao để ẩn những gì tôi không muốn thấy?",
    "a": [
     "Các phần “Không có ngày”, “Có hạn chót”, thẻ “Cho ngày mai” và từng tháng đều có biểu tượng con mắt để ẩn phần đó."
    ]
   },
   {
    "id": "da-se-zobrazeni-zhustit-nebo-prepnout",
    "q": "Có thể hiển thị gọn hơn hoặc chuyển sang nền tối không?",
    "a": [
     "Có. Cài đặt > Hiển thị: **Thoáng / Gọn / Tiết kiệm** và **Ngày / Đêm**."
    ]
   }
  ]
 },
 {
  "id": "skolni-systemy",
  "title": "Kết nối ứng dụng trường học",
  "items": [
   {
    "id": "skoly",
    "q": "Kết nối được những ứng dụng trường học nào?",
    "a": [
     "**Bakaláři, EduPage, Škola OnLine** và **Twigsee** cho trường mẫu giáo. Chúng mình đang chuẩn bị thêm (vd. Edookit). Hiện đây là các hệ thống được dùng ở Séc và Slovakia."
    ]
   },
   {
    "id": "jak-skolni-system-pripojim",
    "q": "Làm sao để kết nối ứng dụng trường học?",
    "a": [
     "Menu ≡ > Cài đặt > **Ứng dụng trường học** > Kết nối. Chọn hệ thống, tìm trường (với Bakaláři là theo thành phố) rồi nhập đúng tên đăng nhập và mật khẩu như trong ứng dụng của trường. Với Twigsee là email và mật khẩu của bạn."
    ]
   },
   {
    "id": "co-aloiz-ze-skoly-stahuje",
    "q": "Aloiz tải những gì từ trường?",
    "a": [
     "Tin nhắn của trường và sự kiện từ lịch của trường (với Twigsee là bài đăng trên bảng tin và sự kiện của trường mẫu giáo). Aloiz không tải điểm số. Bài tập về nhà từ Bakaláři và EduPage, cùng bài kiểm tra từ EduPage, được hiển thị cạnh tiết học trong mô-đun **Thời khóa biểu**."
    ]
   },
   {
    "id": "jak-casto",
    "q": "Bao lâu một lần?",
    "a": [
     "Tự động vài lần mỗi ngày (khoảng 4 tiếng một lần). Bạn có thể nhấn **Tải ngay** bất cứ lúc nào."
    ]
   },
   {
    "id": "ulozi-se-to-samo",
    "q": "Có tự động lưu không?",
    "a": [
     "Không. Những gì Aloiz tìm thấy ở trường đều chờ bạn duyệt trước. Bạn lưu, sửa hoặc xóa từng mục."
    ]
   },
   {
    "id": "je-moje-heslo-do-skoly-v",
    "q": "Mật khẩu trường học của tôi có an toàn không?",
    "a": [
     "Với Bakaláři, Aloiz không lưu mật khẩu của bạn: Aloiz chỉ dùng để đăng nhập, sau đó chỉ giữ một khóa truy cập đã mã hóa. Với hệ thống không có đăng nhập dài hạn, Aloiz chỉ lưu mật khẩu ở dạng mã hóa trên máy chủ. Ngắt kết nối là tất cả bị xóa. Chi tiết có trong trang Quyền riêng tư."
    ]
   },
   {
    "id": "co-kdyz-zmenim-heslo-do-skoly",
    "q": "Nếu tôi đổi mật khẩu trường học thì sao?",
    "a": [
     "Aloiz sẽ gửi thông báo cho bạn, và trong Cài đặt > Ứng dụng trường học bạn sẽ thấy **Đăng nhập lại**."
    ]
   },
   {
    "id": "stoji-stahovani-lojziky",
    "q": "Tải về có tốn Lojzík không?",
    "a": [
     "Mỗi lần tải tốn nhiều nhất một Lojzík, và chỉ khi Aloiz tìm thấy điều gì mới."
    ]
   },
   {
    "id": "jak-pripojeni-zrusim",
    "q": "Làm sao để ngắt kết nối?",
    "a": [
     "Cài đặt > Ứng dụng trường học > **Ngắt kết nối**."
    ]
   }
  ]
 },
 {
  "id": "pripojeni",
  "title": "Kết nối căng tin, email, WhatsApp và lịch",
  "items": [
   {
    "id": "obedy",
    "q": "Aloiz làm việc được với những căng tin nào?",
    "a": [
     "**Strava.cz, iCanteen và MobilKredit** (các hệ thống căng tin trường học ở Séc và Slovakia)."
    ]
   },
   {
    "id": "co-v-obedech-muzu-delat",
    "q": "Tôi làm được gì trong Bữa trưa?",
    "a": [
     "Bạn xem được ai ăn trưa ngày nào, thực đơn và số dư tài khoản. Bạn có thể **đặt, hủy hoặc đổi** bữa trưa. Quá hạn của căng tin thì không làm được nữa."
    ]
   },
   {
    "id": "jak-jidelnu-pripojim",
    "q": "Làm sao để kết nối căng tin?",
    "a": [
     "Ở Hôm nay, nhấn **Bữa trưa** > Kết nối căng tin. Chọn hệ thống, nhập mã số hoặc địa chỉ căng tin, tên đăng nhập và mật khẩu, rồi chọn đó là tài khoản của ai. Bạn có thể kết nối nhiều căng tin."
    ]
   },
   {
    "id": "zrusi-aloiz-obedy-kdyz-je-dite",
    "q": "Aloiz có hủy bữa trưa khi con tôi ốm không?",
    "a": [
     "Có. Khi ghi lại việc con ốm, bạn đánh dấu **Hủy bữa trưa những ngày này**. Aloiz sẽ báo nếu ngày nào đã quá hạn hoặc bữa trưa nào không được hoàn tiền."
    ]
   },
   {
    "id": "email",
    "q": "Làm sao để gửi email cho Aloiz?",
    "a": [
     "Chuyển tiếp đến **aloiz@aloiz.eu** từ địa chỉ bạn dùng trong Aloiz. Bạn thêm các địa chỉ khác của mình trong Cài đặt > Chuyển tiếp email. Bạn xác nhận từng địa chỉ bằng liên kết mà Aloiz gửi đến đó. Lát sau các mục sẽ hiện trong ứng dụng. Việc cá nhân trong email chuyển tiếp thuộc về người nhận ban đầu của email đó."
    ]
   },
   {
    "id": "whatsapp",
    "q": "Làm sao để kết nối WhatsApp?",
    "a": [
     "Cài đặt > **WhatsApp** > Kết nối. WhatsApp mở ra với tin nhắn soạn sẵn có mã; bạn chỉ cần gửi đi (mã có hiệu lực trong một giờ). Sau đó bạn gửi cho Aloiz ảnh, tài liệu, văn bản và tin nhắn thoại, hoặc hỏi thẳng Aloiz. Tin nhắn chuyển tiếp và chữ bạn viết thêm được đọc cùng nhau. Bạn ngắt kết nối trong Cài đặt."
    ]
   },
   {
    "id": "telegram",
    "q": "Làm sao để kết nối Telegram?",
    "a": [
     "Cài đặt > **WhatsApp, Messenger và Telegram** > Kết nối Telegram. Telegram mở ra với bot Aloiz, bạn chỉ cần nhấn Start (liên kết có hiệu lực trong một giờ). Sau đó bạn gửi hoặc chuyển tiếp cho Aloiz ảnh, tài liệu, văn bản và tin nhắn thoại, hoặc đơn giản là hỏi Aloiz. Tin nhắn chuyển tiếp và chữ bạn viết thêm được đọc cùng nhau. Bạn ngắt kết nối trong Cài đặt."
    ]
   },
   {
    "id": "kalendar",
    "q": "Làm sao để đưa các mục vào lịch của tôi (Google, iPhone, Outlook)?",
    "a": [
     "Cài đặt > **Lịch trên điện thoại**. Chọn những gì bạn muốn: **Tất cả, chỉ Sự kiện hoặc chỉ Việc** (việc cần làm có ☐ trong tên). Sau đó:",
     "- **iPhone và Mac**: nhấn iPhone và Mac rồi xác nhận Đăng ký.",
     "- **Google Lịch**: chỉ thêm được lịch theo dõi trong trình duyệt (tốt nhất là trên máy tính). Aloiz sao chép địa chỉ, bạn dán vào “Từ URL”. Sau đó lịch cũng hiện trên điện thoại của bạn.",
     "Mẹo: thêm riêng Sự kiện và Việc rồi đặt cho mỗi loại một màu khác nhau.",
     "Bên dưới, bạn chọn gửi thêm những gì: ví dụ tắt bảo hành hoặc sinh nhật, bật thói quen hoặc ngày ốm. Điều này cũng áp dụng cho lịch bạn đã đăng ký."
    ]
   },
   {
    "id": "proc-se-zmena-v-google-kalendari",
    "q": "Vì sao thay đổi chưa hiện ngay trong Google Lịch?",
    "a": [
     "Google chỉ cập nhật các lịch theo dõi vài giờ một lần. Trong Aloiz thì thay đổi có ngay."
    ]
   },
   {
    "id": "muzu-zaznamy-upravovat-primo-v-google",
    "q": "Tôi có thể sửa các mục ngay trong Google Lịch không?",
    "a": [
     "Chưa được, lịch đó chỉ để xem. Bạn sửa trong Aloiz nhé."
    ]
   },
   {
    "id": "muzu-si-stahnout-kalendar-jako-soubor",
    "q": "Tôi có thể tải lịch về dưới dạng tệp không?",
    "a": [
     "Có: Cài đặt > Dữ liệu của tôi > Tải lịch (.ics)."
    ]
   }
  ]
 },
 {
  "id": "rodina",
  "title": "Gia đình và chia sẻ",
  "items": [
   {
    "id": "jak-pridam-cleny-rodiny",
    "q": "Làm sao để thêm thành viên gia đình?",
    "a": [
     "Menu ≡ > **Gia đình** > Thêm. Chọn màu, Người lớn hoặc Trẻ em, tên, các tên gọi khác (ở trường gọi bé là gì) và với các con thì thêm lớp và trường. Bạn điền càng nhiều, Aloiz càng nhận ra chính xác việc nào của ai."
    ]
   },
   {
    "id": "jak-pozvu-partnera",
    "q": "Làm sao để mời chồng hoặc vợ?",
    "a": [
     "Cài đặt > Chia sẻ gia đình > **Mời vào gia đình** > Chồng, vợ hoặc bố mẹ khác. Gửi liên kết hoặc mã QR cho người đó. Liên kết có hiệu lực 7 ngày và chỉ dùng được một lần. Người đó xem và sửa được mọi thứ, và có thể mời người khác."
    ]
   },
   {
    "id": "muzu-pozvat-babicku-nebo-chuvu-aby",
    "q": "Tôi có thể mời ông bà hoặc người trông trẻ chỉ để xem không?",
    "a": [
     "Có, bạn chọn **Người trông trẻ hoặc ông bà**. Họ có quyền **chỉ xem** và chỉ thấy những bé bạn chọn."
    ]
   },
   {
    "id": "jak-funguje-stridava-pece",
    "q": "Bố mẹ sống riêng cùng nuôi con thì dùng thế nào?",
    "a": [
     "Mời **bố hoặc mẹ kia ở nhà khác** và chọn những đứa con chung. Cả hai chỉ thấy và sửa được các mục của những bé đó; mọi thứ khác vẫn riêng của mỗi người. Có thể ngừng chia sẻ bất cứ lúc nào, và mỗi bên giữ một bản sao những gì đã ghi."
    ]
   },
   {
    "id": "musi-mit-kazdy-clen-rodiny-ucet",
    "q": "Mọi thành viên gia đình có cần tài khoản không?",
    "a": [
     "Không. Các con có mặt trong Aloiz với tư cách thành viên gia đình, không cần tài khoản. Chỉ những người bạn mời mới cần tài khoản."
    ]
   },
   {
    "id": "jak-poslu-akci-rodicum-kteri-aloize",
    "q": "Làm sao để gửi sự kiện cho phụ huynh không dùng Aloiz?",
    "a": [
     "Mở sự kiện > **Chia sẻ bằng liên kết**. Ai có liên kết sẽ thấy tên, ngày, địa điểm, ghi chú và đồ cần mang, nhưng không thấy tên các con. Họ có thể thêm sự kiện vào lịch của mình. Bạn tắt được liên kết này."
    ]
   },
   {
    "id": "jak-z-rodiny-odejdu-nebo-nekoho",
    "q": "Làm sao để rời gia đình hoặc xóa ai đó?",
    "a": [
     "Cài đặt > Chia sẻ gia đình > Rời gia đình, hoặc ở một thành viên chọn **Xóa khỏi gia đình**. Những gì người đó đã thêm vẫn ở lại."
    ]
   }
  ]
 },
 {
  "id": "upozorneni-a-pripominky",
  "title": "Thông báo và nhắc nhở",
  "items": [
   {
    "id": "upozorneni",
    "q": "Aloiz sẽ gửi cho tôi những thông báo nào?",
    "a": [
     "- **Buổi sáng** (7:00): hôm nay có gì.",
     "- **Buổi tối** (19:00): ngày mai có gì và cần chuẩn bị gì.",
     "- **Một ngày trước sự kiện** (18:00): còn việc gì chưa xong cho sự kiện đó.",
     "- **Chủ nhật** (18:00): tổng quan cho cả tuần.",
     "- **Nhắc nhở** cho từng mục. Bạn có thể hoãn lại và đánh dấu việc cần làm là đã xong ngay.",
     "- **Mục mới** từ email, WhatsApp và trường.",
     "Bạn bật hoặc tắt từng loại trong Cài đặt > Thông báo."
    ]
   },
   {
    "id": "jak-upozorneni-zapnu",
    "q": "Làm sao để bật thông báo?",
    "a": [
     "Cài đặt > Thông báo > **Bật thông báo** rồi cho phép trong trình duyệt. Bạn bật trên từng thiết bị muốn nhận. Dùng **Gửi thử** để kiểm tra xem thông báo có đến không."
    ]
   },
   {
    "id": "upozorneni-mi-nechodi-co-s-tim",
    "q": "Tôi không nhận được thông báo. Phải làm sao?",
    "a": [
     "Trong Cài đặt > Thông báo, nhấn **Không thấy gì hiện lên?** Aloiz sẽ cho bạn các bước đúng với điện thoại hoặc máy tính của bạn. Trên iPhone, phải mở Aloiz từ biểu tượng trên màn hình chính."
    ]
   },
   {
    "id": "jak-nastavim-pripominku-u-konkretni-veci",
    "q": "Làm sao để đặt nhắc nhở cho một việc cụ thể?",
    "a": [
     "Trong màn hình sửa mục, chọn **Nhắc nhở**: lúc bắt đầu, X phút/giờ trước, tối hôm trước, một tuần trước, chỉ trong tóm tắt buổi sáng, hoặc tùy chỉnh.",
     "Nhắc nhở riêng của một mục chỉ gửi đến tài khoản đã đặt nó; tóm tắt buổi sáng và buổi tối vẫn theo cài đặt riêng của từng thành viên."
    ]
   }
  ]
 },
 {
  "id": "dotazy-a-hledani",
  "title": "Hỏi Aloiz và tìm kiếm",
  "items": [
   {
    "id": "na-co-se-muzu-aloize-zeptat",
    "q": "Tôi có thể hỏi Aloiz những gì?",
    "a": [
     "Bất cứ điều gì về lịch và việc cần làm của bạn: “Khi nào Lan lại học bơi?”, “Tuần này tôi phải trả những khoản nào?”. Bạn có thể gõ, nói hoặc dùng WhatsApp. Mỗi câu trả lời tốn một Lojzík."
    ]
   },
   {
    "id": "jak-najdu-stary-zaznam-nebo-zpravu",
    "q": "Làm sao để tìm một mục hoặc tin nhắn cũ?",
    "a": [
     "Nhấn vào kính lúp ở dưới cùng. Aloiz tìm trong các mục sắp tới và đã qua, cả trong tin nhắn và ảnh đã tải lên."
    ]
   }
  ]
 },
 {
  "id": "soukromi-a-data",
  "title": "Dữ liệu và quyền riêng tư",
  "items": [
   {
    "id": "data",
    "q": "Ai thấy dữ liệu của tôi?",
    "a": [
     "Chỉ bạn và những người bạn mời vào gia đình (ông bà và người trông trẻ chỉ thấy những bé bạn chọn cho họ)."
    ]
   },
   {
    "id": "kde-jsou-data-ulozena",
    "q": "Dữ liệu được lưu ở đâu?",
    "a": [
     "Trên máy chủ trong Liên minh châu Âu (Frankfurt, dịch vụ Supabase)."
    ]
   },
   {
    "id": "cte-moje-zpravy-umela-inteligence-uci",
    "q": "Trí tuệ nhân tạo có đọc tin nhắn của tôi không? AI có học từ đó không?",
    "a": [
     "AI (Claude của Anthropic) chỉ đọc ảnh, PDF, văn bản hoặc email vào đúng lúc đọc, để chọn ra ngày giờ và việc cần làm. Anthropic không dùng nội dung của bạn để huấn luyện mô hình."
    ]
   },
   {
    "id": "jsou-moje-fotky-a-e-maily",
    "q": "Ảnh và email của tôi có được mã hóa không?",
    "a": [
     "Có. Nội dung gốc của email và tin nhắn, ghi chú của bạn, ảnh và PDF, chúng mình chỉ lưu ở dạng mã hóa bằng khóa được tạo trên thiết bị của bạn và không bao giờ rời khỏi đó. Không ai khác mở được, kể cả chúng mình. Sự kiện và việc cần làm không được mã hóa, để có thể chia sẻ với gia đình, gửi trong thông báo và vào lịch của bạn.",
     "Ngoại lệ: giấy tờ trong các mô-đun Hóa đơn, Gói đăng ký và Ô tô không được mã hóa bằng khóa trên thiết bị và được lưu cho đến khi bạn xóa, để gia đình bạn cũng mở được.",
     "Lưu ý: nếu bạn xóa dữ liệu trình duyệt hoặc đổi điện thoại, bạn sẽ không mở được các nguồn cũ. Các mục lấy từ đó vẫn còn."
    ]
   },
   {
    "id": "jak-dlouho-fotky-a-e-maily",
    "q": "Chúng mình giữ ảnh và email bao lâu?",
    "a": [
     "Chỉ khi còn cần. Nguồn tự xóa một ngày sau khi sự kiện cuối cùng tạo từ nó kết thúc, còn với việc cần làm là sau khi việc đã xong. Nguồn không còn mục nào sẽ bị xóa sau 30 ngày. Ngoài ra, dịch vụ Postmark (nhận email) giữ email chuyển tiếp 45 ngày để chống thư rác."
    ]
   },
   {
    "id": "muzu-si-stahnout-svoje-data",
    "q": "Tôi có thể tải dữ liệu của mình không?",
    "a": [
     "Có: Cài đặt > **Dữ liệu của tôi** > Tải tất cả (JSON) hoặc tải lịch (.ics)."
    ]
   },
   {
    "id": "jak-zrusim-ucet",
    "q": "Làm sao để xóa tài khoản?",
    "a": [
     "Cài đặt > Tài khoản > **Xóa tài khoản**. Mọi thứ sẽ bị xóa (gia đình, các mục, ảnh, email, cài đặt) và không thể hoàn tác.",
     "**Lưu ý:** xóa tài khoản không hủy gói đăng ký trên Google Play. Nếu bạn có gói trả phí, hãy hủy trước trong Google Play > Thanh toán và gói thuê bao, nếu không bạn vẫn tiếp tục bị trừ tiền."
    ]
   },
   {
    "id": "kde-najdu-cele-zasady",
    "q": "Tôi tìm toàn bộ chính sách ở đâu?",
    "a": [
     "Trên các trang **Quyền riêng tư** (aloiz.eu/soukromi) và **Điều khoản sử dụng** (aloiz.eu/podminky)."
    ]
   }
  ]
 },
 {
  "id": "cena",
  "title": "Miễn phí những gì và trả phí những gì",
  "items": [
   {
    "id": "zdarma",
    "q": "Aloiz có miễn phí không?",
    "a": [
     "Có. Những thứ miễn phí: lịch, việc cần làm, danh sách, gia đình và chia sẻ, thông báo, kết nối trường học, căng tin, email, WhatsApp và lịch, nhập tay. Chỉ việc dùng trí tuệ nhân tạo (Lojzík) là có giới hạn.",
     "Các gói trả phí gồm mô-đun **Hóa đơn và Thói quen** (mọi gói) và **Chi tiêu, Gói đăng ký, Ô tô, Nhật ký, Tiền tiêu vặt, Thời khóa biểu và Theo dõi hạn giấy tờ** (từ gói Gia đình).",
     "**Thẻ khách hàng** và **sinh nhật, ngày kỷ niệm** cũng miễn phí."
    ]
   },
   {
    "id": "testovaci-obdobi",
    "q": "Vì sao bây giờ mọi mô-đun đều miễn phí?",
    "a": [
     "Hiện chúng mình đang thử nghiệm Aloiz, nên **đến ngày 5/1/2027** ai cũng được dùng miễn phí mọi mô-đun, kể cả mô-đun trả phí. Sau đó áp dụng theo gói. Những gì bạn đã lưu vẫn đọc được dù không trả phí. Số Lojzík không thay đổi."
    ]
   },
   {
    "id": "lojzici",
    "q": "Lojzík là gì?",
    "a": [
     "Lojzík là một lần dùng AI: đọc ảnh, tài liệu, văn bản, tin nhắn thoại hoặc email, hoặc trả lời một câu hỏi. Bạn được tặng **4 Lojzík mỗi tháng**. Lojzík hằng tháng không dùng hết sẽ mất vào cuối tháng. Bạn xem còn bao nhiêu và AI đã làm gì trong Cài đặt > Các gói và Lojzík."
    ]
   },
   {
    "id": "co-se-nepocita-jako-lojzik",
    "q": "Những gì không tính là Lojzík?",
    "a": [
     "Nhập tay và sửa, lần tải từ trường mà Aloiz không tìm thấy gì, và việc nhận biết đó là câu hỏi hay mục mới."
    ]
   },
   {
    "id": "co-se-stane-kdyz-mi-lojzici",
    "q": "Khi tôi hết Lojzík thì sao?",
    "a": [
     "Aloiz vẫn chạy nhưng không có AI: mọi thứ khác vẫn hoạt động, chỉ có mục mới là bạn tự nhập. Email chuyển tiếp được lưu vào Lưu trữ mà không đọc, và tin nhắn của trường sẽ chờ. Lojzík mới có vào đầu tháng sau. Bạn cũng có thể mua thêm hoặc chuyển lên gói cao hơn trong **Cài đặt > Các gói và Lojzík** (trong ứng dụng Aloiz từ Google Play)."
    ]
   },
   {
    "id": "tarify",
    "q": "Có những gói trả phí nào?",
    "a": [
     "Bạn mua gói trong ứng dụng Aloiz từ Google Play, ở **Cài đặt > Các gói và Lojzík**. Sau đó gói có hiệu lực ở mọi nơi bạn đăng nhập bằng cùng tài khoản, kể cả trên web và iPhone.",
     "- **Miễn phí**: 0 CZK, 4 Lojzík mỗi tháng",
     "- **Tiêu chuẩn**: 49 CZK mỗi tháng hoặc 490 CZK mỗi năm, 25 Lojzík mỗi tháng (chỉ cho bạn)",
     "- **Gia đình**: 89 CZK mỗi tháng hoặc 890 CZK mỗi năm, 50 Lojzík mỗi tháng (cho cả gia đình)",
     "- **Gia đình+**: 199 CZK mỗi tháng hoặc 1.990 CZK mỗi năm, 500 Lojzík mỗi tháng (cho cả gia đình, với giới hạn sử dụng hợp lý tối đa 20 Lojzík mỗi ngày)",
     "**Ưu đãi ra mắt:** ai đăng ký đến hết **30 tháng 6 năm 2027** được trả tháng đầu chỉ bằng một phần tư giá: Tiêu chuẩn 12 CZK, Gia đình 22 CZK, Gia đình+ 50 CZK. Ưu đãi áp dụng cho gói hằng tháng, một lần cho mỗi người đăng ký mới. Từ tháng thứ hai bạn trả giá thông thường.",
     "Giá đã bao gồm thuế GTGT. Trả hằng năm = tặng 2 tháng. Lojzík của gói được làm mới mỗi tháng, phần không dùng hết sẽ mất vào cuối tháng. Với Gia đình+, giới hạn sử dụng hợp lý giúp không ai lạm dụng AI: gia đình dùng được tối đa 20 Lojzík trong một ngày, ngày hôm sau lại có 20, cho đến khi dùng hết 500 Lojzík của tháng. Với cách dùng bình thường trong gia đình, bạn sẽ không chạm đến giới hạn này.",
     "**Quà tặng kèm mọi gói trả phí: Hóa đơn và theo dõi bảo hành.** Chụp hoặc chuyển tiếp hóa đơn, Aloiz sẽ lưu lại, cộng các khoản chi và nhắc bạn một tháng trước khi hết bảo hành. Đọc một hóa đơn tốn một Lojzík. Với Gia đình và Gia đình+, cả gia đình đều có Hóa đơn. Khi gói kết thúc, bạn vẫn xem được các hóa đơn đã lưu, chỉ là Aloiz không đọc hóa đơn mới nữa.",
     "**Thói quen trong mọi gói trả phí.** Tập thể dục, đọc sách hay uống nhiều nước hơn: Aloiz nhắc, bạn đánh dấu và xem tiến triển. Đánh dấu không tốn Lojzík nào.",
     "**Từ gói Gia đình trở lên, đầy đủ mục Chi tiêu.** Bạn thấy ở cùng một nơi thu vào bao nhiêu, chi ra bao nhiêu và chi cho gì. Gói đăng ký (Netflix) và các khoản định kỳ (năng lượng, điện thoại) có tổng riêng. Các khoản chi lấy từ hóa đơn và những việc đã trả tiền; phần còn lại bạn nhập tay hoặc tải sao kê ngân hàng dạng CSV hoặc PDF. Bạn có thể thêm danh mục riêng bên cạnh các danh mục có sẵn. Mỗi sao kê có thể có tối đa 500 giao dịch và 60 trang với Gia đình, và tối đa 1.500 giao dịch và 100 trang với Gia đình+."
    ]
   },
   {
    "id": "sdili-se-lojzici-s-rodinou",
    "q": "Lojzík có dùng chung với gia đình không?",
    "a": [
     "Với gói Tiêu chuẩn, Lojzík chỉ dành cho tài khoản trả tiền. Với Gia đình và Gia đình+, mọi người lớn có toàn quyền trong gia đình dùng chung một quỹ. Ông bà và người trông trẻ (chỉ xem) không dùng AI. Nhà bên kia khi cùng nuôi con có gói riêng."
    ]
   },
   {
    "id": "muzu-si-lojziky-dokoupit-bez-predplatneho",
    "q": "Tôi có thể mua Lojzík mà không cần gói đăng ký không?",
    "a": [
     "Có, **10 Lojzík giá 39 CZK** mua một lần trong ứng dụng Aloiz từ Google Play. Lojzík mua thêm **không hết hạn**. Aloiz dùng Lojzík hằng tháng trước, sau đó mới dùng Lojzík mua thêm."
    ]
   },
   {
    "id": "jak-se-plati-a-jak-predplatne",
    "q": "Thanh toán thế nào và làm sao để hủy gói đăng ký?",
    "a": [
     "Qua Google Play. Gói đăng ký **tự động gia hạn** (gói tháng vào mỗi tháng, gói năm vào mỗi năm) cho đến khi bạn hủy. Bạn hủy bất cứ lúc nào trong Google Play > Thanh toán và gói thuê bao. Khi đó gói còn hiệu lực đến hết thời gian đã trả tiền, sau đó bạn chuyển về Miễn phí và dữ liệu vẫn còn. Bạn đổi sang gói khác trong **Cài đặt > Các gói và Lojzík**; phần thời gian đã trả tiền còn lại sẽ được tính vào."
    ]
   },
   {
    "id": "vraceni-penez",
    "q": "Tôi có được hoàn tiền không?",
    "a": [
     "Việc hoàn tiền cho các giao dịch mua trên Google Play do Google xử lý theo quy định của họ. Trong vòng 48 giờ sau khi mua, bạn có thể yêu cầu trực tiếp trên Google Play (play.google.com > Lịch sử đặt hàng). Sau đó, hãy viết cho chúng mình (menu ≡ > phong bì Liên hệ với mình), chúng mình xem xét từng yêu cầu."
    ]
   },
   {
    "id": "kdyz-platce-odejde",
    "q": "Nếu người trả tiền cho gói rời gia đình hoặc xóa tài khoản thì sao?",
    "a": [
     "Những người khác trong gia đình trở về Miễn phí (4 Lojzík mỗi tháng) và dữ liệu của họ vẫn còn. Tuy nhiên, gói đăng ký trên Google Play vẫn chạy cho đến khi người trả tiền hủy trong Google Play > Thanh toán và gói thuê bao."
    ]
   },
   {
    "id": "prijdu-o-data-kdyz-prestanu-platit",
    "q": "Nếu ngừng trả tiền, tôi có mất dữ liệu không?",
    "a": [
     "Không. Dữ liệu của bạn vẫn còn; bạn chỉ trở về 4 Lojzík mỗi tháng. Lojzík mua thêm vẫn là của bạn."
    ]
   }
  ]
 },
 {
  "id": "bez-registrace",
  "title": "Dùng thử không cần đăng ký",
  "items": [
   {
    "id": "zkouska",
    "q": "Tôi có thể dùng thử Aloiz mà không đăng ký không?",
    "a": [
     "Có. Bạn chỉ cần mở aloiz.vercel.app là vào thẳng ứng dụng. Bạn xem được mọi thứ, và **Aloiz sẽ đọc miễn phí cho bạn một ảnh hoặc một tin nhắn**."
    ]
   },
   {
    "id": "co-na-zkousku-jde-a-co",
    "q": "Bản dùng thử làm được gì và không làm được gì?",
    "a": [
     "Khi dùng thử, bạn gửi được tin nhỏ hơn: 1 ảnh, PDF tối đa 1,5 MB hoặc văn bản tối đa 4.000 ký tự. Thông báo, gia đình, trường học, bữa trưa, WhatsApp và các tính năng khác chỉ hoạt động sau khi đăng ký."
    ]
   },
   {
    "id": "co-se-stane-s-tim-co",
    "q": "Những gì tôi đã thử sẽ ra sao?",
    "a": [
     "Sau khi đăng ký, mọi thứ được giữ lại. Nếu không đăng ký, những gì bạn đã thử sẽ tự xóa trong vòng 24 giờ kể từ khi bắt đầu, kể cả ảnh và tài liệu đã tải lên. Bạn có thể kết thúc và xóa bản dùng thử ngay trong Cài đặt."
    ]
   },
   {
    "id": "jak-se-zaregistruju",
    "q": "Làm sao để đăng ký?",
    "a": [
     "Nhấn **Đăng ký** (hoặc Đăng ký miễn phí) rồi tiếp tục với Google hoặc email. Đăng ký miễn phí và bạn có 4 Lojzík mỗi tháng."
    ]
   },
   {
    "id": "uz-mam-ucet-prenese-se-do",
    "q": "Tôi đã có tài khoản. Bản dùng thử có chuyển sang đó không?",
    "a": [
     "Không. Nếu bạn đăng nhập vào tài khoản có sẵn khi đang dùng thử, những gì bạn đã thử sẽ không chuyển sang."
    ]
   }
  ]
 },
 {
  "id": "ucet",
  "title": "Tài khoản và đăng nhập",
  "items": [
   {
    "id": "jak-se-prihlasim",
    "q": "Làm sao để đăng nhập?",
    "a": [
     "Bằng Google, hoặc bằng email: bạn nhập địa chỉ rồi nhấn vào liên kết nhận được. Không có mật khẩu nào phải nhớ."
    ]
   },
   {
    "id": "odkaz-mi-neprisel",
    "q": "Tôi không nhận được liên kết.",
    "a": [
     "Bạn xem trong thư mục thư rác hoặc quảng cáo nhé. Sau một phút bạn có thể gửi liên kết mới."
    ]
   },
   {
    "id": "jak-zmenim-jazyk",
    "q": "Làm sao để đổi ngôn ngữ?",
    "a": [
     "Ở dưới cùng menu ≡ (quả địa cầu) hoặc trong Cài đặt > Ngôn ngữ. Các mục mới đọc và thông báo cũng sẽ dùng ngôn ngữ đã chọn."
    ]
   },
   {
    "id": "jak-nahlasim-chybu-nebo-poslu-napad",
    "q": "Làm sao để báo lỗi hoặc gửi ý tưởng?",
    "a": [
     "Ở dưới cùng menu ≡, nhấn vào phong bì **Liên hệ với mình**, hoặc viết đến support@aloiz.eu. Chúng mình đọc mọi tin nhắn."
    ]
   }
  ]
 }
];
export default FAQ;
