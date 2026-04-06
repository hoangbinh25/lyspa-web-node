"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Search,
  Plus,
  Check,
  Download,
  Upload,
  Filter,
  ChevronDown,
  Edit,
  Trash2,
  Eye,
  Star,
  X,
  MoreHorizontal,
} from "lucide-react";
import { ServiceModal } from "./service-modal";
import { ConfirmationDialog } from "./confirmation-dialog";
import {
  useCreateService,
  useDeleteService,
  useGetServiceList,
  useUpdateService,
  useUploadServiceImage,
} from "@/queries/service";
import {
  ICreateServiceBody,
  IServiceListQuery,
  IUpdateServiceBody,
} from "@/lib/api/service";
import { IServiceTypeListItem } from "@/lib/api/service-type";
import {
  useCreateServiceType,
  useDeleteServiceType,
  useGetServiceTypeList,
  useUpdateServiceType,
} from "@/queries/service-type";
import { toast } from "sonner";
import { queryClient } from "@/queries";
import { fromMinutes } from "@/lib/utils/time";
import { formatCurrencyVND } from "@/lib/utils/currency";
import Image from "next/image";
import { PhotoView } from "react-photo-view";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function ServiceCategories() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit" | "view">(
    "create"
  );
  const [selectedService, setSelectedService] = useState<any>(null);
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);
  const [serviceToDelete, setServiceToDelete] = useState<any>(null);
  const router = useRouter();
  const [newCategoryName, setNewCategoryName] = useState("");
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(
    null,
  );
  const [editingCategoryName, setEditingCategoryName] = useState("");
  const [categoryToDelete, setCategoryToDelete] =
    useState<IServiceTypeListItem | null>(null);
  const [isCategoryConfirmDialogOpen, setIsCategoryConfirmDialogOpen] =
    useState(false);

  const [searchParams, setSearchParams] = useState<Partial<IServiceListQuery>>(
    {}
  );

  const { data: services } = useGetServiceList(searchParams);
  const servicesData = services?.pages?.flatMap((page) => page.items) || [];
  const { data: serviceTypes } = useGetServiceTypeList();

  const { mutate: createServiceType } = useCreateServiceType();
  const { mutate: updateServiceType } = useUpdateServiceType();
  const { mutate: deleteServiceType } = useDeleteServiceType();

  const { mutate: createService } = useCreateService();
  const { mutate: updateService } = useUpdateService();
  const { mutate: deleteService } = useDeleteService();
  const { mutate: uploadServiceImage, isPending: isUploadingServiceImage } =
    useUploadServiceImage();

  const serviceTypeItems = serviceTypes?.items || [];

  const handleCategorySelect = (categoryId: number | null) => {
    if (categoryId === null) {
      setSearchParams((prev) => {
        const newParams = { ...prev };
        delete newParams.service_type_id;
        return newParams;
      });
    } else {
      setSearchParams((prev) => ({
        ...prev,
        service_type_id: categoryId,
      }));
    }
  };

  const handleCreateService = () => {
    setSelectedService(null);
    setModalMode("create");
    setIsModalOpen(true);
  };

  const handleEditService = (service: any) => {
    setSelectedService(service);
    setModalMode("edit");
    setIsModalOpen(true);
  };

  const handleViewService = (service: any) => {
    router.push(`/services/${service.id}`);
  };

  const handleDeleteService = (service: any) => {
    setServiceToDelete(service);
    setIsConfirmDialogOpen(true);
  };

  const handleSaveService = (data: ICreateServiceBody | IUpdateServiceBody) => {
    const body = {
      ...data,
      service_type_id: Number(data.service_type_id ?? 0),
      cost_price: String(data.cost_price ?? 0),
      sell_price: String(data.sell_price ?? 0),
      unit_of_measure: Number(data.unit_of_measure ?? 0),
      process_time: String(data.process_time ?? ""),
      is_active: Boolean(data.is_active),
    };
    if (modalMode === "create") {
      createService(body, {
        onSuccess: () => {
          toast("Thêm dịch vụ thành công");
          setIsModalOpen(false);
        },
        onError: () => {
          toast("Thêm dịch vụ thất bại");
        },
      });
    } else if (modalMode === "edit") {
      updateService(
        { ...body, id: selectedService.id },
        {
          onSuccess: () => {
            toast("Chỉnh sửa dịch vụ thành công");
            setIsModalOpen(false);
          },
          onError: () => {
            toast("Chỉnh sửa dịch vụ thất bại");
          },
        }
      );
    }
  };

  const confirmDeleteService = () => {
    if (serviceToDelete) {
      deleteService(serviceToDelete.id, {
        onSuccess: () => {
          toast("Xóa dịch vụ thành công");
          setIsConfirmDialogOpen(false);
          setServiceToDelete(null);
        },
        onError: () => {
          toast("Xóa dịch vụ thất bại");
        },
      });
    }
  };

  const handleCreateCategory = () => {
    if (newCategoryName.trim()) {
      createServiceType(
        { name: newCategoryName.trim() },
        {
          onSuccess: () => {
            setNewCategoryName("");
            toast("Tạo nhóm dịch vụ thành công");
            queryClient.invalidateQueries({
              queryKey: ["service-type-list"],
            });
          },
          onError: () => {
            toast("Lỗi khi tạo nhóm dịch vụ");
          },
        }
      );
    }
  };

  const handleStartEditCategory = (category: IServiceTypeListItem) => {
    setEditingCategoryId(category.id);
    setEditingCategoryName(category.name);
  };

  const handleCancelEditCategory = () => {
    setEditingCategoryId(null);
    setEditingCategoryName("");
  };

  const handleSaveCategory = () => {
    if (!editingCategoryId || !editingCategoryName.trim()) return;

    updateServiceType(
      {
        id: editingCategoryId,
        name: editingCategoryName.trim(),
      },
      {
        onSuccess: () => {
          toast.success("Chỉnh sửa nhóm dịch vụ thành công");
          handleCancelEditCategory();
        },
        onError: () => {
          toast.error("Chỉnh sửa nhóm dịch vụ thất bại");
        },
      },
    );
  };

  const handleDeleteCategory = (category: IServiceTypeListItem) => {
    setCategoryToDelete(category);
    setIsCategoryConfirmDialogOpen(true);
  };

  const confirmDeleteCategory = () => {
    if (!categoryToDelete) return;

    deleteServiceType(categoryToDelete.id, {
      onSuccess: (response) => {
        const isSuccess = response?.isSuccess ?? response?.IsSuccess ?? true;
        const errorMessage =
          response?.errorMessage ??
          response?.ErrorMessage ??
          "Xóa nhóm dịch vụ thất bại";

        if (!isSuccess) {
          toast.error(errorMessage);
          return;
        }

        if (searchParams.service_type_id === categoryToDelete.id) {
          handleCategorySelect(null);
        }
        toast.success("Xóa nhóm dịch vụ thành công");
        setCategoryToDelete(null);
      },
      onError: () => {
        toast.error("Xóa nhóm dịch vụ thất bại");
      },
    });
  };

  const handleSearch = (term: string) => {
    setSearchTerm(term);
    setSearchParams({
      text_search: term,
    });
  };

  return (
    <div className="flex h-full">
      {/* Left Sidebar - Categories */}
      <div className="w-64 bg-white/80 backdrop-blur-sm border-r border-white/20 flex flex-col overflow-y-auto ">
        <div className="p-4 border-b border-gray-100">
          <h3 className="font-semibold text-[#323130] mb-3">
            Phân nhóm dịch vụ
          </h3>
          <div className="space-y-2">
            <button
              onClick={() => handleCategorySelect(null)}
              className={`flex min-h-10 w-full items-center rounded-lg px-3 py-2 text-left text-sm leading-snug whitespace-normal break-words transition-colors ${!searchParams.service_type_id
                ? "bg-gradient-to-r from-[#4a90e2] to-[#3f7bc0] text-white"
                : "text-[#323130] hover:bg-gray-50"
                }`}
            >
              Tất cả
            </button>
            {serviceTypes?.items?.map((category: IServiceTypeListItem) => (
              <div
                key={category.id}
                className={`group w-full rounded-lg text-sm transition-colors ${searchParams.service_type_id === category.id
                  ? "bg-gradient-to-r from-[#4a90e2] to-[#3f7bc0] text-white"
                  : "text-[#323130] hover:bg-gray-50"
                  }`}
              >
                {editingCategoryId === category.id ? (
                  <div className="flex items-center gap-2 p-2">
                    <Input
                      value={editingCategoryName}
                      onChange={(event) =>
                        setEditingCategoryName(event.target.value)
                      }
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          handleSaveCategory();
                        }
                        if (event.key === "Escape") {
                          handleCancelEditCategory();
                        }
                      }}
                      className="h-8 bg-white text-[#323130]"
                      autoFocus
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-8 w-8 p-0 hover:bg-emerald-100"
                      onClick={handleSaveCategory}
                    >
                      <Check className="w-4 h-4 text-emerald-600" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-8 w-8 p-0 hover:bg-gray-200"
                      onClick={handleCancelEditCategory}
                    >
                      <X className="w-4 h-4 text-gray-500" />
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 p-1">
                    <button
                      type="button"
                      onClick={() => handleCategorySelect(category.id)}
                      className="flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 px-2 py-2 text-left"
                    >
                      <span className="min-w-0 flex-1 self-center whitespace-normal break-words leading-snug">
                        {category.name}
                      </span>
                      <span className="shrink-0 self-center text-xs opacity-70">
                        ({category.services?.length})
                      </span>
                    </button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className={`h-8 w-8 shrink-0 p-0 transition-opacity ${searchParams.service_type_id === category.id
                            ? "opacity-100 hover:bg-white/20"
                            : "opacity-100 text-slate-500"
                            }`}
                          aria-label={`Tùy chọn cho nhóm ${category.name}`}
                        >
                          <MoreHorizontal className="w-4 h-4 text-slate-500" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="end"
                        className="w-36 rounded-md border border-gray-200 shadow-lg"
                      >
                        <DropdownMenuItem
                          onClick={() => handleStartEditCategory(category)}
                          className="cursor-pointer"
                        >
                          <Edit className="w-4 h-4" />
                          <span>Sửa nhóm</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleDeleteCategory(category)}
                          className="cursor-pointer text-red-600 focus:text-red-600"
                          variant="destructive"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Xóa nhóm</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="p-4">
          <Input
            placeholder="nhập tên nhóm..."
            className="mb-2 text-sm"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
          />
          <Button
            size="sm"
            disabled={!newCategoryName}
            onClick={handleCreateCategory}
            className="w-full bg-gradient-to-r from-[#4a90e2] hover:from-[#3f7bc0] to-[#2563eb] text-white disabled:opacity-50"
          >
            <Plus className="w-4 h-4 mr-2" />
            Tạo nhóm
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header Actions */}
        <div className="bg-white/80 backdrop-blur-sm border-b border-white/20 p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-[#323130]">
              Quản lý dịch vụ
            </h2>
            <div className="flex space-x-2">
              <Button
                size="sm"
                variant="outline"
                className="text-[#4a90e2] border-[#4a90e2] bg-transparent"
              >
                <Eye className="w-4 h-4 mr-2" />
                Chép từ chi nhánh
              </Button>
              <Button
                size="sm"
                className="bg-gradient-to-r from-[#06b6d4] to-[#0891b2] text-white"
              >
                <Upload className="w-4 h-4 mr-2" />
                Nhập từ Excel
              </Button>
              <Button
                size="sm"
                className="bg-gradient-to-r from-[#f59e0b] to-[#d97706] text-white"
              >
                <Download className="w-4 h-4 mr-2" />
                Xuất ra Excel
              </Button>
              <Button
                size="sm"
                onClick={handleCreateService}
                className="bg-gradient-to-r from-[#10b981] to-[#059669] cursor-pointer text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Tạo dịch vụ mới
              </Button>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Tìm kiếm theo tên hoặc mã dịch vụ"
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button variant="outline" size="sm">
              <Filter className="w-4 h-4 mr-2" />
              Tất cả các chi nhánh
              <ChevronDown className="w-4 h-4 ml-2" />
            </Button>
            <Button variant="outline" size="sm">
              Tùy chọn nội dung hiển thị
              <ChevronDown className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>

        {/* Services Table */}
        <div className="flex-1 overflow-auto p-4">
          <div className="bg-white rounded-lg shadow-sm border border-gray-100">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    <th className="text-left p-3 text-sm font-medium text-[#323130]">
                      Ảnh
                    </th>
                    <th className="text-left p-3 text-sm font-medium text-[#323130]">
                      Tên dịch vụ
                    </th>
                    <th className="text-left p-3 text-sm font-medium text-[#323130]">
                      Thời gian phục vụ
                    </th>
                    <th className="text-left p-3 text-sm font-medium text-[#323130]">
                      Giá vốn
                    </th>
                    <th className="text-left p-3 text-sm font-medium text-[#323130]">
                      Giá bán
                    </th>
                    <th className="text-left p-3 text-sm font-medium text-[#323130]">
                      Đánh giá
                    </th>
                    <th className="text-left p-3 text-sm font-medium text-[#323130]">
                      Tình trạng
                    </th>
                    <th className="text-left p-3 text-sm font-medium text-[#323130]">
                      Thao tác
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {servicesData?.length === 0 ? (
                    <tr key="no-result">
                      <td
                        colSpan={6}
                        className="text-center py-8 text-gray-500"
                      >
                        Không tìm thấy kết quả nào
                      </td>
                    </tr>
                  ) : (
                    servicesData?.map((service) => (
                      <tr
                        key={service.id}
                        className="border-b border-gray-50 hover:bg-gray-50/50"
                      >
                        <td className="p-3">
                          <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                            {service?.image ? (
                              <PhotoView src={service?.image}>
                                <Image
                                  className="w-full h-full object-contain"
                                  src={service?.image}
                                  width={50}
                                  height={50}
                                  alt={service.name}
                                />
                              </PhotoView>
                            ) : (
                              <span className="text-xs text-gray-500">IMG</span>
                            )}
                          </div>
                        </td>
                        <td className="p-3">
                          <div>
                            <div
                              className="font-medium text-[#4a90e2] text-sm cursor-pointer"
                              onClick={() => handleViewService(service)}
                            >
                              {service.name}
                            </div>
                            <div className="text-xs text-gray-500">
                              Mã: {service.code}
                            </div>
                          </div>
                        </td>
                        <td className="p-3 text-sm text-[#323130]">
                          {fromMinutes(Number(service.process_time) || 0, "vi")}
                        </td>
                        <td className="p-3">
                          <span className="font-medium text-[#10b981] text-sm">
                            {formatCurrencyVND(Number(service.cost_price))}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className="font-medium text-[#10b981] text-sm">
                            {formatCurrencyVND(Number(service.sell_price))}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className="font-medium fill-yellow-500 text-yellow-500 text-sm flex">
                            {Array.from({ length: service.rating || 5 }).map(
                              (_, index) => (
                                <Star key={index} className="w-4 h-4" />
                              )
                            )}
                          </span>
                        </td>
                        <td className="p-3">
                          <span
                            className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${service.is_active === true
                              ? "bg-green-100 text-green-800"
                              : "bg-red-100 text-red-800"
                              }`}
                          >
                            {service.is_active === true
                              ? "Hoạt động"
                              : "Tạm dừng"}
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="flex items-center space-x-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0 hover:bg-blue-200 hover:text-[#FFF] cursor-pointer"
                              onClick={() => handleEditService(service)}
                            >
                              <Edit className="w-4 h-4 text-[#4a90e2]" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0 hover:bg-red-200 hover:text-[#FFF] cursor-pointer"
                              onClick={() => handleDeleteService(service)}
                            >
                              <Trash2 className="w-4 h-4 text-red-500 hover:text-[#FFF]" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <ServiceModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        onSave={handleSaveService}
        onDelete={modalMode === "edit" ? () => handleDeleteService(selectedService) : undefined}
        title={
          modalMode === "create"
            ? "Tạo dịch vụ mới"
            : modalMode === "edit"
              ? "Chỉnh sửa dịch vụ"
              : "Chi tiết dịch vụ"
        }
        data={selectedService}
        mode={modalMode}
        serviceTypes={serviceTypeItems}
        onFileUpload={uploadServiceImage}
        isUploading={isUploadingServiceImage}
      />

      <ConfirmationDialog
        isOpen={isConfirmDialogOpen}
        onClose={() => setIsConfirmDialogOpen(false)}
        onConfirm={confirmDeleteService}
        title="Xác nhận xóa"
        message={`Bạn có chắc chắn muốn xóa dịch vụ "${serviceToDelete?.name}"? Hành động này không thể hoàn tác.`}
        confirmText="Xóa"
        cancelText="Hủy"
        type="danger"
      />

      <ConfirmationDialog
        isOpen={isCategoryConfirmDialogOpen}
        onClose={() => {
          setIsCategoryConfirmDialogOpen(false);
          setCategoryToDelete(null);
        }}
        onConfirm={confirmDeleteCategory}
        title="Xác nhận xóa nhóm"
        message={`Bạn có chắc chắn muốn xóa nhóm dịch vụ "${categoryToDelete?.name}"?`}
        confirmText="Xóa"
        cancelText="Hủy"
        type="danger"
      />
    </div>
  );
}
