# Activity Logs - Hướng Dẫn Sử Dụng

## Tổng Quan

Hệ thống Activity Logs ghi lại tất cả các hoạt động quan trọng trong hệ thống với phân loại màu sắc trực quan.

## Truy Cập

**URL**: `/activity-logs`

**Quyền truy cập**: Admin, Manager

## Phân Loại Màu Sắc

### 🟢 Màu Xanh Lá (Green) - Tạo Mới
- Tạo đơn hàng
- Tạo khách hàng
- Tạo sản phẩm/dịch vụ
- Tất cả hành động POST/Create

### 🔵 Màu Xanh Dương (Blue) - Cập Nhật
- Hoàn thành đơn hàng
- Cập nhật thông tin
- Tất cả hành động PUT/PATCH/Update

### 🔴 Màu Đỏ (Red) - Xóa/Hủy
- Hủy đơn hàng
- Xóa dữ liệu
- Tất cả hành động DELETE

### ⚪ Màu Xám (Gray) - Khác
- Các hành động đặc biệt

## Tính Năng

### 1. Bộ Lọc
- **Từ ngày / Đến ngày**: Lọc theo khoảng thời gian
- **Loại hoạt động**: Dropdown chọn loại (Tạo đơn hàng, Cập nhật, Xóa, etc.)
- **Người thực hiện**: Tìm kiếm theo tên người thực hiện

### 2. Timeline View
- Hiển thị dạng timeline với dots màu sắc
- Mỗi activity hiển thị trong card riêng
- Hover để xem shadow effect

### 3. Thông Tin Chi Tiết
Mỗi log hiển thị:
- **Tiêu đề**: Mô tả chi tiết bằng tiếng Việt
- **Badge màu**: Phân loại theo loại hoạt động
- **Người thực hiện**: Tên nhân viên hoặc "System"
- **Thời gian**: Format dd/MM/yyyy HH:mm
- **Đối tượng**: Entity type (đã dịch) + ID
- **Phương thức HTTP**: POST/PUT/DELETE với màu tương ứng
- **API Path**: Đường dẫn API được gọi
- **Action Name**: Tên action trong controller

### 4. Pagination
- Hiển thị trang hiện tại / tổng số trang
- Nút Trang trước / Trang sau
- Mặc định 50 items/trang

## Ví Dụ Log

### Tạo Đơn Hàng (Green)
```
Đã tạo mới đơn hàng #DH000123 thành công
- Người thực hiện: Nguyễn Văn A
- Thời gian: 15/01/2026 20:30
- Đối tượng: đơn hàng #123
- Phương thức: POST
- API: /api/orders
```

### Hoàn Thành Đơn Hàng (Blue)
```
Đã hoàn thành đơn hàng #DH000456 và xác nhận thanh toán
- Người thực hiện: Trần Thị B
- Thời gian: 15/01/2026 21:00
- Đối tượng: đơn hàng #456
- Phương thức: PUT
- API: /api/orders/456/complete
```

### Hủy Đơn Hàng (Red)
```
Đã hủy đơn hàng #DH000789 và cập nhật trạng thái
- Người thực hiện: Lê Văn C
- Thời gian: 15/01/2026 21:15
- Đối tượng: đơn hàng #789
- Phương thức: DELETE
- API: /api/orders/789/cancel
```

## Bảng Dịch Entity

| English | Tiếng Việt |
|---------|------------|
| Order | đơn hàng |
| Customer | khách hàng |
| Product | sản phẩm |
| Service | dịch vụ |
| Employee | nhân viên |
| Branch | chi nhánh |
| Voucher | phiếu giảm giá |
| Payment | thanh toán |
| Stock | kho hàng |
| Room | phòng |
| Booking | đặt phòng |

## Lưu Ý

1. **Quyền truy cập**: Chỉ Admin và Manager mới xem được
2. **Tự động refresh**: Click nút "Làm mới" để cập nhật
3. **Filter persistence**: Filters được giữ khi chuyển trang
4. **Responsive**: Hoạt động tốt trên mobile và desktop

## API Endpoint

```
GET /api/activitylog
```

**Query Parameters**:
- `fromDate`: string (ISO format)
- `toDate`: string (ISO format)
- `type`: number (ActivityType enum)
- `createdBy`: string
- `relatedId`: number
- `relatedEntityType`: string
- `pageIndex`: number (default: 1)
- `pageSize`: number (default: 50)

## Troubleshooting

### Không thấy logs
- Kiểm tra quyền truy cập (Admin/Manager)
- Thử xóa bộ lọc
- Kiểm tra khoảng thời gian

### Hiển thị sai dữ liệu
- Click "Làm mới" để refresh
- Kiểm tra backend có trả đúng format không

### Performance chậm
- Giảm `pageSize` xuống 20-30
- Thu hẹp khoảng thời gian filter
