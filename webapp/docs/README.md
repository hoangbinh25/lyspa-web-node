# Cashier Flow Documentation

This directory contains comprehensive documentation for the cashier/POS system update.

## 📚 Documentation Index

### 1. [API Integration Guide](./CASHIER_API_INTEGRATION.md)
**Purpose**: Complete API reference for backend integration  
**Audience**: Frontend developers integrating with the API  
**Contents**:
- Authentication & authorization flow
- All API endpoints with request/response examples
- Voucher usage vs purchase workflows
- Employee assignment rules
- Error handling patterns
- cURL examples for testing

**When to use**: 
- Understanding API contracts
- Implementing API calls
- Debugging API issues
- Writing integration tests

---

### 2. [Implementation Guide](./IMPLEMENTATION_GUIDE.md)
**Purpose**: Step-by-step implementation instructions  
**Audience**: Developers implementing the changes  
**Contents**:
- Files that need to be updated
- Code examples for each component
- Validation requirements
- Testing checklist
- Migration notes
- Common issues & solutions

**When to use**:
- Starting implementation
- Updating specific components
- Understanding what needs to change
- Planning the work

---

### 3. [Update Summary](./CASHIER_UPDATE_SUMMARY.md)
**Purpose**: High-level overview of all changes  
**Audience**: Team leads, project managers, developers  
**Contents**:
- Key changes summary
- Business logic changes
- Type system updates
- Migration requirements
- Testing requirements
- Files changed

**When to use**:
- Getting an overview of the update
- Understanding business logic
- Planning deployment
- Communicating changes to stakeholders

---

### 4. [Quick Reference](./CASHIER_QUICK_REFERENCE.md)
**Purpose**: Quick lookup for common tasks  
**Audience**: Developers during implementation  
**Contents**:
- Code snippets for common scenarios
- Enum values reference
- Validation checklist
- Common errors & fixes
- Quick tips

**When to use**:
- During development
- Quick lookups
- Troubleshooting
- Code reviews

---

## 🚀 Getting Started

### For New Developers
1. Start with [Update Summary](./CASHIER_UPDATE_SUMMARY.md) to understand what changed
2. Read [API Integration Guide](./CASHIER_API_INTEGRATION.md) to understand the API
3. Follow [Implementation Guide](./IMPLEMENTATION_GUIDE.md) to make changes
4. Keep [Quick Reference](./CASHIER_QUICK_REFERENCE.md) handy while coding

### For Reviewers
1. Review [Update Summary](./CASHIER_UPDATE_SUMMARY.md) for context
2. Check [Implementation Guide](./IMPLEMENTATION_GUIDE.md) for requirements
3. Use [Quick Reference](./CASHIER_QUICK_REFERENCE.md) for validation rules

### For Testers
1. Read [API Integration Guide](./CASHIER_API_INTEGRATION.md) for API behavior
2. Use [Implementation Guide](./IMPLEMENTATION_GUIDE.md) testing checklist
3. Reference [Quick Reference](./CASHIER_QUICK_REFERENCE.md) for expected values

---

## 📋 Key Concepts

### Employee Assignments
Different employee roles for different item types:
- **Service Employee**: Performs the service (required for services)
- **Consultant**: Advises customer (optional for sales)
- **Sales**: Sells product/voucher (optional for sales)
- **Referrer**: Refers customer (optional for sales)

### Voucher Usage vs Purchase
- **Usage**: Using an existing voucher (price = 0, includes voucher_infor)
- **Purchase**: Buying a new voucher (actual price, no voucher_infor)

### Row Version
Optimistic concurrency control to prevent conflicts when multiple cashiers use the same voucher.

### Ownership Status
- **TrialAssigned**: Voucher given/assigned for trial
- **Purchased**: Voucher bought by customer

---

## 🔍 Common Scenarios

### Scenario 1: Customer gets a service
1. Select customer
2. Add service to order
3. **Select service employee** ← Required
4. Set payment info
5. Complete order

### Scenario 2: Customer uses their voucher
1. Select customer
2. Add service to order
3. **Select service employee** ← Required
4. Add voucher usage item (price = 0)
5. **Include voucher_infor with row_version** ← Required
6. Complete order

### Scenario 3: Customer buys a voucher
1. Select customer
2. Add voucher to order (actual price)
3. **Optionally select consultant/sales/referrer**
4. Set payment info
5. Complete order
6. Voucher ownership_status becomes "Purchased"

### Scenario 4: Insufficient payment
1. Try to complete order
2. API returns error with remaining amount
3. Show additional payment modal
4. Collect additional payment
5. Retry complete with `additional_payment`

### Scenario 5: Row version conflict
1. Try to use voucher
2. API returns "Thẻ đã thay đổi"
3. Reload voucher data
4. Get latest row_version
5. Retry operation

---

## ✅ Pre-Deployment Checklist

### Code Changes
- [ ] Type definitions updated
- [ ] API calls updated with new fields
- [ ] Employee selection added to UI
- [ ] Validation added before submission
- [ ] Error handling implemented
- [ ] Authorization checks added

### Testing
- [ ] Unit tests pass
- [ ] Integration tests pass
- [ ] Manual testing completed
- [ ] Edge cases tested
- [ ] Error scenarios tested

### Documentation
- [ ] Code comments added
- [ ] README updated
- [ ] API changes documented
- [ ] Migration notes reviewed

### Backend Coordination
- [ ] Confirm API changes are deployed
- [ ] Verify row_version is returned
- [ ] Check ownership_status is available
- [ ] Test employee_id validation

---

## 🐛 Troubleshooting

### Build Errors
Check [Implementation Guide](./IMPLEMENTATION_GUIDE.md) for type definition updates.

### API Errors
Check [API Integration Guide](./CASHIER_API_INTEGRATION.md) for correct request format.

### Validation Errors
Check [Quick Reference](./CASHIER_QUICK_REFERENCE.md) validation checklist.

### Business Logic Questions
Check [Update Summary](./CASHIER_UPDATE_SUMMARY.md) business logic section.

---

## 📞 Support

### Questions About:
- **API contracts**: See [API Integration Guide](./CASHIER_API_INTEGRATION.md)
- **Implementation**: See [Implementation Guide](./IMPLEMENTATION_GUIDE.md)
- **Business logic**: See [Update Summary](./CASHIER_UPDATE_SUMMARY.md)
- **Quick answers**: See [Quick Reference](./CASHIER_QUICK_REFERENCE.md)

### Still Need Help?
1. Check all documentation files
2. Review code examples
3. Test with cURL examples
4. Contact backend team for API issues
5. Contact frontend team for UI issues

---

## 📝 Document Maintenance

### When to Update
- API changes
- New requirements
- Bug fixes that affect documentation
- User feedback

### How to Update
1. Update relevant documentation file
2. Update this README if structure changes
3. Notify team of documentation updates
4. Keep examples up to date

---

## 🎯 Success Criteria

Implementation is complete when:
- [ ] All validation rules are enforced
- [ ] Employee assignments work correctly
- [ ] Voucher usage vs purchase is clear
- [ ] Row version conflicts are handled
- [ ] Insufficient payment is handled
- [ ] Authorization checks are in place
- [ ] All tests pass
- [ ] Documentation is up to date

---

## 📅 Version History

### v1.0 (Current)
- Initial documentation for cashier flow update
- API integration guide
- Implementation guide
- Update summary
- Quick reference

---

## 🔗 Related Documentation

- [Auth Context](/contexts/auth-context.tsx) - Authentication implementation
- [Order Reducer](/contexts/reducer.ts) - State management
- [Order API](/lib/api/order.ts) - API client
- [Voucher API](/lib/api/voucher.ts) - Voucher API client
- [Enum Types](/lib/types/enum.ts) - Type definitions

---

**Last Updated**: 2024-12-11  
**Maintained By**: Frontend Team
