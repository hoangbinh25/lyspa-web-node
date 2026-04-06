"use client"

import type React from "react"

import { getCustomerBranchLabel, type Customer } from "@/lib/api/customers"
import { Download, Search } from "lucide-react"
import { Badge } from "../ui/badge"
import { Button } from "../ui/button"
import { Input } from "../ui/input"

export const CustomerList = ({
  customers,
  isLoadingCustomers,
  customersError,
  searchTerm,
  setSearchTerm,
  selectedCustomer,
  onSelectCustomer,
  handleScroll,
  isFetchingNextPage,
  filteredCustomers,
  onSearchTerm,
}: {
  customers: Customer[]
  isLoadingCustomers: boolean
  customersError: any
  searchTerm: string
  setSearchTerm: (term: string) => void
  selectedCustomer: number
  onSelectCustomer: (customerId: string) => void
  handleScroll: (e: React.UIEvent<HTMLDivElement>) => void
  isFetchingNextPage: boolean
  filteredCustomers: Customer[]
  onSearchTerm: (term: string) => void
}) => {
  return (
    <div className="flex w-[272px] shrink-0 flex-col rounded-lg border border-slate-200 bg-white shadow-sm xl:w-[284px]">
      <div className="border-b border-slate-200 p-2 flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 transform -translate-y-1/2 text-slate-400 w-3.5 h-3.5" />
            <Input
              placeholder="Tìm kiếm khách hàng"
              className="h-7 rounded-lg border-slate-300 bg-white pl-8 text-[12px] focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              value={searchTerm}
              onChange={(e) => onSearchTerm(e.target.value)}
            />
          </div>
          <Button
            size="sm"
            variant="outline"
            className="h-7 border-slate-300 bg-white px-2 text-[10px] font-medium text-slate-700 shadow-none hover:bg-slate-50"
            onClick={() => console.log(" Export customers clicked")}
          >
            <Download className="w-3 h-3 mr-1" />
            Xuất
          </Button>
        </div>
      </div>

      {/* Customer List */}
      <div
        className="flex-1 overflow-y-auto [scrollbar-width:thin] [scrollbar-color:rgb(156_163_175)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-slate-300/70 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-slate-400/70"
        onScroll={handleScroll}
      >
        <div className="space-y-1 p-1.5">
          {isLoadingCustomers ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-slate-500 text-sm">Đang tải...</div>
            </div>
          ) : customers.length === 0 ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-slate-500 text-sm">Không có khách hàng</div>
            </div>
          ) : customersError ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-red-500 text-sm">Lỗi tải dữ liệu</div>
            </div>
          ) : (
            <>
              {filteredCustomers.map((customer, index) => (
                <div
                  key={customer?.id + index}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg p-1.5 transition-all ${
                    selectedCustomer === index
                      ? "bg-blue-50 ring-1 ring-blue-200"
                      : "hover:bg-slate-50"
                  }`}
                  onClick={() => onSelectCustomer(customer.id)}
                >
                  <div
                    className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white"
                  style={{ backgroundColor: customer.bgColor }}
                >
                  {customer?.initials}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="truncate text-[12px] font-medium text-slate-900">{customer.name}</div>
                  <div className="truncate text-[10px] text-slate-500">{customer?.phone}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1">
                    <Badge
                      variant="secondary"
                      className="h-4 border border-blue-200 bg-blue-50 px-1.5 py-0 text-[8px] text-blue-700"
                    >
                      {getCustomerBranchLabel(customer)}
                    </Badge>
                    {(customer.groups?.slice(0, 2) || []).map((group) => (
                      <Badge key={group} variant="secondary" className="h-4 px-1.5 py-0 text-[8px]">
                        {group}
                      </Badge>
                    ))}
                    {customer.groups && customer.groups.length > 2 && (
                      <Badge variant="secondary" className="h-4 px-1.5 py-0 text-[8px]">
                        +{customer.groups.length - 2}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {isFetchingNextPage && (
              <div className="flex items-center justify-center py-3">
                  <div className="text-slate-500 text-xs">Đang tải thêm...</div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
