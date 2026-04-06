"use client"
import { BarChart3, Check, Download, Filter, Trash2, UserPlus, Users, X } from "lucide-react"
import type React from "react"
import { Button } from "@/components/ui/button"
import type { CustomerSearchParams } from "@/lib/api/customers"
import type { GroupListItem } from "@/lib/api/group"
import type { IUsedVoucher } from "@/lib/api/voucher"
import { transformApiCustomer, useCustomer, useCustomers, useDeleteCustomer } from "@/queries/useCustomers"
import { useEffect, useMemo, useState } from "react"
import { CreateGroupModal } from "./modals/CreateGroupModal"
import { CustomerFormModal } from "./modals/CustomerFormModal"
import { CustomerSelectionModal } from "./modals/CustomerSelectionModal"
import { EditGroupModal } from "./modals/EditGroupModal"
import { GroupManagementModal } from "./modals/GroupManagementModal"
import { ImageUploadModal } from "./modals/ImageUploadModal"
import { UsedCardDetailModal } from "./modals/used-card-detail"
import { CustomerDetails } from "./views/CustomerDetails"
import { CustomerHistory } from "./views/CustomerHistory"
import { CustomerList } from "./views/CustomerList"
import { CustomerSummary } from "./views/CustomerSummary"
import { queryClient } from "@/queries"
import { NotesProfileModal } from "./modals/notes-profile-modal"
import { AdvancedCustomerSearchModal } from "./modals/advanced-customer-search-modal"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

interface SerializedUser {
  email: string
  name: string
  role: string
}

interface DashboardUser {
  email: string
  role: string
  name: string
}

interface Customer {
  id: string
  name: string
  initials: string
  bgColor: string
  phone: string
  email?: string
  gender: string
  source: string
  referrer: string
  branches: string
  address?: string
  birthday?: string
  groups?: string[]
  company?: string
  occupation?: string
  points?: number
  tier?: string
}

interface CustomerGroup {
  name: string
  customerCount: number
  memberIds: string[]
}

interface CustomerDashboardProps {
  user: SerializedUser
}

export enum CustomerRank {
  Normal = 0,
  New = 1,
  Old = 2,
  VIP = 3,
  Loyal = 4,
}

const RANK_TEXT: Record<CustomerRank, string> = {
  [CustomerRank.Normal]: "Khách hàng thường",
  [CustomerRank.New]: "Khách hàng mới",
  [CustomerRank.Old]: "Khách hàng cũ",
  [CustomerRank.VIP]: "Khách hàng VIP",
  [CustomerRank.Loyal]: "Khách hàng thân thiết",
}

export function getCustomerRankText(value: number | null | undefined): string {
  if (value == null) return "Không xác định"
  return RANK_TEXT[value as CustomerRank] ?? "Không xác định"
}

export default function CustomerDashboard({ user }: CustomerDashboardProps) {
  const router = useRouter()
  const pathname = usePathname()
  const urlSearchParams = useSearchParams()
  const [searchTerm, setSearchTerm] = useState("")
  const [searchParams, setSearchParams] = useState<CustomerSearchParams>({
    page_size: 20,
    page_index: 0,
  })
  const [showGroupModal, setShowGroupModal] = useState(false)
  const [showCustomerModal, setShowCustomerModal] = useState(false)
  const [showCustomerSelectModal, setShowCustomerSelectModal] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [showEditGroupModal, setShowEditGroupModal] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null)
  const [editingGroup, setEditingGroup] = useState<CustomerGroup | null>(null)
  const [customerFormData, setCustomerFormData] = useState<Partial<Customer>>({})
  const [showSuccessToast, setShowSuccessToast] = useState(false)
  const [toastMessage, setToastMessage] = useState("")
  const [selectedGroupForCustomers, setSelectedGroupForCustomers] = useState<GroupListItem | null>(null)
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null)
  const [groupToDelete, setGroupToDelete] = useState<CustomerGroup | null>(null)
  const [showNewGroupModal, setShowNewGroupModal] = useState(false)
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false)
  const [advancedFilters, setAdvancedFilters] = useState({})
  const [selectedVoucher, setSelectedVoucher] = useState<IUsedVoucher | null>(null)

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading: isLoadingCustomers,
    error: customersError,
  } = useCustomers(searchParams)

  const customersData = data

  const customers = useMemo(
    () => customersData?.pages.flatMap((page) => page.data.map(transformApiCustomer)) || [],
    [customersData],
  )

  const selectedCustomerId = Number(urlSearchParams.get("customerId") || 0)

  const { data: deepLinkedCustomerDetails } = useCustomer(
    selectedCustomerId,
  )

  const deepLinkedCustomer = useMemo(() => {
    if (!selectedCustomerId || !deepLinkedCustomerDetails) return null
    return transformApiCustomer(deepLinkedCustomerDetails as any)
  }, [deepLinkedCustomerDetails, selectedCustomerId])

  const displayedCustomers = useMemo(() => {
    if (!deepLinkedCustomer) return customers

    const isSelectedCustomerInList = customers.some(
      (customer) => Number(customer.id) === selectedCustomerId,
    )

    if (isSelectedCustomerInList) {
      return customers
    }

    return [
      deepLinkedCustomer,
      ...customers,
    ]
  }, [customers, deepLinkedCustomer, selectedCustomerId])

  const selectedCustomer = useMemo(() => {
    if (!displayedCustomers.length) return 0
    if (!selectedCustomerId) return 0

    const selectedIndex = displayedCustomers.findIndex(
      (customer) => Number(customer.id) === selectedCustomerId,
    )

    return selectedIndex >= 0 ? selectedIndex : 0
  }, [displayedCustomers, selectedCustomerId])

  const currentCustomer = useMemo(
    () => {
      if (!displayedCustomers.length) return null
      if (!selectedCustomerId) return displayedCustomers[0]

      return (
        displayedCustomers.find((customer) => Number(customer.id) === selectedCustomerId)
        || displayedCustomers[0]
      )
    },
    [displayedCustomers, selectedCustomerId],
  )

  const {
    data: customerDetails,
    isLoading: isLoadingCustomerDetails,
    error: customerDetailsError,
  } = useCustomer(Number(currentCustomer?.id))

  const { mutate: deleteCustomer } = useDeleteCustomer()

  const [showNotesModal, setShowNotesModal] = useState(false)

  const replaceCustomerQueryParam = (customerId: number) => {
    if (!customerId) return

    const nextParams = new URLSearchParams(urlSearchParams.toString())
    nextParams.set("customerId", String(customerId))

    const query = nextParams.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

  useEffect(() => {
    if (selectedCustomerId || !displayedCustomers.length) return

    const firstCustomerId = Number(displayedCustomers[0]?.id || 0)
    if (!firstCustomerId) return

    replaceCustomerQueryParam(firstCustomerId)
  }, [displayedCustomers, selectedCustomerId])

  const handleSelectCustomer = (customerId: string) => {
    const nextCustomerId = Number(customerId)
    if (!nextCustomerId || nextCustomerId === selectedCustomerId) return

    replaceCustomerQueryParam(nextCustomerId)
  }

  const handleSearch = (term: string) => {
    setSearchTerm(term)
    setSearchParams((prev) => ({
      ...prev,
      name: term || undefined,
      phone_number: term || undefined,
      code: term || undefined,
      page_index: 0,
      page_size: 20,
      text_search: term || undefined,
    }))
  }

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget
    const scrollBottom = scrollHeight - scrollTop

    if (scrollBottom <= clientHeight * 1.5 && hasNextPage && !isFetchingNextPage) {
      fetchNextPage()
    }
  }

  const showToast = (message: string) => {
    setToastMessage(message)
    setShowSuccessToast(true)
    setTimeout(() => setShowSuccessToast(false), 3000)
  }

  const handleEditGroup = (group: CustomerGroup) => {
    console.log(" Edit group:", group.name)
    setEditingGroup(group)
    setShowEditGroupModal(true)
  }

  const handleAddCustomersToGroup = (group: GroupListItem) => {
    console.log(" Adding customers to group:", group)
    if (group) {
      setSelectedGroupForCustomers(group)
      setShowCustomerSelectModal(true)
    }
  }

  const handleConfirmAddCustomersToGroup = () => {
    setShowCustomerSelectModal(false)
    setSelectedGroupForCustomers(null)
    queryClient.invalidateQueries({
      queryKey: ["customer", currentCustomer?.id],
    })
  }

  const confirmDeleteGroup = () => {
    if (!groupToDelete) return

    console.log(" Confirming delete group:", groupToDelete.name)

    // Remove group from all customers
    const setCustomers = (fn: any) => {
      // do nothing
    }
    setCustomers((prev: any) =>
      prev.map((customer: any) => ({
        ...customer,
        groups: customer.groups?.filter((groupName: any) => groupName !== groupToDelete.name),
      })),
    )

    setGroupToDelete(null)
    setShowDeleteConfirm(false)
    showToast(`Đã xóa nhóm "${groupToDelete.name}" thành công!`)
  }

  const [isEditMode, setIsEditMode] = useState(false)

  const handleEditCustomer = (customer: Customer) => {
    console.log(" Edit customer:", customer?.id)
    setEditingCustomer(customer)
    setCustomerFormData(customer)
    setIsEditMode(true) // Enable inline edit mode instead of modal
  }

  const handleSaveInlineEdit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingCustomer) return

    console.log(" Updating customer:", editingCustomer?.id, customerFormData)

    const setCustomers = (fn: any) => {
      // do nothing
    }
    setCustomers((prev: any) =>
      prev.map((customer: any) =>
        customer?.id === editingCustomer?.id ? { ...customer, ...customerFormData } : customer,
      ),
    )

    setEditingCustomer(null)
    setCustomerFormData({})
    setIsEditMode(false)
    showToast("Đã cập nhật thông tin khách hàng thành công!")
  }

  const handleCancelInlineEdit = () => {
    setEditingCustomer(null)
    setCustomerFormData({})
    setIsEditMode(false)
  }

  const handleDeleteCustomer = (customer: Customer) => {
    console.log(" Delete customer:", customer?.id)
    setCustomerToDelete(customer)
    setShowDeleteConfirm(true)
  }

  const confirmDeleteCustomer = () => {
    deleteCustomer(customerDetails?.id, {
      onSuccess: () => {
        setShowDeleteModal(false)
        const setCustomers = (fn: any) => {
          // do nothing
        }
        setCustomers((prev: any) => prev.filter((c: any) => c?.id !== customerDetails?.id))
        showToast(`Đã xóa khách hàng "${customerDetails?.full_name}" thành công!`)
      },
      onError: (e) => {
        console.error(e)
        showToast(`Lỗi khi xóa khách hàng "${customerDetails?.full_name}"!`)
      },
    })
  }

  const [isAddingToGroup, setIsAddingToGroup] = useState(false)

  const [showImageUploadModal, setShowImageUploadModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)

  const handleAddCustomerToGroup = () => {
    setIsAddingToGroup(false)
    setShowGroupModal(false)
  }

  const handleApplyAdvancedFilters = (filters: any) => {
    setAdvancedFilters(filters)
    setSearchParams((prev) => ({
      ...prev,
      ...filters,
      page_index: 1,
    }))
  }

  const handleResetAdvancedFilters = () => {
    setAdvancedFilters({})
    setSearchParams({
      page_size: 20,
      page_index: 1,
    })
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-slate-100/70">
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Main Content */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="border-b border-slate-200 bg-white px-2.5 py-1.5 flex-shrink-0">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <h1 className="text-[15px] font-semibold text-slate-900">Khách hàng</h1>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 border-slate-300 bg-white px-2.5 text-[10px] font-medium text-slate-700 hover:bg-slate-50"
                  onClick={() => setShowAdvancedSearch(true)}
                >
                  <Filter className="mr-1 h-3 w-3" />
                  Tìm kiếm nâng cao
                </Button>
                <Button
                  size="sm"
                  className="h-7 bg-slate-900 px-2.5 text-[10px] font-semibold text-white hover:bg-slate-800"
                  onClick={() => setShowGroupModal(true)}
                >
                  <Users className="mr-1 h-3 w-3" />
                  Quản lý nhóm
                </Button>
                <Button
                  size="sm"
                  onClick={() => router.push("/customers/statistics")}
                  className="h-7 bg-amber-500 px-2.5 text-[10px] font-semibold text-white hover:bg-amber-600"
                >
                  <BarChart3 className="mr-1 h-3 w-3" />
                  Thống kê
                </Button>
                <Button
                  size="sm"
                  className="h-7 bg-sky-600 px-2.5 text-[10px] font-semibold text-white hover:bg-sky-700"
                >
                  <Download className="mr-1 h-3 w-3" />
                  Nhập excel
                </Button>
                <Button
                  size="sm"
                  className="h-7 bg-emerald-600 px-2.5 text-[10px] font-semibold text-white hover:bg-emerald-700"
                  onClick={() => {
                    setEditingCustomer(null)
                    setCustomerFormData({})
                    setShowCustomerModal(true)
                  }}
                >
                  <UserPlus className="mr-1 h-3 w-3" />
                  Thêm mới
                </Button>
              </div>
            </div>

            {/* Statistics */}
            <CustomerSummary />
          </div>

          <div className="flex flex-1 min-h-0 gap-2 p-2">
            {/* Customer List */}
            <CustomerList
              onSearchTerm={handleSearch}
              customers={displayedCustomers}
              isLoadingCustomers={isLoadingCustomers}
              customersError={customersError}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              selectedCustomer={selectedCustomer}
              onSelectCustomer={handleSelectCustomer}
              filteredCustomers={displayedCustomers}
              handleScroll={handleScroll}
              isFetchingNextPage={isFetchingNextPage}
            />

            {/* Customer Details - Fixed height constraints and scrollable content */}
            <CustomerDetails
              currentCustomer={currentCustomer}
              isEditMode={isEditMode}
              handleEditCustomer={handleEditCustomer}
              handleCancelInlineEdit={handleCancelInlineEdit}
              handleSaveInlineEdit={handleSaveInlineEdit}
              setShowDeleteModal={setShowDeleteModal}
              setShowImageUploadModal={setShowImageUploadModal}
              onAddGroupClick={() => {
                setShowGroupModal(true)
                setIsAddingToGroup(true)
              }}
              showToast={showToast}
            />

            {/* Right Sidebar - Improved responsive design and scrolling */}
            <CustomerHistory
              customerId={Number(currentCustomer?.id || 0)}
              onOpenNotesModal={() => setShowNotesModal(true)}
              onSelectVoucher={setSelectedVoucher}
            />
          </div>
        </div>
      </div>

      <NotesProfileModal
        isOpen={showNotesModal}
        onClose={() => setShowNotesModal(false)}
        customerName={customerDetails?.full_name}
        customerId={customerDetails?.id}
      />

      {selectedVoucher && (
        <UsedCardDetailModal
          onClose={() => setSelectedVoucher(null)}
          customerId={selectedVoucher.customer_id}
          voucherId={selectedVoucher.voucher_id}
          usedVoucher={selectedVoucher}
        />
      )}

      {/* Image Upload Modal - Added new modal for image upload */}
      {showImageUploadModal && (
        <ImageUploadModal customer={currentCustomer} onClose={() => setShowImageUploadModal(false)} />
      )}

      {/* Group Management Modal */}
      {showGroupModal && (
        <GroupManagementModal
          onClose={() => {
            setShowGroupModal(false)
            setIsAddingToGroup(false)
          }}
          onCreateGroup={() => {
            setShowGroupModal(false)
            setShowNewGroupModal(true)
          }}
          onEditGroup={handleEditGroup}
          onDeleteGroup={() => setShowGroupModal(false)}
          onAddCustomersToGroup={handleAddCustomersToGroup}
          onAddCustomerToGroup={handleAddCustomerToGroup}
          showToast={showToast}
          isAddingToGroup={isAddingToGroup}
          currentCustomer={customerDetails || null}
        />
      )}

      {showNewGroupModal && (
        <CreateGroupModal
          onClose={() => {
            setShowNewGroupModal(false)
            setShowGroupModal(true)
          }}
          showToast={showToast}
        />
      )}

      {/* Customer Selection Modal */}
      {showCustomerSelectModal && selectedGroupForCustomers && (
        <CustomerSelectionModal
          selectedGroupForCustomers={selectedGroupForCustomers}
          setShowCustomerSelectModal={setShowCustomerSelectModal}
          handleConfirmAddCustomersToGroup={handleConfirmAddCustomersToGroup}
          showToast={showToast}
        />
      )}

      {/* Customer Form Modal */}
      {showCustomerModal && (
        <CustomerFormModal
          onClose={() => {
            setShowCustomerModal(false)
            setEditingCustomer(null)
            setCustomerFormData({})
          }}
          showToast={showToast}
        />
      )}

      {/* Edit Group Modal */}
      {showEditGroupModal && (
        <EditGroupModal
          onClose={() => {
            setShowEditGroupModal(false)
            setEditingGroup(null)
            setShowGroupModal(true)
          }}
          group={editingGroup}
          showToast={showToast}
        />
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-[400px] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-gray-100 bg-gradient-to-r from-red-50 to-pink-50">
              <h2 className="text-lg font-semibold text-[#323130] flex items-center">
                <Trash2 className="w-5 h-5 mr-2 text-red-600" />
                Cảnh báo
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShowDeleteConfirm(false)
                  setCustomerToDelete(null)
                  setGroupToDelete(null)
                }}
                className="h-8 w-8 p-0 hover:bg-white/50 rounded-full"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="p-6">
              <p className="text-gray-700 mb-2">
                {customerToDelete
                  ? `Bạn có chắc chắn muốn xóa khách hàng "${customerToDelete.name}" không?`
                  : `Bạn có chắc chắn muốn xóa nhóm "${groupToDelete?.name}" không?`}
              </p>
              <p className="text-red-600 text-sm">(Chú ý: Không thể khôi phục thông tin sau khi xóa!)</p>
            </div>

            <div className="p-4 border-t border-gray-100 bg-gray-50/50 flex justify-end space-x-2">
              <Button
                variant="outline"
                onClick={() => {
                  setShowDeleteConfirm(false)
                  setCustomerToDelete(null)
                  setGroupToDelete(null)
                }}
                className="px-4 rounded-lg border-gray-300 hover:bg-gray-50"
              >
                <X className="w-4 h-4 mr-2" />
                Không
              </Button>
              <Button
                className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 to-red-700 text-white px-6 rounded-lg shadow-md transition-all duration-200 hover:shadow-lg"
                onClick={customerToDelete ? confirmDeleteCustomer : confirmDeleteGroup}
              >
                <Check className="w-4 h-4 mr-2" />
                Có
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-[400px] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-gray-100 bg-gradient-to-r from-red-50 to-pink-50">
              <h2 className="text-lg font-semibold text-[#323130] flex items-center">
                <Trash2 className="w-5 h-5 mr-2 text-red-600" />
                Cảnh báo
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowDeleteModal(false)}
                className="h-8 w-8 p-0 hover:bg-white/50 rounded-full"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="p-6">
              <p className="text-gray-700 mb-2">Bạn có chắc chắn muốn xóa khách hàng này không?</p>
              <p className="text-red-600 text-sm">(Chú ý: Không thể khôi phục thông tin sau khi xóa!)</p>
            </div>

            <div className="p-4 border-t border-gray-100 bg-gray-50/50 flex justify-end space-x-2">
              <Button
                variant="outline"
                onClick={() => setShowDeleteModal(false)}
                className="px-4 rounded-lg border-gray-300 hover:bg-gray-50"
              >
                <X className="w-4 h-4 mr-2" />
                Không
              </Button>
              <Button
                className="bg-gradient-to-r from-red-500 hover:from-red-600 to-red-700 text-white px-6 rounded-lg shadow-md transition-all duration-200 hover:shadow-lg"
                onClick={confirmDeleteCustomer}
              >
                <Check className="w-4 h-4 mr-1" />
                Có
              </Button>
            </div>
          </div>
        </div>
      )}

      <AdvancedCustomerSearchModal
        isOpen={showAdvancedSearch}
        onClose={() => setShowAdvancedSearch(false)}
        onApplyFilters={handleApplyAdvancedFilters}
        onResetFilters={handleResetAdvancedFilters}
      />
    </div>
  )
}
