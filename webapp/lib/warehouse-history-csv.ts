export interface WarehouseHistoryRecord {
  id: string
  timestamp: string
  action: "create" | "update"
  productId: number
  productName: string
  productCode: string
  qtyReceive: number
  qtySale: number
  qtyGift: number
  qtyUse: number
  qtyTransferToBranch: number
  currentRemain: number
  note?: string
  exporterName?: string
  exporterId?: number
  branchId?: number
  previousMonthStock?: number
  initialStock?: number
}

const HISTORY_STORAGE_KEY = "warehouse_history_csv"

/**
 * Convert history records to CSV format
 */
export function convertToCSV(records: WarehouseHistoryRecord[]): string {
  const headers = [
    "ID",
    "Thời gian",
    "Hành động",
    "Mã sản phẩm",
    "Tên sản phẩm",
    "Mã SP",
    "SL nhập",
    "SL bán",
    "SL tặng",
    "SL dùng Spa",
    "SL chuyển CN",
    "Tồn kho",
    "Người xuất",
    "Ghi chú",
    "ID chi nhánh",
    "Tồn kho tháng trước",
    "Tồn đầu kỳ",
  ]

  const rows = records.map((record) =>
    [
      record.id,
      record.timestamp,
      record.action === "create" ? "Tạo mới" : "Cập nhật",
      record.productId,
      `"${record.productName}"`,
      record.productCode,
      record.qtyReceive,
      record.qtySale,
      record.qtyGift,
      record.qtyUse,
      record.qtyTransferToBranch,
      record.currentRemain,
      record.exporterName || "",
      `"${record.note || ""}"`,
      record.branchId || "",
      record.previousMonthStock || "",
      record.initialStock || "",
    ].join(","),
  )

  return [headers.join(","), ...rows].join("\n")
}

/**
 * Parse CSV format to history records
 */
export function parseCSV(csvContent: string): WarehouseHistoryRecord[] {
  const lines = csvContent.split("\n")
  if (lines.length <= 1) return []

  // Skip header
  const dataLines = lines.slice(1).filter((line) => line.trim())

  return dataLines.map((line) => {
    // Simple CSV parsing (handles quoted strings)
    const values: string[] = []
    let current = ""
    let inQuotes = false

    for (let i = 0; i < line.length; i++) {
      const char = line[i]

      if (char === '"') {
        inQuotes = !inQuotes
      } else if (char === "," && !inQuotes) {
        values.push(current.trim())
        current = ""
      } else {
        current += char
      }
    }
    values.push(current.trim())

    return {
      id: values[0],
      timestamp: values[1],
      action: values[2] === "Tạo mới" ? "create" : "update",
      productId: Number.parseInt(values[3]),
      productName: values[4].replace(/^"|"$/g, ""),
      productCode: values[5],
      qtyReceive: Number.parseInt(values[6]) || 0,
      qtySale: Number.parseInt(values[7]) || 0,
      qtyGift: Number.parseInt(values[8]) || 0,
      qtyUse: Number.parseInt(values[9]) || 0,
      qtyTransferToBranch: Number.parseInt(values[10]) || 0,
      currentRemain: Number.parseInt(values[11]) || 0,
      exporterName: values[12] || undefined,
      note: values[13]?.replace(/^"|"$/g, "") || undefined,
      branchId: values[14] ? Number.parseInt(values[14]) : undefined,
      previousMonthStock: values[15] ? Number.parseInt(values[15]) : undefined,
      initialStock: values[16] ? Number.parseInt(values[16]) : undefined,
    }
  })
}

/**
 * Save history records to localStorage
 */
export function saveHistoryToStorage(records: WarehouseHistoryRecord[]): void {
  try {
    const csv = convertToCSV(records)
    localStorage.setItem(HISTORY_STORAGE_KEY, csv)
  } catch (error) {
    console.error(" Error saving warehouse history:", error)
  }
}

/**
 * Load history records from localStorage
 */
export function loadHistoryFromStorage(): WarehouseHistoryRecord[] {
  try {
    const csv = localStorage.getItem(HISTORY_STORAGE_KEY)
    if (!csv) return []
    return parseCSV(csv)
  } catch (error) {
    console.error(" Error loading warehouse history:", error)
    return []
  }
}

/**
 * Add a new history record
 */
export function addHistoryRecord(record: Omit<WarehouseHistoryRecord, "id" | "timestamp">): void {
  const existingRecords = loadHistoryFromStorage()

  const newRecord: WarehouseHistoryRecord = {
    ...record,
    id: `WH${Date.now()}`,
    timestamp: new Date().toISOString(),
  }

  const updatedRecords = [newRecord, ...existingRecords]
  saveHistoryToStorage(updatedRecords)
}

/**
 * Get history records filtered by product
 */
export function getHistoryByProduct(productId?: number | null): WarehouseHistoryRecord[] {
  const allRecords = loadHistoryFromStorage()

  if (!productId) {
    return allRecords
  }

  return allRecords.filter((record) => record.productId === productId)
}

/**
 * Export history as downloadable CSV file
 */
export function downloadHistoryAsCSV(records: WarehouseHistoryRecord[], filename = "lich-su-kho.csv"): void {
  const csv = convertToCSV(records)
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" })
  const link = document.createElement("a")
  const url = URL.createObjectURL(blob)

  link.setAttribute("href", url)
  link.setAttribute("download", filename)
  link.style.visibility = "hidden"

  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

/**
 * Clear all history records
 */
export function clearAllHistory(): void {
  localStorage.removeItem(HISTORY_STORAGE_KEY)
}
