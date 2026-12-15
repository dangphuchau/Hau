# Thiết kế hệ thống tưới tự động

Ứng dụng chạy trong trình duyệt để thiết kế, tính toán và mô phỏng hệ thống tưới gia đình: ban công, trong nhà, sân thượng, sân vườn.
Gồm sáu thẻ:

| Thẻ | Làm gì |
| --- | --- |
| **Tính nhanh** | Nhập nguồn nước, ống chính, các nhánh béc, khu và giờ hẹn. Ra áp và lưu lượng từng béc, điểm làm việc của bơm, cột áp cần có, thời gian tưới, nước, điện, vật tư. |
| **Mặt bằng** | Trình vẽ kiểu CAD: tường, phòng, vùng tưới, ống (bám sát mép tường, thẳng góc, tự thêm ống đứng khi nối khác cao độ), béc (đặt lẻ hoặc rải dọc ống), thiết bị (nguồn nước máy / bồn mái với cột nước tự nhập / bể / giếng, bơm, lọc, van điện từ theo khu, van giảm áp, đồng hồ áp, bình tích áp, cảm biến mưa, bộ hẹn giờ), đo kích thước, ghi chú. Mỗi điểm có cao độ z. Bộ giải thủy lực mạng ống chạy ngay khi vẽ: màu béc theo áp, vùng phun theo bán kính và góc phun thực tế, co / tê / bịt / nối giảm / khởi thủy 4 ly / nút cắm nhanh 6 mm tự nhận ở từng điểm nối và đổi được bằng một cú bấm. Bóc vật tư có giá tham khảo. |
| **Sơ đồ nguyên lý** | Nguồn → bơm → lọc, van → ống góp → van từng khu → nhánh → khởi thủy, dây nối → béc → bịt cuối; dây điều khiển từ bộ hẹn giờ tới rơ-le bơm, van, cảm biến. Lấy từ mặt bằng hoặc từ thẻ tính nhanh. |
| **Mô phỏng 3D** | Dựng mặt bằng thành 3D (three.js tải từ cdnjs khi mở thẻ). Hạt nước theo kiểu béc (phun mưa, xoay tia, cánh đập, phun sương, nhỏ giọt, sủi gốc) với tầm phun theo áp. Bản đồ lượng nước đã tưới (mm), tiến độ từng vùng và thời gian còn lại để đủ nước. Chạy theo khu hoặc theo lịch của bộ hẹn giờ. |
| **Bộ hẹn giờ** | Mô phỏng bộ điều khiển các hãng phổ biến ở Việt Nam (Orbit B-hyve, Easy-Dial; Hunter X-Core, Hydrawise, NODE; Rain Bird ESP-TM2, RZXe; Gardena; Galcon; Tuya / Sonoff; timer cơ, điện tử, chu kỳ giây). Giới hạn số khu, chương trình, giờ bắt đầu, bước phút đúng theo máy; % theo mùa, cảm biến mưa, hoãn mưa, tưới tay; màn hình LCD, nhật ký, lịch tuần, nước và điện mỗi tháng; kiểm tra tương thích van (24VAC, 220V, 9V chốt, van gắn vòi) và bơm. |
| **Thư viện** | Hơn 60 béc, 60 máy bơm, 30 loại ống, 30 bộ hẹn giờ, 60 van/lọc/cảm biến của các hãng Việt Nam (Bình Minh, Tiền Phong, Đệ Nhất, Dekko, MIHA, CADIVI…), Trung Quốc, Đài Loan, Nhật, Hàn, Thái, Israel (Netafim, Rivulis, NaanDanJain, Galcon, Bermad), Mỹ (Rain Bird, Hunter, Toro, Orbit, Rachio, Senninger, Franklin), Úc (Holman, Pope, Antelco, Davey), châu Âu (Gardena, Irritec, Pedrollo, Pentax, Grundfos, Wilo…). Lọc theo xuất xứ và hãng. **Sửa** thông số và giá của thiết bị có sẵn (khôi phục được), **nhân bản** hoặc **thêm thiết bị mới**, sửa giá họ phụ kiện; lưu trong trình duyệt, tính lại ngay ở mọi thẻ. Lưu thư viện ra tệp JSON và nhập lại (gộp hoặc thay). |
| **Xuất hồ sơ** | Ở thẻ Mặt bằng: bản vẽ **SVG** vector khổ A3 có khung tên, chú thích, thước tỉ lệ (tự chọn hoặc 1:20…1:1000); **PDF** hồ sơ (mặt bằng và sơ đồ vector, bảng khối lượng, béc, vùng tưới, lưu ý; phông tiếng Việt nhúng sẵn); **Word** thuyết minh (.docx, hình vẽ kèm bản SVG vector); **Excel** khối lượng (.xlsx, cột thành tiền là công thức, cộng nhân công và VAT sửa được; thêm các trang béc, ống, vùng tưới, thông số); CSV. Ở thẻ Sơ đồ nguyên lý: SVG, PDF, PNG. Ở thẻ Tính nhanh: Excel, CSV. |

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
| `elevation.js` | Thẻ “Mặt đứng”: nhìn theo chiều cao, kéo đổi cao độ, vẽ ống đứng, áp lực theo tầng, cột áp tại béc, xuất SVG/PDF A3. |
| `userlib.js` | Thư viện của người dùng: sửa, thêm, xóa, khôi phục, nhập/xuất JSON; lưu `localStorage`, áp thẳng vào thư viện chung. |
| `export.js` | Xuất SVG A3, PDF, DOCX, XLSX, CSV, PNG. Excel và Word tự ghi theo chuẩn Office Open XML (đóng gói bằng JSZip). |
| `fonts/` | Be Vietnam Pro (SIL OFL 1.1, xem `fonts/OFL.txt`) nhúng vào PDF để hiển thị tiếng Việt. |
| `model.js` | Mô hình thủy lực theo nhánh (thẻ Tính nhanh) và lịch tưới. Dùng được trong trình duyệt (`window.TuoiModel`) và Node. |
| `network.js` | Mô hình mạng ống vẽ trên mặt bằng: dựng đồ thị, chia khu theo van, giải áp/lưu lượng, phụ kiện tự động, bóc vật tư, tóm tắt cho sơ đồ nguyên lý. |
| `index.html`, `app.js` | Khung giao diện, chuyển thẻ, đồng hồ mô phỏng chung. |
| `quick.js`, `plan.js`, `schematic.js`, `view3d.js`, `controller.js`, `library.js` | Giao diện từng thẻ. |
| `test/*.test.js` | Kiểm tra cân bằng khối lượng, năng lượng, điểm làm việc, van giảm áp, lịch tưới; mạng ống khớp mô hình nhánh, phụ kiện, khu van, bồn mái tự chảy; dữ liệu thư viện các hãng hợp lệ; sửa/thêm/khôi phục/nhập-xuất thư viện người dùng. |

### Mạng ống trên mặt bằng (`network.js`)

- Mỗi ống là đường gấp khúc với đỉnh (x, y, z). Ống được cắt tại đỉnh ống khác, tại thiết bị và tại chân dây nối béc; các điểm trùng (trong 2 cm, lệch cao độ ≤ 0,15 m) gộp thành một nút.
- Béc nối vào đoạn ống gần nhất (khoảng cách tính cả chênh cao, để béc chậu dưới sàn không bị gắn vào ống treo trên giàn). Dây nối: 4/7 mm cho béc nối gai, 6 mm cho béc cắm nhanh, béc ren lắp thẳng trên tê ren.
- Gốc là bơm (hoặc nguồn nếu không có bơm). Cây BFS từ gốc; mạch vòng bị mở và có cảnh báo. Van điện từ chia khu: mọi nút phía sau van thuộc khu của van.
- Giải lặp quét ngược (cộng lưu lượng béc từ ngọn về gốc) và quét xuôi (trừ ma sát Darcy–Weisbach, tổn thất thiết bị `dp·(q/q0)²`, chênh cao, van giảm áp kẹp áp), có giảm chấn. Nguồn: đường đặc tính bơm trừ độ cao hút, nước máy `P = P₀(1 − (Q/Qmax)²)`, bồn tự chảy theo cột nước.
- Phụ kiện: 1 ống ở nút → bịt (hoặc nối ren nếu có thiết bị), 2 ống cùng cỡ gấp > 20° → co, khác cỡ → nối giảm, ống dây nhỏ với ống lớn → khởi thủy, 3 ống → tê / tê giảm, 4 ống → thập.
- Thời gian tưới vùng: cường độ = Σ lưu lượng béc trong vùng / diện tích (mm/h); phút = nhu cầu mm / cường độ × 60.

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
- Mô phỏng 3D có lớp lượng nước riêng cho mỗi sàn; đặt, dời, xóa cây trực tiếp bằng cách nhấp trong cảnh 3D.

## Giới hạn

- Thông số bơm, béc, đường kính trong của ống là giá trị tham khảo phổ biến; hãy sửa theo nhãn sản phẩm (chọn “Tùy chỉnh”).
- Thẻ Tính nhanh: mạng dạng nguồn → ống chính → điểm chia → các nhánh. Thẻ Mặt bằng giải được nhánh rẽ nhiều cấp nhưng mạch vòng bị mở thành cây.
- Hạt nước trong 3D chỉ minh họa; lượng nước trên bản đồ tính từ lưu lượng thủy lực, rải đều trong vùng phun (béc phun) hoặc giảm dần theo bán kính (nhỏ giọt).
- Các khu tưới được tính như chạy lần lượt; nếu hẹn trùng giờ, trang cảnh báo nhưng không cộng dồn lưu lượng.
- Bơm phun sương áp cao (50–70 bar) không nằm trong danh mục.
