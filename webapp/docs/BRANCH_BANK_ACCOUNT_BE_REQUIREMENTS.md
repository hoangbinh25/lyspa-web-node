# BE Requirements - Branch & Bank Account APIs

Tài liệu này tổng hợp trạng thái API và contract cần giữ ổn định để FE hoàn thiện các màn liên quan chi nhánh và tài khoản ngân hàng nhận tiền.

## 1) Trạng thái hiện tại

### 1.1 Đã có
- `GET /api/branches/{id}/detail`
  - FE đang dùng để lấy danh sách tài khoản nhận tiền theo chi nhánh khi thanh toán chuyển khoản/quẹt thẻ.
  - Field FE đang dùng:
    - `bank_accounts[].id`
    - `bank_accounts[].bank_name`
    - `bank_accounts[].account_number`
    - `bank_accounts[].account_name`
    - `bank_accounts[].is_default`
- `GET /api/branches/search` (hoặc API list tương đương)
  - FE đang dùng để render dropdown chọn chi nhánh.
  - Tối thiểu cần:
    - `id`
    - `branch_name`

### 1.2 Đã có thêm
- API CRUD riêng cho tài khoản ngân hàng theo chi nhánh:
  - `POST /api/branches/{id}/bank-accounts`
  - `PUT /api/branches/{id}/bank-accounts/{bank_account_id}`
  - `DELETE /api/branches/{id}/bank-accounts/{bank_account_id}`

## 2) Contract API hiện có cần giữ ổn định

## 2.1 Tạo tài khoản ngân hàng chi nhánh

`POST /api/branches/{id}/bank-accounts`

Request body:

```json
{
  "bank_name": "Vietcombank",
  "account_number": "001100223344",
  "account_name": "CONG TY ABC",
  "bank_branch": "CN HCM",
  "is_default": true,
  "note": "Tai khoan thu chinh"
}
```

Response (gợi ý):

```json
{
  "is_success": true,
  "items": {
    "id": 15,
    "bank_name": "Vietcombank",
    "account_number": "001100223344",
    "account_name": "CONG TY ABC",
    "bank_branch": "CN HCM",
    "is_default": true,
    "note": "Tai khoan thu chinh"
  }
}
```

## 2.2 Cập nhật tài khoản ngân hàng chi nhánh

`PUT /api/branches/{id}/bank-accounts/{bank_account_id}`

Request body:

```json
{
  "bank_name": "ACB",
  "account_number": "123123123",
  "account_name": "SPA ACB",
  "bank_branch": "CN Q1",
  "is_default": false,
  "note": "Tai khoan phu"
}
```

Response:

```json
{
  "is_success": true,
  "items": {
    "id": 15,
    "bank_name": "ACB",
    "account_number": "123123123",
    "account_name": "SPA ACB",
    "bank_branch": "CN Q1",
    "is_default": false,
    "note": "Tai khoan phu"
  }
}
```

## 2.3 Xóa tài khoản ngân hàng chi nhánh

`DELETE /api/branches/{id}/bank-accounts/{bank_account_id}`

Response:

```json
{
  "is_success": true,
  "items": {
    "message": "Deleted"
  }
}
```

## 3) Rule dữ liệu & validation

1. `account_number` bắt buộc, trim khoảng trắng đầu/cuối.
2. `bank_name`, `account_name` bắt buộc.
3. Không cho phép trùng `account_number` trong cùng 1 chi nhánh (khuyến nghị unique theo `branch_id + account_number`).
4. `is_default = true`:
   - BE cần tự bỏ default của các tài khoản khác cùng chi nhánh (đảm bảo chỉ có 1 default).
5. Không cho xóa tài khoản default nếu chi nhánh chỉ còn đúng 1 tài khoản hoạt động.
6. Trả `400` với `error_message` rõ ràng khi dữ liệu không hợp lệ.

## 4) Ảnh hưởng tới luồng thanh toán (cần giữ ổn định)

FE thanh toán chuyển khoản/quẹt thẻ dùng thông tin tài khoản chi nhánh để gửi snapshot vào payment:
- `receiver_branch_bank_account_id`
- `receiver_bank_name`
- `receiver_account_number`
- `receiver_account_name`

BE cần đảm bảo:
1. Khi account bị đổi tên/số tài khoản sau này, lịch sử payment cũ vẫn giữ nguyên theo snapshot đã lưu.
2. Nếu account đã bị xóa, payment cũ không bị lỗi khi đọc lịch sử.

## 5) Contract tối thiểu cho API detail chi nhánh

`GET /api/branches/{id}/detail` cần tiếp tục trả:

```json
{
  "id": 2,
  "branch_name": "Chi nhanh Quan 1",
  "bank_accounts": [
    {
      "id": 15,
      "bank_name": "Vietcombank",
      "account_number": "001100223344",
      "account_name": "CONG TY ABC",
      "bank_branch": "CN HCM",
      "is_default": true,
      "note": null
    }
  ]
}
```

## 6) Phân quyền (khuyến nghị)

- Xem danh sách/detail chi nhánh và bank account: `Manager/Admin/Cashier`.
- CRUD bank account: `Manager/Admin`.

## 7) Checklist nghiệm thu BE

1. Tạo/sửa/xóa bank account thành công qua 3 API mới.
2. `GET /api/branches/{id}/detail` phản ánh đúng thay đổi ngay sau CRUD.
3. Đảm bảo duy nhất 1 tài khoản default mỗi chi nhánh.
4. Payment history cũ vẫn hiển thị đúng snapshot sau khi sửa/xóa account.
5. Trả lỗi chuẩn:
   - `400` validate
   - `404` branch/account không tồn tại
   - `403` không đủ quyền

## 8) Cập nhật cho chi nhánh và tài khoản ngân hàng

1. Với màn chọn chi nhánh:
- Duy trì endpoint list chi nhánh trả tối thiểu `id`, `branch_name`.

2. Với màn thanh toán chuyển khoản/quẹt thẻ:
- Duy trì endpoint `GET /api/branches/{id}/detail` trả `bank_accounts[]` đầy đủ để FE bind dropdown.

3. Với màn quản trị cấu hình tài khoản ngân hàng chi nhánh:
- Dùng bộ API CRUD đã có:
  - `POST /api/branches/{id}/bank-accounts`
  - `PUT /api/branches/{id}/bank-accounts/{bank_account_id}`
  - `DELETE /api/branches/{id}/bank-accounts/{bank_account_id}`
- Sau CRUD, dữ liệu cần phản ánh ngay khi gọi lại `GET /api/branches/{id}/detail`.

## 9) Trạng thái API bank account theo chi nhánh

Hiện tại:
- Đã có API lấy danh sách tài khoản theo chi nhánh: `GET /api/branches/{id}/detail`.
- Đã có API CRUD tài khoản ngân hàng chi nhánh:
  - `POST /api/branches/{id}/bank-accounts`
  - `PUT /api/branches/{id}/bank-accounts/{bank_account_id}`
  - `DELETE /api/branches/{id}/bank-accounts/{bank_account_id}`

## 10) Cập nhật trọng tâm cho phần tài khoản ngân hàng chi nhánh

Mục tiêu: FE có thể cấu hình, chọn, và gửi metadata thanh toán ổn định theo từng chi nhánh.

### 10.1 Contract field cần thống nhất

Trong `bank_accounts[]` của `GET /api/branches/{id}/detail`, cần đảm bảo luôn có:
- `id` (number)
- `bank_name` (string)
- `account_number` (string)
- `account_name` (string)
- `bank_branch` (string | null)
- `is_default` (boolean)
- `note` (string | null)

Khuyến nghị thêm (nếu hệ thống đang có trạng thái hoạt động):
- `is_active` (boolean)

### 10.2 Quy ước response sau CRUD

Để FE update UI ngay mà không cần gọi lại nhiều lần:
- `POST/PUT` nên trả object tài khoản vừa tạo/cập nhật trong `items`.
- `DELETE` nên trả `is_success=true` + `message`.

Ví dụ lỗi chuẩn:

```json
{
  "is_success": false,
  "error_message": "Tài khoản ngân hàng đã tồn tại trong chi nhánh."
}
```

### 10.3 Quy tắc nghiệp vụ cần BE đảm bảo

1. Mỗi chi nhánh chỉ có tối đa 1 tài khoản `is_default=true`.
2. Khi set default cho tài khoản mới, BE tự unset default các tài khoản còn lại.
3. Không cho xóa tài khoản default duy nhất nếu chi nhánh vẫn cần tài khoản nhận tiền.
4. Nếu có `is_active=false`, API detail chỉ trả account active cho màn POS (hoặc cần thêm query rõ ràng để FE chủ động).

### 10.4 Tương thích luồng thanh toán chuyển khoản/quẹt thẻ

FE sẽ lấy account theo chi nhánh, user chọn account và gửi snapshot:
- `receiver_branch_bank_account_id`
- `receiver_bank_name`
- `receiver_account_number`
- `receiver_account_name`

BE cần giữ nguyên snapshot đã lưu trong payment, không phụ thuộc cấu hình account hiện tại.

### 10.5 Checklist tích hợp FE-BE (bank account)

1. Tạo 2 tài khoản cùng chi nhánh, set default lần lượt, kiểm tra chỉ còn 1 default.
2. Cập nhật account name/number, `GET /api/branches/{id}/detail` phản ánh đúng.
3. Xóa account và kiểm tra dropdown FE cập nhật đúng danh sách.
4. Tạo payment chuyển khoản dùng account A, sau đó đổi account A, lịch sử payment vẫn hiển thị snapshot cũ.
