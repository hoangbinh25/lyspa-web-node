## Cashier: Tạo đơn cho khách vãng lai (Khách lẻ)

### Mục tiêu
- Cho phép thu ngân tạo đơn hàng nhanh mà không cần nhập thông tin khách đầy đủ.
- Chỉ yêu cầu chọn giới tính để phục vụ các logic phụ thuộc giới tính (nếu có).

### Cách kích hoạt (FE)
1) Trong POS (`app/cashier/page.tsx`), nhấn **Tạo đơn hàng** → `CustomerInfoModal` mở ở chế độ khách lẻ.
2) Bật checkbox **Khách lẻ**, chọn giới tính.
3) FE tự tạo khách tối thiểu (Bước 1 bên dưới) rồi tạo đơn nháp (Bước 2).

### API/Logic đã triển khai (FE)
- `CustomerInfoModal` chuyển `isGuest`, `gender` tới `onCreateOrder`.
- `handleCreateOrder` (POS):
  1. **Tạo khách lẻ** (`POST /customers`) với payload tối thiểu:
     - `full_name`: `Khách lẻ <branchId|POS>`
     - `phone_number`: tự sinh khớp regex `^0[2-9][0-9]{8,9}$` (dạng `029xxxxxxx`)
     - `gender`: bắt buộc, từ modal
     - `branch_ids`: kèm `branchId` nếu có
     => Lưu `walkInCustomerId`.
  2. **Tạo đơn nháp** (`POST /orders`) với:
     - `customer_id`: `walkInCustomerId`
     - `isWalkInCustomer: true`
     - `walkInGender`: bắt buộc
     - `branch_id`: bắt buộc
  - Lưu trạng thái `isWalkInCustomer`, `walkInGender` vào state; reset/đổi chi nhánh sẽ xóa trạng thái này.
- Chặn hoàn toàn voucher/thẻ cho khách lẻ: ẩn tab Thẻ, chặn mở modal thẻ/money card, chặn mua thẻ và chặn thanh toán nếu có `voucher_infor`.

### Ràng buộc/ghi chú
- Thiếu `walkInGender` hoặc `customer_id` khi `isWalkInCustomer=true` → BE trả 400.
- Khách lẻ không được gửi `voucher_infor`.
- Chọn khách thường → tắt trạng thái khách lẻ, xóa `walkInCustomerId`.
- `useGetUsedVouchers` chỉ bật khi có `customer_id` > 0.
- `paymentInfor`: chỉ gửi khi cần chỉ định phương thức thanh toán; nếu chỉ cần set `paid_total` thì bỏ trống, BE auto Cash.

### Điểm cần verify QA
- Nút **Tạo đơn hàng** mở modal ở chế độ khách lẻ mặc định.
- Chọn giới tính → tạo khách lẻ → tạo đơn nháp thành công.
- Khách lẻ không thể mở/áp dụng thẻ, không thể mua thẻ, thanh toán bị chặn nếu có `voucher_infor`.
- Chuyển sang khách thường: không còn trạng thái khách lẻ, flow bình thường.
- Reset/đóng: trạng thái khách lẻ được xóa.
