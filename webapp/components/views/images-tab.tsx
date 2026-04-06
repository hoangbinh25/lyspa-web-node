"use client"

import { Camera, Upload, Pencil, Trash2, CheckSquare } from "lucide-react"
import { Button } from "../ui/button"
import { useGetCustomerImages, useUpdateCustomerImageNotes, useDeleteCustomerImages } from "@/queries/useCustomers"
import type { Customer } from "@/lib/api/customers"
import { PhotoView } from "react-photo-view"
import { useState } from "react"
import { Input } from "../ui/input"
import { toast } from "sonner"
import { queryClient } from "@/queries"
import { Checkbox } from "../ui/checkbox"
import { ConfirmationDialog } from "../categories/confirmation-dialog"

interface CustomerImage {
  id: number
  image_url: string
  notes: string | null
  created_date: string
}

export const ImagesTab = ({
  onShowImageUploadModal,
  currentCustomer,
}: {
  onShowImageUploadModal: () => void
  currentCustomer: Customer | null
}) => {
  const { data } = useGetCustomerImages(Number(currentCustomer?.id))
  const { mutate: updateNotes, isPending } = useUpdateCustomerImageNotes()
  const { mutate: deleteImages, isPending: isDeleting } = useDeleteCustomerImages()

  const [editingImageId, setEditingImageId] = useState<number | null>(null)
  const [editingNotes, setEditingNotes] = useState<string>("")

  const [isSelectionMode, setIsSelectionMode] = useState(false)
  const [selectedImageIds, setSelectedImageIds] = useState<number[]>([])
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [deletingImageId, setDeletingImageId] = useState<number | null>(null)

  const handleEditNotes = (image: CustomerImage) => {
    setEditingImageId(image.id)
    setEditingNotes(image.notes || "")
  }

  const handleSaveNotes = (imageId: number) => {
    updateNotes(
      {
        customerId: Number(currentCustomer?.id),
        updates: [{ image_id: imageId, notes: editingNotes }],
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: ["customer-images", Number(currentCustomer?.id)],
          })
          setEditingImageId(null)
          toast.success("Đã cập nhật mô tả ảnh!")
        },
        onError: () => {
          toast.error("Lỗi khi cập nhật mô tả ảnh!")
        },
      },
    )
  }

  const handleCancelEdit = () => {
    setEditingImageId(null)
    setEditingNotes("")
  }

  const handleToggleSelectionMode = () => {
    setIsSelectionMode(!isSelectionMode)
    setSelectedImageIds([])
  }

  const handleToggleSelection = (imageId: number) => {
    setSelectedImageIds((prev) => (prev.includes(imageId) ? prev.filter((id) => id !== imageId) : [...prev, imageId]))
  }

  const handleSelectAll = () => {
    if (selectedImageIds.length === data?.length) {
      setSelectedImageIds([])
    } else {
      setSelectedImageIds(data?.map((img: CustomerImage) => img.id) || [])
    }
  }

  const handleDeleteSingle = (imageId: number) => {
    setDeletingImageId(imageId)
    setIsDeleteDialogOpen(true)
  }

  const handleDeleteConfirm = () => {
    const idsToDelete = deletingImageId ? [deletingImageId] : selectedImageIds
    if (idsToDelete.length === 0) return

    deleteImages(
      {
        customerId: Number(currentCustomer?.id),
        imageIds: idsToDelete,
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: ["customer-images", Number(currentCustomer?.id)],
          })
          setSelectedImageIds([])
          setDeletingImageId(null)
          setIsDeleteDialogOpen(false)
          toast.success(`Đã xóa ${idsToDelete.length} ảnh thành công!`)
        },
        onError: () => {
          toast.error("Lỗi khi xóa ảnh!")
          setDeletingImageId(null)
        },
      },
    )
  }

  const handleCloseDeleteDialog = () => {
    setIsDeleteDialogOpen(false)
    setDeletingImageId(null)
  }

  return (
    <div className="text-center">
      {data?.length > 0 ? (
        <>
          {isSelectionMode && (
            <div className="flex items-center justify-between mb-4 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
              <div className="flex items-center gap-3">
                <Checkbox
                  checked={selectedImageIds.length === data?.length && data?.length > 0}
                  onCheckedChange={handleSelectAll}
                  id="select-all"
                  className="border-2 border-blue-500 data-[state=checked]:bg-blue-500"
                />
                <label htmlFor="select-all" className="text-sm font-semibold cursor-pointer text-gray-700">
                  Chọn tất cả ({selectedImageIds.length}/{data?.length})
                </label>
              </div>

              <div className="flex gap-2">
                {selectedImageIds.length > 0 && (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setIsDeleteDialogOpen(true)}
                    disabled={isDeleting}
                    className="gap-2 shadow-md"
                  >
                    <Trash2 className="h-4 w-4" />
                    Xóa ({selectedImageIds.length})
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleToggleSelectionMode}
                  className="gap-2 bg-transparent"
                >
                  Hủy
                </Button>
              </div>
            </div>
          )}

          {!isSelectionMode && (
            <div className="flex justify-end mb-4">
              <Button variant="outline" size="sm" onClick={handleToggleSelectionMode} className="gap-2 bg-transparent">
                <CheckSquare className="h-4 w-4" />
                Chọn nhiều
              </Button>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {data?.map((image: CustomerImage) => (
              <div
                key={image.id}
                className={`group relative flex flex-col gap-2 rounded-lg border-2 bg-white p-2 shadow-sm transition-all hover:shadow-md ${
                  selectedImageIds.includes(image.id)
                    ? "border-blue-500 shadow-blue-200 shadow-lg"
                    : "border-gray-200 hover:border-blue-300"
                }`}
              >
                {isSelectionMode && (
                  <div className="absolute top-2 left-2 z-10">
                    <div
                      onClick={(e) => {
                        e.stopPropagation()
                        handleToggleSelection(image.id)
                      }}
                      className={`cursor-pointer rounded-md p-1 transition-all ${
                        selectedImageIds.includes(image.id)
                          ? "bg-blue-500 shadow-md"
                          : "bg-white/90 shadow-md hover:bg-blue-50"
                      }`}
                    >
                      <Checkbox
                        checked={selectedImageIds.includes(image.id)}
                        onCheckedChange={() => handleToggleSelection(image.id)}
                        className={`border-2 pointer-events-none ${
                          selectedImageIds.includes(image.id) ? "border-white bg-blue-500" : "border-gray-400 bg-white"
                        }`}
                      />
                    </div>
                  </div>
                )}

                {!isSelectionMode && (
                  <div className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDeleteSingle(image.id)
                      }}
                      className="h-8 w-8 p-0 shadow-md"
                      title="Xóa ảnh"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                )}

                <PhotoView
                  src={image.image_url}
                  render={({ attrs }) => (
                    <div className="relative w-full h-full flex items-center justify-center">
                      <img {...attrs} alt={image.notes || `Image ${image.id}`} />
                      {image.notes && (
                        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/70 to-transparent backdrop-blur-sm text-white p-6 pb-8">
                          <p className="text-base md:text-lg font-medium drop-shadow-lg">{image.notes}</p>
                        </div>
                      )}
                    </div>
                  )}
                >
                  <div className="relative overflow-hidden rounded-md cursor-pointer">
                    <img
                      src={image.image_url || "/placeholder.svg"}
                      alt={image.notes || `Image ${image.id}`}
                      className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                </PhotoView>

                {editingImageId === image.id ? (
                  <div className="flex flex-col gap-1 px-1">
                    <Input
                      value={editingNotes}
                      onChange={(e) => setEditingNotes(e.target.value)}
                      placeholder="Nhập mô tả..."
                      className="h-8 text-xs"
                      maxLength={200}
                      autoFocus
                    />
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        onClick={() => handleSaveNotes(image.id)}
                        disabled={isPending}
                        className="h-6 text-xs flex-1 bg-blue-500 hover:bg-blue-600"
                      >
                        Lưu
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleCancelEdit}
                        className="h-6 text-xs flex-1 bg-transparent"
                      >
                        Hủy
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-1 px-1">
                    <p className="text-xs text-gray-600 line-clamp-2 text-left flex-1">
                      {image.notes || <span className="italic text-gray-400">Không có mô tả</span>}
                    </p>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleEditNotes(image)}
                      className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                      title="Chỉnh sửa mô tả"
                    >
                      <Pencil className="h-3 w-3" />
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center">
          <Camera className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500 mb-4">Chưa có ảnh khách hàng</p>
        </div>
      )}

      <Button
        className="bg-gradient-to-r mt-4 from-blue-500 to-blue-600 hover:from-blue-600 to-blue-700 text-white"
        onClick={onShowImageUploadModal}
      >
        <Upload className="w-4 h-4 mr-2" />
        Tải lên ảnh
      </Button>

      <ConfirmationDialog
        isOpen={isDeleteDialogOpen}
        onClose={handleCloseDeleteDialog}
        onConfirm={handleDeleteConfirm}
        title="Xác nhận xóa ảnh"
        message={
          deletingImageId
            ? "Bạn có chắc chắn muốn xóa ảnh này? Hành động này không thể hoàn tác."
            : `Bạn có chắc chắn muốn xóa ${selectedImageIds.length} ảnh đã chọn? Hành động này không thể hoàn tác.`
        }
        confirmText="Xóa"
        cancelText="Hủy"
        type="danger"
        isLoading={isDeleting}
      />
    </div>
  )
}
