# Combo Card Editing (FE)

## Goal
When creating a combo voucher (type = 2), users must select service cards from the service-card list and can adjust each selected card's quantity (so buoi) and unit price before saving.

## Selection Flow (UI)
1) Open `CreateServiceCardModal` and choose **Loại thẻ = Combo**.
2) In the combo section, click **Chọn thẻ dịch vụ** to open the selection modal.
3) The selection modal shows only service cards (thẻ dịch vụ) from the voucher list.
4) Tick one or more service cards, then press **Lưu**.

## UI Behavior (After Selection)
- The combo table renders each selected service card as a row.
- Each row shows:
  - **Tên thẻ dịch vụ** (service_name)
  - **Số buổi** (quantity) — editable
  - **Đơn giá** (unit_price) — editable
  - **Thành tiền** (`quantity * unit_price`) — tự động cập nhật khi đổi số buổi hoặc đơn giá
  - **Ghi chú** (note)
- Changes update `formData.services[]` immediately.

## UI Labels (to avoid confusion)
Make sure the UI text clearly indicates these rows are **thẻ dịch vụ**:
- Section title: **Thẻ dịch vụ**
- Add button: **Chọn thẻ dịch vụ**
- Column title: **Thẻ dịch vụ**

This prevents users from mistaking the rows for normal services/products.

## Validation
- For combo cards:
  - Require at least one service card.
  - Each `services[i].quantity` must be > 0.

## Payload Reminder
Send the combo payload to `POST /api/vouchers` with:
```json
{
  "name": "The combo demo",
  "price": 6000000,
  "type": 2,
  "services": [
    { "id": 46, "quantity": 10, "unit_price": 6000000, "note": null }
  ]
}
```

## File Reference
- `components/modals/create-service-card-modal.tsx`
