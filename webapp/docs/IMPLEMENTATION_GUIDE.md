# Implementation Guide: Cashier Flow Updates

This guide outlines the changes needed to update the cashier flow according to the new API documentation.

## Overview

The cashier flow has been updated to support:
1. **Employee assignments** for order items (service, consultant, sales, referrer)
2. **Voucher row_version** for optimistic concurrency control
3. **Ownership status** tracking for vouchers (TrialAssigned vs Purchased)
4. **Proper role-based authorization** (Admin/Manager/Cashier only)

## Files Updated

### 1. Type Definitions

#### `/lib/types/enum.ts`
- ✅ Added `OwnershipStatus` enum
- ✅ Added `OwnershipStatusLabel` mapping
- ✅ Fixed `VoucherStatusLabel` (renamed from CustomerVoucherStatusLabel)
- ✅ Added `Voucher` label to `OrderItemTypeLabel`

#### `/lib/api/order.ts`
- ✅ Added `IOrderItemToBuy` interface with employee fields:
  - `service_employee_id`: Required for services and voucher usage
  - `consultant_employee_id`: Optional for sales
  - `sales_employee_id`: Optional for sales
  - `referrer_employee_id`: Optional for referrals
- ✅ Updated `IOrderBody` to use `IOrderItemToBuy[]`
- ✅ Added `row_version` support in `voucher_infor`
- ✅ Made `voucher_infor` optional
- ✅ Added `payment_status` to `payment_infor`

#### `/contexts/reducer.ts`
- ✅ Added `serviceEmployeeId` to `OrderItem` interface
- ✅ Fixed voucher action types
- ✅ Updated `transformOrderDataToApiFormat` to include:
  - `service_employee_id`
  - `row_version` for vouchers
  - `payment_status`

### 2. Documentation

#### `/docs/CASHIER_API_INTEGRATION.md`
- ✅ Comprehensive API integration guide
- ✅ Authentication and authorization flow
- ✅ Order creation/update/complete workflows
- ✅ Voucher usage vs purchase flows
- ✅ Employee assignment rules
- ✅ Error handling examples
- ✅ cURL examples

## Remaining Tasks

### High Priority

#### 1. Update Order Item UI Components

**File**: `/components/cashier/service-item-row.tsx`

Add employee selection for each order item:

```tsx
import { EmployeeSelectDropdown } from './employee-select-dropdown'

// For service items - require service employee
<div className="flex gap-2 mt-2">
  <div className="flex-1">
    <label className="text-xs text-gray-600">Nhân viên thực hiện *</label>
    <EmployeeSelectDropdown
      value={item.serviceEmployeeId}
      onSelect={(id, name) => {
        updateItem(item.id, { serviceEmployeeId: id })
      }}
      placeholder="Chọn NV"
    />
  </div>
</div>

// For voucher/product sales - optional consultant, sales, referrer
<div className="grid grid-cols-3 gap-2 mt-2">
  <div>
    <label className="text-xs text-gray-600">Tư vấn</label>
    <EmployeeSelectDropdown
      value={item.consultantId}
      onSelect={(id, name) => {
        updateItem(item.id, { consultantId: id, consultantName: name })
      }}
      placeholder="Chọn"
    />
  </div>
  <div>
    <label className="text-xs text-gray-600">Bán hàng</label>
    <EmployeeSelectDropdown
      value={item.salesId}
      onSelect={(id, name) => {
        updateItem(item.id, { salesId: id, salesName: name })
      }}
      placeholder="Chọn"
    />
  </div>
  <div>
    <label className="text-xs text-gray-600">Giới thiệu</label>
    <EmployeeSelectDropdown
      value={item.referralId}
      onSelect={(id, name) => {
        updateItem(item.id, { referralId: id, referralName: name })
      }}
      placeholder="Chọn"
    />
  </div>
</div>
```

#### 2. Update Voucher Selection Modal

**File**: `/components/modals/voucher-selection-modal.tsx`

Add row_version handling:

```tsx
// When selecting a voucher to use
const handleVoucherSelect = (voucher: IUsedVoucher) => {
  addVoucher([{
    voucher_id: voucher.id,
    row_version: voucher.row_version, // ⚠️ Make sure API returns this
    detail: voucher
  }])
}

// Add error handling for row_version conflicts
const handleRowVersionError = () => {
  toast.error('Thẻ đã được sử dụng ở quầy khác. Vui lòng tải lại.')
  // Reload voucher data
  refetchVouchers()
}
```

#### 3. Update Service Card Modal

**File**: `/components/cashier/service-cards-modal.tsx`

Distinguish between using vs buying vouchers:

```tsx
// When using an owned voucher
const handleUseVoucher = (voucher: IUsedVoucher) => {
  // Add as OrderItem with amount = 0
  itemAdd({
    id: voucher.id,
    name: voucher.voucher_name,
    price: 0, // ⚠️ Important: 0 for using existing voucher
    quantity: 1,
    type: OrderItemType.Voucher,
    code: voucher.code || '',
    // ⚠️ Must have service employee
    serviceEmployeeId: undefined, // Will be selected by user
  })
  
  // Add voucher info for deduction
  addVoucher([{
    voucher_id: voucher.id,
    row_version: voucher.row_version,
    detail: voucher
  }])
}

// When buying a new voucher
const handleBuyVoucher = (voucher: IVoucherItem) => {
  // Add as OrderItem with actual price
  itemAdd({
    id: voucher.id,
    name: voucher.name,
    price: voucher.price, // ⚠️ Actual selling price
    quantity: 1,
    type: OrderItemType.Voucher,
    code: voucher.code,
    // Optional: consultant, sales, referrer
    consultantId: undefined,
    salesId: undefined,
    referralId: undefined,
  })
  
  // ⚠️ Do NOT add to voucher_infor when buying
}
```

#### 4. Add Validation Before Order Submission

**File**: `/app/cashier/page.tsx`

Add validation in `handlePaymentComplete`:

```tsx
const handlePaymentComplete = useCallback(() => {
  // Validate service items have service employee
  const serviceItems = state.items.filter(item => 
    item.type === OrderItemType.ServiceSession
  )
  
  const missingServiceEmployee = serviceItems.some(
    item => !item.serviceEmployeeId
  )
  
  if (missingServiceEmployee) {
    toast.error('Vui lòng chọn nhân viên thực hiện cho tất cả dịch vụ')
    return
  }
  
  // Validate voucher usage items have service employee
  const voucherUsageItems = state.items.filter(item =>
    item.type === OrderItemType.Voucher && item.price === 0
  )
  
  const missingVoucherEmployee = voucherUsageItems.some(
    item => !item.serviceEmployeeId
  )
  
  if (missingVoucherEmployee) {
    toast.error('Vui lòng chọn nhân viên thực hiện cho việc sử dụng thẻ')
    return
  }
  
  // Continue with existing logic...
  updateOrder(transformOrderDataToApiFormat(state), {
    // ...
  })
}, [state])
```

#### 5. Handle Complete Order Errors

**File**: `/app/cashier/page.tsx`

Add error handling for insufficient payment:

```tsx
const { mutate: completeOrder } = useCompleteOrder(state.order.id)

const handleCompleteWithAdditionalPayment = (additionalAmount: number) => {
  completeOrder({
    additional_payment: additionalAmount,
    payment_method: state.payments.method,
    ref_code: state.order.code,
    completion_note: state.payments.note ?? '',
  }, {
    onSuccess: () => {
      toast.success('Hoàn thành đơn hàng thành công!')
      reset()
    },
    onError: (error: any) => {
      const errorMsg = error?.response?.data?.error_message
      
      // Check if error is about insufficient payment
      if (errorMsg?.includes('thiếu')) {
        // Extract amount from error message
        const match = errorMsg.match(/(\d+[,.]?\d*)/g)
        if (match) {
          const remainingAmount = parseFloat(match[0].replace(',', ''))
          setShowAdditionalPaymentModal(true)
          setRemainingAmount(remainingAmount)
        }
      } else if (errorMsg?.includes('thẻ đã thay đổi')) {
        // Row version conflict
        toast.error('Thẻ đã được sử dụng ở quầy khác. Vui lòng tải lại.')
        // Reload vouchers
      } else {
        toast.error(errorMsg || 'Có lỗi xảy ra')
      }
    }
  })
}
```

### Medium Priority

#### 6. Add Authorization Check

**File**: `/app/cashier/page.tsx`

Add role check at component level:

```tsx
import { useAuth } from '@/contexts/auth-context'

export default function CashierPage() {
  const { user, hasAnyPermission } = useAuth()
  
  // Check if user has cashier permissions
  const canAccessCashier = hasAnyPermission([
    Permission.CASHIER_ACCESS,
    Permission.MANAGER_ACCESS,
    Permission.ADMIN_ACCESS
  ])
  
  if (!canAccessCashier) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-2">Không có quyền truy cập</h2>
          <p className="text-gray-600">
            Bạn không có quyền truy cập tính năng thu ngân
          </p>
        </div>
      </div>
    )
  }
  
  // Rest of component...
}
```

#### 7. Update Voucher API Types

**File**: `/lib/api/voucher.ts`

Add row_version and ownership_status to IUsedVoucher:

```typescript
export interface IUsedVoucher {
  customer_id: number;
  customer_name: string;
  voucher_id: number;
  voucher_name: string;
  branch_id: number;
  branch_name: string;
  code: string | null;
  description: string;
  card_function_description: string;
  type: CardType;
  type_name: string;
  issued_at: string;
  expire_at: string;
  usage_count: number;
  number_uses: number;
  initial_uses: number;
  remaining_uses: number | null;
  remaining_balance: number | null;
  last_used_at: string | null;
  status: number;
  status_name: string;
  retrieve_reason: string | null;
  lock_reason: string | null;
  price: number | null;
  id: number;
  row_version?: string; // ⚠️ Add this
  ownership_status?: OwnershipStatus; // ⚠️ Add this
}
```

### Low Priority

#### 8. Add UI Indicators

Show ownership status in voucher cards:

```tsx
// In voucher card component
{voucher.ownership_status === OwnershipStatus.Purchased && (
  <Badge variant="success" className="text-xs">
    Đã mua
  </Badge>
)}

{voucher.ownership_status === OwnershipStatus.TrialAssigned && (
  <Badge variant="secondary" className="text-xs">
    Được cấp
  </Badge>
)}
```

#### 9. Add Tooltips for Employee Roles

```tsx
import { Tooltip } from '@/components/ui/tooltip'

<Tooltip content="Nhân viên trực tiếp thực hiện dịch vụ cho khách hàng">
  <label>Nhân viên thực hiện *</label>
</Tooltip>

<Tooltip content="Nhân viên tư vấn và giới thiệu dịch vụ/sản phẩm">
  <label>Tư vấn</label>
</Tooltip>
```

## Testing Checklist

### Unit Tests
- [ ] Test transformOrderDataToApiFormat with employee IDs
- [ ] Test voucher actions (add/remove)
- [ ] Test row_version handling

### Integration Tests
- [ ] Create order with service employee
- [ ] Create order with multiple employee types
- [ ] Use voucher with row_version
- [ ] Handle row_version conflict
- [ ] Buy new voucher
- [ ] Complete order with insufficient payment
- [ ] Complete order with additional payment

### Manual Tests
- [ ] Login as Cashier role
- [ ] Login as non-Cashier role (should be blocked)
- [ ] Create order with service + employee
- [ ] Use owned voucher
- [ ] Buy new voucher
- [ ] Try to use same voucher from 2 different tabs (test row_version)
- [ ] Complete order with exact payment
- [ ] Complete order with partial payment
- [ ] Cancel order
- [ ] Save draft order

## Migration Notes

### Database Changes Required
Backend needs to add:
1. `OwnershipStatus` column to `CustomerVouchers` table
2. `RowVersion` column to `CustomerVouchers` table (if not exists)
3. Migration to set existing vouchers' ownership status

### API Changes Required
Backend needs to:
1. Return `row_version` in voucher APIs
2. Return `ownership_status` in voucher APIs
3. Validate `service_employee_id` for service items
4. Auto-transition `OwnershipStatus` from TrialAssigned to Purchased on payment

## Common Issues & Solutions

### Issue: "service_employee_id is required"
**Solution**: Ensure all service items and voucher usage items have serviceEmployeeId set before submission.

### Issue: "Thẻ đã thay đổi"
**Solution**: Reload voucher data to get latest row_version, then retry.

### Issue: "Không đủ tiền thanh toán"
**Solution**: Show additional payment modal, collect remaining amount, call complete with additional_payment.

### Issue: User can access cashier without permission
**Solution**: Add role check in page component and redirect unauthorized users.

## Next Steps

1. ✅ Review and understand the API documentation
2. ✅ Update type definitions
3. ⏳ Update UI components with employee selection
4. ⏳ Add validation before order submission
5. ⏳ Handle error cases (row_version, insufficient payment)
6. ⏳ Add authorization checks
7. ⏳ Test all flows thoroughly
8. ⏳ Deploy to staging
9. ⏳ User acceptance testing
10. ⏳ Deploy to production

## Questions for Backend Team

1. Does the API currently return `row_version` in voucher endpoints?
2. Does the API currently return `ownership_status` in voucher endpoints?
3. Is `service_employee_id` validation already implemented?
4. Is the auto-transition of OwnershipStatus implemented?
5. What is the exact error message format for row_version conflicts?
6. What is the exact error message format for insufficient payment?

## Resources

- [API Documentation](/docs/CASHIER_API_INTEGRATION.md)
- [Employee Select Component](/components/cashier/employee-select-dropdown.tsx)
- [Order Reducer](/contexts/reducer.ts)
- [Order API](/lib/api/order.ts)
