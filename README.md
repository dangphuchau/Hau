# Thiết kế hệ thống tưới tự động

Ứng dụng chạy trong trình duyệt để thiết kế, tính toán và mô phỏng hệ thống tưới gia đình: ban công, trong nhà, sân thượng, sân vườn.
Gồm các thẻ:

| Thẻ | Làm gì |
| --- | --- |
| **Tính nhanh** | Nhập nguồn nước, ống chính, các nhánh béc, khu và giờ hẹn. Ra áp và lưu lượng từng béc, điểm làm việc của bơm, cột áp cần có, thời gian tưới, nước, điện, vật tư. |
| **Thiết kế** | Mặt bằng, mặt đứng và mô phỏng 3D trong cùng một thẻ, chung một mô hình như SketchUp: chọn bố cục một, hai hoặc ba khung; vẽ hoặc sửa ở khung nào thì hai khung kia cập nhật ngay. Chi tiết ở mục *Thẻ Thiết kế* bên dưới. Bên phải có bảng **Thuộc tính**, **Bảng tính** (từng bước tính áp, lưu lượng với số của bản vẽ), **Kết quả**, **Phụ kiện**, **Tầng**; bên dưới là **bảng khối lượng sửa được**. |
| **Sơ đồ nguyên lý** | Nguồn → bơm → lọc, van → ống góp → van từng khu → nhánh → khởi thủy, dây nối → béc → bịt cuối; dây điều khiển từ bộ hẹn giờ tới rơ-le bơm, van, cảm biến. Lấy từ mặt bằng hoặc từ thẻ tính nhanh. |
| **Mô phỏng 3D** (trong thẻ Thiết kế) | Dựng bản vẽ thành 3D (three.js tải từ cdnjs). Hạt nước theo kiểu béc (phun mưa, xoay tia, cánh đập, phun sương, nhỏ giọt, sủi gốc) với tầm phun theo áp. Bản đồ lượng nước đã tưới (mm), tiến độ từng vùng và thời gian còn lại. Ánh sáng trời, bóng mềm, vân cỏ, đất, gạch lát, cây nhiều cụm lá, chậu đất nung có vành theo cỡ chậu. **Thiết kế trực tiếp trên 3D** như SketchUp/Revit: chọn, dời theo trục, xoay, nâng hạ, sao chép, xóa, vẽ ống, đặt béc, đặt cây/chậu, đo, mặt cắt, khung nhìn trên/trước/phải/song song (chi tiết ở mục *Thẻ Thiết kế*). |
| **Bộ hẹn giờ** | Mô phỏng bộ điều khiển các hãng phổ biến ở Việt Nam (Orbit B-hyve, Easy-Dial; Hunter X-Core, Hydrawise, NODE; Rain Bird ESP-TM2, RZXe; Gardena; Galcon; Tuya / Sonoff; timer cơ, điện tử, chu kỳ giây). Giới hạn số khu, chương trình, giờ bắt đầu, bước phút đúng theo máy; % theo mùa, cảm biến mưa, hoãn mưa, tưới tay; màn hình LCD, nhật ký, lịch tuần, nước và điện mỗi tháng; kiểm tra tương thích van (24VAC, 220V, 9V chốt, van gắn vòi) và bơm. |
| **Thư viện** | Hơn 60 béc, 60 máy bơm, 30 loại ống, 30 bộ hẹn giờ, 60 van/lọc/cảm biến của các hãng Việt Nam (Bình Minh, Tiền Phong, Đệ Nhất, Dekko, MIHA, CADIVI…), Trung Quốc, Đài Loan, Nhật, Hàn, Thái, Israel (Netafim, Rivulis, NaanDanJain, Galcon, Bermad), Mỹ (Rain Bird, Hunter, Toro, Orbit, Rachio, Senninger, Franklin), Úc (Holman, Pope, Antelco, Davey), châu Âu (Gardena, Irritec, Pedrollo, Pentax, Grundfos, Wilo…). Lọc theo xuất xứ và hãng. **Sửa** thông số và giá của thiết bị có sẵn (khôi phục được), **nhân bản** hoặc **thêm thiết bị mới**, sửa giá họ phụ kiện; lưu trong trình duyệt, tính lại ngay ở mọi thẻ. Lưu thư viện ra tệp JSON và nhập lại (gộp hoặc thay). |
| **In bản vẽ** | Nút *In bản vẽ…* mở hộp thoại có xem trước: khổ **A4, A3, A2**, ngang hoặc dọc; tỉ lệ tự động (tỉ lệ chuẩn lớn nhất vừa khung), vừa khít khổ hoặc chọn 1:5…1:2000; in **nổi bật hệ thống** (mặc định: ống, phụ kiện, béc, thiết bị in đen và vẽ trên cùng; tường, vùng, cây, minh họa in xám nhạt nên không che thiết bị), **màu, thang xám hoặc đen trắng**; nét in mảnh theo mm (khung 0,5, ống chính 0,5, ống nhánh 0,35, dây béc 0,2, tường 0,25, kích thước 0,13, vùng phun 0,09…) sửa được và chỉnh độ đậm chung; **cỡ chữ in theo mm từ 1 đến 5 mm** (nút nhanh 1 · 1,8 · 2,5 · 3,5 · 5 mm hoặc theo khổ: A4 2 mm, A3 2,5 mm, A2 3 mm) — khung tên, cột chú thích giãn theo cỡ chữ, chữ trong ô tự xuống dòng hoặc thu vừa ô; **phông chữ bản vẽ** chọn được: Be Vietnam Pro, Inter, Montserrat, Manrope, Plus Jakarta Sans, Lexend, Arimo (thay Helvetica/Arial), Roboto, Tomorrow (kiểu kỹ thuật số) — nhúng vào SVG, PDF, ảnh PNG; nội dung cột chú thích, thông số dàn đều theo chiều cao khung; bật tắt cột chú thích, thông số. Khung tên kiểu hồ sơ Việt Nam sửa được: đơn vị thiết kế, chủ đầu tư, công trình, địa điểm, tên bản vẽ, chủ trì, thiết kế, kiểm tra, tỉ lệ, khổ, ngày, bản vẽ số, lần sửa, ghi chú (lưu cùng bản vẽ). Xuất SVG, PDF đúng khổ, hoặc in thẳng ra máy in. |
| **Word, Excel** | Thuyết minh Word và bảng khối lượng Excel dùng phông **Times New Roman cỡ 13** cho toàn bộ nội dung (tiêu đề phân biệt bằng chữ đậm, màu); Word khổ A4 ngang, lề trái 3 cm, các lề khác 2 cm, giãn dòng 1,2, bảng vừa bề ngang trang; Excel cột nới theo cỡ chữ, in vừa bề ngang trang. |
| **Xuất hồ sơ** | Ở thẻ Thiết kế: bản vẽ **SVG** vector theo khổ đã chọn khi in, có khung tên, chú thích, thước tỉ lệ, mũi tên bắc; **PDF** hồ sơ (mặt bằng và sơ đồ vector, bảng khối lượng, béc, vùng tưới, lưu ý; phông tiếng Việt nhúng sẵn); **Word** thuyết minh (.docx, hình vẽ kèm bản SVG vector); **Excel** khối lượng (.xlsx, cột thành tiền là công thức, cộng nhân công và VAT sửa được; thêm các trang béc, ống, vùng tưới, thông số); CSV. Ở thẻ Sơ đồ nguyên lý: SVG, PDF, PNG. Ở thẻ Tính nhanh: Excel, CSV. |

## Chạy

Phục vụ thư mục bằng một máy chủ tĩnh bất kỳ (ví dụ `python3 -m http.server`) rồi mở `index.html`.
Mọi thẻ trừ 3D chạy không cần mạng; thẻ 3D cần tải three.js r128 từ cdnjs. Xuất PDF, Word, Excel tải JSZip, jsPDF, jspdf-autotable, svg2pdf.js từ jsDelivr ở lần bấm đầu; xuất SVG, CSV không cần mạng. Dữ liệu tự lưu trong trình duyệt.

Kiểm thử mô hình (Node ≥ 18):

```bash
npm test
```

## Tệp

| Tệp | Nội dung |
| --- | --- |
| `catalog.js` | Thư viện thiết bị: ống, họ phụ kiện và tên phụ kiện theo cỡ, béc, bơm, bộ hẹn giờ, van, cảm biến, nguồn nước, bồn, nhu cầu nước của cây. |
| `brands.js` | Thư viện mở rộng theo hãng và xuất xứ (ống, béc, bơm, bộ hẹn giờ, van, lọc, cảm biến). Thông số, giá là giá trị tham khảo. |
| `tuoicay.js` | Thiết bị theo danh mục tuoicay.com (béc, bộ điều khiển Galcon/Orbit, bơm, ống, lọc, van, cảm biến, phụ kiện, bộ tưới trọn gói, dụng cụ, vòi xịt, tủ điện). Mỗi thiết bị có `src`, `url`, `note` (thông số ghi trên trang) để nhận ra khi chọn; lọc riêng bằng ô “Chỉ hàng tuoicay.com”. |
| `shapes.js` | Hình vùng tưới: đa giác, chữ nhật, tròn, hình quạt, vành khuyên, elip, đường cong trơn (Catmull-Rom), vẽ tay (rút gọn Ramer–Douglas–Peucker), dải theo tuyến, lỗ khoét. Vùng giữ `pts` (đa giác) và `shape` (tham số để sửa bằng tay nắm). |
| `plants.js` | Thư viện cây đặt trên mặt bằng: chậu, chậu treo, lan, bonsai, hoa, rau, cây ăn trái, cau, trúc, hàng rào, cỏ. Tán, chiều cao, vùng rễ, lượng nước/ngày, béc gợi ý. |
| `building.js` | Dựng nhanh nhà nhiều tầng: tầng, ống đứng trong hộp kỹ thuật, mỗi ban công một khu (van điện từ, van giảm áp), béc theo chậu, phun sương, tự chọn bơm theo cột áp. |
| `design.js` | Bố cục thẻ Thiết kế (mặt bằng / mặt đứng / 3D, hai hoặc ba khung), khung đang thao tác. |
| `plan.js` | Khung mặt bằng: bắt điểm kiểu SketchUp, chèn điểm vào ống, chọn nhiều, Dời, Kéo đẩy, ô kích thước, bố trí béc và cây tự động, thuộc tính. |
| `elevation.js` | Khung mặt đứng liên kết mặt bằng: chiếu 4 hướng, mặt cắt kéo được trên mặt bằng, chọn/dời/vẽ ống/đặt béc, thiết bị, cây ở đúng cao độ, kéo sàn tầng, thẻ Tầng, dựng nhanh nhà nhiều tầng, xuất SVG/PDF theo khổ in. |
| `layout.js` | Bố trí tự động: béc phun theo góc–cạnh–lưới tam giác/vuông, hàng nhỏ giọt né lỗ khoét, cây theo lưới/so le/hàng/viền, nối ống theo cây khung nhỏ nhất. |
| `calc.js` | Thẻ “Bảng tính”: nguồn, bơm, điểm làm việc, đường nước tới béc (Q, v, Re, λ, h<sub>f</sub> từng đoạn), cân bằng năng lượng, độ đồng đều, thời gian tưới, cấp nước lên bồn. |
| `boq.js` | Bảng khối lượng sửa được: tên, ĐVT, số lượng, đơn giá, ẩn dòng, thêm dòng tự do hoặc từ thư viện, hao hụt ống, nhân công, VAT; dùng cho xuất Excel/Word/CSV. |
| `userlib.js` | Thư viện của người dùng: sửa, thêm, xóa, khôi phục, nhập/xuất JSON; lưu `localStorage`, áp thẳng vào thư viện chung. |
| `scene.js` | Thư viện minh họa cảnh quan: ký hiệu mặt bằng, mặt đứng, khối 3D theo kích thước thật. |
| `materials.js` | Vật liệu tường (vữa trát, sơn, gạch đỏ, gạch block, bê tông, đá ốp, gạch men, gỗ, kính): hoa văn theo mét cho mặt bằng/mặt đứng, vân 3D; hình học ô cửa trên tường. |
| `house.js` | Dựng nhanh công trình: nhà phố, biệt thự sân vườn, chung cư (tường, cửa, ban công, hộp kỹ thuật, mái, sân vườn, vùng tưới gợi ý). |
| `sceneui.js` | Thẻ Cảnh quan: lọc, tìm, xem mặt bằng/mặt đứng, bấm đặt, kéo thả. |
| `project.js` | Quản lý dự án: nhiều dự án trong trình duyệt, tạo mới, mở, đổi tên, nhân bản, xóa, tự lưu, xuất/nhập tệp `.tuoi.json`. |
| `print.js` | Hộp thoại in bản vẽ: chọn khổ, hướng, tỉ lệ, màu, nét, khung tên (bật/tắt), cách thể hiện hệ thống (ký hiệu, phóng ký hiệu, ghi chú mũi tên, vùng phun, đầu kích thước); xem trước vector; xuất SVG/PDF, in. |
| `symbols.js` | Ký hiệu quy ước một nét cho bản in: phụ kiện ống (tê, co, bịt, nối giảm, nối ren, van, ống đứng lên/xuống), béc (phun cố định tô theo góc, phun xoay, nhỏ giọt, sủi, phun sương), thiết bị (nguồn, bơm, lọc, van điện từ, van tay, van một chiều, van giảm áp, đồng hồ, bộ châm phân, rơ-le áp, bình tích áp, van xả khí, phao, bộ hẹn giờ, cảm biến) theo cách thể hiện của TCVN 4036:1985, ISO 4067-1, ISO 14617-8. |
| `export.js` | Dựng tờ bản vẽ A4–A2 (khung tên, chú thích, nét in, màu/xám/đen trắng), xuất SVG, PDF, DOCX, XLSX, CSV, PNG. Excel và Word tự ghi theo chuẩn Office Open XML (đóng gói bằng JSZip). |
| `fonts/` | Be Vietnam Pro, Inter, Montserrat, Manrope, Plus Jakarta Sans, Lexend, Arimo, Roboto, Tomorrow (bản cắt gọn chữ Latin + tiếng Việt; SIL OFL 1.1, xem `fonts/OFL.txt`) dùng cho bản vẽ in, PDF, SVG. |
| `model.js` | Mô hình thủy lực theo nhánh (thẻ Tính nhanh) và lịch tưới. Dùng được trong trình duyệt (`window.TuoiModel`) và Node. |
| `network.js` | Mô hình mạng ống vẽ trên mặt bằng: dựng đồ thị, chia khu theo van, giải áp/lưu lượng, phụ kiện tự động, bóc vật tư, tóm tắt cho sơ đồ nguyên lý. |
| `index.html`, `app.js` | Khung giao diện, chuyển thẻ, đồng hồ mô phỏng chung. |
| `quickart.js` | Diễn họa SVG có hoạt ảnh nước cho các mẫu lắp đặt ban công, sân vườn. |
| `ui.js` | Hiệu ứng giọt nước cho nút, thẻ, mục chọn (vệt sáng theo con trỏ, giọt lan khi nhấn, nảy nhẹ). |
| `quick.js`, `schematic.js`, `view3d.js`, `controller.js`, `library.js` | Giao diện các thẻ còn lại, khung 3D. |
| `test/*.test.js` | Kiểm tra cân bằng khối lượng, năng lượng, điểm làm việc, van giảm áp, lịch tưới; mạng ống khớp mô hình nhánh, phụ kiện, khu van, bồn mái tự chảy; dữ liệu thư viện các hãng hợp lệ; sửa/thêm/khôi phục/nhập-xuất thư viện người dùng. |

### Mạng ống trên mặt bằng (`network.js`)

- Mỗi ống là đường gấp khúc với đỉnh (x, y, z). Ống được cắt tại đỉnh ống khác, tại thiết bị và tại chân dây nối béc; các điểm trùng (trong 2 cm, lệch cao độ ≤ 0,15 m) gộp thành một nút.
- Béc nối vào đoạn ống gần nhất (khoảng cách tính cả chênh cao, để béc chậu dưới sàn không bị gắn vào ống treo trên giàn). Dây nối: 4/7 mm cho béc nối gai, 6 mm cho béc cắm nhanh, béc ren lắp thẳng trên tê ren.
- Mỗi phần mạng nối liền là một hệ riêng; gốc của hệ theo thứ tự bơm > bồn > thủy cục > vòi > giếng. Nguồn khác nằm giữa hệ được tính như van (đồng hồ, van vòi). Ống có đầu cụt ở miệng bồn là ống cấp vào bồn. Cây BFS từ gốc; mạch vòng bị mở và có cảnh báo. Van điện từ chia khu: mọi nút phía sau van thuộc khu của van.
- Giải lặp quét ngược (cộng lưu lượng béc từ ngọn về gốc) và quét xuôi (trừ ma sát Darcy–Weisbach, tổn thất thiết bị `dp·(q/q0)²`, chênh cao, van giảm áp kẹp áp), có giảm chấn. Nguồn: đường đặc tính bơm trừ độ cao hút, nước máy `P = P₀(1 − (Q/Qmax)²)`, bồn tự chảy theo cột nước.
- Phụ kiện: 1 ống ở nút → bịt (hoặc nối ren nếu có thiết bị), 2 ống cùng cỡ gấp > 20° → co, khác cỡ → nối giảm, ống dây nhỏ với ống lớn → khởi thủy, 3 ống → tê / tê giảm, 4 ống → thập.
- Thời gian tưới vùng: cường độ = Σ lưu lượng béc trong vùng / diện tích (mm/h); phút = nhu cầu mm / cường độ × 60.

## Thẻ Tính nhanh: mẫu lắp đặt

Mỗi lần mở app, thẻ Tính nhanh bắt đầu lại từ đầu (nước máy, một nhánh trống). Dự án đã lưu vẫn mở lại được qua nút Dự án.
Thư viện mẫu có diễn họa, lọc theo Ban công / Sân vườn:

- Ban công: chậu sàn + chậu treo (bơm 12V từ xô), nước máy + timer gắn vòi + phun sương lan, chung cư cao tầng (van giảm áp, WiFi), rau sạch thùng xốp (dây nhỏ giọt 16 mm).
- Sân vườn: bãi cỏ pop-up 2 khu van điện, vườn hoa + bụi hàng rào, cây ăn trái bơm hỏa tiễn + sủi gốc, sân thượng bơm đặt tầng trệt đẩy cao 9 m.

Giao diện dùng 6 màu phối (xanh than, xanh ngọc, xanh lá, vàng nắng, san hô, tím oải hương), chữ Be Vietnam Pro đậm có màu chuyển sắc, nút và thẻ dạng kính có hiệu ứng giọt nước khi nhấn; tôn trọng tùy chọn giảm chuyển động của hệ điều hành.

## Thẻ Thiết kế

**Bố cục.** Nút *Khung nhìn*: Mặt bằng, Mặt đứng, 3D, Mặt bằng + Mặt đứng, Mặt bằng + 3D, Cả ba. Khung đang thao tác có viền màu; phím tắt và ô kích thước tác động lên khung đó.

**Bắt điểm (như SketchUp).** Điểm cuối, đỉnh ống, thiết bị, gốc cây, góc tường (xanh lá); trung điểm (xanh lơ); giao điểm; trên cạnh ống / tường / vùng (cam); theo trục X (đỏ), Y (xanh lá), Z (xanh dương); đường gióng thẳng hàng với điểm khác (chấm tím); lưới. Đặt thiết bị (van, lọc, bơm…) lên ống thì ống được **chèn điểm nối** ngay tại đó; vẽ ống mới chạm thân ống cũ thì tạo tê.

**Dời, nhân bản, kéo đẩy, ô kích thước.** Chọn rồi kéo, hoặc phím M (Ctrl để nhân bản): ống nối vào thiết bị và béc đi theo (tắt bằng ô *Kéo theo ống, thiết bị nối*). Kéo khung chọn: trái → phải chọn trọn, phải → trái chọn chạm. Kéo đẩy (U): cạnh vùng, bán kính vòng tròn, bề rộng dải, tường. Gõ số rồi Enter khi đang vẽ hoặc ngay sau thao tác: chiều dài theo hướng con trỏ, `a;b` cho kích thước chữ nhật hoặc dời theo x;y, bán kính, khoảng dời chính xác; sau khi nhân bản gõ `x5` (rải 5 bản) hoặc `/5` (chia đều).

**Mặt đứng liên kết.** Bốn hướng nhìn; đường mặt cắt hiện trên mặt bằng (kéo được), bật *Mặt cắt* để chỉ thấy phần phía sau. Con trỏ ở khung này hiện đường gióng ở khung kia. Trên mặt đứng: kéo béc, thiết bị, ống để đổi cao độ (và vị trí ngang); vẽ ống đứng, đặt béc, thiết bị, cây ở đúng cao độ (độ sâu lấy theo điểm bắt hoặc đối tượng đang chọn); kéo đường sàn tầng để nâng/hạ cả tầng; kéo đẩy đỉnh/chân tường, mặt vùng.

**Bố trí tự động.** Chọn một vùng: *Bố trí béc* (phun: góc 90°/cạnh 180°/giữa 360° theo lưới tam giác hoặc vuông, khoảng cách % bán kính; nhỏ giọt: hàng dây theo hướng dài nhất, né lỗ khoét) và tự nối ống nhánh về ống gần nhất; *Bố trí cây* theo lưới, so le, hàng, viền; *Đặt béc gợi ý* cho từng cây.

**Vùng tưới theo tầng.** Ô *Tầng và cao độ* của vùng: gắn vào tầng (mặt vùng = sàn tầng + *Cao hơn sàn tầng*) hoặc không gắn tầng và nhập thẳng cao độ. Đổi tầng, đổi cao độ, nâng hạ sàn tầng: béc, ống, thiết bị, cây trong vùng dời theo; ống nối ra ngoài vùng tự thêm đoạn ống đứng. Dời vùng thì đồ bên trong đi theo. Sửa hình vùng: vùng đã bố trí tự động sẽ được bố trí lại theo thông số đã lưu (*Bố trí lại ngay*, *Thôi tự bố trí lại*); vùng bố trí tay thì báo số béc nằm ngoài vùng mới.

**Ký hiệu phụ kiện thật.** Co, tê, chữ thập, nối giảm, bịt, nối ren ngoài/trong, van, khởi thủy, yên ngựa vẽ theo hướng ống thật, đúng đường kính ngoài, màu vật liệu: PVC xám, PPR xanh lá, nối nhanh trắng, HDPE đen sọc xanh, LDPE đen, dây micro; ống có vệt sáng tạo khối. Ống đứng: chấm = đi lên, chéo = đi xuống. Trên 3D phụ kiện có thân, đầu nong, gờ.

**Dự án.** Nút dự án ở góc trên bên phải (tên dự án và giờ lưu): tạo dự án mới (bản vẽ trống, nhà nhiều tầng dựng nhanh, hoặc từ mẫu), mở, đổi tên, nhân bản, lưu thành bản sao, xóa, tìm theo tên. Tự lưu sau mỗi thay đổi (bản vẽ, khối lượng, thiết lập in, bộ hẹn giờ, tính nhanh); Ctrl+S lưu ngay. Dự án nằm trong bộ nhớ trình duyệt; **Xuất tệp** `.tuoi.json` để chuyển máy hoặc gửi người khác, **Mở tệp dự án** để nạp lại (nhận cả JSON bản vẽ cũ).

**Chia béc tự động trên ống.** Chọn một ống: danh sách đoạn (đánh số, tô cam trên bản vẽ) để chọn đoạn nào được chia béc, ống đứng tự bỏ qua; chọn nhiều ống để chia một lượt. Cách chia: khoảng cách cố định, theo % bán kính béc, số béc mỗi đoạn, tổng số béc (phân theo chiều dài), theo diện tích tưới mỗi béc (m², với bề rộng dải), theo cường độ tưới mm/h. Vị trí: trên ống, một bên trái/phải, hai bên so le, hai bên đối xứng (béc phun một bên tự quay nửa vòng ra ngoài). Cách đầu, cách cuối đoạn, chia đều trong đoạn, chia liên tục qua góc, xóa béc cũ dọc đoạn. Xem trước số béc, lưu lượng, cường độ trước khi bấm. Sửa ống (kéo đỉnh, kéo dài) thì béc tự chia lại; *Xóa béc đã chia* để bỏ.

**Bố trí béc theo diện tích cho vùng.** Ngoài khoảng cách % R: theo diện tích mỗi béc, tổng số béc trong vùng (tìm khoảng cách lớn nhất vẫn đủ số béc), hoặc cường độ tưới mm/h; hiện diện tích vùng, khoảng cách quy ra, số béc, mm/h và cảnh báo khi cách xa hơn bán kính. Vùng tự bố trí lại theo cách chia đã chọn khi sửa hình.

**Minh họa cảnh quan.** Thẻ *Cảnh quan* bên phải là thư viện 49 mẫu chia nhóm: cây xanh (bóng mát, phượng, bằng lăng, hoàng yến, cây ăn trái, dừa, cau, cọ, tùng, bụi hoa, cây cắt tỉa, hàng rào cây, chậu lớn), sân vườn (bồn hoa, thảm cỏ, lối đá bước, sàn gỗ, sân lát gạch, hồ cá Koi, đài phun, đá cảnh, đèn, bàn ghế, dù, pergola, hồ bơi), nhà và công trình (nhà phố mái bằng, nhà hai mái, biệt thự mái thái, chòi bát giác, tường rào, cầu gỗ), đô thị (đường nhựa, vỉa hè, đèn đường, ghế công viên, thùng rác), công viên (sân chơi, xích đu, cầu trượt, bập bênh, bàn picnic), người và xe. Mỗi mẫu có kích thước thật và ba hình thống nhất: mặt bằng nhìn từ trên (tán lá nhiều lớp, bóng đổ, mái ngói, xe, người), mặt đứng nhìn ngang (thân, tán, mái, cửa sổ; tự chọn mặt bên hay mặt đầu theo hướng xoay) và khối 3D. Bấm mẫu rồi nhấp lên mặt bằng hoặc mặt đứng để đặt, hoặc kéo thả mẫu vào bản vẽ; chọn để dời, xoay (⟲ ⟳ 15°), lật, đổi dáng, sửa dài/rộng/cao hoặc tỉ lệ, đổi mẫu, màu xe, khóa mặt nền (cỏ, sân, đường) để không chọn nhầm. Lớp *Cảnh quan* bật tắt được; minh họa có trong bản in, PDF, SVG; không tính nước.

**Tường vật liệu thật, cửa đi, cửa sổ.** Tường có vật liệu (vữa trát xi măng, sơn nước, gạch đỏ, gạch block, bê tông, đá ốp, gạch men, gỗ, kính) vẽ bằng hoa văn theo kích thước thật (viên gạch 220×105×65, block 390×190…) trên mặt bằng, mặt đứng, bản in, và vân bề mặt trong 3D (có bóng đổ). Công cụ *Cửa* (phím I): nhấp lên tường để khoét cửa đi 1–2 cánh, cửa lùa, cửa sổ, ô trống; kéo ô cửa dọc tường bằng công cụ Chọn; sửa rộng, cao, bậu, bản lề, chiều mở trong bảng thuộc tính tường (*Rải cửa sổ đều* cho cả bức tường). Mặt đứng vẽ khung, kính, cánh gỗ, bậu cửa; 3D khoét lỗ thật.

**Dựng công trình.** Nút *Dựng công trình…*: nhà phố, biệt thự sân vườn, chung cư theo mặt tiền, chiều sâu, số tầng, chiều cao tầng, vật liệu tường ngoài / tầng trệt / tường ngăn, ban công, mái (bằng, thái, ngói), sân trước, vỉa hè. Sinh tầng, tường, cửa, lan can, hộp kỹ thuật mỗi tầng, mái, sân vườn và các vùng tưới gợi ý (bồn cây ban công, sân cỏ, vườn sân thượng); đưa vào dự án mới, thay hoặc thêm vào bản vẽ hiện tại.

**Cách lắp ống.** Bảng thuộc tính ống: đặt sàn, chôn âm (nét đứt), chạy chân tường, treo tường (ký hiệu kẹp ôm cách 0,8 m, quay về phía tường), treo trần (quang treo), đi trong hộp kỹ thuật (nét đứt; ống nằm trong khối *Hộp kỹ thuật* của thư viện cũng tự vẽ nét đứt). *Đặt lại cao độ theo cách lắp* tính theo sàn tầng của từng đỉnh nên ống đứng giữa các tầng giữ nguyên. *Ép sát mép tường*: đưa các đỉnh ống về mặt tường gần nhất (góc lấy giao của hai mặt tường), cách mặt tường theo ô *cách* của công cụ Ống.

**Kích thước.** *📏 Chiều dài ống*: nhãn chiều dài từng đoạn (dấu * là đoạn có chênh cao, ↕ là ống đứng), tự cập nhật khi kéo đỉnh hoặc dời ống; bấm nhãn để gõ chiều dài mới, phần ống phía sau (cùng ống nối, béc tại đỉnh) dời theo. *Kích thước tường*: kích thước tổng từng cạnh tường ở mặt ngoài, khi phóng to hoặc chọn tường thì thêm chuỗi kích thước tường – cửa – tường; tường trùng nhau giữa các tầng chỉ ghi một lần. Kích thước vẽ bằng công cụ *Đo* bắt vào đỉnh ống, góc tường, béc, thiết bị, cây sẽ gắn vào đó và chạy theo khi kéo.

**Dòng chảy.** *💧 Dòng chảy*: mỗi đoạn ống tô màu theo áp suất (đỏ = áp yếu, vàng, xanh lá, xanh dương = áp mạnh; thang 0–3,5 bar), vạch trắng chạy theo chiều nước với tốc độ tỉ lệ vận tốc, mũi tên chiều chảy; đánh dấu béc áp yếu nhất và mạnh nhất; chú giải ghi khoảng áp và vận tốc lớn nhất (cảnh báo khi > 1,5 m/s). Hiện trên cả mặt bằng và mặt đứng.

**Ảnh 4K.** *Ảnh 4K mặt bằng*, *Ảnh 4K mặt đứng*, *Ảnh 4K 3D*: PNG 3840×2160 vẽ lại từ vector (chữ, nét, hoa văn vật liệu sắc nét) hoặc dựng lại khung 3D ở độ phân giải 4K.

**Cây trồng chậu là vùng tưới.** Chọn một cây: mục *Chậu* nhập đường kính miệng và chiều cao chậu (nút nhanh Ø15…Ø100 cm); lượng nước/ngày, vùng rễ, tán tính lại theo thể tích đất trong chậu. Nút *Biến cây thành vùng tưới* tạo vùng tưới tròn đúng miệng chậu (tên *Chậu Ø40 – loại cây*), lượng nước cần = nước của cây; nếu chậu chưa có béc thì tự đặt béc theo cây. Dời cây thì vùng và béc đi theo, đổi cỡ chậu thì vùng co giãn; chọn nhiều cây để chuyển cả loạt; *Bỏ vùng* để trả về cây thường. Công cụ Cây có ô chọn cỡ chậu và *Thành vùng tưới* để đặt cây nào là vùng tưới cây đó.

**Thiết kế trên 3D.** Thanh công cụ bên trái khung 3D (phím tắt khi rê chuột trong khung 3D):
- *Chọn* (V): nhấp để chọn, Shift để chọn thêm; kéo đối tượng để dời trên mặt ngang; tay nắm mũi tên đỏ/xanh lá/xanh dương dời theo trục X/Y/Z; nhấp đúp để phóng tới đối tượng.
- *Dời / sao chép* (M): như trên, giữ Ctrl khi thả để sao chép; thả xong gõ số rồi Enter để dời đúng khoảng (như SketchUp). Mũi tên bàn phím dời 5 cm (Shift 50 cm), PageUp/PageDown nâng hạ.
- *Xoay* (Q): kéo vòng tròn vàng, bước 5° (Shift 15°), hoặc gõ góc + Enter, nút ⟲ 90° ⟳ 90° ⟳ 15°; béc phun góc và cảnh quan xoay theo.
- *Nâng / hạ* (U): kéo lên xuống để đổi cao độ.
- *Vẽ ống* (P): chọn loại ống, khoảng cách trên mặt; nhấp từng điểm trên nền, sàn, vùng; bắt điểm vào đầu ống, đỉnh ống, thân ống (tự chèn tê), béc, thiết bị; tự khóa theo trục X/Y (đường đỏ/xanh); ↑/↓ nâng hạ để vẽ ống đứng; gõ chiều dài + Enter; Enter hoặc nhấp đúp để kết thúc, Backspace bỏ điểm cuối, Esc hủy.
- *Đặt béc* (E): nhấp lên ống để gắn béc vào ống (đúng cao độ ống + chiều cao cổ béc) hoặc lên nền, chậu.
- *Đặt cây / chậu* (C): chọn loại cây, cỡ chậu, *Thành vùng tưới*.
- *Đo* (K): đo khoảng cách thật và chênh cao giữa hai điểm bắt được.
- *Nhân bản* (Ctrl+D), *Xóa* (Delete). Ctrl+Z / Ctrl+Y hoàn tác như mặt bằng.
- Khung nhìn: *Trên*, *Trước*, *Phải* (song song, như mặt bằng/mặt đứng), *3D* phối cảnh, *Vừa* (F), *Song song* bật tắt, *Cắt* mặt cắt ngang theo cao độ kéo được để nhìn vào trong nhà nhiều tầng. Chuột giữa xoay, chuột phải dời, cuộn phóng tại con trỏ; thanh dưới hiện toạ độ X·Y·Z, kiểu bắt điểm, ô nhập số.

**Bảng tính.** Chọn một béc để xem đường nước từ nguồn tới béc: từng đoạn ống với Q, v, Re, λ, h<sub>f</sub>, tổn thất thiết bị, chênh cao, áp cuối đoạn (bấm dòng để chọn ống); ví dụ tính đầy đủ một đoạn; cân bằng năng lượng `P = H₀ − Σh_f − Σh_tb − Δz`; định luật béc; CU; thời gian tưới từng vùng. Mặc định là béc áp thấp nhất. Nút *Mở rộng bảng*, *In bảng tính*.

**Bảng khối lượng.** Ô đã sửa tô vàng, rê chuột thấy số tự tính, ↺ để trở về; − để không tính một dòng; thêm dòng tự do hoặc chọn từ thư viện; hao hụt ống %, nhân công %, VAT %. Lưu cùng bản vẽ, dùng khi xuất Excel, Word, CSV.

**Nguồn nước.** Nước máy tại vòi; thủy cục vào nhà (sau đồng hồ, áp và lưu lượng nhập); vòi nước ở từng tầng (cấp từ bồn mái, từ thủy cục hoặc áp đo); bồn mái, bể ngầm, giếng. Một bản vẽ có thể có nhiều hệ riêng: ví dụ thủy cục → đồng hồ → bể ngầm → bơm cấp → bồn mái (tính lưu lượng cấp và thời gian đầy bồn) và bồn mái → ống xuống → vòi từng tầng → timer vòi → béc. *Dựng nhanh nhà nhiều tầng* có sẵn các kiểu nguồn này.

### Bản in rõ ràng, ký hiệu theo quy ước

- **Thể hiện hệ thống** (mặt bằng): *Ký hiệu quy ước TCVN/ISO* (một nét đen trắng, theo cách thể hiện của TCVN 4036:1985 ký hiệu đường ống kỹ thuật vệ sinh, ISO 4067-1 cấp thoát nước, ISO 14617-8 van; béc phun vẽ hình tròn tô theo góc phun như bản vẽ tưới thông dụng) hoặc *Hình phụ kiện thật theo vật liệu*. Ký hiệu **phóng 1–3 lần, không theo tỉ lệ** để nổi bật; tường, vùng, cây giữ **đúng tỉ lệ thật**.
- **Bảng thiết bị** trong khung chú thích thay cho ghi chú mũi tên: mỗi dòng gồm ký hiệu, tên thiết bị, quy cách/model và số lượng; béc và ống liệt kê theo loại. Hoặc ghi nhãn cạnh ký hiệu, hoặc không ghi.
- **Không cần khung tên / chú thích**: bỏ chọn *Khung tên* thì hình vẽ chiếm cả khung (chú thích, nếu bật, thành cột hẹp); bỏ cả hai để in chỉ hình vẽ.
- Vùng phun: chỉ đường viền nét đứt (mặc định), tô nhạt hoặc ẩn. Chiều dài đoạn ống in nhỏ theo phương ống, không có ô nền che ống.
- **Đường kích thước theo phương đối tượng**: chữ xoay theo phương đo, nằm trên đường kích thước, có viền trắng nên không dính vào tường, ống; đầu **mũi tên** (hoặc gạch chéo kiểu kiến trúc); đoạn ngắn tự đưa mũi tên ra ngoài và đặt số phía sau.

### Nhãn dán trên bản vẽ

Công cụ **Nhãn** (phím N) hoặc nút *Gắn nhãn* trong thuộc tính: gắn nhãn cho ống, cây, thiết bị, béc, vùng tưới. Chọn nội dung bằng ô đánh dấu: ống (loại, đường kính, chiều dài đoạn hoặc cả ống, lưu lượng, **mũi tên hướng nước chảy**, khu), cây (loài, cỡ chậu, nhu cầu nước, số cây), thiết bị (tên, model, áp, khu), vùng (tên, diện tích, phút tưới). Vị trí trên/dưới/trái/phải/đè lên; chữ chạy **theo phương ống** (luôn đọc từ trái sang phải, từ dưới lên) hoặc nằm ngang; cỡ chữ, vị trí dọc ống, kéo nhãn để dời. *Gắn cho tất cả* ống/từng đoạn, *mỗi loài cây một nhãn*, *Áp dụng cho mọi nhãn cùng loại*. Nhãn in ra cùng bản vẽ.

### Thao tác nhanh

- **Chọn cây làm vùng tưới**: công cụ Vùng tưới → kiểu *Chọn cây*, bấm vào cây là có ngay vùng tưới theo tán/chậu. Ở công cụ Cây có *Mọi cây thành vùng tưới*.
- **Đi ống dọc tường**: khi bắt điểm *sát tường* bật, bấm điểm đầu và điểm cuối, ống **tự đi theo các góc tường** (tìm đường ngắn nhất qua các góc mép tường trong). Thêm bắt điểm **vuông góc** từ điểm trước tới ống/tường.
- **Offset ống**: thuộc tính ống → *Offset ống* sang trái/phải một khoảng, giữ bản gốc hoặc dời.
- **Kéo đoạn ống**: chọn một ống, kéo tay nắm giữa đoạn để dời song song cả đoạn (ống đứng nối ở hai đầu đi theo); thả ra rồi gõ khoảng dời chính xác + Enter.
- **Rải béc** (phím B): bấm điểm đầu và điểm cuối trên một ống (có thể qua góc), gõ **số béc** muốn rải, Enter: béc chia đều trên đoạn, chọn có béc ở hai đầu hay không, cách ống bao nhiêu.
- **Béc tự động theo cây**: công cụ Cây → *Béc tự động cho mọi cây* nhận từng loài cây (chậu, cây bụi, cây treo, cỏ…) và đặt loại béc, số béc phù hợp quanh gốc; tùy chọn kèm ống nhánh nối vào. Cây đã có béc thì bỏ qua.
- **Phụ kiện tại điểm nối**: tự nhận co, tê, thập, bịt, nối giảm, khởi thủy theo số ống và góc; bấm vào điểm nối để đổi sang nối thẳng, nối ren ngoài/ren trong, tê giảm, van khóa, tê ren cắm béc, hoặc bỏ phụ kiện. Khối lượng và bản in cập nhật theo.

### Nhà chừa sẵn ống chờ Ø21/27/34, timer nhiều cổng

- Nguồn **Ống chờ có sẵn**: chọn cỡ Ø21/27/34, ren trong hoặc ren ngoài, áp đo khi đóng và lưu lượng mở hết (mặc định 20/35/60 L/ph). Khối lượng tự thêm bộ nối ren + van khóa đầu nguồn. Nút *+ Bơm tăng áp, lọc và timer Orbit 3 cổng* lắp sẵn chuỗi ống chờ → lọc → bơm → timer → 3 cổng ra.
- **Timer vòi nhiều cổng** (Orbit 1, 2, 3, 4 cổng, Buddy, B-hyve XD…): nút *Tạo N cổng ra* sinh mỗi cổng là một van gắn trong timer, mỗi cổng một khu, **tưới tuần tự**. Cảnh báo khi số khu vượt số cổng.
- **Nhiều bộ hẹn giờ trong một hệ**: mỗi van có ô *Điều khiển bởi* để gán cho bộ hẹn giờ; dây điều khiển vẽ từ đúng bộ; thẻ *Bộ hẹn giờ* chọn từng bộ để lập trình và mô phỏng riêng các khu của bộ đó.
- Mẫu *Ban công: ống chờ ren trong Ø21 → bơm tăng áp → timer Orbit 3 cổng*: K1 nhỏ giọt chậu sát tường, K2 phun sương chậu treo dưới giàn 2,3 m, K3 nhỏ giọt 8 tia cho chậu lớn chân lan can, van giảm áp cho hai khu nhỏ giọt.

### Sửa kích thước bằng cách nhập số

- **Kéo/co giãn tường**: bấm vào số kích thước tường (công cụ Chọn), gõ chiều dài mới, Enter. Các điểm phía sau trung điểm cạnh dời theo phương cạnh như lệnh *Stretch* của CAD: góc tường nối, cửa; khi bật *Kéo theo* thì cả ống, béc, thiết bị, cây, minh họa, vùng tưới nằm trong phạm vi tường cũng dời theo.
- **Dời vị trí tưới theo kích thước**: bấm số của đường kích thước đã vẽ, gõ khoảng cách mới: đối tượng gắn ở đầu kích thước (béc, thiết bị, cây, đỉnh ống, góc tường) dời theo phương kích thước cho đúng số đã gõ. Chiều dài đoạn ống vẫn sửa bằng cách bấm vào nhãn chiều dài.

## Mô hình toán

Đơn vị nội bộ: áp suất tính bằng **m cột nước** (1 bar = 10,197 m), lưu lượng L/h, chiều dài m, đường kính trong mm.

### 1. Ma sát trong ống: Darcy–Weisbach

```
h_f = f · (L/D) · v²/(2g) · (1 + k_pk)        v = 4Q/(πD²)     Re = v·D/ν   (ν = 1,0·10⁻⁶ m²/s)
f = 64/Re                                    khi Re ≤ 2000 (chảy tầng – thường gặp ở dây 4 mm)
f = 0,25 / [log₁₀(ε/3,7D + 5,74/Re^0,9)]²    khi Re ≥ 4000 (Swamee–Jain), nội suy tuyến tính ở giữa
```

`k_pk` là phần trăm cộng thêm cho co, tê, khởi thủy (mặc định 10%). Độ nhám ống PE/PVC ε = 0,0015 mm.
Darcy–Weisbach được chọn thay cho Hazen–Williams vì đúng cả với ống nhỏ, vận tốc thấp; với ống PE 16 mm ở 300 L/h hai công thức lệch dưới 15% (có trong kiểm thử).

### 2. Béc tưới

```
Béc thường:    q = q_n · (P / P_n)^x                     (x ≈ 0,5 béc phun, 0,46 dây nhỏ giọt)
Béc bù áp:     q = q_n                 khi P ≥ P_min
               q = q_n · √(P / P_min)  khi P < P_min
```

Béc nối qua dây 4 mm dài `L₄`, đặt cao hơn ống nhánh `Δz`:

```
P_béc = P_nút − Δz − h_f,4mm(q) − 1,5 · v²/(2g)
```

giải đồng thời với phương trình béc (chia đôi), lập sẵn bảng `P_nút → q` để tính nhanh.

### 3. Nhánh nhiều béc

Béc `i` ở vị trí `a + (i−1)s` (a: từ đầu nhánh tới béc đầu, s: khoảng cách béc), cao độ nội suy theo độ dốc nhánh.
Đi ngược từ béc cuối với áp giả định `P_N`:

```
Q_đoạn += q_i(P_i)
P_{i−1} = P_i + h_f(Q_đoạn, s) + (z_i − z_{i−1})
```

Tới đầu nhánh, cộng tiếp ống dẫn từ điểm chia: `P₀ = P_đầu nhánh + h_f,dẫn(Q) + Δz_dẫn`.
`P₀(P_N)` đồng biến nên dò `P_N` để khớp áp tại điểm chia bằng phương pháp dây cung Illinois.
Cấp nước giữa nhánh = hai nửa nhánh (mỗi nửa một nửa độ dốc) chung một ống dẫn.

### 4. Nguồn nước

```
Bơm:        H(Q) = H_max · [1 − (Q/Q_max)^n] − z_hút       n = 2 ly tâm, 1,3 đẩy cao, 1 bơm màng
Nước máy:   P(Q) = P_tĩnh · [1 − (Q/Q_mở hết)²]
Bồn cao:    P = mực nước trong bồn (chênh cao đường ống nhập ở ống chính, số âm nếu đi xuống)
Vòi tầng:   H(Q) = (mực nước bồn mái − z vòi) − h_f(ống trong nhà) − K·v²/2g      (hoặc áp thủy cục − chênh cao đồng hồ)
Cấp bồn:    q = C_d · A · √(2gP),  C_d ≈ 0,35   (miệng ống xả tự do qua phao)
```

### 5. Điểm làm việc

Áp tại điểm chia nhánh khi nguồn cấp lưu lượng Q:

```
P₀(Q) = H_nguồn(Q) − Δz_chính − h_f,chính(Q) − h_lọc,van(Q)        (giới hạn bởi van giảm áp nếu có)
```

Tổng lưu lượng các nhánh ở áp đó là `Q_mạng(P₀)`. Điểm làm việc là nghiệm của `Q_mạng(P₀(Q)) = Q`
(hàm nghịch biến theo Q, giải bằng Illinois). Kiểm thử xác nhận: tổng lưu lượng béc = lưu lượng nhánh,
và cân bằng năng lượng ống chính khớp tới 0,01 m.

Tổn thất thiết bị (giá trị tham khảo): lọc 3/4" 3 m ở 3 m³/h, van điện từ 3/4" 3,4 m ở 2 m³/h, van một chiều 0,3 m + 1 m ở 2 m³/h (tỉ lệ Q²).

### 6. Cột áp cần có

Với từng nhánh, dò `P₀` nhỏ nhất để béc yếu nhất đạt áp thiết kế (P_min với béc bù áp, P_n với béc thường).
Lấy giá trị lớn nhất giữa các nhánh, rồi cộng ngược về nguồn:

```
H_cần = z_hút + Δz_chính + h_f,chính(Q_cần) + h_lọc,van(Q_cần) + P₀,cần
```

Bơm đạt khi `H_bơm(Q_cần) ≥ 1,1 · H_cần`; bơm gợi ý là bơm công suất nhỏ nhất đạt điều kiện này.

### 7. Đồng đều, lịch tưới, chi phí

```
EU = q_min / q_tb             chênh lệch = (q_max − q_min) / q_max  ≤ 10% (tốt), > 20% (kém)
V_cần  = nhu cầu (L/béc/ngày) × số béc,   hoặc  nhu cầu (mm/ngày) × diện tích (m²)   (1 mm trên 1 m² = 1 L)
t_lần  = V_cần / (số lần/ngày × Q_nhánh × max(EU; 0,6)),  làm tròn lên theo bước timer
Cường độ phun = Q_nhánh / diện tích  (mm/h)
Điện   = P_bơm × thời gian chạy;   tiền = kWh × giá điện + m³ × giá nước máy
```

Timer chu kỳ: số lần = khung giờ / (thời gian phun + thời gian nghỉ).

### Cảnh báo được kiểm tra

Thiếu áp, béc không ra nước, quá áp; chênh lưu lượng > 10%; vận tốc > 1,5 m/s ở ống chính, ống dẫn, ống nhánh, dây 4 mm;
bơm ly tâm chạy dưới 10% lưu lượng định mức (gần như đóng van) hoặc sát Q_max; độ cao hút > 7 m, bơm màng hút > 4 m,
bơm chìm không ngập nước; van điện từ có màng dẫn hướng thiếu chênh áp để mở; timer cơ 15 phút dài hơn nhu cầu;
các nhánh cùng khu nhận nước quá lệch nhau; các khu trùng giờ; bồn/xô cạn trong một lần tưới; bơm 220V khởi động quá nhiều lần/ngày.

### Tầng, cây, nước tới từng cây
- `doc.levels` khai báo các sàn tầng; tường (`z` chân tường), vùng (`z` mặt vùng) và cây (`z` mặt đặt) có cao độ riêng. Béc chỉ tính cho vùng khi cao độ béc nằm trong [z vùng − 0,3; z vùng + 3,2] m, để vùng ban công lầu trên không nhận béc lầu dưới.
- Trên Mặt bằng, chọn tầng để vẽ: đối tượng tầng khác mờ đi, cao độ nền theo sàn tầng.
- Nước tới cây (`network.plantWater`): béc nhỏ giọt/sủi gốc nằm trong vùng rễ thì cả lưu lượng vào cây; béc phun lấy phần vùng phun (theo góc) trùm lên vùng rễ, tính bằng lấy mẫu 9×9. Béc nhỏ giọt phải ngang chậu/gốc, béc phun không cao quá 3 m trên mặt đặt cây.
- Mô phỏng 3D có lớp lượng nước riêng cho mỗi sàn; đặt, dời, xoay, xóa cây, béc, ống trực tiếp trong cảnh 3D.

## Giới hạn

- Thông số bơm, béc, đường kính trong của ống là giá trị tham khảo phổ biến; hãy sửa theo nhãn sản phẩm (chọn “Tùy chỉnh”).
- Thẻ Tính nhanh: mạng dạng nguồn → ống chính → điểm chia → các nhánh. Thẻ Thiết kế giải được nhánh rẽ nhiều cấp nhưng mạch vòng bị mở thành cây.
- Hạt nước trong 3D chỉ minh họa; lượng nước trên bản đồ tính từ lưu lượng thủy lực, rải đều trong vùng phun (béc phun) hoặc giảm dần theo bán kính (nhỏ giọt).
- Các khu tưới được tính như chạy lần lượt; nếu hẹn trùng giờ, trang cảnh báo nhưng không cộng dồn lưu lượng.
- Bơm phun sương áp cao (50–70 bar) không nằm trong danh mục.
