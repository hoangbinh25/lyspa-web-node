"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Plus, Filter, Edit, Trash2, Building2 } from "lucide-react";
import { CrudModal } from "./crud-modal";
import { ConfirmationDialog } from "./confirmation-dialog";

// Mock data for suppliers
const mockSuppliers = [
  {
    id: 1,
    name: "Công ty TNHH Mỹ phẩm ABC",
    contact: "Nguyễn Văn A",
    phone: "0901234567",
    address: "123 Đường ABC, Quận 1, TP.HCM",
    email: "contact@abc.com",
    taxCode: "0123456789",
    website: "https://abc.com",
    status: "active",
  },
  {
    id: 2,
    name: "Công ty Cổ phần Thiết bị Spa XYZ",
    contact: "Trần Thị B",
    phone: "0901234568",
    address: "456 Đường XYZ, Quận 3, TP.HCM",
    email: "info@xyz.com",
    taxCode: "0987654321",
    website: "https://xyz.com",
    status: "active",
  },
  {
    id: 3,
    name: "Nhà phân phối Mỹ phẩm Hàn Quốc",
    contact: "Lê Văn C",
    phone: "0901234569",
    address: "789 Đường DEF, Quận 7, TP.HCM",
    email: "sales@korea.com",
    taxCode: "0456789123",
    website: "https://korea.com",
    status: "active",
  },
];

const supplierFields = [
  {
    key: "name",
    label: "Tên nhà cung cấp",
    type: "text" as const,
    required: true,
  },
  {
    key: "contact",
    label: "Người liên hệ",
    type: "text" as const,
    required: true,
  },
  {
    key: "phone",
    label: "Số điện thoại",
    type: "text" as const,
    required: true,
  },
  { key: "email", label: "Email", type: "text" as const, required: true },
  {
    key: "address",
    label: "Địa chỉ",
    type: "textarea" as const,
    required: true,
  },
  { key: "taxCode", label: "Mã số thuế", type: "text" as const },
  { key: "website", label: "Website", type: "text" as const },
  {
    key: "status",
    label: "Trạng thái",
    type: "select" as const,
    required: true,
    options: [
      { value: "active", label: "Hoạt động" },
      { value: "inactive", label: "Tạm dừng" },
    ],
  },
];

export function SupplierCategories() {
  const [searchTerm, setSearchTerm] = useState("");
  const [suppliers, setSuppliers] = useState(mockSuppliers);
  const [filteredSuppliers, setFilteredSuppliers] = useState(mockSuppliers);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit" | "view">(
    "create"
  );
  const [selectedSupplier, setSelectedSupplier] = useState<any>(null);
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);
  const [supplierToDelete, setSupplierToDelete] = useState<any>(null);

  const handleSearch = (term: string) => {
    setSearchTerm(term);
    if (term.trim()) {
      const filtered = suppliers.filter(
        (supplier) =>
          supplier.name.toLowerCase().includes(term.toLowerCase()) ||
          supplier.contact.toLowerCase().includes(term.toLowerCase()) ||
          supplier.phone.includes(term) ||
          supplier.email.toLowerCase().includes(term.toLowerCase())
      );
      setFilteredSuppliers(filtered);
    } else {
      setFilteredSuppliers(suppliers);
    }
  };

  const handleCreateSupplier = () => {
    setSelectedSupplier(null);
    setModalMode("create");
    setIsModalOpen(true);
  };

  const handleEditSupplier = (supplier: any) => {
    setSelectedSupplier(supplier);
    setModalMode("edit");
    setIsModalOpen(true);
  };

  const handleViewSupplier = (supplier: any) => {
    setSelectedSupplier(supplier);
    setModalMode("view");
    setIsModalOpen(true);
  };

  const handleDeleteSupplier = (supplier: any) => {
    setSupplierToDelete(supplier);
    setIsConfirmDialogOpen(true);
  };

  const handleSaveSupplier = (data: any) => {
    if (modalMode === "create") {
      const newSupplier = {
        ...data,
        id: Math.max(...suppliers.map((s) => s.id)) + 1,
      };
      setSuppliers([...suppliers, newSupplier]);
      setFilteredSuppliers([...filteredSuppliers, newSupplier]);
    } else if (modalMode === "edit") {
      const updatedSuppliers = suppliers.map((s) =>
        s.id === selectedSupplier.id ? { ...data, id: selectedSupplier.id } : s
      );
      setSuppliers(updatedSuppliers);
      handleSearch(searchTerm);
    }
  };

  const confirmDeleteSupplier = () => {
    if (supplierToDelete) {
      const updatedSuppliers = suppliers.filter(
        (s) => s.id !== supplierToDelete.id
      );
      setSuppliers(updatedSuppliers);
      handleSearch(searchTerm);
      setSupplierToDelete(null);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header Actions */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-white/20 p-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-[#323130]">
            Quản lý nhà cung cấp
          </h2>
          <div className="flex space-x-2">
            <Button
              size="sm"
              variant="outline"
              className="text-[#4a90e2] border-[#4a90e2] bg-transparent"
            >
              <Filter className="w-4 h-4 mr-2" />
              Phiếu nhập
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="text-[#4a90e2] border-[#4a90e2] bg-transparent"
            >
              <Filter className="w-4 h-4 mr-2" />
              Phiếu xuất
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="text-[#4a90e2] border-[#4a90e2] bg-transparent"
            >
              <Filter className="w-4 h-4 mr-2" />
              Phiếu chuyển kho
            </Button>
            <Button
              size="sm"
              className="bg-gradient-to-r from-[#4a90e2] to-[#3f7bc0] text-white"
              onClick={handleCreateSupplier}
            >
              <Plus className="w-4 h-4 mr-2" />
              Thêm nhà cung cấp
            </Button>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Tìm kiếm theo tên, người liên hệ, điện thoại hoặc email"
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
      </div>

      {/* Suppliers Table */}
      <div className="flex-1 overflow-auto p-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-100">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="text-left p-3 text-sm font-medium text-[#323130]">
                    Tên
                  </th>
                  <th className="text-left p-3 text-sm font-medium text-[#323130]">
                    Người liên hệ
                  </th>
                  <th className="text-left p-3 text-sm font-medium text-[#323130]">
                    Điện thoại
                  </th>
                  <th className="text-left p-3 text-sm font-medium text-[#323130]">
                    Địa chỉ
                  </th>
                  <th className="text-left p-3 text-sm font-medium text-[#323130]">
                    Email
                  </th>
                  <th className="text-left p-3 text-sm font-medium text-[#323130]">
                    Trạng thái
                  </th>
                  <th className="text-left p-3 text-sm font-medium text-[#323130]">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredSuppliers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-8 text-gray-500">
                      Không tìm thấy kết quả nào
                    </td>
                  </tr>
                ) : (
                  filteredSuppliers.map((supplier) => (
                    <tr
                      key={supplier.id}
                      className="border-b border-gray-50 hover:bg-gray-50/50"
                    >
                      <td className="p-3">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-[#4a90e2] rounded-full flex items-center justify-center">
                            <Building2 className="w-4 h-4 text-white" />
                          </div>
                          <span
                            className="font-medium text-[#4a90e2] text-sm cursor-pointer"
                            onClick={() => handleViewSupplier(supplier)}
                          >
                            {supplier.name}
                          </span>
                        </div>
                      </td>
                      <td className="p-3 text-sm text-[#323130]">
                        {supplier.contact}
                      </td>
                      <td className="p-3 text-sm text-[#323130]">
                        {supplier.phone}
                      </td>
                      <td className="p-3 text-sm text-[#323130]">
                        {supplier.address}
                      </td>
                      <td className="p-3 text-sm text-[#4a90e2]">
                        {supplier.email}
                      </td>
                      <td className="p-3">
                        <span
                          className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            supplier.status === "active"
                              ? "bg-green-100 text-green-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {supplier.status === "active"
                            ? "Hoạt động"
                            : "Tạm dừng"}
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center space-x-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 p-0"
                            onClick={() => handleEditSupplier(supplier)}
                          >
                            <Edit className="w-4 h-4 text-[#4a90e2]" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 p-0"
                            onClick={() => handleDeleteSupplier(supplier)}
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {filteredSuppliers.length > 0 && (
            <div className="p-4 text-center text-gray-500">
              <span className="text-sm">
                Hiện 1 đến {filteredSuppliers.length} của {suppliers.length} nhà
                cung cấp
              </span>
            </div>
          )}
        </div>
      </div>

      <CrudModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveSupplier}
        onDelete={
          modalMode === "edit"
            ? () => handleDeleteSupplier(selectedSupplier)
            : undefined
        }
        title={
          modalMode === "create"
            ? "Thêm nhà cung cấp mới"
            : modalMode === "edit"
            ? "Chỉnh sửa nhà cung cấp"
            : "Chi tiết nhà cung cấp"
        }
        data={selectedSupplier}
        fields={supplierFields}
        mode={modalMode}
      />

      <ConfirmationDialog
        isOpen={isConfirmDialogOpen}
        onClose={() => setIsConfirmDialogOpen(false)}
        onConfirm={confirmDeleteSupplier}
        title="Xác nhận xóa"
        message={`Bạn có chắc chắn muốn xóa nhà cung cấp "${supplierToDelete?.name}"? Hành động này không thể hoàn tác.`}
        confirmText="Xóa"
        cancelText="Hủy"
        type="danger"
      />
    </div>
  );
}
