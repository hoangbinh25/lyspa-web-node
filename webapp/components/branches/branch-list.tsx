"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Filter,
  Plus,
  ChevronDown,
  ChevronUp,
  Edit,
  Trash2,
  Lock,
  MapPin,
  Users,
  Phone,
  Mail,
  Building2,
  CheckCircle2,
  XCircle,
  Search,
  UserPlus,
  Shield,
  MoreVertical,
  Star,
  Landmark,
} from "lucide-react";
import {
  useGetBranchList,
  useDeleteBranch,
  useToggleBranchStatus,
  useGetBranchDetail,
  useCreateBranchBankAccount,
  useUpdateBranchBankAccount,
  useDeleteBranchBankAccount,
} from "@/queries/branches";
import type {
  IBranchBankAccountPayload,
  IBranchDetailDto,
  IBranchListItem,
  IBranchListParams,
} from "@/lib/api/branch";
import { BranchModal } from "./branch-modal";
import { toast } from "sonner";
import { queryClient } from "@/queries";
import { EmployeeStatus, EmployeeStatusLabel } from "@/lib/types/enum";

export function BranchList() {
  const [expandedRow, setExpandedRow] = useState<number | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState<IBranchListItem | null>(
    null
  );

  const [searchParams, setSearchParams] = useState<Partial<IBranchListParams>>(
    {}
  );

  const { data: branchesData, isLoading } = useGetBranchList(searchParams);
  const { mutate: deleteBranch } = useDeleteBranch();

  const branches = branchesData?.pages.flatMap((page) => page.items) || [];

  const handleCreateBranch = () => {
    setSelectedBranch(null);
    setIsModalOpen(true);
  };

  const handleEditBranch = (branch: IBranchListItem) => {
    setSelectedBranch(branch);
    setIsModalOpen(true);
  };

  const handleDeleteBranch = (id: number, name: string) => {
    if (window.confirm(`Bạn có chắc chắn muốn xóa chi nhánh "${name}"?`)) {
      deleteBranch(id, {
        onSuccess: () => {
          toast.success("Xóa chi nhánh thành công");
          queryClient.invalidateQueries({ queryKey: ["branch-list"] });
        },
        onError: () => {
          toast.error("Lỗi khi xóa chi nhánh");
        },
      });
    }
  };

  const toggleRow = (id: number) => {
    setExpandedRow(expandedRow === id ? null : id);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-gradient-to-br from-slate-50 via-blue-50/30 to-white">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200 px-6 py-4 flex-shrink-0">
        <div className="mb-3">
          <h1 className="text-xl font-semibold text-gray-900">
            Quản lý chi nhánh
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Quản lý thông tin, người dùng và địa chỉ lấy hàng của các chi nhánh.
          </p>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Button
              variant="outline"
              className="h-10 px-4 border-gray-300 hover:bg-gray-50 rounded-xl bg-transparent"
            >
              <Filter className="w-4 h-4 mr-2" />
              Lọc
            </Button>
          </div>

          <Button
            onClick={handleCreateBranch}
            className="h-10 px-4 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-xl shadow-md transition-all duration-200 hover:shadow-lg"
          >
            <Plus className="w-4 h-4 mr-2" />
            Tạo chi nhánh
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto p-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">
                  Tên chi nhánh
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">
                  Địa chỉ
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">
                  Điện thoại
                </th>
                <th className="px-4 py-3 text-center text-sm font-medium text-gray-700">
                  SL người dùng
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">
                  Khu vực
                </th>
                <th className="px-4 py-3 text-center text-sm font-medium text-gray-700">
                  Trạng thái
                </th>
                <th className="px-4 py-3 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr key="loading">
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-gray-500"
                  >
                    Đang tải dữ liệu...
                  </td>
                </tr>
              ) : branches.length === 0 ? (
                <tr key="no-data">
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-gray-500"
                  >
                    Không tìm thấy chi nhánh
                  </td>
                </tr>
              ) : (
                branches.map((branch: IBranchDetailDto, index: number) => (
                  <React.Fragment key={"branch_" + branch.id + "_row" + index}>
                    <tr
                      className={`hover:bg-blue-50/50 transition-colors cursor-pointer ${
                        expandedRow === branch.id
                          ? "bg-blue-50/30 border-l-4 border-blue-500"
                          : ""
                      }`}
                      onClick={() => toggleRow(branch.id)}
                    >
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">
                        {branch.branch_name}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {branch.address || branch.city}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {branch.phone_number || "Chưa có"}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="inline-flex items-center justify-center w-8 h-8 bg-blue-100 text-blue-800 text-sm font-medium rounded-full">
                          {branch.employees?.length || 2}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {branch.city || "Chưa cập nhật"}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Badge
                          variant={branch.is_active ? "default" : "secondary"}
                          className={
                            branch.is_active
                              ? "bg-blue-100 text-blue-700 hover:bg-blue-100"
                              : "bg-gray-100 text-gray-700 hover:bg-gray-100"
                          }
                        >
                          {branch.is_active
                            ? "Đang hoạt động"
                            : "Ngừng hoạt động"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {expandedRow === branch.id ? (
                          <ChevronUp className="w-4 h-4 text-gray-400" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-gray-400" />
                        )}
                      </td>
                    </tr>

                    {expandedRow === branch.id && (
                      <ExpandedRow
                        branch={branch}
                        onEditBranch={handleEditBranch}
                        onDeleteBranch={handleDeleteBranch}
                      />
                    )}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <BranchModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedBranch(null);
          }}
          branch={selectedBranch}
        />
      )}
    </div>
  );
}

const ExpandedRow = ({
  branch,
  onEditBranch,
  onDeleteBranch,
}: {
  branch: IBranchDetailDto;
  onEditBranch: (branch: IBranchDetailDto) => void;
  onDeleteBranch: (branchId: number, branchName: string) => void;
}) => {
  const { mutate: toggleStatus } = useToggleBranchStatus();
  const { mutate: createBankAccount, isPending: isCreatingBankAccount } =
    useCreateBranchBankAccount();
  const { mutate: updateBankAccount, isPending: isUpdatingBankAccount } =
    useUpdateBranchBankAccount();
  const { mutate: deleteBankAccount, isPending: isDeletingBankAccount } =
    useDeleteBranchBankAccount();
  const { data: branchDetail, isLoading: isDetailLoading } = useGetBranchDetail(
    branch.id
  );
  const [activeTab, setActiveTab] = useState("info");
  const [bankForm, setBankForm] = useState<IBranchBankAccountPayload>({
    bank_name: "",
    account_number: "",
    account_name: "",
    bank_branch: "",
    is_default: false,
    note: "",
  });
  const [editingBankAccountId, setEditingBankAccountId] = useState<
    number | null
  >(null);
  const [isBankFormOpen, setIsBankFormOpen] = useState(false);
  const detailBankAccounts = branchDetail?.bank_accounts ?? [];
  const fallbackBankAccounts = branch.bank_accounts ?? [];
  const displayBankAccounts =
    detailBankAccounts.length > 0
      ? detailBankAccounts.map((account) => ({
          id: account.id,
          bankName: account.bank_name,
          accountNumber: account.account_number,
          accountName: account.account_name,
          bankBranch: account.bank_branch,
          isDefault: account.is_default,
          note: account.note,
          isActive: undefined,
        }))
      : fallbackBankAccounts.map((account) => ({
          id: account.id,
          bankName: account.bank_name,
          accountNumber: account.account_number,
          accountName: account.account_name,
          bankBranch: account.bank_branch,
          isDefault: account.is_default,
          note: account.note,
          isActive: undefined,
        }));
  const isSubmittingBankAccount =
    isCreatingBankAccount || isUpdatingBankAccount || isDeletingBankAccount;

  const resetBankForm = () => {
    setBankForm({
      bank_name: "",
      account_number: "",
      account_name: "",
      bank_branch: "",
      is_default: false,
      note: "",
    });
    setEditingBankAccountId(null);
    setIsBankFormOpen(false);
  };

  const openCreateBankForm = () => {
    setBankForm({
      bank_name: "",
      account_number: "",
      account_name: "",
      bank_branch: "",
      is_default: false,
      note: "",
    });
    setEditingBankAccountId(null);
    setIsBankFormOpen(true);
  };

  const openEditBankForm = (account: (typeof displayBankAccounts)[number]) => {
    setBankForm({
      bank_name: account.bankName || "",
      account_number: account.accountNumber || "",
      account_name: account.accountName || "",
      bank_branch: account.bankBranch || "",
      is_default: !!account.isDefault,
      note: account.note || "",
    });
    setEditingBankAccountId(account.id ?? null);
    setIsBankFormOpen(true);
  };

  const invalidateBranchQueries = () => {
    queryClient.invalidateQueries({ queryKey: ["branch-detail", branch.id] });
    queryClient.invalidateQueries({ queryKey: ["branch-list"] });
  };

  const handleSaveBankAccount = () => {
    const payload: IBranchBankAccountPayload = {
      bank_name: bankForm.bank_name?.trim() || "",
      account_number: bankForm.account_number?.trim() || "",
      account_name: bankForm.account_name?.trim() || "",
      bank_branch: bankForm.bank_branch?.trim() || undefined,
      is_default: !!bankForm.is_default,
      note: bankForm.note?.trim() || undefined,
    };
    if (!payload.bank_name || !payload.account_number || !payload.account_name) {
      toast.error("Vui lòng nhập đủ tên ngân hàng, số tài khoản và tên tài khoản");
      return;
    }

    if (editingBankAccountId) {
      updateBankAccount(
        {
          branchId: branch.id,
          bankAccountId: editingBankAccountId,
          data: payload,
        },
        {
          onSuccess: () => {
            toast.success("Cập nhật tài khoản ngân hàng thành công");
            invalidateBranchQueries();
            resetBankForm();
          },
          onError: (error: any) => {
            toast.error(
              error?.response?.data?.error_message ||
                "Không thể cập nhật tài khoản ngân hàng"
            );
          },
        }
      );
      return;
    }

    createBankAccount(
      {
        branchId: branch.id,
        data: payload,
      },
      {
        onSuccess: () => {
          toast.success("Tạo tài khoản ngân hàng thành công");
          invalidateBranchQueries();
          resetBankForm();
        },
        onError: (error: any) => {
          toast.error(
            error?.response?.data?.error_message ||
              "Không thể tạo tài khoản ngân hàng"
          );
        },
      }
    );
  };

  const handleDeleteBankAccount = (bankAccountId?: number) => {
    if (!bankAccountId) return;
    if (!window.confirm("Bạn có chắc chắn muốn xóa tài khoản ngân hàng này?")) {
      return;
    }
    deleteBankAccount(
      {
        branchId: branch.id,
        bankAccountId,
      },
      {
        onSuccess: () => {
          toast.success("Xóa tài khoản ngân hàng thành công");
          invalidateBranchQueries();
          if (editingBankAccountId === bankAccountId) {
            resetBankForm();
          }
        },
        onError: (error: any) => {
          toast.error(
            error?.response?.data?.error_message ||
              "Không thể xóa tài khoản ngân hàng"
          );
        },
      }
    );
  };

  const handleToggleStatus = (
    id: number,
    currentStatus: boolean,
    name: string
  ) => {
    const action = currentStatus ? "ngừng hoạt động" : "kích hoạt";
    if (
      window.confirm(`Bạn có chắc chắn muốn ${action} chi nhánh "${name}"?`)
    ) {
      toggleStatus(
        { id, is_active: !currentStatus },
        {
          onSuccess: () => {
            toast.success(
              `${
                currentStatus ? "Ngừng hoạt động" : "Kích hoạt"
              } chi nhánh thành công`
            );
            queryClient.invalidateQueries({ queryKey: ["branch-list"] });
          },
          onError: () => {
            toast.error(`Lỗi khi ${action} chi nhánh`);
          },
        }
      );
    }
  };

  const filteredUsers = branchDetail?.employees ?? [];
  const filteredAddresses = branchDetail?.pickup_addresses ?? [];
  const getEmployeeStatusLabel = (status: number) =>
    EmployeeStatusLabel[status as EmployeeStatus] || "Không rõ";
  const currentStatus =
    branchDetail?.is_active ?? branch.is_active ?? branch.isActive ?? false;
  const getInitials = (name?: string) => {
    if (!name?.trim()) return "NV";
    return name
      .trim()
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <tr>
      <td
        colSpan={7}
        className="bg-gradient-to-br from-blue-50/50 to-white border-l-4 border-blue-500"
      >
        <div className="p-6">
          {/* Tabs */}
          <div className="flex space-x-1 border-b border-gray-200 mb-6">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setActiveTab("info");
              }}
              className={`px-5 py-3 text-sm font-medium transition-all duration-200 relative ${
                activeTab === "info"
                  ? "text-blue-600"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <span className="flex items-center space-x-2">
                <Building2 className="w-4 h-4" />
                <span>Thông tin</span>
              </span>
              {activeTab === "info" && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-blue-500 to-blue-600" />
              )}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setActiveTab("bank");
              }}
              className={`px-5 py-3 text-sm font-medium transition-all duration-200 relative ${
                activeTab === "bank"
                  ? "text-blue-600"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <span className="flex items-center space-x-2">
                <Landmark className="w-4 h-4" />
                <span>Tài khoản ngân hàng</span>
              </span>
              {activeTab === "bank" && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-blue-500 to-blue-600" />
              )}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setActiveTab("users");
              }}
              className={`px-5 py-3 text-sm font-medium transition-all duration-200 relative ${
                activeTab === "users"
                  ? "text-blue-600"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <span className="flex items-center space-x-2">
                <Users className="w-4 h-4" />
                <span>Người dùng</span>
              </span>
              {activeTab === "users" && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-blue-500 to-blue-600" />
              )}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setActiveTab("addresses");
              }}
              className={`px-5 py-3 text-sm font-medium transition-all duration-200 relative ${
                activeTab === "addresses"
                  ? "text-blue-600"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <span className="flex items-center space-x-2">
                <MapPin className="w-4 h-4" />
                <span>Địa chỉ lấy hàng</span>
              </span>
              {activeTab === "addresses" && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-blue-500 to-blue-600" />
              )}
            </button>
          </div>

          {/* Tab Content */}
          {activeTab === "info" && (
            <div className="space-y-6">
              {/* Info Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Branch Name Card */}
                <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start space-x-3">
                    <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                      <Building2 className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <label className="text-[10px] font-medium text-gray-500 uppercase tracking-wide block mb-1">
                        Tên chi nhánh
                      </label>
                      <p className="text-sm font-semibold text-gray-900 truncate">
                        {branchDetail?.branch_name || branch.branch_name}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Address Card */}
                <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start space-x-3">
                    <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center flex-shrink-0">
                      <MapPin className="w-5 h-5 text-purple-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <label className="text-[10px] font-medium text-gray-500 uppercase tracking-wide block mb-1">
                        Địa chỉ
                      </label>
                      <p className="text-sm text-gray-600">
                        {branchDetail?.address || branch.address || "Chưa cập nhật"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Phone Card */}
                <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start space-x-3">
                    <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center flex-shrink-0">
                      <Phone className="w-5 h-5 text-green-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <label className="text-[10px] font-medium text-gray-500 uppercase tracking-wide block mb-1">
                        Điện thoại
                      </label>
                      <p className="text-sm font-medium text-blue-600">
                        {branchDetail?.phone_number ||
                          branch.phone ||
                          "Chưa có"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* City Card */}
                <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start space-x-3">
                    <div className="w-10 h-10 rounded-lg bg-orange-100 flex items-center justify-center flex-shrink-0">
                      <MapPin className="w-5 h-5 text-orange-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <label className="text-[10px] font-medium text-gray-500 uppercase tracking-wide block mb-1">
                        Khu vực
                      </label>
                      <p className="text-sm text-gray-900 truncate">
                        {branchDetail?.city || branch.city || "Chưa cập nhật"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Status Card */}
                <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start space-x-3">
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        currentStatus ? "bg-green-100" : "bg-gray-100"
                      }`}
                    >
                      {currentStatus ? (
                        <CheckCircle2 className="w-5 h-5 text-green-600" />
                      ) : (
                        <XCircle className="w-5 h-5 text-gray-600" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <label className="text-xs font-medium text-gray-500 uppercase tracking-wide block mb-1">
                        Trạng thái
                      </label>
                      <Badge
                        variant={currentStatus ? "default" : "secondary"}
                        className={
                          currentStatus
                            ? "bg-green-100 text-green-700 hover:bg-green-100"
                            : "bg-gray-100 text-gray-700 hover:bg-gray-100"
                        }
                      >
                        {currentStatus ? "Đang hoạt động" : "Ngừng hoạt động"}
                      </Badge>
                    </div>
                  </div>
                </div>

                {/* Address Card - Full Width */}
                <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow md:col-span-2">
                  <div className="flex items-start space-x-3">
                    <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center flex-shrink-0">
                      <MapPin className="w-5 h-5 text-red-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <label className="text-xs font-medium text-gray-500 uppercase tracking-wide block mb-1">
                        Địa chỉ
                      </label>
                      <p className="text-sm text-gray-900">
                        {branchDetail?.address || branch.address || branch.city}
                        {branchDetail?.city && !branchDetail?.address
                          ? `, ${branchDetail.city}`
                          : ""}
                        {branch.district && `, ${branch.district}`}
                        {branch.ward && `, ${branch.ward}`}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteBranch(branch.id, branch.branch_name);
                  }}
                  className="text-red-600 border-red-300 hover:bg-red-50 h-10 px-4"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Xóa
                </Button>

                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditBranch(branch);
                    }}
                    className="border-blue-300 text-blue-600 hover:bg-blue-50 h-10 px-4"
                  >
                    <Edit className="w-4 h-4 mr-2" />
                    Chỉnh sửa
                  </Button>
                  <Button
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleStatus(
                        branch.id,
                        currentStatus,
                        branch.branch_name
                      );
                    }}
                    className={`h-10 px-4 ${
                      currentStatus
                        ? "bg-gray-600 hover:bg-gray-700 text-white"
                        : "bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white"
                    }`}
                  >
                    <Lock className="w-4 h-4 mr-2" />
                    {currentStatus ? "Ngừng hoạt động" : "Kích hoạt"}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {activeTab === "bank" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm text-gray-600">
                  Quản lý tài khoản nhận tiền theo chi nhánh.
                </div>
                <Button
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    openCreateBankForm();
                  }}
                  className="h-8 bg-gradient-to-r from-blue-500 to-blue-600 text-white"
                >
                  <Plus className="w-3.5 h-3.5 mr-1.5" />
                  Thêm tài khoản
                </Button>
              </div>

              {isBankFormOpen && (
                <div className="bg-white rounded-lg border border-blue-200 p-3 space-y-2">
                  <div className="text-sm font-semibold text-gray-900">
                    {editingBankAccountId
                      ? "Cập nhật tài khoản ngân hàng"
                      : "Tạo tài khoản ngân hàng"}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <div className="space-y-1">
                      <label className="text-xs text-gray-600">Tên ngân hàng</label>
                      <Input
                        value={bankForm.bank_name || ""}
                        onChange={(e) =>
                          setBankForm((prev) => ({
                            ...prev,
                            bank_name: e.target.value,
                          }))
                        }
                        placeholder="VD: Vietcombank"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-gray-600">Số tài khoản</label>
                      <Input
                        value={bankForm.account_number || ""}
                        onChange={(e) =>
                          setBankForm((prev) => ({
                            ...prev,
                            account_number: e.target.value,
                          }))
                        }
                        placeholder="VD: 001100223344"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-gray-600">Tên tài khoản</label>
                      <Input
                        value={bankForm.account_name || ""}
                        onChange={(e) =>
                          setBankForm((prev) => ({
                            ...prev,
                            account_name: e.target.value,
                          }))
                        }
                        placeholder="VD: CONG TY ABC"
                      />
                    </div>
                    <div className="space-y-1 md:col-span-2">
                      <label className="text-xs text-gray-600">
                        Chi nhánh ngân hàng
                      </label>
                      <Input
                        value={bankForm.bank_branch || ""}
                        onChange={(e) =>
                          setBankForm((prev) => ({
                            ...prev,
                            bank_branch: e.target.value,
                          }))
                        }
                        placeholder="VD: CN Q1"
                      />
                    </div>
                    <div className="space-y-1 md:col-span-2">
                      <label className="text-xs text-gray-600">Ghi chú</label>
                      <Input
                        value={bankForm.note || ""}
                        onChange={(e) =>
                          setBankForm((prev) => ({
                            ...prev,
                            note: e.target.value,
                          }))
                        }
                        placeholder="Ghi chú (nếu có)"
                      />
                    </div>
                    <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                      <input
                        type="checkbox"
                        checked={!!bankForm.is_default}
                        onChange={(e) =>
                          setBankForm((prev) => ({
                            ...prev,
                            is_default: e.target.checked,
                          }))
                        }
                      />
                      Đặt làm tài khoản mặc định
                    </label>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        resetBankForm();
                      }}
                      disabled={isSubmittingBankAccount}
                    >
                      Hủy
                    </Button>
                    <Button
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSaveBankAccount();
                      }}
                      disabled={isSubmittingBankAccount}
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      {editingBankAccountId ? "Lưu thay đổi" : "Tạo tài khoản"}
                    </Button>
                  </div>
                </div>
              )}
              {isDetailLoading ? (
                <div className="text-center py-12 text-gray-500">
                  Đang tải thông tin tài khoản ngân hàng...
                </div>
              ) : displayBankAccounts && displayBankAccounts.length > 0 ? (
                <div className="rounded-lg border border-gray-200 bg-white divide-y divide-gray-100">
                  {displayBankAccounts.map((account, index) => (
                    <div
                      key={account.id || index}
                      className="p-3 hover:bg-gray-50/60 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-gray-900">
                              {account.bankName || `Tài khoản ${index + 1}`}
                            </span>
                            <span className="text-xs text-gray-500">
                              {account.accountNumber || "-"}
                            </span>
                            {account.isDefault && (
                              <Badge className="h-5 bg-blue-100 text-blue-700 hover:bg-blue-100">
                                <Star className="w-3 h-3 mr-1 fill-current" />
                                Mặc định
                              </Badge>
                            )}
                          </div>
                          <div className="text-sm text-gray-700 mt-1">
                            {account.accountName || "Chưa có tên tài khoản"}
                          </div>
                          {(account.bankBranch || account.note) && (
                            <div className="text-xs text-gray-500 mt-1 truncate">
                              {account.bankBranch || "-"}
                              {account.note ? ` • ${account.note}` : ""}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          {account.isDefault && (
                            <Landmark className="w-3.5 h-3.5 text-gray-400" />
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditBankForm(account);
                            }}
                            className="h-8 px-2"
                          >
                            <Edit className="w-3.5 h-3.5 mr-1" />
                            Sửa
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteBankAccount(account.id);
                            }}
                            disabled={isDeletingBankAccount}
                            className="h-8 px-2 text-red-600 border-red-200 hover:bg-red-50"
                          >
                            <Trash2 className="w-3.5 h-3.5 mr-1" />
                            Xóa
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
                    <Landmark className="w-8 h-8 text-gray-400" />
                  </div>
                  <p className="text-gray-600 font-medium">
                    Chưa có thông tin tài khoản ngân hàng
                  </p>
                  <p className="text-sm text-gray-500 mt-1">
                    Hãy thêm tài khoản mới để sử dụng cho thanh toán.
                  </p>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end pt-4 border-t border-gray-200">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onEditBranch(branch);
                  }}
                  className="border-blue-300 text-blue-600 hover:bg-blue-50 h-10 px-4"
                >
                  <Edit className="w-4 h-4 mr-2" />
                  Chỉnh sửa chi nhánh
                </Button>
              </div>
            </div>
          )}

          {activeTab === "users" && (
            <div className="space-y-4">
              {/* Search and Add User Header */}
              <div className="flex items-center justify-between">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Tìm kiếm người dùng..."
                    // value={userSearchTerm}
                    // onChange={(e) => setUserSearchTerm(e.target.value)}
                    className="w-full h-10 pl-10 pr-4 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <Button
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    toast.info(
                      "Chức năng thêm người dùng đang được phát triển"
                    );
                  }}
                  className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white h-10 px-4 rounded-lg shadow-md"
                >
                  <UserPlus className="w-4 h-4 mr-2" />
                  Thêm người dùng
                </Button>
              </div>

              {/* Users List */}
              {isDetailLoading ? (
                <div className="text-center py-12 text-gray-500">
                  Đang tải danh sách người dùng...
                </div>
              ) : (
                <>
                  <div className="space-y-3">
                    {filteredUsers.map((user) => (
                      <div
                        key={user.id}
                        className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-sm transition-all duration-200"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-semibold text-sm shadow-sm flex-shrink-0">
                              {getInitials(user.full_name)}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <h5 className="text-sm font-semibold text-gray-900 truncate">
                                  {user.full_name}
                                </h5>
                                <Badge
                                  variant={user.is_active ? "default" : "secondary"}
                                  className={
                                    user.is_active
                                      ? "bg-green-100 text-green-700 hover:bg-green-100"
                                      : "bg-gray-100 text-gray-700 hover:bg-gray-100"
                                  }
                                >
                                  {user.is_active ? "Hoạt động" : "Ngừng"}
                                </Badge>
                              </div>
                              <div className="flex flex-wrap items-center gap-2 mt-1">
                                <Badge
                                  variant="secondary"
                                  className={
                                    user.position_name === "Quản lý"
                                      ? "bg-purple-100 text-purple-700 hover:bg-purple-100"
                                      : "bg-blue-100 text-blue-700 hover:bg-blue-100"
                                  }
                                >
                                  <Shield className="w-3 h-3 mr-1" />
                                  {user.position_name || "Nhân viên"}
                                </Badge>
                                {user.is_active && (
                                  <Badge
                                    variant="secondary"
                                    className="bg-amber-100 text-amber-700 hover:bg-amber-100"
                                  >
                                    {getEmployeeStatusLabel(user.employee_status)}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={(e) => {
                                e.stopPropagation()
                                toast.info("Chức năng chỉnh sửa đang được phát triển")
                              }}
                              className="h-8 w-8"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={(e) => {
                                e.stopPropagation()
                                toast.info("Chức năng xóa đang được phát triển")
                              }}
                              className="h-8 w-8 text-red-600 border-red-300 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                toast.info("Chức năng đang được phát triển")
                              }}
                              className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
                            >
                              <MoreVertical className="w-4 h-4 text-gray-400" />
                            </button>
                          </div>
                        </div>

                        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                          <div className="flex items-center text-gray-600 min-w-0">
                            <Mail className="w-4 h-4 mr-2 text-gray-400 flex-shrink-0" />
                            <span className="truncate">
                              {user.email || "Chưa có email"}
                            </span>
                          </div>
                          <div className="flex items-center text-gray-600">
                            <Phone className="w-4 h-4 mr-2 text-gray-400 flex-shrink-0" />
                            <span>
                              {user.phone_number || "Chưa có số điện thoại"}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {filteredUsers.length === 0 && (
                    <div className="text-center py-12">
                      <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
                        <Users className="w-8 h-8 text-gray-400" />
                      </div>
                      <p className="text-gray-600 font-medium">
                        Không tìm thấy người dùng
                      </p>
                      <p className="text-sm text-gray-500 mt-1">
                        Thử tìm kiếm với từ khóa khác hoặc thêm người dùng mới
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {activeTab === "addresses" && (
            <div className="space-y-4">
              {/* Search and Add Address Header */}
              <div className="flex items-center justify-between">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Tìm kiếm địa chỉ..."
                    // value={addressSearchTerm}
                    // onChange={(e) => setAddressSearchTerm(e.target.value)}
                    className="w-full h-10 pl-10 pr-4 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <Button
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    toast.info("Chức năng thêm địa chỉ đang được phát triển");
                  }}
                  className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white h-10 px-4 rounded-lg shadow-md"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Thêm địa chỉ
                </Button>
              </div>

              {/* Addresses List */}
              {isDetailLoading ? (
                <div className="text-center py-12 text-gray-500">
                  Đang tải danh sách địa chỉ lấy hàng...
                </div>
              ) : (
                <>
                  <div className="space-y-3">
                    {filteredAddresses.map((address) => (
                      <div
                        key={address.id}
                        className={`bg-white rounded-lg border-2 p-4 hover:shadow-md transition-all duration-200 ${
                          address.is_default
                            ? "border-blue-500 bg-blue-50/30"
                            : "border-gray-200"
                        }`}
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-start space-x-3 flex-1">
                            <div
                              className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                                address.is_default
                                  ? "bg-blue-100"
                                  : "bg-red-100"
                              }`}
                            >
                              <MapPin
                                className={`w-5 h-5 ${
                                  address.is_default
                                    ? "text-blue-600"
                                    : "text-red-600"
                                }`}
                              />
                            </div>
                            <div className="text-[14px] flex-1 min-w-0">
                              <div className="flex items-center space-x-2 mb-1">
                                <h4 className="font-semibold text-gray-900">
                                  Địa chỉ {address.id}
                                </h4>
                                {address.is_default && (
                                  <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 ">
                                    <Star className="w-3 h-3 mr-1 fill-current" />
                                    Mặc định
                                  </Badge>
                                )}
                              </div>
                              <p className="text-sm text-gray-600 mb-2">
                                {address.address_line}
                                {address.ward ? `, ${address.ward}` : ""}
                                {address.district
                                  ? `, ${address.district}`
                                  : ""}
                                {address.city ? `, ${address.city}` : ""}
                              </p>
                              {address.note && (
                                <p className="text-xs text-gray-500">
                                  Ghi chú: {address.note}
                                </p>
                              )}
                            </div>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toast.info("Chức năng đang được phát triển");
                            }}
                            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                          >
                            <MoreVertical className="w-4 h-4 text-gray-400" />
                          </button>
                        </div>

                        <div className="flex items-center space-x-2 pt-3 border-t border-gray-100">
                          {!address.is_default && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                toast.info(
                                  "Chức năng đặt làm mặc định đang được phát triển"
                                );
                              }}
                              className="flex-1 h-9 text-xs"
                            >
                              <Star className="w-3 h-3 mr-1" />
                              Đặt mặc định
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              toast.info(
                                "Chức năng chỉnh sửa đang được phát triển"
                              );
                            }}
                            className="flex-1 h-9 text-xs"
                          >
                            <Edit className="w-3 h-3 mr-1" />
                            Chỉnh sửa
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              toast.info("Chức năng xóa đang được phát triển");
                            }}
                            className="flex-1 h-9 text-xs text-red-600 border-red-300 hover:bg-red-50"
                          >
                            <Trash2 className="w-3 h-3 mr-1" />
                            Xóa
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {filteredAddresses.length === 0 && (
                    <div className="text-center py-12">
                      <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
                        <MapPin className="w-8 h-8 text-gray-400" />
                      </div>
                      <p className="text-gray-600 font-medium">
                        Không tìm thấy địa chỉ lấy hàng
                      </p>
                      <p className="text-sm text-gray-500 mt-1">
                        Thử tìm kiếm với từ khóa khác hoặc thêm địa chỉ mới
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </td>
    </tr>
  );
};
