"use client"

import { useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useCreateCoupon } from "@/queries/promotion"
import { queryClient } from "@/queries"
import { toast } from "sonner"
import { Ticket, AlertCircle } from "lucide-react"
import { NumberInput } from "../ui/number-input"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"

interface CreateCouponModalProps {
  isOpen: boolean
  onClose: () => void
  promotionProgramId: number
}

const couponSchema = z
  .object({
    quantity: z.coerce.number().min(1, "Số lượng phải lớn hơn 0"),
    prefix: z
      .string()
      .min(1, "Vui lòng nhập tiền tố")
      .regex(/^[A-Z0-9]+$/, "Tiền tố chỉ được chứa chữ IN HOA và số (VD: SUM25, TETSALE)"),
    suffix: z
      .string()
      .min(1, "Vui lòng nhập hậu tố")
      .regex(/^[A-Z]+$/, "Hậu tố chỉ được chứa chữ IN HOA (VD: WEB, APP)"),
  })
  .refine((data) => data.prefix.length + data.suffix.length > 6, {
    message: "Tổng ký tự bắt đầu và kết thúc phải lớn hơn 6",
    path: ["suffix"],
  })

type CouponFormValues = z.infer<typeof couponSchema>

export function CreateCouponModal({ isOpen, onClose, promotionProgramId }: CreateCouponModalProps) {
  const { mutate: createCoupon, isPending } = useCreateCoupon()

  const form = useForm<CouponFormValues>({
    resolver: zodResolver(couponSchema),
    defaultValues: {
      quantity: 1,
      prefix: "",
      suffix: "",
    },
  })

  useEffect(() => {
    if (isOpen) {
      form.reset({
        quantity: 1,
        prefix: "",
        suffix: "",
      })
    }
  }, [form, isOpen])

  const handleSubmit = (values: CouponFormValues) => {
    createCoupon(
      {
        promotion_program_id: promotionProgramId,
        quantity: values.quantity,
        prefix: values.prefix,
        suffix: values.suffix,
      },
      {
        onSuccess: () => {
          toast.success(`Tạo thành công ${values.quantity} coupon`)
          queryClient.invalidateQueries({ queryKey: ["promotion-list"] })
          queryClient.invalidateQueries({ queryKey: ["promotion-detail"] })
          onClose()
          form.reset({ quantity: 1, prefix: "", suffix: "" })
        },
        onError: (error: any) => {
          toast.error(error?.message || "Tạo coupon thất bại")
        },
      },
    )
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
              <Ticket className="w-4 h-4 text-white" />
            </div>
            Tạo mã Coupon
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-5 mt-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-xs font-semibold text-blue-900 mb-1">
              Định dạng: {"{PREFIX}"}-{"{RANDOM}"}-{"{SUFFIX}"}
            </p>
            <ul className="text-xs text-blue-700 space-y-0.5 ml-4">
              <li>
                <strong>PREFIX</strong>: Ký tự bất đầu (VD: SUM25, TETSALE)
              </li>
              <li>
                <strong>RANDOM</strong>: Chuỗi ký tự ngẫu nhiên từ 10 ký tự trở lên (A-Z, 0-9)
              </li>
              <li>
                <strong>SUFFIX</strong>: Thứ tự kế thúc (VD: WEB, APP)
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <Label htmlFor="quantity" className="text-sm font-medium text-gray-700">
              Số lượng <span className="text-red-500">*</span>
            </Label>
            <Controller
              name="quantity"
              control={form.control}
              render={({ field }) => (
                <NumberInput
                  value={field.value}
                  onChange={(value) => field.onChange(value)}
                  placeholder="Nhập số lượng mã giảm giá"
                  min={1}
                  required
                />
              )}
            />
            {form.formState.errors.quantity && (
              <p className="text-xs text-red-600">{form.formState.errors.quantity.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="prefix" className="text-sm font-medium text-gray-700">
              Tiền tố <span className="text-red-500">*</span>
            </Label>
            <Input
              id="prefix"
              type="text"
              {...form.register("prefix", {
                setValueAs: (value) => (value ? String(value).toUpperCase() : ""),
              })}
              placeholder="VD: SUM25, TETSALE"
              className="h-10 border-gray-200 focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
            />
            {form.formState.errors.prefix ? (
              <p className="text-xs text-red-600">{form.formState.errors.prefix.message}</p>
            ) : (
              <p className="text-xs text-gray-500">Chỉ chữ IN HOA và số</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="suffix" className="text-sm font-medium text-gray-700">
              Hậu tố <span className="text-red-500">*</span>
            </Label>
            <Input
              id="suffix"
              type="text"
              {...form.register("suffix", {
                setValueAs: (value) => (value ? String(value).toUpperCase() : ""),
              })}
              placeholder="VD: WEB, APP"
              className="h-10 border-gray-200 focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
            />
            {form.formState.errors.suffix ? (
              <p className="text-xs text-red-600">{form.formState.errors.suffix.message}</p>
            ) : (
              <p className="text-xs text-gray-500">Chỉ chữ IN HOA</p>
            )}
          </div>

          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
              <div className="space-y-1 text-xs text-red-700">
                <p className="font-semibold">Lưu ý quan trọng:</p>
                <ul className="space-y-0.5 ml-4 list-disc">
                  <li>MÃ voucher không được trùng trên danh sách voucher</li>
                  <li>Khi mới tạo mã voucher sẽ có stt chưa sử dụng</li>
                  <li>Sau khi áp dụng mã voucher thành công cho khách thì mã đó đổi sang trạng thái đã sử dụng</li>
                  <li>Mỗi mã chỉ được sử dụng 1 lần duy nhất, nếu apply lần 2 sẽ cảnh báo mã đã sử dụng</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-3 border border-blue-100">
            <p className="text-xs text-gray-600">
              <span className="font-semibold">Ví dụ:</span> Với tiền tố "SALE", độ dài 6, hậu tố "WEB", mã sẽ có dạng:{" "}
              <span className="font-mono font-semibold text-blue-700">SALE-A1B2C3-WEB</span>
            </p>
          </div>

          <div className="flex gap-3 pt-4 border-t">
            <Button
              type="button"
              onClick={onClose}
              className="flex-1 h-10 bg-white text-gray-700 border border-gray-200 hover:bg-gray-50"
              disabled={isPending}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              className="flex-1 h-10 bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700"
              disabled={isPending}
            >
              {isPending ? "Đang tạo..." : "Tạo Coupon"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
