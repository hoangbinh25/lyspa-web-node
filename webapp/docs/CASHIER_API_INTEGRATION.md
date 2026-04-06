# Hướng dẫn ghép API – Luồng thu ngân & thẻ

Tài liệu này dành cho frontend (POS/thu ngân) để gọi API hiện tại, bao gồm luồng bán hàng, dùng thẻ, và yêu cầu phân quyền.

## 0) Phân quyền & đăng nhập

### Đăng nhập
- **Endpoint**: `POST /api/auth/login`
- **Response**: Nhận `token` JWT
- **Sử dụng**: Gửi token qua header `Authorization: Bearer <token>` ở mọi request cần bảo vệ

### Claims trong token
- `id`: ID nhân viên
- `name`: Tên nhân viên
- `email`: Email
- `PositionId`: Vị trí công việc
- `BranchId`: Chi nhánh (có thể nhiều)
- `role`: Admin/Manager/Cashier/Technicians/None

### Yêu cầu phân quyền
Các endpoint thu ngân yêu cầu `role` thuộc: **Admin, Manager, Cashier**

---

## 1) Luồng bán hàng/thu ngân

### 1.1. Lấy danh sách đơn
```
GET /api/order/getlist?status=...
```
- Có paging trong `GetOrderRequest`
- Query params: `status`, `page_index`, `page_size`, etc.

### 1.2. Tạo đơn hàng
```
POST /api/order/create
```

**Body** (`CreateOrderDto`):
```json
{
  "customer_id": 123,
  "branch_id": 1,
  "order_infor": {
    "order_discount_total": 0,
    "tax_total": 0,
    "fee_total": 0,
    "grand_total": 500000,
    "paid_total": 500000
  },
  "payment_infor": {
    "method": 2,
    "ref_code": "REF123",
    "payment_status": 0,
    "debt_status": 1
  },
  "services": [
    {
      "ref_id": 10,
      "service_type": 1,
      "name_snapshot": "Gội đầu dưỡng sinh",
      "unit_price": 300000,
      "qty": 1,
      "service_employee_id": 5,
      "consultant_employee_id": 3,
      "sales_employee_id": 4,
      "referrer_employee_id": 2
    }
  ],
  "voucher_infor": {
    "voucher_id": 55,
    "row_version": "<row_version_base64>"
  }
}
```

**Các trường quan trọng**:
- `customer_id` (bắt buộc): ID khách hàng
- `branch_id` (bắt buộc): ID chi nhánh
- `order_infor`: Thông tin tổng tiền, giảm giá, thuế, phí
- `payment_infor`: Phương thức thanh toán, mã ref, trạng thái
- `services`: Mảng `OrderItemToBuy` với các loại:
  - Type = Service (1): Dịch vụ
  - Type = Product (2): Sản phẩm  
  - Type = Voucher (3): Thẻ
- `voucher_infor` (tùy chọn): Thông tin thẻ sử dụng

**Nhân viên trong OrderItem**:
- `service_employee_id`: Nhân viên thực hiện dịch vụ (bắt buộc cho item dịch vụ/thẻ)
- `consultant_employee_id`: Nhân viên tư vấn (tùy chọn)
- `sales_employee_id`: Nhân viên bán hàng (tùy chọn)
- `referrer_employee_id`: Nhân viên giới thiệu (tùy chọn)

### 1.3. Cập nhật đơn hàng
```
PUT /api/order/{id}
```

**Body** (`UpdateOrderDto`): Tương tự `CreateOrderDto`

**Lưu ý**:
- PaymentInfor sẽ xoá payment cũ và thêm mới
- Items được replace theo payload
- Không cập nhật khi đơn đã Cancelled hoặc Completed có thanh toán

### 1.4. Hoàn thành đơn
```
PATCH /api/order/{id}/complete
```

**Body** (`CompleteOrderDto`):
```json
{
  "additional_payment": 0,
  "payment_method": 2,
  "ref_code": "REF123",
  "completion_note": "Hoàn thành đơn hàng"
}
```

**Điều kiện**:
- Chỉ hoàn thành khi `paid_total >= grand_total`
- Nếu thiếu tiền, API trả lỗi với số tiền còn thiếu

### 1.5. Hủy đơn
```
PUT /api/order/{id}/cancel
```
- Soft cancel
- Chặn nếu đã Completed và có thanh toán

### 1.6. Xóa vĩnh viễn
```
DELETE /api/order/{id}/permanent
```
- Chặn nếu đã có thanh toán

### 1.7. Tổng quan
```
GET /api/order/overview
```
- Dashboard trạng thái/nợ/doanh thu

---

## 2) Ghi nhận thẻ trong đơn hàng

### 2.1. Sử dụng thẻ đã mua
Khi khách hàng sử dụng thẻ đã mua:

1. Tạo một `OrderItem` với:
   - `Type = Voucher (3)`
   - `Amount = 0` (thể hiện sử dụng quyền lợi thẻ, không phải mua mới)
   - `service_employee_id`: Nhân viên thực hiện dịch vụ

2. Gửi `voucher_infor` trong Create/Update:
   ```json
   {
     "voucher_id": 55,
     "row_version": "<row_version_base64>"
   }
   ```
   - **Lưu ý:** Nếu gửi `voucher_infor`, BE sẽ **replace** item Voucher và đặt `name_snapshot = "Voucher"` (không giữ `service_employee_id`).
   - Để giữ `name_snapshot` và nhân viên, **không gửi** `voucher_infor`, chỉ gửi item Voucher trong `services`.

3. Service sẽ:
   - Trừ lượt/saldo CustomerVoucher trong cùng transaction
   - Gắn `LastOrderId`, `LastUsedAt`
   - Kiểm tra RowVersion để tránh tranh chấp

**Xử lý lỗi RowVersion**:
- Nếu RowVersion lệch → Báo lỗi "thẻ đã thay đổi ở quầy khác"
- Frontend cần reload thẻ và thử lại

### 2.1.1. Dùng thẻ (giảm số lần) trong luồng thu ngân
**Nguyên tắc:**
- **Trừ số lần thẻ chỉ xảy ra khi gọi `complete` đơn**.
- **Đơn còn nợ vẫn trừ số lần** (không phụ thuộc `PaidTotal`).
- Item thẻ dùng quyền lợi phải là **0 đồng** và **ref_id = voucher.id** (ID mẫu thẻ), không phải `customer_voucher.id`.

**Cấu trúc item thẻ dùng quyền lợi:**
```json
{
  "service_type": 3,
  "ref_id": 55,
  "name_snapshot": "Su dung the",
  "unit_price": 0,
  "qty": 1,
  "service_employee_id": 5
}
```

**Yêu cầu bắt buộc:**
- `service_type = Voucher`
- `unit_price = 0`
- `qty > 0`
- `ref_id = voucher.id`

**Luồng chuẩn:**
1. Tạo/Update đơn với item thẻ 0 đồng  
   `POST /api/order` hoặc `PUT /api/order/{id}`
2. Complete đơn để trừ số lần  
   `PATCH /api/order/{id}/complete`

**Body mẫu (nếu có thanh toán thêm):**
```json
{
  "additional_payments": [
    { "method": 2, "amount": 200000, "ref_code": "CASH-01" }
  ],
  "completion_note": "Khách thanh toán thêm"
}
```

**Các lỗi thường gặp:**
1. **Không trừ số lần**
   - Chưa gọi `PATCH /api/order/{id}/complete`.
   - Item thẻ không đúng format (không phải `unit_price=0`, hoặc `ref_id` không phải voucher.id).
2. **Trừ sai thẻ**
   - FE truyền `ref_id = customer_voucher.id` (sai).
   - Đúng: `ref_id = voucher.id` (mẫu thẻ).

**Kiểm tra dữ liệu thẻ sau khi complete:**
`GET /api/vouchers/getlistvouchersbycustomer/{customer_id}`  
Kiểm tra `remaining_uses` đã giảm đúng.

### 2.2. Bán thẻ mới
Khi bán thẻ cho khách hàng:

1. Tạo `OrderItem` với:
   - `Type = Voucher (3)`
   - `unit_price`: Giá bán thẻ
   - `qty`: Số lượng thẻ
   - `consultant_employee_id`: Nhân viên tư vấn (tùy chọn)
   - `sales_employee_id`: Nhân viên bán hàng (tùy chọn)
   - `referrer_employee_id`: Nhân viên giới thiệu (tùy chọn)

2. Tạo payment info với số tiền khách trả

3. Sau khi thanh toán:
   - Thẻ khách sở hữu có `OwnershipStatus = Purchased`
   - Backend tự động chuyển từ `TrialAssigned` → `Purchased`

---

## 3) API thẻ (voucher)

### 3.1. Cấp thẻ cho khách (gán/thử)
```
POST /api/vouchers/providetocustomer
```

**Body**:
```json
{
  "customer_ids": [123, 456],
  "voucher_id": 10,
  "branch_id": 1,
  "card_function_description": "Thẻ spa cao cấp",
  "description": "Gói dịch vụ 10 lần",
  "number_uses": 10,
  "usage_count": 10,
  "initial_uses": 10,
  "price": 2000000,
  "issued_at": "2024-01-01T00:00:00Z",
  "expire_at": "2024-12-31T23:59:59Z"
}
```

**Lưu ý**:
- Backend chặn cấp trùng cùng voucher cho một khách
- `OwnershipStatus` mặc định: `TrialAssigned`
- Khi bán thẻ qua order → chuyển sang `Purchased`

### 3.2. Danh sách thẻ khách hàng
```
GET /api/vouchers/getlistcustomer
```

Query params:
- `customer_id`: ID khách hàng
- `status`: Trạng thái thẻ
- `type`: Loại thẻ
- `page_index`, `page_size`: Phân trang

### 3.3. Danh sách thẻ chưa sử dụng
```
GET /api/vouchers/GetListUnUseVouchers
```

### 3.4. Danh sách thẻ đã sử dụng
```
GET /api/vouchers/GetListVouchersUsed
```

---

## 4) Quy tắc UI/UX cho Frontend

### 4.1. Authentication
- Bắt buộc login trước
- Lưu token (localStorage/sessionStorage)
- Gửi Bearer token ở mọi API call

### 4.2. Authorization
- Chỉ hiển thị/cho thao tác thu ngân nếu:
  ```
  role ∈ {Admin, Manager, Cashier}
  ```
- Đọc từ token claim `role`

### 4.3. Form tạo/cập nhật đơn
- Cho phép thêm nhiều item
- Mỗi item service/product/thẻ:
  - Nhập giá, số lượng
  - Chọn nhân viên tương ứng:
    - **Dịch vụ**: service_employee_id (bắt buộc)
    - **Bán thẻ/sản phẩm**: consultant, sales, referrer (tùy chọn)
    - **Dùng thẻ đã mua**: chỉ cần service_employee_id

### 4.4. Hoàn thành đơn
- Nếu API trả thiếu tiền:
  - Hiển thị số tiền còn thiếu
  - Yêu cầu thanh toán thêm
  - Gửi lại complete với `additional_payment`

### 4.5. Sử dụng thẻ
- Lấy `row_version` từ dữ liệu thẻ
- Gửi kèm để tránh tranh chấp
- Nếu API báo "thẻ đã thay đổi":
  - Reload thẻ
  - Thử lại

### 4.6. Hiển thị thông tin thẻ
- Thẻ đã mua: Hiển thị số dư/lượt còn lại
- Thẻ chưa mua: Hiển thị giá bán
- Phân biệt rõ:
  - **Sử dụng thẻ** (Amount = 0, có voucher_infor)
  - **Mua thẻ** (Amount = giá bán, không có voucher_infor)

---

## 5) Ví dụ cURL

### 5.1. Đăng nhập
```bash
curl -X POST https://<host>/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "code": "NV001",
    "password": "123456"
  }'
```

### 5.2. Tạo đơn với dịch vụ và sử dụng thẻ
```bash
curl -X POST https://<host>/api/order/create \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "customer_id": 123,
    "branch_id": 1,
    "order_infor": {
      "order_discount_total": 0,
      "tax_total": 0,
      "fee_total": 0,
      "grand_total": 0,
      "paid_total": 0
    },
    "payment_infor": {
      "method": 2,
      "payment_status": 0,
      "debt_status": 0
    },
    "services": [
      {
        "ref_id": 10,
        "service_type": 1,
        "name_snapshot": "Gội tắm",
        "unit_price": 300000,
        "qty": 1,
        "service_employee_id": 5
      },
      {
        "ref_id": 55,
        "service_type": 3,
        "name_snapshot": "Sử dụng thẻ",
        "unit_price": 0,
        "qty": 1,
        "service_employee_id": 5
      }
    ],
    "voucher_infor": {
      "voucher_id": 55,
      "row_version": "<row_version_base64>"
    }
  }'
```

### 5.3. Bán thẻ mới
```bash
curl -X POST https://<host>/api/order/create \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "customer_id": 123,
    "branch_id": 1,
    "order_infor": {
      "order_discount_total": 0,
      "tax_total": 0,
      "fee_total": 0,
      "grand_total": 2000000,
      "paid_total": 2000000
    },
    "payment_infor": {
      "method": 2,
      "ref_code": "SALE001",
      "payment_status": 0,
      "debt_status": 1
    },
    "services": [
      {
        "ref_id": 10,
        "service_type": 3,
        "name_snapshot": "Thẻ spa 10 lần",
        "unit_price": 2000000,
        "qty": 1,
        "consultant_employee_id": 3,
        "sales_employee_id": 4,
        "referrer_employee_id": 2
      }
    ]
  }'
```

---

## 6) Ghi chú kỹ thuật

### 6.1. Authorization
- OrderController đã yêu cầu role (Admin/Manager/Cashier)
- Claims role có trong JWT (từ `Employee.Role`)

### 6.2. Ownership Status
- `OwnershipStatus = TrialAssigned`: Khi cấp qua provide
- `OwnershipStatus = Purchased`: Sau khi bán thẻ
- Backend cần flow auto chuyển khi thanh toán đơn có thẻ

### 6.3. Database Migration
- Thêm cột `OwnershipStatus` (enum) cho bảng `CustomerVouchers`
- Cần migration và chạy cập nhật DB trước khi dùng

### 6.4. Row Version
- Sử dụng để tránh tranh chấp khi nhiều quầy cùng dùng thẻ
- Mỗi lần update thẻ, row_version thay đổi
- Frontend phải gửi row_version hiện tại khi sử dụng thẻ

### 6.5. Employee Roles
Các loại nhân viên trong đơn hàng:
- **Service Employee**: Người thực hiện dịch vụ (bắt buộc cho dịch vụ/thẻ)
- **Consultant**: Người tư vấn (tùy chọn, cho bán hàng/thẻ)
- **Sales**: Người bán hàng (tùy chọn, cho bán hàng/thẻ)
- **Referrer**: Người giới thiệu (tùy chọn, cho bán hàng/thẻ)

---

## 7) Checklist Implementation

### Frontend Tasks
- [ ] Implement login flow với JWT token storage
- [ ] Add Authorization header to all API calls
- [ ] Check user role before showing cashier features
- [ ] Update order creation form với employee selection
- [ ] Implement voucher usage flow với row_version
- [ ] Handle row_version conflict errors
- [ ] Add employee selection for each order item
- [ ] Distinguish between "using voucher" vs "buying voucher"
- [ ] Show remaining balance/uses for owned vouchers
- [ ] Implement complete order flow với additional payment
- [ ] Add error handling for insufficient payment

### Backend Tasks (if needed)
- [ ] Verify OrderController authorization
- [ ] Add OwnershipStatus column to CustomerVouchers table
- [ ] Implement auto-transition TrialAssigned → Purchased
- [ ] Ensure row_version is returned in voucher APIs
- [ ] Test concurrent voucher usage scenarios

---

## 8) Common Issues & Solutions

### Issue 1: "Thẻ đã thay đổi ở quầy khác"
**Cause**: Row version mismatch
**Solution**: 
1. Reload voucher data
2. Get latest row_version
3. Retry the operation

### Issue 2: "Không đủ tiền thanh toán"
**Cause**: paid_total < grand_total
**Solution**:
1. Show remaining amount to user
2. Collect additional payment
3. Call complete API with additional_payment

### Issue 3: "Không có quyền truy cập"
**Cause**: User role not in [Admin, Manager, Cashier]
**Solution**:
1. Check token claims
2. Verify user role
3. Redirect to appropriate page

### Issue 4: "Thẻ không còn lượt/số dư"
**Cause**: Voucher exhausted
**Solution**:
1. Check remaining_uses or remaining_balance
2. Disable "Use" button if zero
3. Show appropriate message

---

## 9) API Response Examples

### Success Response
```json
{
  "is_success": true,
  "error_message": null,
  "items": {
    "order_id": 123,
    "code": "ORD001",
    "grand_total": 500000,
    "paid_total": 500000,
    "status": 0
  }
}
```

### Error Response
```json
{
  "is_success": false,
  "error_message": "Số tiền thanh toán chưa đủ. Còn thiếu: 100,000 VNĐ",
  "items": null
}
```

### Row Version Conflict
```json
{
  "is_success": false,
  "error_message": "Thẻ đã được sử dụng ở quầy khác. Vui lòng tải lại thông tin thẻ.",
  "items": null
}
```
