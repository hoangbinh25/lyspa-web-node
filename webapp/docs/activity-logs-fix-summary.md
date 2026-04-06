# Activity Logs - Fix Summary

## Vấn Đề Đã Phát Hiện

### 1. Backend Response Format
- **Vấn đề**: Backend trả về snake_case (`page_index`, `total_pages`, `related_id`)
- **Frontend expect**: camelCase (`pageIndex`, `totalPages`, `relatedId`)
- **Giải pháp**: Transform response trong `getActivityLogs()`

### 2. IconColor Null
- **Vấn đề**: Backend trả về `icon_color: null` cho hầu hết logs
- **Giải pháp**: Fallback logic dựa trên:
  1. ActivityType (OrderCreated → green, Update → blue, Delete → red)
  2. HTTP Method (POST → green, PUT/PATCH → blue, DELETE → red)
  3. Default → gray

### 3. ActivityType Enum Mismatch
- **Vấn đề**: Backend dùng values khác (6, 7, 8) thay vì (10, 11, 12)
- **Giải pháp**: Cập nhật enum:
  ```typescript
  Create = 6,    // was 10
  Update = 7,    // was 11
  Delete = 8,    // was 12
  ```

## Các Thay Đổi Đã Thực Hiện

### 1. `lib/api/activity-log.ts`

#### Response Transformation
```typescript
const transformedItems: IActivityLogItem[] = (data.items || []).map(
  (item: any) => ({
    id: item.id,
    type: item.type,
    title: item.title,
    relatedId: item.related_id,              // snake_case → camelCase
    relatedEntityType: item.related_entity_type,
    iconColor: determineIconColor(...),       // Fallback logic
    createdBy: item.created_by,
    createdDate: item.created_date,
    // ... other fields
  })
);
```

#### IconColor Fallback Logic
```typescript
const determineIconColor = (
  type: ActivityType,
  httpMethod?: string,
  iconColor?: string | null
): IconColor => {
  // 1. Use backend iconColor if valid
  if (iconColor && ["green", "blue", "red", "gray"].includes(iconColor)) {
    return iconColor as IconColor;
  }

  // 2. Fallback based on ActivityType
  if (type === ActivityType.OrderCreated || type === ActivityType.Create) {
    return "green";
  }
  // ... other type checks

  // 3. Fallback based on HTTP method
  if (httpMethod === "POST") return "green";
  if (httpMethod === "PUT" || httpMethod === "PATCH") return "blue";
  if (httpMethod === "DELETE") return "red";

  // 4. Default
  return "gray";
};
```

## Mapping ActivityType → IconColor

| ActivityType | Value | IconColor | Ý Nghĩa |
|-------------|-------|-----------|---------|
| OrderCreated | 2 | 🟢 green | Tạo đơn hàng |
| ServiceCompleted | 5 | 🔵 blue | Hoàn thành |
| Create | 6 | 🟢 green | Tạo mới |
| Update | 7 | 🔵 blue | Cập nhật |
| Delete | 8 | 🔴 red | Xóa |
| OrderCancelled | 4 | 🔴 red | Hủy đơn |
| Other | 1 | ⚪ gray | Khác |

## Mapping HTTP Method → IconColor

| HTTP Method | IconColor | Ý Nghĩa |
|------------|-----------|---------|
| POST | 🟢 green | Tạo mới |
| PUT | 🔵 blue | Cập nhật |
| PATCH | 🔵 blue | Cập nhật một phần |
| DELETE | 🔴 red | Xóa |
| GET | ⚪ gray | Đọc (không ghi log thường) |

## Ví Dụ Logs Từ Backend

### Log Type 6 (Create)
```json
{
  "type": 6,
  "title": "Create Order",
  "http_method": "POST",
  "icon_color": null
}
```
→ **IconColor**: green (từ type = Create hoặc httpMethod = POST)

### Log Type 7 (Update)
```json
{
  "type": 7,
  "title": "Update Order",
  "http_method": "PUT",
  "icon_color": null
}
```
→ **IconColor**: blue (từ type = Update hoặc httpMethod = PUT)

### Log Type 5 (ServiceCompleted)
```json
{
  "type": 5,
  "title": "Hoàn thành đơn hàng #195",
  "http_method": null,
  "icon_color": null
}
```
→ **IconColor**: blue (từ type = ServiceCompleted)

### Log Type 2 (OrderCreated)
```json
{
  "type": 2,
  "title": "Tạo đơn hàng ##00000206",
  "http_method": null,
  "icon_color": null
}
```
→ **IconColor**: green (từ type = OrderCreated)

### Log với iconColor từ backend
```json
{
  "type": 6,
  "title": "Tạo Customers #5",
  "icon_color": "green"
}
```
→ **IconColor**: green (từ backend, ưu tiên cao nhất)

## Kết Quả

✅ **Hiển thị đúng màu sắc** cho tất cả logs
✅ **Transform snake_case → camelCase** tự động
✅ **Fallback logic** đảm bảo luôn có màu
✅ **Compatible** với cả logs cũ và mới

## Test Cases

1. ✅ Log có `icon_color` từ backend → Dùng giá trị đó
2. ✅ Log type = 6 (Create), icon_color = null → green
3. ✅ Log type = 7 (Update), icon_color = null → blue
4. ✅ Log type = 5 (ServiceCompleted), icon_color = null → blue
5. ✅ Log type = 2 (OrderCreated), icon_color = null → green
6. ✅ Log httpMethod = POST, type unknown → green
7. ✅ Log httpMethod = PUT, type unknown → blue
8. ✅ Log httpMethod = DELETE, type unknown → red
9. ✅ Log không có type và httpMethod → gray

## Lưu Ý Backend

Để cải thiện, backend nên:
1. Luôn set `icon_color` khi tạo log
2. Dùng camelCase cho response (hoặc config serializer)
3. Đảm bảo consistency giữa `type` và `icon_color`
