# 🔓 Authentication Bypass Instructions

## Trạng thái hiện tại

Authentication đã được **TẠM THỜI VÔ HIỆU HÓA** để phục vụ development.

### Thay đổi đã thực hiện:

1. **File: `contexts/auth-context.tsx`**
   - ✅ Luôn trả về `isAuthenticated: true`
   - ✅ Tạo mock user với quyền Admin (positionId: 1)
   - ✅ Vô hiệu hóa route protection
   - ✅ Vô hiệu hóa token validation từ localStorage

### Mock User hiện tại:

```typescript
{
  id: "dev-user-001",
  code: "DEV001",
  name: "Developer User",
  email: "dev@example.com",
  positionId: 1, // Manager role - có nhiều quyền
  branchIds: ["1", "2", "3"],
}
```

## Cách sử dụng

Bây giờ bạn có thể:
- ✅ Truy cập bất kỳ route nào mà không cần login
- ✅ Sử dụng tất cả các tính năng với quyền Manager
- ✅ Không bị redirect về `/auth/login`

## Cách BẬT LẠI Authentication

Khi muốn bật lại authentication, làm theo các bước sau:

### Bước 1: Mở file `contexts/auth-context.tsx`

### Bước 2: Tìm và XÓA đoạn code có comment `🔓 TEMPORARY`

Xóa từ dòng ~34-47:
```typescript
// 🔓 TEMPORARY: Authentication disabled for development
const [state, setState] = useState<AuthState>({
  user: {
    id: "dev-user-001",
    code: "DEV001",
    name: "Developer User",
    email: "dev@example.com",
    positionId: 1,
    branchIds: ["1", "2", "3"],
  },
  token: "dev-mock-token",
  isLoading: false,
  isAuthenticated: true,
})
```

### Bước 3: THAY THẾ bằng code gốc:

```typescript
const [state, setState] = useState<AuthState>({
  user: null,
  token: null,
  isLoading: true,
  isAuthenticated: false,
})
```

### Bước 4: BỎ COMMENT các useEffect

Tìm và bỏ comment 2 đoạn useEffect:

1. **useEffect khởi tạo auth** (dòng ~49-77):
   - Bỏ `//` ở đầu mỗi dòng
   - Bỏ comment `// 🔓 DISABLED: Khởi tạo auth state từ localStorage`

2. **useEffect route protection** (dòng ~79-93):
   - Bỏ `//` ở đầu mỗi dòng
   - Bỏ comment `// 🔓 DISABLED: Route protection`

### Bước 5: Lưu file và restart dev server

```bash
# Ctrl+C để stop server
# Sau đó chạy lại:
npm run dev
# hoặc
yarn dev
```

## Tài khoản test (nếu cần)

Nếu bạn cần tài khoản thật để test, hãy liên hệ backend team để:
1. Tạo tài khoản test trong database
2. Hoặc cung cấp credentials của tài khoản test hiện có

Format tài khoản:
```
code: [mã nhân viên]
password: [mật khẩu]
```

## Lưu ý quan trọng ⚠️

- ⚠️ **KHÔNG COMMIT** file này lên production
- ⚠️ **KHÔNG DEPLOY** với authentication bị disable
- ⚠️ Chỉ sử dụng cho development/testing
- ⚠️ Nhớ bật lại authentication trước khi merge code

---

**Ngày tạo:** 2025-12-10  
**Mục đích:** Development bypass only
