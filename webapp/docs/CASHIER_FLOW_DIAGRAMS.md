# Cashier Flow Diagrams

## Order Creation Flow

```mermaid
flowchart TD
    Start([Start]) --> SelectCustomer[Select Customer]
    SelectCustomer --> CreateOrder[Create Order API]
    CreateOrder --> AddItems[Add Items to Order]
    
    AddItems --> ItemType{Item Type?}
    
    ItemType -->|Service| ServiceFlow[Service Flow]
    ItemType -->|Product| ProductFlow[Product Flow]
    ItemType -->|Voucher| VoucherType{Use or Buy?}
    
    ServiceFlow --> SelectServiceEmp[Select Service Employee*]
    SelectServiceEmp --> AddService[Add Service Item]
    AddService --> MoreItems{More Items?}
    
    ProductFlow --> SelectSalesEmp[Select Consultant/Sales/Referrer]
    SelectSalesEmp --> AddProduct[Add Product Item]
    AddProduct --> MoreItems
    
    VoucherType -->|Use Existing| UseVoucher[Use Voucher Flow]
    VoucherType -->|Buy New| BuyVoucher[Buy Voucher Flow]
    
    UseVoucher --> SelectVoucherEmp[Select Service Employee*]
    SelectVoucherEmp --> SetPrice0[Set Price = 0]
    SetPrice0 --> AddVoucherInfo[Add voucher_infor with row_version]
    AddVoucherInfo --> MoreItems
    
    BuyVoucher --> SelectBuyEmp[Select Consultant/Sales/Referrer]
    SelectBuyEmp --> SetActualPrice[Set Actual Price]
    SetActualPrice --> NoVoucherInfo[Do NOT add voucher_infor]
    NoVoucherInfo --> MoreItems
    
    MoreItems -->|Yes| AddItems
    MoreItems -->|No| Validate[Validate Order]
    
    Validate --> ValidationOK{Valid?}
    ValidationOK -->|No| ShowError[Show Validation Error]
    ShowError --> AddItems
    
    ValidationOK -->|Yes| UpdateOrder[Update Order API]
    UpdateOrder --> SetPayment[Set Payment Info]
    SetPayment --> Complete[Complete Order API]
    
    Complete --> CompleteOK{Success?}
    
    CompleteOK -->|Insufficient Payment| ShowRemaining[Show Remaining Amount]
    ShowRemaining --> AdditionalPayment[Collect Additional Payment]
    AdditionalPayment --> RetryComplete[Retry Complete with additional_payment]
    RetryComplete --> Complete
    
    CompleteOK -->|Row Version Conflict| ReloadVoucher[Reload Voucher Data]
    ReloadVoucher --> GetNewVersion[Get New row_version]
    GetNewVersion --> UpdateOrder
    
    CompleteOK -->|Success| CheckVoucher{Has Voucher Purchase?}
    CheckVoucher -->|Yes| ShowVoucherModal[Show Purchased Voucher Info]
    CheckVoucher -->|No| Success[Order Completed]
    ShowVoucherModal --> Success
    
    Success --> End([End])
    
    style Start fill:#90EE90
    style End fill:#90EE90
    style SelectServiceEmp fill:#FFB6C1
    style SelectVoucherEmp fill:#FFB6C1
    style SetPrice0 fill:#FFD700
    style AddVoucherInfo fill:#FFD700
    style NoVoucherInfo fill:#87CEEB
    style ShowError fill:#FF6B6B
    style ShowRemaining fill:#FF6B6B
    style ReloadVoucher fill:#FFA500
```

## Voucher Usage Flow

```mermaid
sequenceDiagram
    participant C as Cashier
    participant UI as Frontend
    participant API as Backend
    participant DB as Database
    
    C->>UI: Select customer
    UI->>API: GET /api/vouchers/GetListVouchersUsed
    API->>DB: Query customer vouchers
    DB-->>API: Return vouchers with row_version
    API-->>UI: Voucher list
    
    C->>UI: Select voucher to use
    UI->>UI: Store voucher_id & row_version
    
    C->>UI: Add service
    C->>UI: Select service employee
    
    C->>UI: Click "Use Voucher"
    UI->>UI: Add OrderItem (price=0, service_employee_id)
    UI->>UI: Add to voucher_infor (voucher_id, row_version)
    
    C->>UI: Click "Complete Order"
    UI->>UI: Validate employee assignments
    
    alt Validation Fails
        UI-->>C: Show error message
    else Validation OK
        UI->>API: PUT /api/order/{id} (with voucher_infor)
        API->>DB: Check row_version
        
        alt Row Version Mismatch
            DB-->>API: Version conflict
            API-->>UI: Error: "Thẻ đã thay đổi"
            UI-->>C: Show error, reload voucher
        else Row Version OK
            API->>DB: Deduct voucher balance/uses
            API->>DB: Update row_version
            API->>DB: Set LastOrderId, LastUsedAt
            DB-->>API: Success
            API-->>UI: Order updated
            
            UI->>API: PATCH /api/order/{id}/complete
            API->>DB: Complete order
            DB-->>API: Success
            API-->>UI: Order completed
            UI-->>C: Success message
        end
    end
```

## Voucher Purchase Flow

```mermaid
sequenceDiagram
    participant C as Cashier
    participant UI as Frontend
    participant API as Backend
    participant DB as Database
    
    C->>UI: Select customer
    C->>UI: Browse available vouchers
    UI->>API: GET /api/vouchers/GetList
    API->>DB: Query available vouchers
    DB-->>API: Voucher list
    API-->>UI: Available vouchers
    
    C->>UI: Select voucher to buy
    UI->>UI: Add OrderItem (actual price, type=Voucher)
    
    C->>UI: Optionally select consultant
    UI->>UI: Set consultant_employee_id
    
    C->>UI: Optionally select sales employee
    UI->>UI: Set sales_employee_id
    
    C->>UI: Optionally select referrer
    UI->>UI: Set referrer_employee_id
    
    Note over UI: Do NOT add to voucher_infor
    
    C->>UI: Set payment info
    C->>UI: Click "Complete Order"
    
    UI->>API: PUT /api/order/{id}
    API->>DB: Update order
    DB-->>API: Success
    API-->>UI: Order updated
    
    UI->>API: PATCH /api/order/{id}/complete
    API->>DB: Complete order
    API->>DB: Create CustomerVoucher (OwnershipStatus=Purchased)
    DB-->>API: Success
    API-->>UI: Order completed
    
    UI-->>C: Show purchased voucher info
    UI-->>C: Success message
```

## Authorization Flow

```mermaid
flowchart TD
    Start([User Access Cashier]) --> CheckAuth{Authenticated?}
    
    CheckAuth -->|No| Redirect[Redirect to Login]
    Redirect --> Login[Login Page]
    Login --> EnterCreds[Enter Credentials]
    EnterCreds --> LoginAPI[POST /api/auth/login]
    LoginAPI --> GetToken[Receive JWT Token]
    GetToken --> ParseToken[Parse Token Claims]
    ParseToken --> CheckAuth
    
    CheckAuth -->|Yes| CheckRole{Role Check}
    
    CheckRole -->|Admin| AllowAccess[Allow Access]
    CheckRole -->|Manager| AllowAccess
    CheckRole -->|Cashier| AllowAccess
    CheckRole -->|Other| DenyAccess[Deny Access]
    
    DenyAccess --> ShowError[Show "No Permission" Message]
    ShowError --> End([End])
    
    AllowAccess --> ShowCashier[Show Cashier Interface]
    ShowCashier --> AddAuthHeader[Add Authorization Header to All Requests]
    AddAuthHeader --> MakeAPICall[Make API Calls]
    
    MakeAPICall --> APIResponse{Response?}
    APIResponse -->|401 Unauthorized| TokenExpired[Token Expired]
    TokenExpired --> Redirect
    
    APIResponse -->|403 Forbidden| NoPermission[No Permission]
    NoPermission --> ShowError
    
    APIResponse -->|Success| Continue[Continue Operation]
    Continue --> End
    
    style Start fill:#90EE90
    style AllowAccess fill:#90EE90
    style DenyAccess fill:#FF6B6B
    style ShowError fill:#FF6B6B
    style TokenExpired fill:#FFA500
    style NoPermission fill:#FF6B6B
```

## Error Handling Flow

```mermaid
flowchart TD
    Start([API Call]) --> Response{Response Type?}
    
    Response -->|Success| Success[Process Success]
    Success --> End([End])
    
    Response -->|Error| ErrorType{Error Type?}
    
    ErrorType -->|Insufficient Payment| ParseAmount[Parse Remaining Amount]
    ParseAmount --> ShowModal[Show Additional Payment Modal]
    ShowModal --> CollectPayment[Collect Additional Payment]
    CollectPayment --> RetryComplete[Retry Complete with additional_payment]
    RetryComplete --> Start
    
    ErrorType -->|Row Version Conflict| ShowConflict[Show "Thẻ đã thay đổi" Error]
    ShowConflict --> ReloadVoucher[Reload Voucher Data]
    ReloadVoucher --> GetNewVersion[Get Latest row_version]
    GetNewVersion --> UpdateState[Update State with New Version]
    UpdateState --> RetryOperation[Retry Operation]
    RetryOperation --> Start
    
    ErrorType -->|Missing Employee| ShowValidation[Show Validation Error]
    ShowValidation --> HighlightField[Highlight Missing Field]
    HighlightField --> WaitUser[Wait for User Input]
    WaitUser --> UserFix[User Selects Employee]
    UserFix --> RetryOperation
    
    ErrorType -->|Unauthorized| CheckToken{Token Valid?}
    CheckToken -->|No| RedirectLogin[Redirect to Login]
    RedirectLogin --> End
    CheckToken -->|Yes| ShowPermError[Show Permission Error]
    ShowPermError --> End
    
    ErrorType -->|Other| ShowGeneric[Show Generic Error]
    ShowGeneric --> LogError[Log Error Details]
    LogError --> End
    
    style Success fill:#90EE90
    style ShowConflict fill:#FFA500
    style ShowValidation fill:#FFD700
    style ShowPermError fill:#FF6B6B
    style RedirectLogin fill:#FF6B6B
```

## Data Flow

```mermaid
flowchart LR
    subgraph Frontend
        UI[UI Components]
        State[Order State]
        Transform[Transform Function]
    end
    
    subgraph API Layer
        OrderAPI[Order API]
        VoucherAPI[Voucher API]
        AuthAPI[Auth API]
    end
    
    subgraph Backend
        OrderController[Order Controller]
        VoucherController[Voucher Controller]
        AuthController[Auth Controller]
    end
    
    subgraph Database
        Orders[(Orders)]
        Vouchers[(Customer Vouchers)]
        Employees[(Employees)]
    end
    
    UI -->|User Actions| State
    State -->|Order Data| Transform
    Transform -->|API Format| OrderAPI
    Transform -->|API Format| VoucherAPI
    
    UI -->|Login| AuthAPI
    AuthAPI -->|Credentials| AuthController
    AuthController -->|Validate| Employees
    Employees -->|Token| AuthController
    AuthController -->|JWT| AuthAPI
    AuthAPI -->|Token| UI
    
    OrderAPI -->|Create/Update| OrderController
    OrderController -->|Save| Orders
    OrderController -->|Check Employee| Employees
    
    VoucherAPI -->|Use Voucher| VoucherController
    VoucherController -->|Check row_version| Vouchers
    VoucherController -->|Deduct| Vouchers
    Vouchers -->|Updated| VoucherController
    VoucherController -->|Success| VoucherAPI
    
    Orders -->|Order Data| OrderController
    OrderController -->|Response| OrderAPI
    OrderAPI -->|Response| UI
    
    style UI fill:#87CEEB
    style State fill:#90EE90
    style Transform fill:#FFD700
    style Orders fill:#DDA0DD
    style Vouchers fill:#DDA0DD
    style Employees fill:#DDA0DD
```

## State Management

```mermaid
stateDiagram-v2
    [*] --> Empty: Initialize
    
    Empty --> CustomerSelected: Select Customer
    CustomerSelected --> OrderCreated: Create Order API
    
    OrderCreated --> AddingItems: Add Items
    AddingItems --> AddingItems: Add More Items
    AddingItems --> ItemsAdded: Done Adding
    
    ItemsAdded --> Validating: Click Complete
    
    Validating --> ValidationFailed: Missing Employee
    ValidationFailed --> AddingItems: Fix Errors
    
    Validating --> Updating: Validation OK
    Updating --> UpdateFailed: API Error
    UpdateFailed --> AddingItems: Fix Issues
    
    Updating --> Updated: Success
    Updated --> Completing: Complete Order
    
    Completing --> InsufficientPayment: Paid < Total
    InsufficientPayment --> AdditionalPayment: Collect More
    AdditionalPayment --> Completing: Retry
    
    Completing --> RowVersionConflict: Version Mismatch
    RowVersionConflict --> ReloadingVoucher: Reload
    ReloadingVoucher --> Updated: Retry
    
    Completing --> Completed: Success
    Completed --> [*]: Reset
    
    note right of Validating
        Check:
        - Service items have service_employee_id
        - Voucher usage has service_employee_id
        - Voucher usage has row_version
        - Payment info complete
    end note
    
    note right of RowVersionConflict
        Another cashier used
        the same voucher
    end note
```

---

## How to View Diagrams

### In GitHub
Diagrams will render automatically when viewing this file on GitHub.

### In VS Code
Install the "Markdown Preview Mermaid Support" extension.

### Online
Copy the mermaid code and paste into [Mermaid Live Editor](https://mermaid.live/).

### Export
Use the Mermaid Live Editor to export as PNG/SVG for presentations.

---

## Diagram Descriptions

### Order Creation Flow
Shows the complete flow from selecting a customer to completing an order, including all decision points for different item types and error handling.

### Voucher Usage Flow
Sequence diagram showing the interaction between cashier, frontend, backend, and database when using an existing voucher.

### Voucher Purchase Flow
Sequence diagram showing the flow when a customer buys a new voucher.

### Authorization Flow
Shows how authentication and authorization work, including role checks and token handling.

### Error Handling Flow
Comprehensive error handling flowchart covering all major error scenarios.

### Data Flow
Shows how data flows between different layers of the application.

### State Management
State diagram showing order lifecycle and transitions.

---

**Note**: These diagrams are living documents and should be updated when the flow changes.
