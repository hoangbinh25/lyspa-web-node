"use client"

import React from "react"
import { Camera, Upload, X, Loader2 } from "lucide-react"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import type { Customer } from "@/lib/api/customers"
import { useUploadCustomerImages, useUpdateCustomerImageNotes } from "@/queries/useCustomers"
import { toast } from "sonner"
import { queryClient } from "@/queries"

type UploadedImageItem = {
  id: number // Image ID from API
  imageUrl: string
  imageKey: string
  imageName: string | null
  imageType: string
  notes: string
  tempId: string // For React key
}

const TARGET_SIZE = 160
const MAX_SIZE = 5 * 1024 * 1024 // 5MB

async function resizeToSquare160(file: File): Promise<File> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image()
      image.onload = () => resolve(image)
      image.onerror = reject
      image.src = url
    })

    const side = Math.min(img.width, img.height)
    const sx = Math.max(0, (img.width - side) / 2)
    const sy = Math.max(0, (img.height - side) / 2)

    const canvas = document.createElement("canvas")
    canvas.width = TARGET_SIZE
    canvas.height = TARGET_SIZE
    const ctx = canvas.getContext("2d")!
    ctx.imageSmoothingQuality = "high"
    ctx.drawImage(img, sx, sy, side, side, 0, 0, TARGET_SIZE, TARGET_SIZE)

    const type = file.type && file.type.startsWith("image/") ? file.type : "image/jpeg"
    const blob: Blob = await new Promise((resolve) => canvas.toBlob((b) => resolve(b as Blob), type, 0.92))

    const parts = file.name.split(".")
    const ext = parts.length > 1 ? "." + parts.pop() : ""
    const base = parts.join(".")
    const processedName = `${base}-160x160${ext || (type.includes("png") ? ".png" : ".jpg")}`

    return new File([blob], processedName, { type })
  } finally {
    URL.revokeObjectURL(url)
  }
}

export const ImageUploadModal = ({
  customer,
  onClose,
}: {
  customer: Customer | null
  onClose: () => void
}) => {
  const [uploadedItems, setUploadedItems] = React.useState<UploadedImageItem[]>([])
  const [dragOver, setDragOver] = React.useState(false)
  const [isProcessing, setIsProcessing] = React.useState(false)

  const inputRef = React.useRef<HTMLInputElement>(null)

  const setItemNotes = (tempId: string, notes: string) => {
    setUploadedItems((prev) => prev.map((it) => (it.tempId === tempId ? { ...it, notes } : it)))
  }

  const { mutateAsync: uploadMutate } = useUploadCustomerImages()
  const { mutate: updateNotesMutate, isPending: isUpdating } = useUpdateCustomerImageNotes()

  const addFiles = async (fileList: FileList | File[]) => {
    const arr = Array.from(fileList)
    const validFiles: File[] = []

    for (const f of arr) {
      if (!f.type.startsWith("image/")) continue

      if (f.size > MAX_SIZE) {
        toast.error(`File "${f.name}" vượt quá 5MB, vui lòng chọn ảnh nhỏ hơn.`)
        continue
      }

      validFiles.push(f)
    }

    if (validFiles.length === 0) return

    setIsProcessing(true)

    try {
      console.log(" Processing files:", validFiles.length)
      const processedFiles = await Promise.all(validFiles.map((f) => resizeToSquare160(f)))

      console.log(
        " Processed files:",
        processedFiles.map((f) => ({
          name: f.name,
          size: f.size,
          type: f.type,
          isFile: f instanceof File,
        })),
      )

      if (!processedFiles.every((f) => f instanceof File)) {
        throw new Error("Processed files contain invalid File objects")
      }

      // Upload immediately to cloud
      const customerId = Number(customer?.id)
      console.log(" Uploading to customer ID:", customerId)

      const uploadedImages = await uploadMutate({ customerId, files: processedFiles })

      console.log(" Upload successful, received images:", uploadedImages)

      // Add uploaded images to state
      const newItems: UploadedImageItem[] = uploadedImages.map((img: any) => ({
        id: img.id,
        imageUrl: img.image_url,
        imageKey: img.image_key,
        imageName: img.image_name,
        imageType: img.image_type,
        notes: img.notes || "",
        tempId: crypto.randomUUID(),
      }))

      setUploadedItems((prev) => [...prev, ...newItems])
      toast.success(`Đã tải lên ${validFiles.length} ảnh thành công!`)
    } catch (error) {
      console.error(" Upload error:", error)
      toast.error("Lỗi khi tải lên ảnh!")
    } finally {
      setIsProcessing(false)
    }
  }

  const onInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      await addFiles(e.target.files)
      e.target.value = ""
    }
  }

  const onDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setDragOver(false)
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await addFiles(e.dataTransfer.files)
      e.dataTransfer.clearData()
    }
  }

  const removeItem = (tempId: string) => {
    setUploadedItems((prev) => prev.filter((x) => x.tempId !== tempId))
  }

  const handleSave = async () => {
    if (uploadedItems.length === 0) {
      toast.info("Không có ảnh nào để cập nhật!")
      return
    }

    const customerId = Number(customer?.id)

    // Prepare notes update payload - only include images that have notes
    const updates = uploadedItems
      .map((item) => {
        const note = item.notes?.trim()
        if (note) {
          return {
            image_id: item.id,
            notes: note,
          }
        }
        return null
      })
      .filter(Boolean) as Array<{ image_id: number; notes: string }>

    if (updates.length === 0) {
      // No notes to update, just close
      queryClient.invalidateQueries({
        queryKey: ["customer-images", customerId],
      })
      queryClient.invalidateQueries({
        queryKey: ["customer", customerId],
      })
      toast.success("Đã hoàn tất!")
      setUploadedItems([])
      onClose()
      return
    }

    // Update notes via API
    updateNotesMutate(
      { customerId, updates },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: ["customer-images", customerId],
          })
          queryClient.invalidateQueries({
            queryKey: ["customer", customerId],
          })
          toast.success(`Đã cập nhật ghi chú cho ${updates.length} ảnh thành công!`)
          setUploadedItems([])
          onClose()
        },
        onError: (error: any) => {
          console.error("Update notes error:", error)
          toast.error("Lỗi khi cập nhật ghi chú!")
        },
      },
    )
  }

  const isPending = isProcessing || isUpdating

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-2xl w-[720px] max-h-[85vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-[#323130] flex items-center">
            <Camera className="w-5 h-5 mr-2 text-blue-600" />
            Tải ảnh khách hàng
          </h2>
          <Button variant="ghost" size="sm" onClick={onClose} className="h-8 w-8 p-0 hover:bg-gray-50 rounded-full">
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 overflow-y-auto scrollbar-fade">
          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setDragOver(true)
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            className={[
              "border-2 border-dashed rounded-lg p-8 text-center transition",
              dragOver ? "border-blue-500 bg-blue-50/50" : "border-gray-300",
              isProcessing ? "opacity-50 pointer-events-none" : "",
            ].join(" ")}
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-14 h-14 text-blue-500 mx-auto mb-3 animate-spin" />
                <h3 className="text-base font-medium text-gray-700 mb-1">Đang tải ảnh lên...</h3>
                <p className="text-gray-500">Vui lòng đợi trong giây lát</p>
              </>
            ) : (
              <>
                <Upload className="w-14 h-14 text-gray-400 mx-auto mb-3" />
                <h3 className="text-base font-medium text-gray-700 mb-1">Tải lên (nhiều tệp .jpg, .png, .gif)</h3>
                <p className="text-gray-500 mb-4">Kéo & thả ảnh vào đây, hoặc chọn thủ công.</p>

                <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={onInputChange} />
                <Button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white"
                >
                  Chọn tệp ảnh
                </Button>

                <p className="mt-3 text-xs text-gray-500">
                  Ảnh sẽ được tự động resize về{" "}
                  <b>
                    {TARGET_SIZE}×{TARGET_SIZE}
                  </b>{" "}
                  (center-crop) và tải lên ngay.
                </p>
              </>
            )}
          </div>

          {/* Preview grid - showing uploaded images */}
          {uploadedItems.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-700">
                  Ảnh đã tải lên: <b>{uploadedItems.length}</b>
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setUploadedItems([])}
                  className="h-8 px-2 text-gray-600 hover:text-white"
                >
                  Xoá tất cả
                </Button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {uploadedItems.map((it) => (
                  <div key={it.tempId} className="rounded-xl border border-gray-200 bg-white overflow-hidden">
                    <div className="relative w-full aspect-square bg-gray-50">
                      <img
                        src={it.imageUrl || "/placeholder.svg"}
                        alt={it.imageName || "Uploaded image"}
                        className="w-full h-full object-cover select-none pointer-events-none"
                        draggable={false}
                      />
                      <button
                        type="button"
                        onClick={() => removeItem(it.tempId)}
                        className="absolute top-2 right-2 inline-flex items-center justify-center h-7 w-7 rounded-full bg-white/90 shadow ring-1 ring-gray-200 hover:bg-white"
                        aria-label="Remove"
                        title="Xoá ảnh"
                      >
                        <X className="w-4 h-4 text-gray-600" />
                      </button>
                    </div>

                    <div className="p-2 space-y-1">
                      <p className="text-xs text-gray-600 truncate" title={it.imageName || ""}>
                        {it.imageName || "Ảnh không tên"}
                      </p>
                      <Input
                        value={it.notes ?? ""}
                        onChange={(e) => setItemNotes(it.tempId, e.target.value)}
                        placeholder="Mô tả / ghi chú cho ảnh này"
                        className="h-9 text-sm"
                        maxLength={200}
                      />
                      <div className="text-[10px] text-gray-400 text-right">{it.notes?.length ?? 0}/200</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-100 bg-gray-50/50 flex justify-end gap-2">
          {uploadedItems.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const text = prompt("Nhập ghi chú muốn áp dụng cho TẤT CẢ ảnh:")
                if (text !== null) {
                  setUploadedItems((prev) => prev.map((it) => ({ ...it, notes: text })))
                }
              }}
            >
              Áp dụng ghi chú cho tất cả
            </Button>
          )}
          <Button
            variant="outline"
            onClick={onClose}
            className="px-6 rounded-lg border-gray-300 hover:bg-gray-50 bg-transparent"
          >
            Hủy
          </Button>
          <Button
            disabled={isPending || uploadedItems.length === 0}
            onClick={handleSave}
            className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white px-6 rounded-lg shadow-md disabled:opacity-60"
          >
            {isUpdating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Đang cập nhật...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" />
                Cập nhật ghi chú
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
