# Hướng Dẫn Chỉnh Sửa Hoá Đơn

Tài liệu này mô tả toàn bộ luồng sử dụng của trang `webapp/app/orders/[id]/edit/page.tsx` bằng ngôn ngữ đơn giản, dành cho người dùng không chuyên kỹ thuật.

## Mục đích của trang

Trang này dùng để:

- cập nhật sản phẩm hoặc dịch vụ trong hoá đơn
- thêm hoặc chỉnh thẻ dịch vụ khách đã dùng
- áp dụng giảm giá, coupon, thuế, phụ phí
- cập nhật thanh toán
- lưu thay đổi trực tiếp cho cả hoá đơn đã hoàn thành

## Trước khi bắt đầu

Khi mở trang chỉnh sửa, hệ thống tự tải sẵn:

- mã đơn hàng
- trạng thái đơn
- thông tin khách hàng
- danh sách sản phẩm, dịch vụ đã có
- thẻ dịch vụ đã sử dụng
- lịch sử thanh toán đã ghi nhận

Hệ thống cũng tự tính lại tổng tiền khi bạn thay đổi dữ liệu. Bạn không cần bấm nút "tính lại".

## 1. Kiểm tra trạng thái đơn trước khi sửa

Ở phần đầu trang, bạn sẽ thấy trạng thái đơn:

- `Chưa thanh toán` hoặc `Đang thực hiện`: có thể sửa trực tiếp và bấm `Lưu thay đổi`
- `Hoàn thành`: hiện tại vẫn lưu trực tiếp như bình thường
- `Đã hủy`: không thể chỉnh sửa

## 2. Khu vực "Sản phẩm & Dịch vụ"

Đây là nơi chỉnh nội dung chính của hoá đơn.

### Thêm sản phẩm hoặc dịch vụ

1. Bấm `Thêm`
2. Chọn tab `Dịch vụ` hoặc `Sản phẩm`
3. Chọn món cần thêm
4. Một cửa sổ sẽ mở ra để bạn nhập:
   - `Số lượng`
   - `Giảm giá sản phẩm` theo tiền hoặc %
   - `Nhân viên phục vụ / thực hiện` nếu là dịch vụ
   - `Tư vấn`, `Bán hàng`, `Giới thiệu` nếu phù hợp
5. Bấm `Thêm`

### Sửa sản phẩm hoặc dịch vụ đã có

1. Bấm biểu tượng cây bút ở dòng cần sửa
2. Cập nhật số lượng, giảm giá hoặc nhân sự
3. Bấm `Cập nhật`

### Xoá sản phẩm hoặc dịch vụ

1. Bấm biểu tượng thùng rác ở dòng cần xoá
2. Dòng đó sẽ bị loại khỏi hoá đơn

### Lưu ý quan trọng

- `Giảm giá theo dòng` được tính từ từng sản phẩm/dịch vụ, nên phần này chỉ để xem, không sửa trực tiếp tại khu vực giảm giá
- nếu một dịch vụ có gắn nhân viên, tên nhân viên sẽ hiển thị ngay bên dưới dòng sản phẩm

## 3. Khu vực "Thẻ dịch vụ sử dụng"

Khu vực này chỉ hữu ích khi hoá đơn đang gắn với một khách hàng cụ thể.

### 3.1. Thêm thẻ lượt hoặc thẻ combo

1. Bấm `Chọn thẻ`
2. Cửa sổ chọn thẻ sẽ mở ra

#### Bước 1: Chọn thẻ

- với `Thẻ lượt`: chọn thẻ và nhập số lượt muốn dùng
- với `Thẻ combo`: chọn từng dịch vụ bên trong combo và nhập số lượng cho từng dịch vụ

Sau khi chọn xong, bấm `Tiếp theo`.

#### Bước 2: Gán nhân viên

Mỗi thẻ hoặc mỗi dịch vụ combo đều cần chọn `Nhân viên thực hiện`.

Sau khi gán đủ, bấm `Xác nhận`.

Kết quả:

- thẻ vừa chọn sẽ xuất hiện trong bảng `Thẻ dịch vụ sử dụng`
- số lượng dùng và tên nhân viên sẽ hiển thị ngay trong bảng

### 3.2. Thêm thẻ tiền

1. Bấm `Thẻ tiền`
2. Nhập:
   - `ID Thẻ`
   - `Số tiền sử dụng`
3. Bấm `Lưu`

Khi thêm thẻ tiền, số tiền cần thanh toán sẽ tự giảm trong phần tổng kết đơn hàng.

### 3.3. Sửa hoặc xoá thẻ đã thêm

- bấm biểu tượng cây bút để đổi số lượng dùng, dịch vụ dùng hoặc nhân viên
- bấm biểu tượng xoá để bỏ thẻ khỏi hoá đơn

## 4. Khu vực "Giảm giá & Coupon"

### Giảm giá theo đơn

1. Bấm `Chọn` tại ô `Giảm giá theo đơn`
2. Chọn một mức % có sẵn hoặc nhập:
   - `Phần trăm giảm`
   - hoặc `Số tiền giảm`
3. Bấm `Áp dụng`

### Coupon

1. Bấm `Chọn` hoặc `Đổi`
2. Hệ thống chia coupon thành 2 nhóm:
   - `Đủ điều kiện`
   - `Chưa đủ điều kiện`
3. Bấm vào coupon hợp lệ để áp dụng

Nếu đã có coupon và muốn bỏ, bấm dấu `X` cạnh coupon.

### Thuế và phụ phí

Bạn có thể nhập trực tiếp:

- `Thuế`
- `Phụ phí`

## 5. Khu vực "Thanh toán"

Phần này dùng để ghi nhận khách đã trả bao nhiêu và trả bằng cách nào.

### 5.1. Ghi nhận một lần thanh toán

1. Chọn `Phương thức`
2. Nhập `Số tiền thanh toán`
3. Có thể nhập `Mã giao dịch` nếu cần
4. Bấm `Xác nhận`

Nếu là `Chuyển khoản` hoặc `Quẹt thẻ`, bạn cần chọn thêm:

- `Tài khoản nhận`
- `Thời gian CK`

Nếu thiếu các thông tin này, hệ thống sẽ không cho lưu.

### 5.2. Ghi nhận nhiều lần thanh toán

Nếu khách trả nhiều lần hoặc nhiều phương thức:

1. dùng nút `Thêm dòng`
2. nhập từng dòng thanh toán riêng
3. sửa hoặc xoá từng dòng ngay trong bảng bên dưới

Hệ thống sẽ tự cộng tổng đã thanh toán và tự tính số tiền còn lại.

### 5.3. Ô "Tiền khách đưa"

Ô này dùng để sửa nhanh số tiền khách đã trả.

- nếu hoá đơn chỉ có 1 dòng thanh toán, sửa tại đây sẽ cập nhật luôn dòng đó
- nếu hoá đơn có nhiều dòng thanh toán, nên sửa trực tiếp từng dòng trong bảng để tránh nhầm

### 5.4. Lịch sử thanh toán (hệ thống)

Nếu bạn thấy phần `Lịch sử thanh toán (hệ thống)`, đây là các lần thanh toán đã được ghi nhận trước đó.

- phần này chỉ để xem
- không sửa trực tiếp tại đây

## 6. Khu vực "Ghi chú đơn hàng"

Bạn có thể nhập hoặc sửa ghi chú ở cuối cột bên phải.

Lưu ý:

- ghi chú hiện sửa được cả khi đơn đã hoàn thành
- chỉ đơn `Đã hủy` mới bị khoá chỉnh sửa

## 7. Kiểm tra phần "Tổng kết đơn hàng"

Ở cột bên phải, hệ thống sẽ tự cập nhật:

- `Tạm tính`
- `Giảm giá dòng`
- `Giảm giá đơn`
- `Giảm coupon`
- `Trừ thẻ tiền`
- `Thuế`
- `Phụ phí`
- `Tổng cộng`

Nếu có thẻ tiền, bạn sẽ thấy thêm dòng `Sau khi trừ thẻ tiền`.

## 8. Cách lưu khi đơn chưa hoàn thành

Khi đơn ở trạng thái `Chưa thanh toán` hoặc `Đang thực hiện`:

1. kiểm tra lại các thay đổi
2. bấm `Lưu thay đổi`
3. nếu lưu thành công, hệ thống sẽ báo thành công và quay về danh sách đơn hàng

## 9. Chỉnh sửa đơn đã hoàn thành

Hiện tại khi đơn ở trạng thái `Hoàn thành`, bạn vẫn bấm `Lưu thay đổi` để cập nhật trực tiếp.

### Luồng hiện tại

1. chỉnh các nội dung cần thay đổi
2. kiểm tra lại thanh toán, giảm giá, thẻ và ghi chú
3. bấm `Lưu thay đổi`

### Các điểm cần biết

- thay đổi sẽ được lưu trực tiếp, không qua bước chờ duyệt
- luồng `Gửi điều chỉnh` và phê duyệt vẫn được giữ lại trong hệ thống để có thể bật lại sau này

## 10. Các lỗi thường gặp và cách hiểu đơn giản

### Không lưu được khi chọn chuyển khoản hoặc quẹt thẻ

Nguyên nhân thường là thiếu:

- tài khoản nhận
- tên ngân hàng
- số tài khoản
- tên chủ tài khoản
- thời gian giao dịch

### Không xác nhận được thẻ dịch vụ

Nguyên nhân thường là chưa chọn `Nhân viên thực hiện` cho tất cả thẻ hoặc dịch vụ combo đã chọn.

### Không áp dụng được coupon

Nguyên nhân thường là:

- đơn chưa đạt giá trị tối thiểu
- coupon không còn hợp lệ
- coupon đã hết số lượng

### Không sửa được đơn

Kiểm tra lại trạng thái đơn:

- `Đã hủy`: không sửa được
- `Hoàn thành`: hiện vẫn lưu trực tiếp như bình thường

## 11. Checklist thao tác nhanh cho nhân viên

Trước khi bấm lưu, nên rà lại 5 điểm này:

1. sản phẩm/dịch vụ đã đúng số lượng chưa
2. thẻ dịch vụ hoặc thẻ tiền đã áp dụng đúng chưa
3. coupon và giảm giá đã đúng chưa
4. tổng thanh toán và số còn lại đã khớp chưa
5. nếu là chuyển khoản/quẹt thẻ, đã chọn đúng tài khoản nhận chưa

## 12. Tóm tắt ngắn

Luồng chuẩn cho một hoá đơn chưa hoàn thành:

1. sửa sản phẩm hoặc dịch vụ
2. thêm thẻ nếu có
3. áp dụng giảm giá hoặc coupon
4. cập nhật thanh toán
5. bấm `Lưu thay đổi`

Luồng chuẩn cho một hoá đơn đã hoàn thành:

1. sửa các nội dung cần điều chỉnh
2. kiểm tra lại thanh toán, thẻ, giảm giá và ghi chú
3. bấm `Lưu thay đổi`
4. hệ thống cập nhật trực tiếp
