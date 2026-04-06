"use client"

import type { ApiCustomer, CustomerUpdateBody } from "@/lib/api/customers"
import { format } from "date-fns"
import type React from "react"
import { useEffect, useMemo, useState } from "react"
import { DateInputPicker } from "./ui/date-input-picker"
import { Input } from "./ui/input"
import { User, Phone, MapPin, Briefcase, CreditCard } from "lucide-react"
import { useVietnamProvinces, useVietnamWards } from "@/queries/vietnam"

export const CustomerForm = ({
  customerDetails,
  customerFormData,
  setCustomerFormData,
}: {
  customerDetails: ApiCustomer
  customerFormData: Partial<CustomerUpdateBody>
  setCustomerFormData: React.Dispatch<React.SetStateAction<Partial<CustomerUpdateBody>>>
}) => {
  const [selectedProvinceCode, setSelectedProvinceCode] = useState<number | undefined>(undefined)
  const [selectedWardCode, setSelectedWardCode] = useState<number | undefined>(undefined)
  const [provinceSearch, setProvinceSearch] = useState("")
  const [wardSearch, setWardSearch] = useState("")
  const { data: provincesData, isLoading: isLoadingProvinces } = useVietnamProvinces(provinceSearch)
  const { data: wardsData, isLoading: isLoadingWards } = useVietnamWards(selectedProvinceCode, wardSearch)
  const provinces = useMemo(() => provincesData || [], [provincesData])
  const wards = useMemo(() => wardsData || [], [wardsData])

  useEffect(() => {
    if (!customerFormData.nation) {
      setCustomerFormData((prev) => ({
        ...prev,
        nation: customerDetails?.nation || "VN",
      }))
    }
  }, [customerDetails?.nation, customerFormData.nation, setCustomerFormData])

  useEffect(() => {
    if (!selectedProvinceCode && customerDetails?.city && provinces.length > 0) {
      const match = provinces.find((province) => province.name.toLowerCase() === customerDetails.city.toLowerCase())
      if (match) {
        setSelectedProvinceCode(match.code)
      }
    }
  }, [customerDetails?.city, provinces, selectedProvinceCode])

  useEffect(() => {
    if (!selectedWardCode && customerDetails?.ward && wards.length > 0) {
      const match = wards.find((ward) => ward.name.toLowerCase() === customerDetails.ward.toLowerCase())
      if (match) {
        setSelectedWardCode(match.code)
      }
    }
  }, [customerDetails?.ward, selectedWardCode, wards])

  return (
    <div className="space-y-5">
      {/* Thông tin cơ bản */}
      <div className="bg-gradient-to-br from-blue-50/80 to-blue-100/40 rounded-lg p-5 border border-blue-200/60 shadow-sm">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-9 h-9 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center shadow-sm">
            <User className="w-4.5 h-4.5 text-white" />
          </div>
          <h3 className="text-sm font-semibold text-blue-900">Thông tin cơ bản</h3>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">
              Tên khách hàng <span className="text-red-500">*</span>
            </label>
            <Input
              required
              defaultValue={customerDetails?.full_name || ""}
              onChange={(e) =>
                setCustomerFormData((prev) => ({
                  ...prev,
                  full_name: e.target.value,
                }))
              }
              className="h-10 text-sm border-slate-300 focus:border-blue-500 focus:ring-blue-500/20 bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">Mã khách hàng</label>
            <Input
              required
              defaultValue={customerDetails?.code || ""}
              readOnly
              disabled
              className="h-10 text-sm bg-slate-50 border-slate-200 text-slate-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">Giới tính</label>
            <select
              onChange={(e) =>
                setCustomerFormData((prev) => ({
                  ...prev,
                  gender: Number(e.target.value),
                }))
              }
              defaultValue={customerDetails?.gender}
              className="w-full h-10 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 px-3 text-sm bg-white"
            >
              <option value="">Chọn giới tính</option>
              <option value={0}>Nam</option>
              <option value={1}>Nữ</option>
              <option value={2}>Khác</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">Ngày sinh</label>
            <DateInputPicker
              value={
                customerFormData.birth_date
                  ? new Date(customerFormData.birth_date)
                  : customerDetails?.birth_date
                    ? new Date(customerDetails.birth_date)
                    : null
              }
              onChange={(date) =>
                setCustomerFormData((prev) => ({
                  ...prev,
                  birth_date: date ? format(date, "yyyy-MM-dd") : "",
                }))
              }
              inputClassName="w-full h-10 text-sm border-slate-300 focus:border-blue-500 focus:ring-blue-500/20 bg-white justify-between"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">Chiều cao (cm)</label>
            <Input
              type="number"
              defaultValue={customerDetails?.height || 0}
              onChange={(e) =>
                setCustomerFormData((prev) => ({
                  ...prev,
                  height: Number(e.target.value),
                }))
              }
              className="h-10 text-sm border-slate-300 focus:border-blue-500 focus:ring-blue-500/20 bg-white"
              placeholder="0"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">Cân nặng (kg)</label>
            <Input
              type="number"
              defaultValue={customerDetails?.weight || 0}
              onChange={(e) =>
                setCustomerFormData((prev) => ({
                  ...prev,
                  weight: Number(e.target.value),
                }))
              }
              className="h-10 text-sm border-slate-300 focus:border-blue-500 focus:ring-blue-500/20 bg-white"
              placeholder="0"
            />
          </div>
        </div>
      </div>

      {/* Thông tin liên hệ */}
      <div className="bg-gradient-to-br from-emerald-50/80 to-emerald-100/40 rounded-lg p-5 border border-emerald-200/60 shadow-sm">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-9 h-9 bg-gradient-to-br from-emerald-600 to-emerald-700 rounded-lg flex items-center justify-center shadow-sm">
            <Phone className="w-4.5 h-4.5 text-white" />
          </div>
          <h3 className="text-sm font-semibold text-emerald-900">Thông tin liên hệ</h3>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">
              Số điện thoại <span className="text-red-500">*</span>
            </label>
            <Input
              required
              defaultValue={customerDetails?.phone_number || ""}
              onChange={(e) =>
                setCustomerFormData((prev) => ({
                  ...prev,
                  phone_number: e.target.value,
                }))
              }
              className="h-10 text-sm border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/20 bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">Email</label>
            <Input
              type="email"
              defaultValue={customerDetails?.email || ""}
              onChange={(e) =>
                setCustomerFormData((prev) => ({
                  ...prev,
                  email: e.target.value,
                }))
              }
              className="h-10 text-sm border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/20 bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">SĐT Zalo</label>
            <Input
              defaultValue={customerDetails?.zalo_number || ""}
              onChange={(e) =>
                setCustomerFormData((prev) => ({
                  ...prev,
                  zalo_number: e.target.value,
                }))
              }
              className="h-10 text-sm border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/20 bg-white"
              placeholder="Nhập số Zalo"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">Facebook</label>
            <Input
              defaultValue={customerDetails?.facebook || ""}
              onChange={(e) =>
                setCustomerFormData((prev) => ({
                  ...prev,
                  facebook: e.target.value,
                }))
              }
              className="h-10 text-sm border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/20 bg-white"
              placeholder="Nhập Facebook"
            />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-2">Website</label>
            <Input
              defaultValue={customerDetails?.web_site || ""}
              onChange={(e) =>
                setCustomerFormData((prev) => ({
                  ...prev,
                  web_site: e.target.value,
                }))
              }
              className="h-10 text-sm border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/20 bg-white"
              placeholder="Nhập website"
            />
          </div>
        </div>
      </div>

      {/* Địa chỉ */}
      <div className="bg-gradient-to-br from-violet-50/80 to-violet-100/40 rounded-lg p-5 border border-violet-200/60 shadow-sm">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-9 h-9 bg-gradient-to-br from-violet-600 to-violet-700 rounded-lg flex items-center justify-center shadow-sm">
            <MapPin className="w-4.5 h-4.5 text-white" />
          </div>
          <h3 className="text-sm font-semibold text-violet-900">Địa chỉ</h3>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">Tỉnh/Thành phố</label>
            <select
              value={selectedProvinceCode?.toString() || ""}
              onChange={(e) => {
                const nextCode = e.target.value ? Number(e.target.value) : undefined
                setSelectedProvinceCode(nextCode)
                setSelectedWardCode(undefined)
                setWardSearch("")
                const provinceName = provinces.find((province) => province.code === nextCode)?.name || ""
                setCustomerFormData((prev) => ({
                  ...prev,
                  city: provinceName,
                  ward: "",
                }))
              }}
              className="w-full h-10 border border-slate-300 rounded-md focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 px-3 text-sm bg-white"
            >
              <option value="">{isLoadingProvinces ? "Đang tải..." : "Chọn tỉnh/thành phố"}</option>
              {provinces.map((province) => (
                <option key={province.code} value={province.code}>
                  {province.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">Phường/Xã</label>
            <select
              value={selectedWardCode?.toString() || ""}
              onChange={(e) => {
                const nextCode = e.target.value ? Number(e.target.value) : undefined
                setSelectedWardCode(nextCode)
                const wardName = wards.find((ward) => ward.code === nextCode)?.name || ""
                setCustomerFormData((prev) => ({
                  ...prev,
                  ward: wardName,
                }))
              }}
              className="w-full h-10 border border-slate-300 rounded-md focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 px-3 text-sm bg-white disabled:bg-slate-50 disabled:text-slate-400"
              disabled={!selectedProvinceCode || isLoadingWards}
            >
              <option value="">
                {!selectedProvinceCode
                  ? "Chọn tỉnh/thành phố trước"
                  : isLoadingWards
                    ? "Đang tải..."
                    : "Chọn phường/xã"}
              </option>
              {wards.map((ward) => (
                <option key={ward.code} value={ward.code}>
                  {ward.name}
                </option>
              ))}
            </select>
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-2">Địa chỉ chi tiết</label>
            <Input
              defaultValue={customerDetails?.address_line || ""}
              onChange={(e) =>
                setCustomerFormData((prev) => ({
                  ...prev,
                  address_line: e.target.value,
                }))
              }
              className="h-10 text-sm border-slate-300 focus:border-violet-500 focus:ring-violet-500/20 bg-white"
              placeholder="Số nhà, tên đường..."
            />
          </div>
        </div>
      </div>

      {/* Thông tin công việc */}
      <div className="bg-gradient-to-br from-amber-50/80 to-amber-100/40 rounded-lg p-5 border border-amber-200/60 shadow-sm">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-9 h-9 bg-gradient-to-br from-amber-600 to-amber-700 rounded-lg flex items-center justify-center shadow-sm">
            <Briefcase className="w-4.5 h-4.5 text-white" />
          </div>
          <h3 className="text-sm font-semibold text-amber-900">Thông tin công việc</h3>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">Nghề nghiệp</label>
            <Input
              defaultValue={customerFormData.job_title || ""}
              onChange={(e) =>
                setCustomerFormData((prev) => ({
                  ...prev,
                  job_title: e.target.value,
                }))
              }
              className="h-10 text-sm border-slate-300 focus:border-amber-500 focus:ring-amber-500/20 bg-white"
              placeholder="Nhập nghề nghiệp"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">Công ty</label>
            <Input
              defaultValue={customerFormData.company_name || ""}
              onChange={(e) =>
                setCustomerFormData((prev) => ({
                  ...prev,
                  company_name: e.target.value,
                }))
              }
              className="h-10 text-sm border-slate-300 focus:border-amber-500 focus:ring-amber-500/20 bg-white"
              placeholder="Nhập tên công ty"
            />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-2">Mã số thuế</label>
            <Input
              defaultValue={customerDetails?.tax_number || ""}
              onChange={(e) =>
                setCustomerFormData((prev) => ({
                  ...prev,
                  tax_number: e.target.value,
                }))
              }
              className="h-10 text-sm border-slate-300 focus:border-amber-500 focus:ring-amber-500/20 bg-white"
              placeholder="Nhập mã số thuế"
            />
          </div>
        </div>
      </div>

      {/* Thẻ thành viên */}
      <div className="bg-gradient-to-br from-rose-50/80 to-rose-100/40 rounded-lg p-5 border border-rose-200/60 shadow-sm">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-9 h-9 bg-gradient-to-br from-rose-600 to-rose-700 rounded-lg flex items-center justify-center shadow-sm">
            <CreditCard className="w-4.5 h-4.5 text-white" />
          </div>
          <h3 className="text-sm font-semibold text-rose-900">Thẻ thành viên</h3>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-2">Mã thẻ</label>
          <Input
            defaultValue={customerDetails?.card_code || ""}
            onChange={(e) =>
              setCustomerFormData((prev) => ({
                ...prev,
                card_code: e.target.value,
              }))
            }
            className="h-10 text-sm border-slate-300 focus:border-rose-500 focus:ring-rose-500/20 bg-white"
            placeholder="Nhập mã thẻ thành viên"
          />
        </div>
      </div>
    </div>
  )
}
