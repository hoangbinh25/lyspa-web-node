# DebtOrdersSheet Component - Hướng Dẫn Sử Dụng

## Tổng Quan

Component hiển thị danh sách đơn hàng còn nợ của khách hàng với thiết kế đẹp mắt và đầy đủ thông tin.

## Vị Trí File

```
/home/evian/lyspa-next/components/customer/debt-orders-sheet.tsx
```

## Cách Sử Dụng

### 1. Import Component

```typescript
import DebtOrdersSheet from "@/components/customer/debt-orders-sheet";
```

### 2. Thay Thế Code Cũ

**Trong `/home/evian/lyspa-next/components/views/CustomerDetails.tsx`:**

Thay thế dòng 717-788 bằng:

```typescript
<DebtOrdersSheet
  open={isDebtSheetOpen}
  onOpenChange={setIsDebtSheetOpen}
  debtOrders={debtOrders}
  isLoading={isLoadingPurchases}
/>
```

### 3. Props

| Prop | Type | Required | Mô tả |
|------|------|----------|-------|
| `open` | boolean | ✅ | Trạng thái mở/đóng sheet |
| `onOpenChange` | (open: boolean) => void | ✅ | Callback khi thay đổi trạng thái |
| `debtOrders` | any[] | ✅ | Danh sách đơn hàng còn nợ |
| `isLoading` | boolean | ❌ | Trạng thái loading (default: false) |

## Tính Năng

### 1. Tổng Quan Công Nợ 📊
- **Tổng công nợ**: Hiển thị tổng số tiền nợ của tất cả đơn hàng
- **Số đơn hàng**: Đếm số lượng đơn hàng còn nợ
- **Design**: Gradient background (red-orange) với border

### 2. Thông Tin Chi Tiết Mỗi Đơn 📝

**Hiển thị:**
- ✅ Mã đơn hàng (với icon FileText)
- ✅ Badge "Còn nợ" (màu đỏ)
- ✅ Ngày tạo (format: dd/MM/yyyy HH:mm)
- ✅ Chi nhánh (nếu có)
- ✅ **Thu ngân** (created_by_name) - MỚI!
- ✅ Tổng tiền
- ✅ Đã trả (màu xanh)
- ✅ Còn nợ (màu đỏ, font lớn)

### 3. Xem Chi Tiết Đơn Hàng 👁️

**Click vào đơn hàng hoặc nút "Xem chi tiết":**
- Mở `OrderDetailPanel` modal
- Hiển thị đầy đủ thông tin đơn hàng
- Modal rộng (6xl) với tabs
- Không ảnh hưởng layout cha

### 4. UI/UX Improvements ✨

**Card Design:**
- White background với border
- Hover shadow effect
- Cursor pointer
- Click anywhere trên card để xem chi tiết

**Icons:**
- 📄 FileText - Mã đơn
- 📅 Calendar - Ngày tạo
- 📍 MapPin - Chi nhánh
- 👤 User - Thu ngân
- 👁️ Eye - Xem chi tiết
- ⚠️ AlertCircle - Empty state

**Colors:**
- Red/Orange gradient - Tổng nợ
- Emerald - Đã trả
- Red - Còn nợ
- Blue - Actions

## Ví Dụ Sử Dụng Đầy Đủ

```typescript
import { useState } from "react";
import DebtOrdersSheet from "@/components/customer/debt-orders-sheet";

export default function CustomerDetails() {
  const [isDebtSheetOpen, setIsDebtSheetOpen] = useState(false);
  const { data: purchases, isLoading: isLoadingPurchases } = 
    useGetCustomerPurchases(customerId);

  const debtOrders = purchases?.items?.filter(
    (order: any) => {
      const grandTotal = Number(order?.grand_total || 0);
      const paidTotal = Number(order?.paid_total || 0);
      const debtRemaining = 
        order.debt_remaining ?? Math.max(0, grandTotal - paidTotal);
      return debtRemaining > 0;
    }
  ) ?? [];

  return (
    <>
      {/* Trigger button */}
      <Button onClick={() => setIsDebtSheetOpen(true)}>
        Xem đơn hàng còn nợ ({debtOrders.length})
      </Button>

      {/* Sheet */}
      <DebtOrdersSheet
        open={isDebtSheetOpen}
        onOpenChange={setIsDebtSheetOpen}
        debtOrders={debtOrders}
        isLoading={isLoadingPurchases}
      />
    </>
  );
}
```

## So Sánh Trước/Sau

### Trước (Code Cũ)
```
❌ Thiết kế đơn giản
❌ Không có tổng công nợ
❌ Thiếu thông tin thu ngân
❌ Không xem được chi tiết đơn
❌ UI nhạt nhòa
```

### Sau (Component Mới)
```
✅ Thiết kế đẹp, professional
✅ Hiển thị tổng công nợ nổi bật
✅ Đầy đủ thông tin (thu ngân, chi nhánh, etc.)
✅ Click để xem OrderDetailPanel
✅ UI hiện đại với icons và colors
✅ Hover effects, smooth transitions
✅ Better UX với loading và empty states
```

## Layout

```
┌─────────────────────────────────────────────────┐
│ ⚠️ Đơn hàng còn nợ                              │
├─────────────────────────────────────────────────┤
│ ┌─────────────────────────────────────────────┐ │
│ │ Tổng công nợ: 5,000,000 ₫  | Số đơn: 3     │ │
│ └─────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────┤
│ ┌─────────────────────────────────────────────┐ │
│ │ 📄 #DH000123  [Còn nợ]                      │ │
│ │ 📅 15/01/2026 20:30                         │ │
│ │ 📍 Chi nhánh Quận 1                         │ │
│ │ 👤 Thu ngân: Nguyễn Văn A                   │ │
│ │                                             │ │
│ │ Tổng: 2,000,000 ₫                          │ │
│ │ Đã trả: 500,000 ₫                          │ │
│ │ Còn nợ: 1,500,000 ₫                        │ │
│ │                        [👁️ Xem chi tiết]   │ │
│ └─────────────────────────────────────────────┘ │
│ ... more orders ...                             │
├─────────────────────────────────────────────────┤
│                  [Đóng]                         │
└─────────────────────────────────────────────────┘
```

## Dependencies

- `@/components/ui/sheet`
- `@/components/ui/button`
- `@/components/ui/badge`
- `@/components/ui/separator`
- `@/components/orders/order-detail-panel`
- `lucide-react`
- `date-fns`

## Notes

- Component tự động tính tổng công nợ
- Format tiền tệ theo chuẩn Việt Nam
- Responsive design
- Accessibility friendly
- Click outside để đóng sheet
