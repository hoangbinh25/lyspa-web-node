# Yêu cầu Cập nhật Backend - Ngày 29/12/2025

Tài liệu này tổng hợp các yêu cầu cập nhật phía Backend để đồng bộ với các tính năng mới trên Frontend (Cashier & Commission).

## 1. Module Voucher

### API: Get List Vouchers By Customer

- **Endpoint**: `/api/vouchers/GetListVouchersByCustomer/{customerId}`
- **Yêu cầu**: Bổ sung hỗ trợ tham số query string `ownership_status` (int) để lọc danh sách.
- **Mục đích**: Phân biệt thẻ đã mua (Purchased) và thẻ được gán dùng thử (Trial/Assigned) để hiển thị đúng trên giao diện Thu ngân.
- **Mapping Values (Frontend Enum `OwnershipStatus`)**:
  - `0`: TrialAssigned (Thẻ được gán/dùng thử)
  - `1`: Purchased (Thẻ đã mua)
    _(Backend cần xác nhận lại mapping value này nếu có thay đổi)_

## 2. Module Order (Đơn hàng)

### API: Create/Update Order

- **Payload**: Trong danh sách `services` (các item trong đơn hàng), cần bổ sung trường để lưu nhiều nhân viên thực hiện.
- **Trường đề xuất**: `service_employee_ids` (List<int> hoặc Array<int>).
- **Mục đích**:
  - Tính năng mới cho phép chọn **nhiều nhân viên** thực hiện cho một dịch vụ hoặc một thẻ liệu trình đã mua.
  - Hiện tại API chỉ nhận `service_employee_id` (single value).
- **Tác động**:
  - Cần cập nhật DB schema để lưu quan hệ `OrderService` - `Employee` (One-to-Many hoặc Many-to-Many).
  - Cần cập nhật logic tính toán hoa hồng (Commission) để phân chia cho danh sách nhân viên này.

## 3. Module Commission (Hoa hồng)

### Xử lý dữ liệu Legacy (Type = 0)

- **Hiện trạng**: Một số dữ liệu cũ có `commission_type` trả về `0` (Unknown).
- **Xử lý Frontend**: Đã cập nhật logic để tự động hiển thị `0` thành `2` (VND/Fixed Amount).
- **Yêu cầu Backend**:
  - Đảm bảo các API tạo/cập nhật cấu hình hoa hồng không cho phép lưu giá trị `0`. Mặc định nên là `1` (%) hoặc `2` (VND).
  - Nếu có thể, migrate dữ liệu cũ từ `0` sang `2` trong DB để đồng bộ hoàn toàn.
