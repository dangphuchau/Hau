# Tính nhanh hệ thống tưới tự động

Máy tính thủy lực chạy trong trình duyệt cho hệ thống tưới gia đình: ban công, trong nhà, sân thượng, sân vườn.
Nhập nguồn nước (bơm, nước máy, bồn trên cao), ống 4/16/20 mm hoặc PVC, loại béc, giờ hẹn. Trang tính ra:

- lưu lượng và áp suất **từng béc**, béc nào thiếu áp, quá áp, không ra nước;
- **điểm làm việc của bơm** (giao điểm đường đặc tính bơm và hệ thống), bơm có đẩy nổi lên lầu không;
- cột áp và lưu lượng **cần có** để mọi béc đạt áp thiết kế, và bơm nào trong danh mục đáp ứng;
- cột áp được tiêu vào đâu: nâng cao, ma sát ống chính, lọc/van, ống nhánh, dây 4 mm, áp còn lại;
- số béc tối đa trên một nhánh để lưu lượng không chênh quá 10%;
- **thời gian mỗi lần tưới** theo nhu cầu cây, làm tròn theo bước của đồng hồ hẹn giờ (timer cơ 15 phút, timer điện tử, bộ điều khiển van điện từ nhiều khu, timer chu kỳ giây cho phun sương);
- nước, điện và tiền mỗi tháng; danh sách vật tư cần mua.

## Chạy

Mở `index.html` bằng trình duyệt (cần `model.js` nằm cùng thư mục). Không cần cài đặt gì.

Kiểm thử mô hình (Node ≥ 18):

```bash
npm test
```

## Tệp

| Tệp | Nội dung |
| --- | --- |
| `model.js` | Mô hình thủy lực và lịch tưới, không phụ thuộc giao diện. Dùng được trong trình duyệt (`window.TuoiModel`) và Node (`require('./model.js')`). |
| `index.html` | Giao diện tiếng Việt: sơ đồ hệ thống, ô nhập, biểu đồ, bảng kết quả. Cấu hình tự lưu trong trình duyệt. |
| `test/model.test.js` | Kiểm tra cân bằng khối lượng, năng lượng, điểm làm việc, van giảm áp, lịch tưới. |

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

## Giới hạn

- Thông số bơm, béc, đường kính trong của ống là giá trị tham khảo phổ biến; hãy sửa theo nhãn sản phẩm (chọn “Tùy chỉnh”).
- Mạng ống dạng cây: nguồn → ống chính → điểm chia → các nhánh. Chưa mô phỏng mạch vòng hay nhánh rẽ nhiều cấp.
- Các khu tưới được tính như chạy lần lượt; nếu hẹn trùng giờ, trang cảnh báo nhưng không cộng dồn lưu lượng.
- Bơm phun sương áp cao (50–70 bar) không nằm trong danh mục.
