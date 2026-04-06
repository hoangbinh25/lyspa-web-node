# Cashier API Quick Reference

## 🔐 Authentication

```bash
POST /api/auth/login
{
  "code": "NV001",
  "password": "123456"
}
```

**Response**: JWT token
**Usage**: `Authorization: Bearer <token>`
**Required Roles**: Admin, Manager, Cashier

---

## 📦 Order Creation

### Basic Order
```typescript
POST /api/order/create
{
  customer_id: 123,
  branch_id: 1,
  order_infor: {
    order_discount_total: 0,
    tax_total: 0,
    fee_total: 0,
    grand_total: 300000,
    paid_total: 300000
  },
  payment_infor: {
    method: 2, // Cash
    ref_code: "REF123",
    payment_status: 0,
    debt_status: 1
  },
  services: [
    {
      ref_id: 10,
      service_type: 1, // Service
      name_snapshot: "Gội đầu",
      unit_price: 300000,
      qty: 1,
      service_employee_id: 5 // ⚠️ Required
    }
  ]
}
```

### Order with Voucher Usage
```typescript
{
  // ... same as above
  services: [
    {
      ref_id: 10,
      service_type: 1,
      name_snapshot: "Gội đầu",
      unit_price: 300000,
      qty: 1,
      service_employee_id: 5
    },
    {
      ref_id: 55,
      service_type: 3, // Voucher
      name_snapshot: "Sử dụng thẻ",
      unit_price: 0, // ⚠️ 0 for usage
      qty: 1,
      service_employee_id: 5 // ⚠️ Required
    }
  ],
  voucher_infor: [
    {
      voucher_id: 55,
      row_version: "ABC123==" // ⚠️ Required for concurrency
    }
  ]
}
```
**Lưu ý:** Nếu gửi `voucher_infor`, BE sẽ **replace** item Voucher và đặt `name_snapshot = "Voucher"` (không giữ `service_employee_id`).  
Để giữ `name_snapshot` và nhân viên, **không gửi** `voucher_infor`, chỉ gửi item Voucher trong `services`.

### Order with Voucher Purchase
```typescript
{
  // ... basic order
  services: [
    {
      ref_id: 10,
      service_type: 3, // Voucher
      name_snapshot: "Thẻ spa 10 lần",
      unit_price: 2000000, // ⚠️ Actual price
      qty: 1,
      consultant_employee_id: 3, // Optional
      sales_employee_id: 4,      // Optional
      referrer_employee_id: 2    // Optional
    }
  ]
  // ⚠️ NO voucher_infor for purchase
}
```

---

## 🔄 Order Operations

### Update Order
```typescript
PUT /api/order/{id}
// Same body as create
```

### Complete Order
```typescript
PATCH /api/order/{id}/complete
{
  additional_payment: 0,
  payment_method: 2,
  ref_code: "REF123",
  completion_note: "Hoàn thành"
}
```

**Error Handling**:
```typescript
// Insufficient payment
{
  is_success: false,
  error_message: "Còn thiếu: 100,000 VNĐ"
}
// → Retry with additional_payment: 100000

// Row version conflict
{
  is_success: false,
  error_message: "Thẻ đã thay đổi ở quầy khác"
}
// → Reload voucher, get new row_version, retry
```

### Cancel Order
```typescript
PUT /api/order/{id}/cancel
```

### Delete Order
```typescript
DELETE /api/order/{id}/permanent
```

---

## 🎫 Voucher Operations

### Assign Voucher to Customer
```typescript
POST /api/vouchers/providetocustomer
{
  customer_ids: [123],
  voucher_id: 10,
  branch_id: 1,
  number_uses: 10,
  usage_count: 10,
  initial_uses: 10,
  price: 2000000,
  issued_at: "2024-01-01T00:00:00Z",
  expire_at: "2024-12-31T23:59:59Z"
}
```

### Get Customer Vouchers
```typescript
GET /api/vouchers/GetListVouchersUsed?customer_id=123
```

**Response**:
```typescript
{
  items: [
    {
      id: 55,
      voucher_id: 10,
      voucher_name: "Thẻ spa",
      remaining_uses: 8,
      remaining_balance: 1600000,
      row_version: "ABC123==", // ⚠️ Use this when using voucher
      ownership_status: 1 // 0=TrialAssigned, 1=Purchased
    }
  ]
}
```

---

## 👥 Employee Assignment Rules

| Item Type | Service Employee | Consultant | Sales | Referrer |
|-----------|:----------------:|:----------:|:-----:|:--------:|
| **Service** | ✅ Required | ❌ | ❌ | ❌ |
| **Product** | ❌ | ✅ Optional | ✅ Optional | ✅ Optional |
| **Voucher (Use)** | ✅ Required | ❌ | ❌ | ❌ |
| **Voucher (Buy)** | ❌ | ✅ Optional | ✅ Optional | ✅ Optional |

---

## 🔢 Enums Reference

### OrderItemType
```typescript
ServiceSession = 1
Product = 2
Voucher = 3
```

### PaymentMethod
```typescript
BankTransfer = 1
Cash = 2
CreditCard = 3
DigitalWallet = 4
Multiple = 5
```

### PaymentStatus
```typescript
Completed = 0
Unpaid = 1
```

### DebtStatus
```typescript
Yes = 0
No = 1
```

### OrderStatus
```typescript
Completed = 0
Processing = 1
Canceled = 2
Pending = 3
```

### OwnershipStatus
```typescript
TrialAssigned = 0 // Voucher assigned/given
Purchased = 1     // Voucher purchased
```

---

## ✅ Validation Checklist

Before submitting order:
- [ ] Customer selected
- [ ] Branch selected
- [ ] All service items have `service_employee_id`
- [ ] All voucher usage items have `service_employee_id`
- [ ] Voucher usage items have `price = 0`
- [ ] Voucher purchase items have actual `price`
- [ ] Voucher usage includes `voucher_infor` with `row_version`
- [ ] Voucher purchase does NOT include `voucher_infor`
- [ ] `grand_total` calculated correctly
- [ ] `paid_total` >= `grand_total` for completion

---

## 🚨 Common Errors

### "service_employee_id is required"
**Fix**: Add employee selection for service/voucher usage items

### "Thẻ đã thay đổi ở quầy khác"
**Fix**: Reload voucher data, get latest row_version, retry

### "Còn thiếu: X VNĐ"
**Fix**: Call complete with `additional_payment: X`

### "Không có quyền truy cập"
**Fix**: Check user role (must be Admin/Manager/Cashier)

---

## 💡 Tips

1. **Always validate** employee assignments before submission
2. **Always include** row_version when using vouchers
3. **Never include** voucher_infor when buying vouchers
4. **Set price = 0** only for voucher usage, not purchase
5. **Check ownership_status** to distinguish trial vs purchased vouchers
6. **Handle errors gracefully** with user-friendly messages
7. **Reload vouchers** after row_version conflicts

---

## 📚 Full Documentation

- [API Integration Guide](/docs/CASHIER_API_INTEGRATION.md)
- [Implementation Guide](/docs/IMPLEMENTATION_GUIDE.md)
- [Update Summary](/docs/CASHIER_UPDATE_SUMMARY.md)
