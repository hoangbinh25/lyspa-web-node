import * as XLSX from "xlsx";

export interface WarehouseExportData {
  id: number;
  exportCode: string;
  productName: string;
  remainingStock: number;
  totalStock: number;
  exportedToSpa: number;
  unit: string;
  exportDate: string;
  exporter: string;
  soldProducts: number;
  giftProducts: number;
  spaUsedProducts: number;
  transferredProducts: number;
  transferDate: string;
  transferPerson: string;
  notes: string;
}

/**
 * Export warehouse data to Excel file
 */
export function exportWarehouseToExcel(
  data: WarehouseExportData[],
  filename = "warehouse-export.xlsx"
) {
  // Create worksheet data with Vietnamese headers
  const worksheetData = [
    [
      "Mã sản phẩm",
      "Tên SP",
      "Còn lại",
      "Tồn TH",
      "SP xuất về Spa",
      "Đơn vị",
      "Ngày xuất",
      "Người xuất",
      "SP bán",
      "SP tặng",
      "SP dùng Spa",
      "SP chuyển cho chi nhánh",
      "Ngày chuyển",
      "Người chuyển",
      "Ghi chú",
    ],
    ...data.map((item) => [
      item.exportCode,
      item.productName,
      item.remainingStock,
      item.totalStock,
      item.exportedToSpa,
      item.unit,
      item.exportDate,
      item.exporter,
      item.soldProducts,
      item.giftProducts,
      item.spaUsedProducts,
      item.transferredProducts,
      item.transferDate,
      item.transferPerson,
      item.notes,
    ]),
  ];

  // Create workbook and worksheet
  const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Quản lý kho");

  // Set column widths for better readability
  const columnWidths = [
    { wch: 15 }, // Mã xuất
    { wch: 25 }, // Tên SP
    { wch: 12 }, // Còn lại
    { wch: 10 }, // Tồn TH
    { wch: 15 }, // SP xuất về Spa
    { wch: 10 }, // Đơn vị
    { wch: 12 }, // Ngày xuất
    { wch: 15 }, // Người xuất
    { wch: 10 }, // SP bán
    { wch: 10 }, // SP tặng
    { wch: 12 }, // SP dùng Spa
    { wch: 20 }, // SP chuyển cho chi nhánh
    { wch: 12 }, // Ngày chuyển
    { wch: 15 }, // Người chuyển
    { wch: 20 }, // Ghi chú
  ];
  worksheet["!cols"] = columnWidths;

  // Generate Excel file and trigger download
  XLSX.writeFile(workbook, filename);
}

/**
 * Import warehouse data from Excel file
 */
export function importWarehouseFromExcel(
  file: File
): Promise<WarehouseExportData[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: "binary" });

        // Get first worksheet
        const worksheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[worksheetName];

        // Convert to JSON
        const jsonData = XLSX.utils.sheet_to_json(worksheet, {
          header: 1,
        }) as any[][];

        // Skip header row and map to WarehouseExportData
        const warehouseData: WarehouseExportData[] = jsonData
          .slice(1)
          .map((row) => ({
            id: Number(row[0]) || 0,
            exportCode: row[0]?.toString() || "",
            productName: row[1]?.toString() || "",
            remainingStock: Number(row[2]) || 0,
            totalStock: Number(row[3]) || 0,
            exportedToSpa: Number(row[4]) || 0,
            unit: row[5]?.toString() || "",
            exportDate: row[6]?.toString() || "",
            exporter: row[7]?.toString() || "",
            soldProducts: Number(row[8]) || 0,
            giftProducts: Number(row[9]) || 0,
            spaUsedProducts: Number(row[10]) || 0,
            transferredProducts: Number(row[11]) || 0,
            transferDate: row[12]?.toString() || "",
            transferPerson: row[13]?.toString() || "",
            notes: row[14]?.toString() || "",
          }));

        resolve(warehouseData);
      } catch (error) {
        reject(
          new Error("Lỗi khi đọc file Excel. Vui lòng kiểm tra định dạng file.")
        );
      }
    };

    reader.onerror = () => {
      reject(new Error("Lỗi khi đọc file"));
    };

    reader.readAsBinaryString(file);
  });
}

/**
 * Download Excel template for warehouse import
 */
export function downloadWarehouseTemplate() {
  const templateData = [
    [
      "Mã sản phẩm",
      "Tên SP",
      "Còn lại Tồn",
      "Tồn TH",
      "SP xuất về Spa",
      "Đơn vị",
      "Ngày xuất",
      "Người xuất",
      "SP bán",
      "SP tặng",
      "SP dùng Spa",
      "SP chuyển cho chi nhánh",
      "Ngày chuyển",
      "Người chuyển",
      "Ghi chú",
    ],
    [
      "SP001-151025",
      "Purify & Detox mask",
      3,
      10,
      10,
      "Hộp",
      "15/10/2025",
      "Hà Linh",
      1,
      1,
      1,
      2,
      "17/10/2025",
      "Thu Phương",
      "Mẫu dữ liệu",
    ],
  ];

  const worksheet = XLSX.utils.aoa_to_sheet(templateData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Template");

  // Set column widths
  const columnWidths = [
    { wch: 15 },
    { wch: 25 },
    { wch: 12 },
    { wch: 10 },
    { wch: 15 },
    { wch: 10 },
    { wch: 12 },
    { wch: 15 },
    { wch: 10 },
    { wch: 10 },
    { wch: 12 },
    { wch: 20 },
    { wch: 12 },
    { wch: 15 },
    { wch: 20 },
  ];
  worksheet["!cols"] = columnWidths;

  XLSX.writeFile(workbook, "warehouse-template.xlsx");
}
