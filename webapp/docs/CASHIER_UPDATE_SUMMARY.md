# Cashier Flow Update Summary

## Overview
Updated the cashier/POS system to align with the new API documentation for order management and voucher handling.

## Key Changes

### 1. Type System Updates

#### New Enums (`/lib/types/enum.ts`)
- **OwnershipStatus**: Track voucher ownership
  - `TrialAssigned = 0`: Voucher assigned/given for trial
  - `Purchased = 1`: Voucher purchased by customer

#### Updated Enums
- Renamed `CustomerVoucherStatus` → `VoucherStatus`
- Added `Voucher` label to `OrderItemTypeLabel`

### 2. API Type Definitions (`/lib/api/order.ts`)

#### New Interface: `IOrderItemToBuy`
```typescript
{
  ref_id: number
  service_type: number
  name_snapshot: string
  unit_price: number
  qty: number
  // Employee assignments
  service_employee_id?: number      // Required for services & voucher usage
  consultant_employee_id?: number   // Optional for sales
  sales_employee_id?: number        // Optional for sales
  referrer_employee_id?: number     // Optional for referrals
}
```

#### Updated: `IOrderBody`
- Made `voucher_infor` optional
- Added `row_version` support for optimistic concurrency
- Added `payment_status` to `payment_infor`
- Changed `services` type to `IOrderItemToBuy[]`

### 3. State Management (`/contexts/reducer.ts`)

#### Updated `OrderItem` Interface
Added employee tracking fields:
- `serviceEmployeeId`: For service execution
- `consultantId`, `consultantName`: For consultation
- `salesId`, `salesName`: For sales
- `referralId`, `referralName`: For referrals

#### Updated `transformOrderDataToApiFormat`
Now includes:
- `service_employee_id` in services array
- `row_version` in voucher_infor
- `payment_status` in payment_infor

### 4. Documentation

#### `/docs/CASHIER_API_INTEGRATION.md`
Comprehensive API integration guide covering:
- Authentication & authorization
- Order creation/update/complete workflows
- Voucher usage vs purchase flows
- Employee assignment rules
- Error handling
- cURL examples

#### `/docs/IMPLEMENTATION_GUIDE.md`
Step-by-step implementation guide with:
- Detailed code examples
- Component update instructions
- Validation requirements
- Testing checklist
- Migration notes

## Business Logic Changes

### Voucher Usage Flow

#### Using Existing Voucher
1. Create OrderItem with `price = 0`
2. Set `service_employee_id` (required)
3. Include `voucher_infor` with `voucher_id` and `row_version`
4. Backend deducts from voucher balance/uses

#### Buying New Voucher
1. Create OrderItem with actual `unit_price`
2. Set optional employee IDs (consultant, sales, referrer)
3. Do NOT include in `voucher_infor`
4. Backend creates new CustomerVoucher with `OwnershipStatus = Purchased`

### Employee Assignment Rules

| Item Type | Service Employee | Consultant | Sales | Referrer |
|-----------|-----------------|------------|-------|----------|
| Service | ✅ Required | ❌ | ❌ | ❌ |
| Product | ❌ | ✅ Optional | ✅ Optional | ✅ Optional |
| Voucher (Use) | ✅ Required | ❌ | ❌ | ❌ |
| Voucher (Buy) | ❌ | ✅ Optional | ✅ Optional | ✅ Optional |

### Concurrency Control

**Row Version Mechanism**:
- Each voucher has a `row_version` (base64 string)
- Frontend must send current `row_version` when using voucher
- Backend validates and updates `row_version` on each use
- If mismatch → Error: "Thẻ đã thay đổi ở quầy khác"
- Frontend should reload voucher and retry

## Authorization

### Required Roles
Cashier endpoints require user role to be one of:
- `Admin`
- `Manager`
- `Cashier`

### Implementation
```typescript
const canAccessCashier = hasAnyPermission([
  Permission.CASHIER_ACCESS,
  Permission.MANAGER_ACCESS,
  Permission.ADMIN_ACCESS
])
```

## Error Handling

### Insufficient Payment
**Error**: "Số tiền thanh toán chưa đủ. Còn thiếu: X VNĐ"
**Solution**: 
1. Parse remaining amount from error
2. Show additional payment modal
3. Call complete with `additional_payment`

### Row Version Conflict
**Error**: "Thẻ đã được sử dụng ở quầy khác"
**Solution**:
1. Show error to user
2. Reload voucher data
3. Get latest `row_version`
4. Retry operation

### Missing Employee
**Error**: "service_employee_id is required"
**Solution**:
1. Validate before submission
2. Show error for specific items
3. Require user to select employee

## Migration Requirements

### Backend Changes Needed
1. Add `OwnershipStatus` column to `CustomerVouchers`
2. Ensure `RowVersion` column exists
3. Return `row_version` in voucher APIs
4. Return `ownership_status` in voucher APIs
5. Validate `service_employee_id` for service items
6. Auto-transition ownership status on payment

### Frontend Changes Needed
1. ✅ Update type definitions
2. ⏳ Add employee selection to order items
3. ⏳ Add validation before order submission
4. ⏳ Handle row_version conflicts
5. ⏳ Handle insufficient payment errors
6. ⏳ Add authorization checks
7. ⏳ Update voucher selection modal
8. ⏳ Distinguish voucher usage vs purchase

## Testing Requirements

### Critical Paths
1. **Create order with service**
   - Select service employee
   - Validate employee is required
   - Submit order

2. **Use existing voucher**
   - Select voucher with balance
   - Select service employee
   - Submit with row_version
   - Handle conflicts

3. **Buy new voucher**
   - Select voucher to purchase
   - Optional: select consultant/sales/referrer
   - Submit order
   - Verify ownership status

4. **Complete order**
   - With exact payment
   - With partial payment (additional_payment)
   - With insufficient payment (error handling)

### Edge Cases
- Multiple cashiers using same voucher simultaneously
- Order with mixed items (service + product + voucher)
- Cancel order with voucher usage
- Update order after voucher used

## API Endpoints Summary

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/auth/login` | POST | Login and get JWT token |
| `/api/order/getlist` | GET | Get order list with filters |
| `/api/order/create` | POST | Create new order |
| `/api/order/{id}` | PUT | Update order |
| `/api/order/{id}/complete` | PATCH | Complete order |
| `/api/order/{id}/cancel` | PUT | Cancel order |
| `/api/order/{id}/permanent` | DELETE | Permanently delete order |
| `/api/order/overview` | GET | Get order statistics |
| `/api/vouchers/providetocustomer` | POST | Assign voucher to customer |
| `/api/vouchers/getlistcustomer` | GET | Get customer's vouchers |
| `/api/vouchers/GetListUnUseVouchers` | GET | Get unused vouchers |
| `/api/vouchers/GetListVouchersUsed` | GET | Get used vouchers |

## Files Changed

### Type Definitions
- ✅ `/lib/types/enum.ts` - Added OwnershipStatus, updated labels
- ✅ `/lib/api/order.ts` - Added IOrderItemToBuy, updated IOrderBody
- ✅ `/contexts/reducer.ts` - Added employee fields, updated transform

### Documentation
- ✅ `/docs/CASHIER_API_INTEGRATION.md` - API integration guide
- ✅ `/docs/IMPLEMENTATION_GUIDE.md` - Implementation instructions
- ✅ `/docs/CASHIER_UPDATE_SUMMARY.md` - This file

### Components (To Be Updated)
- ⏳ `/app/cashier/page.tsx` - Add validation and error handling
- ⏳ `/components/cashier/service-item-row.tsx` - Add employee selection
- ⏳ `/components/cashier/service-cards-modal.tsx` - Distinguish use vs buy
- ⏳ `/components/modals/voucher-selection-modal.tsx` - Add row_version

## Next Steps

1. **Review with team**
   - Confirm API changes are implemented
   - Verify row_version is returned
   - Check ownership_status is available

2. **Update UI components**
   - Add employee selection dropdowns
   - Add validation messages
   - Update voucher modals

3. **Testing**
   - Unit tests for transform functions
   - Integration tests for API calls
   - Manual testing of all flows

4. **Deployment**
   - Deploy to staging
   - User acceptance testing
   - Deploy to production

## Questions & Answers

**Q: Why is service_employee_id required for voucher usage?**
A: To track which employee performed the service when a customer uses their voucher, for commission calculation.

**Q: What's the difference between using and buying a voucher?**
A: Using = price 0, includes voucher_infor, deducts from existing voucher. Buying = actual price, no voucher_infor, creates new voucher.

**Q: Why do we need row_version?**
A: To prevent race conditions when multiple cashiers try to use the same voucher simultaneously.

**Q: Can a customer use multiple vouchers in one order?**
A: Yes, voucher_infor is an array, supporting multiple vouchers.

**Q: What happens if I don't set consultant/sales/referrer?**
A: They're optional. If not set, no commission is calculated for those roles.

## Support

For questions or issues:
1. Check `/docs/CASHIER_API_INTEGRATION.md` for API details
2. Check `/docs/IMPLEMENTATION_GUIDE.md` for code examples
3. Contact backend team for API-related questions
4. Contact frontend team for UI/UX questions
