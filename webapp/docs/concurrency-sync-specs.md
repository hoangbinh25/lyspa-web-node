# Đặc tả đồng bộ Optimistic Concurrency cho Order Module

Tài liệu này mô tả vấn đề hiện tại và yêu cầu kỹ thuật đối với Backend để giải quyết triệt để lỗi "Concurrency Conflict" (Đơn hàng đã được cập nhật bởi người dùng khác) khi Frontend thực hiện Auto-save và Complete Order.

## 1. Vấn đề hiện tại

Hiện tại quy trình hoạt động như sau:

1.  **Frontend (FE)** tải Order Order ID: 100, `rowVersion`: "A".
2.  FE thực hiện Auto-save (gọi API `UpdateOrder`) với `rowVersion`: "A".
3.  **Backend (BE)** xử lý thành công, cập nhật dữ liệu.
    - Tại DB, `rowVersion` của Order 100 thay đổi thành "B".
4.  BE trả về Response thành công (nhưng **không** chứa `rowVersion` mới "B").
5.  FE vẫn giữ `rowVersion`: "A" trong state.
6.  User bấm "Thanh toán" (hoặc Auto-save lần 2). FE gọi API `CompleteOrder` (hoặc `UpdateOrder`) với `rowVersion`: "A" (Cũ).
7.  BE kiểm tra: Client gửi "A" != DB đang là "B" -> **Trả về lỗi Concurrency Conflict**.

Dù FE có thực hiện reload lại data sau khi save (via `GetOrderById`), luôn có một "khoảng thời gian chết" (latency) giữa lúc Save xong và lúc Load mới xong. Nếu user thao tác trong khoảng này, lỗi sẽ xảy ra.

## 2. Giải pháp yêu cầu (Backend)

Để Client luôn được đồng bộ tức thì, các API thay đổi dữ liệu (**Mutation APIs**) cần trả về `rowVersion` mới nhất ngay trong response.

### Yêu cầu 1: Cập nhật Response của API UpdateOrder

API `PUT /api/Order/UpdateOrder/{id}` cần trả về `rowVersion` mới.

**Response hiện tại:**

```json
{
  "isSuccess": true,
  "errorMessage": null
}
```

**Response yêu cầu:**

```json
{
  "isSuccess": true,
  "errorMessage": null,
  "items": {
    // Hoặc data trực tiếp tuỳ chuẩn BE
    "rowVersion": "AAAAAA... (Base64 Mới)"
  }
}
```

### Yêu cầu 2: Cập nhật Response của API CompleteOrder (Nếu chưa có)

Tương tự, nếu `PATCH /api/Order/{id}/complete` thay đổi data nhưng FE cần tiếp tục làm việc (ví dụ in bill, update thêm note), response cũng nên chứa `rowVersion` mới nhất.

## 3. Quy trình phía Frontend (Sau khi BE update)

Sau khi BE hỗ trợ trả về `rowVersion`:

1.  FE gọi `UpdateOrder(data, currentRowVersion: "A")`.
2.  BE update thành công, trả về `newRowVersion: "B"`.
3.  FE nhận response, **cập nhật ngay lập tức** `state.rowVersion = "B"`.
4.  User bấm "Thanh toán" -> FE gửi request với `rowVersion: "B"` -> **Thành công**.

## 4. Debugging

Nếu lỗi vẫn xảy ra sau khi áp dụng mô hình trên, FE và BE cần đối chiếu log:

- **FE Log**: Client sending RowVersion `[Base64_String]`
- **BE Log**: Server received `[Base64_String]`. DB current RowVersion is `[Base64_String]`.

Message lỗi Backend nên (như đã implement) trả về string so sánh để dễ debug:
`"Client gửi [A], DB đang có [B]"`
