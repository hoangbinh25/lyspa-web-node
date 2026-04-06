// Types cho hệ thống xác thực và phân quyền

export interface AuthUser {
  id: string
  code: string
  name: string
  email: string
  phoneNumber?: string
  avatar?: string
  positionName?: string
  positionId: number
  branchIds: string[]
  role?: string // Role từ JWT token
}

export interface AuthTokenPayload {
  id: string
  code?: string
  nameidentifier: string
  unique_name?: string
  name: string
  email: string
  PositionId: string
  role: "Admin" | "Manager" | "Cashier" | "Technicians" | "None" // Role name from JWT
  "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"?: string
  "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name"?: string
  "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress"?: string
  "http://schemas.microsoft.com/ws/2008/06/identity/claims/role"?: "Admin" | "Manager" | "Cashier" | "Technicians" | "None"
  BranchId: string | string[]
  exp: number
  iat: number
}

export interface LoginRequest {
  username: string
  password: string
}

export interface LoginResponse {
  is_success: boolean
  error_message?: string
  items?: {
    // Backend may return either a raw JWT string or an object wrapper
    token:
      | string
      | {
          accessToken: string
          refreshToken?: string
          accountId?: string
          expiresIn?: number
        }
    refreshToken?: string
    accountId?: string
    expiresIn?: number
    // Optional employee info returned by backend
    employee?: {
      id: number
      code: string
      full_name: string
      email: string
      phone_number?: string
      avatar?: string
      position_id: number
      position_name?: string
      branch_ids: number[]
    }
  }
}

export interface AuthState {
  user: AuthUser | null
  token: string | null
  isLoading: boolean
  isAuthenticated: boolean
}

// Permissions enum
export enum Permission {
  // Dashboard
  VIEW_DASHBOARD = "VIEW_DASHBOARD",

  // Customers
  VIEW_CUSTOMERS = "VIEW_CUSTOMERS",
  CREATE_CUSTOMER = "CREATE_CUSTOMER",
  EDIT_CUSTOMER = "EDIT_CUSTOMER",
  DELETE_CUSTOMER = "DELETE_CUSTOMER",

  // Orders
  VIEW_ORDERS = "VIEW_ORDERS",
  CREATE_ORDER = "CREATE_ORDER",
  EDIT_ORDER = "EDIT_ORDER",
  DELETE_ORDER = "DELETE_ORDER",

  // Products
  VIEW_PRODUCTS = "VIEW_PRODUCTS",
  CREATE_PRODUCT = "CREATE_PRODUCT",
  EDIT_PRODUCT = "EDIT_PRODUCT",
  DELETE_PRODUCT = "DELETE_PRODUCT",

  // Services
  VIEW_SERVICES = "VIEW_SERVICES",
  CREATE_SERVICE = "CREATE_SERVICE",
  EDIT_SERVICE = "EDIT_SERVICE",
  DELETE_SERVICE = "DELETE_SERVICE",

  // Employees
  VIEW_EMPLOYEES = "VIEW_EMPLOYEES",
  CREATE_EMPLOYEE = "CREATE_EMPLOYEE",
  EDIT_EMPLOYEE = "EDIT_EMPLOYEE",
  DELETE_EMPLOYEE = "DELETE_EMPLOYEE",
  EMPLOYEE_ROLE_ASSIGN = "EMPLOYEE_ROLE_ASSIGN",

  // Branches
  VIEW_BRANCHES = "VIEW_BRANCHES",
  CREATE_BRANCH = "CREATE_BRANCH",
  EDIT_BRANCH = "EDIT_BRANCH",
  DELETE_BRANCH = "DELETE_BRANCH",

  // Reports
  VIEW_REPORTS = "VIEW_REPORTS",
  EXPORT_REPORTS = "EXPORT_REPORTS",

  // Warehouse
  VIEW_WAREHOUSE = "VIEW_WAREHOUSE",
  MANAGE_WAREHOUSE = "MANAGE_WAREHOUSE",

  // Cards & Promotions
  VIEW_CARDS = "VIEW_CARDS",
  MANAGE_CARDS = "MANAGE_CARDS",
  VIEW_PROMOTIONS = "VIEW_PROMOTIONS",
  MANAGE_PROMOTIONS = "MANAGE_PROMOTIONS",

  // Commission
  VIEW_COMMISSION = "VIEW_COMMISSION",
  MANAGE_COMMISSION = "MANAGE_COMMISSION",

  // Permissions Management
  VIEW_PERMISSIONS = "VIEW_PERMISSIONS",
  MANAGE_PERMISSIONS = "MANAGE_PERMISSIONS",

  // System Admin
  ADMIN_PANEL = "ADMIN_PANEL",
  MANAGE_SYSTEM = "MANAGE_SYSTEM",
}

// Role-based permissions mapping
export const RolePermissions: Record<number, Permission[]> = {
  // Admin (0) - Full access
  0: Object.values(Permission),

  // Manager (1) - Manage branch operations, employees, reports, categories
  1: [
    // Dashboard
    Permission.VIEW_DASHBOARD,

    // Customers
    Permission.VIEW_CUSTOMERS,
    Permission.CREATE_CUSTOMER,
    Permission.EDIT_CUSTOMER,
    Permission.DELETE_CUSTOMER,

    // Orders
    Permission.VIEW_ORDERS,
    Permission.CREATE_ORDER,
    Permission.EDIT_ORDER,
    Permission.DELETE_ORDER,

    // Products & Services
    Permission.VIEW_PRODUCTS,
    Permission.CREATE_PRODUCT,
    Permission.EDIT_PRODUCT,
    Permission.DELETE_PRODUCT,
    Permission.VIEW_SERVICES,
    Permission.CREATE_SERVICE,
    Permission.EDIT_SERVICE,
    Permission.DELETE_SERVICE,

    // Employees & Branches
    Permission.VIEW_EMPLOYEES,
    Permission.CREATE_EMPLOYEE,
    Permission.EDIT_EMPLOYEE,
    Permission.DELETE_EMPLOYEE,
    Permission.VIEW_BRANCHES,
    Permission.CREATE_BRANCH,
    Permission.EDIT_BRANCH,
    Permission.DELETE_BRANCH,

    // Reports & Commission
    Permission.VIEW_REPORTS,
    Permission.EXPORT_REPORTS,
    Permission.VIEW_COMMISSION,
    Permission.MANAGE_COMMISSION,

    // Warehouse, Cards & Promotions
    Permission.VIEW_WAREHOUSE,
    Permission.MANAGE_WAREHOUSE,
    Permission.VIEW_CARDS,
    Permission.VIEW_PROMOTIONS,
    Permission.MANAGE_PROMOTIONS,
    Permission.MANAGE_CARDS,
  ],

  // Cashier (2) - Manage orders, customers, view vouchers
  2: [
    Permission.VIEW_DASHBOARD,

    // Customers
    Permission.VIEW_CUSTOMERS,
    Permission.CREATE_CUSTOMER,
    Permission.EDIT_CUSTOMER,
    Permission.DELETE_CUSTOMER,

    // Orders
    Permission.VIEW_ORDERS,
    Permission.CREATE_ORDER,
    Permission.EDIT_ORDER,
    Permission.DELETE_ORDER,

    // View only for products/services
    Permission.VIEW_PRODUCTS,
    Permission.VIEW_SERVICES,

    // View vouchers
    Permission.VIEW_PROMOTIONS,
    Permission.VIEW_CARDS,
  ],

  // Technicians (3) - View customers, upload images
  3: [Permission.VIEW_CUSTOMERS],

  // None (4) - No permissions
  4: [],
}

// Helper function to map role name to position ID
export const RoleNameToPositionId: Record<string, number> = {
  Admin: 0,
  Manager: 1,
  Cashier: 2,
  Technicians: 3,
  None: 4,
}

// Helper function to map position ID to role name
export const PositionIdToRoleName: Record<number, string> = {
  0: "Admin",
  1: "Manager",
  2: "Cashier",
  3: "Technicians",
  4: "None",
}

export enum EmployeeRole {
  Admin = 0,
  Manager = 1,
  Cashier = 2,
  Technicians = 3,
  None = 4,
}

export const RoleLabels: Record<EmployeeRole, string> = {
  [EmployeeRole.Admin]: "Admin - Toàn quyền",
  [EmployeeRole.Manager]: "Manager - Quản lý",
  [EmployeeRole.Cashier]: "Cashier - Thu ngân",
  [EmployeeRole.Technicians]: "Technicians - Kỹ thuật viên",
  [EmployeeRole.None]: "None - Chưa phân quyền",
}

export const RoleColors: Record<EmployeeRole, string> = {
  [EmployeeRole.Admin]: "red",
  [EmployeeRole.Manager]: "orange",
  [EmployeeRole.Cashier]: "blue",
  [EmployeeRole.Technicians]: "green",
  [EmployeeRole.None]: "gray",
}
