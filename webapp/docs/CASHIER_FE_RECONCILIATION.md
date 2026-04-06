# Cashier FE Reconciliation Guide

Tài liệu này giúp FE đối soát payload và luồng thu ngân theo backend, tránh lệch dữ liệu.

## 1) Phân vùng nghiệp vụ

- Order Core: quản lý đơn hàng và trạng thái (draft/processing/pending/completed/cancelled)
- Order Items: thêm/sửa/xóa item (service/product/voucher item)
- Payment: ghi nhận kênh thanh toán (cash/card/transfer/multiple)
- Voucher/Card: sử dụng thẻ theo loại (money/combo/times)
- Customer: thông tin khách hàng liên quan đến đơn

## 2) Quy ước chung

- Payload dùng snake_case.
- row_version là Base64 (optimistic concurrency).
- Nếu dùng thẻ, bắt buộc có customer_id trong order.
- client_request_id dùng để FE tự chống retry trùng; BE hiện lưu giá trị này trong order, không tự dedupe.
- Mọi API ghi dữ liệu sẽ tạo log (audit) ngay khi request thành công.

## 3) API theo cụm dữ liệu

### 3.1 Order Core

- POST /api/orders tao draft
- PUT /api/orders/{id} cap nhat thong tin tong quan + voucher_infor
- GET /api/orders/{id} lay chi tiet day du
- PUT /api/orders/{id}/cancel huy don (soft delete)
- POST /api/orders/{id}/confirm ket toan (finalize + reconcile)
  - Co the kem voucher_infor va additional_payments trong 1 request
  - Neu co nhieu hinh thuc thanh toan, backend luu 1 OrderPayment voi method=multiple va payment_breakdown_snapshot (JSON)

### 3.2 Order Items

- POST /api/orders/{id}/items them item (service/product/voucher)
- PATCH /api/orders/{id}/items/{item_id} cap nhat qty/price/discount
- DELETE /api/orders/{id}/items/{item_id}

### 3.3 Voucher/Card

- POST /api/orders/{id}/vouchers ap dung danh sach the theo voucher_infor
- PUT /api/orders/{id}/vouchers/{customer_voucher_id} ap dung 1 the cu the
- GET /api/vouchers/{id} xem dinh nghia the (definition)
- GET /api/customer-vouchers/{id} xem the da gan cho khach (instance)

### 3.4 Payments

- POST /api/orders/{id}/payments them thanh toan (khong tru the)
- PUT /api/orders/{id}/payments/{payment_id} cap nhat thanh toan

### 3.5 Customer

- GET /api/customers/{id}
- PUT /api/customers/{id}

## 4) Payload mau

### 4.1 Tao don (draft)

```json
{
  "customer_id": 10,
  "branch_id": 2,
  "order_infor": {
    "client_request_id": "req-2025-01-01-0001",
    "order_discount_total": 0,
    "tax_total": 0,
    "fee_total": 0,
    "grand_total": 500000,
    "paid_total": 0
  },
  "payment_infor": {
    "method": 2
  },
  "services": []
}
```

### 4.2 Them item

```json
{
  "type": 1,
  "ref_id": 101,
  "name": "Massage 60'",
  "unit_price": 300000,
  "quantity": 1,
  "service_employee_ids": [12, 15]
}
```

Response schema (POST /api/orders/{id}/items):

```json
{
  "is_success": true,
  "items": {
    "message": "Them item thanh cong",
    "data": {
      "id": 123,
      "order_id": 1001,
      "branch_id": 2,
      "customer_id": 10,
      "status": 1,
      "subtotal": 300000,
      "line_discount_total": 0,
      "order_discount_total": 0,
      "tax_total": 0,
      "fee_total": 0,
      "grand_total": 300000,
      "paid_total": 0,
      "items": [
        {
          "id": 456,
          "order_detail_id": 123,
          "type": 1,
          "ref_id": 101,
          "name_snapshot": "Massage 60'",
          "unit_price": 300000,
          "qty": 1
        }
      ],
      "payments": []
    },
    "summary": {
      "item_count": 1,
      "subtotal": 300000,
      "order_discount_total": 0,
      "tax_total": 0,
      "fee_total": 0,
      "grand_total": 300000,
      "paid_total": 0,
      "remaining_debt": 300000,
      "status": "Processing"
    }
  }
}
```

FE lay items[*].id lam item_id cho cac API update/delete.

### 4.2.1 Huy don hang

Endpoint: PUT /api/orders/{id}/cancel

Response (thanh cong):

```json
{
  "message": "Huy don hang thanh cong",
  "data": {
    "order_id": 1001,
    "status": "Cancelled",
    "cancelled_at": "2026-01-09T10:20:30Z"
  }
}
```

Luu y:
- Neu don da hoan thanh va co thanh toan, BE tra loi: "Khong the huy don hang da hoan thanh va co thanh toan. Vui long thuc hien hoan tien truoc."
- Neu khong tim thay OrderDetail, BE tra 404: "Khong tim thay chi tiet don hang de huy."

### 4.3 Dung the theo nhom (voucher_infor)

Luu y endpoint:
- POST /api/orders/{id}/vouchers khong nhan wrapper voucher_infor; body phai la object gom money/combo/times o root.
- PUT /api/orders/{id} hoac POST /api/orders/{id}/confirm co nhan wrapper voucher_infor.
- Response cua POST /api/orders/{id}/vouchers hien khong tra voucher_infor; neu can du lieu da gan, goi GET /api/orders/{id} (hoac dung PUT /api/orders/{id} de cap nhat va nhan lai voucher_infor).

```json
{
  "money": [
    {
      "customer_voucher_id": 5055,
      "row_version": "...",
      "amount": 200000
    }
  ],
  "combo": [
    {
      "customer_voucher_id": 6066,
      "row_version": "...",
      "usage_items": [
        { "service_id": 101, "qty": 1 }
      ]
    }
  ],
  "times": [
    {
      "customer_voucher_id": 7077,
      "row_version": "...",
      "usage_items": [
        { "service_id": 202, "qty": 2 }
      ]
    }
  ]
}
```

### 4.4 Dung 1 the cu the

```json
{
  "row_version": "...",
  "amount": 150000,
  "usage_items": [
    { "service_id": 101, "qty": 1 }
  ]
}
```

### 4.5 Them thanh toan

```json
{
  "method": 1,
  "amount": 100000,
  "ref_code": "BANK-0001"
}
```

### 4.6 Ket toan 1 lan (voucher + chuyen khoan)

```json
{
  "voucher_infor": {
    "money": [
      { "customer_voucher_id": 5055, "row_version": "...", "amount": 200000 }
    ],
    "times": [
      { "customer_voucher_id": 7077, "row_version": "...", "usage_items": [{ "qty": 2 }] }
    ]
  },
  "additional_payments": [
    { "method": 2, "amount": 300000, "ref_code": "BANK-0001" }
  ]
}
```

## 5) Case loi can cover

- Don hang da bi huy: moi mutation bi tu choi.
- Don hoan thanh va da thanh toan: khong cho sua items/vouchers.
- Thieu customer_id khi dung the: bao loi.
- The khong ton tai / khong thuoc khach: bao loi.
- The het han / khong active: bao loi.
- The tien khong du so du: bao loi.
- The so lan / combo khong du so lan: bao loi.
- Combo dung sai service_id: bao loi.
- RowVersion mismatch: bao loi concurrency.
- Overpayment: khong cho thu them vuot no.
- Thanh toan bang the: phai dung API /vouchers (payment endpoint khong tu tru the).
- Chi ghi nhan the: API /vouchers chi luu voucher_infor vao don; tru so lan/so tien chi khi POST /api/orders/{id}/confirm.
- Khong thanh toan 100% bang the tien: mot so don bat buoc phai co phan thanh toan khac (cash/card/transfer). FE can dam bao con no > 0 de thuc hien phan thanh toan bo sung.

## 6) Ghi log (Audit)

- Moi API write se ghi log ngay khi request thanh cong.
- Du lieu audit gom: user, action, method, path, payload (request), timestamp.

## 7) Luong thu ngan (tom tat)

1) POST /api/orders tao draft
2) POST /api/orders/{id}/items them item
3) POST /api/orders/{id}/vouchers (neu dung the)
4) POST /api/orders/{id}/payments (tien mat/quet the/chuyen khoan)
5) POST /api/orders/{id}/confirm ket toan

## 8) Order API Endpoint Migration (FE)

Tung endpoint cu dang /api/order hoac /api/Order/... duoc xem la deprecated.

### 8.1 Chuan moi (giu lai)

- GET /api/orders - danh sach don
- GET /api/orders/{id} - chi tiet don
- POST /api/orders - tao don
- PUT /api/orders/{id} - cap nhat don (full replace)
- POST /api/orders/{id}/confirm - hoan tat don
- PUT /api/orders/{id}/cancel - huy don
- DELETE /api/orders/{id}/permanent - xoa vinh vien
- POST /api/orders/{id}/items - them item
- PATCH /api/orders/{id}/items/{item_id} - cap nhat item
- DELETE /api/orders/{id}/items/{item_id} - xoa item
- POST /api/orders/{id}/payments - them thanh toan
- PUT /api/orders/{id}/payments/{payment_id} - cap nhat thanh toan
- POST /api/orders/{id}/vouchers - ap dung danh sach the
- PUT /api/orders/{id}/vouchers/{customer_voucher_id} - ap dung 1 the
- POST /api/orders/{id}/debt - cap nhat cong no
- GET /api/orders/{id}/debt - lay cong no con lai
- GET /api/orders/overview - tong quan
- GET /api/orders/export - xuat don

### 8.2 Mapping endpoint cu -> moi

- GET /api/order -> GET /api/orders
- GET /api/order/{id} -> GET /api/orders/{id}
- POST /api/order -> POST /api/orders
- PUT /api/order/{id} -> PUT /api/orders/{id}
- PATCH /api/order/{id}/complete -> POST /api/orders/{id}/confirm
- PUT /api/order/{id}/cancel -> PUT /api/orders/{id}/cancel
- DELETE /api/order/{id}/permanent -> DELETE /api/orders/{id}/permanent
- POST /api/order/{id}/items -> POST /api/orders/{id}/items
- PATCH /api/order/{id}/items/{item_id} -> PATCH /api/orders/{id}/items/{item_id}
- DELETE /api/order/{id}/items/{item_id} -> DELETE /api/orders/{id}/items/{item_id}
- POST /api/order/{id}/payments -> POST /api/orders/{id}/payments
- PUT /api/order/{id}/payments/{payment_id} -> PUT /api/orders/{id}/payments/{payment_id}
- POST /api/order/{id}/vouchers -> POST /api/orders/{id}/vouchers
- PUT /api/order/{id}/vouchers/{customer_voucher_id} -> PUT /api/orders/{id}/vouchers/{customer_voucher_id}
- POST /api/order/{id} (UpdateDebt) -> POST /api/orders/{id}/debt
- GET /api/order/{id}/debt -> GET /api/orders/{id}/debt
- GET /api/order/overview -> GET /api/orders/overview
- GET /api/order/exportorderdata -> GET /api/orders/export

### 8.3 Ghi chu

- UpdateOrderItem chi con PATCH, khong dung PUT /api/orders/{id}/items/{item_id}.
- CompleteOrder chi con POST /api/orders/{id}/confirm.
