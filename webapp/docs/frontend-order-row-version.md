# Hướng dẫn FE - Optimistic Concurrency Control cho Order

## Tổng quan

Backend đã hỗ trợ optimistic concurrency control cho Order bằng cách sử dụng `row_version`. Điều này giúp tránh xung đột khi nhiều người cùng cập nhật một đơn hàng.

## Cơ chế hoạt động

1. **GET Order**: Backend trả về `row_version` hiện tại của order
2. **UPDATE/COMPLETE Order**: Frontend gửi `row_version` đã nhận được
3. **Validation**: Backend kiểm tra `row_version` có khớp không
   - Nếu khớp: Cập nhật thành công
   - Nếu không khớp: Trả về lỗi `DbUpdateConcurrencyException` với message "Đơn hàng đã được cập nhật bởi người dùng khác. Vui lòng tải lại và thử lại."

## API Endpoints

### 1. GET /api/Order/{id}

**Response:**

```json
{
  "isSuccess": true,
  "items": {
    "orderId": 123,
    "code": "ORD-000123",
    "status": 1,
    "grandTotal": 500000,
    "paidTotal": 0,
    "rowVersion": "AAAAAAAAB9E=" // ← Base64 encoded byte array
    // ... other fields
  }
}
```

**Frontend cần:**

- Lưu `row_version` vào state khi load order
- Ví dụ: `detail.row_version` hoặc `items.row_version`

---

### 2. POST /api/Order/Create

**Response:**

```json
{
  "isSuccess": true,
  "items": {
    "id": 123,
    "code": "ORD-000123",
    "rowVersion": "AAAAAAAAB9E=" // ← RowVersion (cùng cấp với id)
  }
}
```

**Frontend cần:**

- Lưu `row_version` từ response vào state
- Ví dụ: `createdOrder.rowVersion` hoặc `createdOrder.order.row_version`

---

### 3. PUT /api/Order/UpdateOrder/{id}

**Request Body:**

```json
{
  "orderInfor": {
    "orderDiscountTotal": 50000,
    "taxTotal": 0,
    "feeTotal": 0,
    "grandTotal": 450000,
    "paidTotal": 0,
    "rowVersion": "AAAAAAAAB9E="  // ← Gửi row_version đã lưu
  },
  "services": [...],
  "voucherInfor": [...],
  "paymentInfor": {...}
}
```

**Success Response:**

```json
{
  "isSuccess": true,
  "errorMessage": null
}
```

**Error Response (Concurrency Conflict):**

```json
{
  "isSuccess": false,
  "errorMessage": "Đơn hàng đã được cập nhật bởi người dùng khác. Vui lòng tải lại và thử lại."
}
```

**Frontend cần:**

- Gửi `order_infor.row_version` trong request body
- Nếu nhận được lỗi concurrency:
  1. Hiển thị thông báo cho user
  2. Tải lại order mới nhất
  3. Yêu cầu user thực hiện lại thao tác

---

### 4. PATCH /api/Order/{id}/complete

**Request Body:**

```json
{
  "rowVersion": "AAAAAAAAB9E=", // ← Gửi row_version đã lưu
  "additionalPayments": [
    {
      "method": 0,
      "amount": 450000,
      "refCode": null
    }
  ],
  "balanceVoucherIds": [],
  "completionNote": "Hoàn thành đơn hàng"
}
```

**Success Response:**

```json
{
  "isSuccess": true,
  "items": {
    "message": "Đơn hàng đã được hoàn thành thành công",
    "data": {...},
    "completedAt": "2025-12-25T09:48:16Z",
    "summary": {...}
  }
}
```

**Error Response (Concurrency Conflict):**

```json
{
  "isSuccess": false,
  "errorMessage": "Đơn hàng đã được cập nhật bởi người dùng khác. Vui lòng tải lại và thử lại."
}
```

**Frontend cần:**

- Gửi `row_version` (đã có trong `ICompleteOrderBody`) trong request body
- Xử lý lỗi concurrency tương tự như UpdateOrder

---

## Lưu ý quan trọng

### 1. Format dữ liệu

- `row_version` là **byte array** được encode thành **Base64 string**
- Backend tự động xử lý encode/decode
- Frontend chỉ cần lưu và gửi lại string đã nhận

### 2. Khi nào cần gửi row_version?

- **GET**: Không cần gửi, chỉ nhận
- **POST (Create)**: Không cần gửi, nhận từ response
- **PUT (Update)**: **BẮT BUỘC** gửi trong `order_infor.row_version`
- **PATCH (Complete)**: **BẮT BUỘC** gửi trong `row_version`

### 3. Xử lý lỗi concurrency

```typescript
try {
  const response = await updateOrder(orderId, orderData);
  if (!response.isSuccess) {
    if (
      response.errorMessage?.includes("đã được cập nhật bởi người dùng khác")
    ) {
      // Concurrency conflict
      showNotification(
        "Đơn hàng đã được cập nhật bởi người khác. Đang tải lại..."
      );
      await reloadOrder(orderId);
      // Yêu cầu user thực hiện lại
    } else {
      // Lỗi khác
      showError(response.errorMessage);
    }
  }
} catch (error) {
  showError("Có lỗi xảy ra");
}
```

### 4. State management

```typescript
// Reducer
interface OrderState {
  orderId: number;
  code: string;
  rowVersion: string | null;  // ← Thêm field này
  // ... other fields
}

// Khi load order
case 'ORDER_LOADED':
  return {
    ...state,
    orderId: action.payload.orderId,
    rowVersion: action.payload.rowVersion,  // ← Lưu row_version
    // ...
  };

// Khi update/complete
const orderInfor = {
  ...orderData,
  rowVersion: state.rowVersion,  // ← Gửi row_version từ state
};
```

---

## Testing

### Test case 1: Update thành công

1. User A load order (nhận `row_version` = "ABC")
2. User A update order với `row_version` = "ABC"
3. ✅ Success

### Test case 2: Concurrency conflict

1. User A load order (nhận `row_version` = "ABC")
2. User B load order (nhận `row_version` = "ABC")
3. User B update order với `row_version` = "ABC" → ✅ Success (row_version mới = "DEF")
4. User A update order với `row_version` = "ABC" → ❌ Error: "Đơn hàng đã được cập nhật bởi người dùng khác"
5. User A reload order (nhận `row_version` = "DEF")
6. User A update lại với `row_version` = "DEF" → ✅ Success

---

## Câu hỏi thường gặp

**Q: Có bắt buộc phải gửi row_version không?**
A: Không bắt buộc, nhưng **KHUYẾN KHÍCH** để tránh xung đột dữ liệu. Nếu không gửi, backend sẽ bỏ qua kiểm tra concurrency.

**Q: row_version có thể null không?**
A: Có, `row_version` có thể null. Backend sẽ bỏ qua kiểm tra nếu null.

**Q: Khi nào row_version thay đổi?**
A: Mỗi khi order được update (UpdateOrder, CompleteOrder, CancelOrder, v.v.), SQL Server tự động tạo `row_version` mới.

**Q: Frontend có cần decode Base64 không?**
A: Không, frontend chỉ cần lưu và gửi lại string đã nhận. Backend xử lý encode/decode.
