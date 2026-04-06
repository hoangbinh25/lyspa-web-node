"use client"

import type { IServiceListItem } from "@/lib/api/service"
import { useGetServiceList } from "@/queries/service"
import { DotLoading } from "../ui/dot-loading"
import { ServiceItem } from "./service-item"
import { Input } from "@/components/ui/input"
import { Search } from "lucide-react"
import { useState, useMemo } from "react"

export const ServiceList = ({
  onAdd,
  gridClassName,
}: {
  onAdd?: (service: IServiceListItem) => void
  gridClassName?: string
}) => {
  const [searchTerm, setSearchTerm] = useState("")

  const { data: serviceData, isLoading } = useGetServiceList({
    page_size: 20,
    page_index: 1,
  })

  const services = serviceData?.pages.flatMap((page) => page.items) || []

  const filteredServices = useMemo(() => {
    if (!searchTerm.trim()) return services

    const lowerSearch = searchTerm.toLowerCase()
    return services.filter(
      (service) =>
        service.name.toLowerCase().includes(lowerSearch) || service.code?.toLowerCase().includes(lowerSearch),
    )
  }, [services, searchTerm])

  return (
    <div className="w-full h-full flex flex-col">
      <div className="flex-shrink-0 p-4 bg-white/80 backdrop-blur-sm border-b border-gray-100">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Tìm kiếm dịch vụ theo tên hoặc mã"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 text-sm"
          />
        </div>
      </div>

      <div className="flex-1 overflow-auto p-4">
        {isLoading ? (
          <DotLoading />
        ) : filteredServices.length > 0 ? (
          <div className={`grid ${gridClassName ?? "grid-cols-1 lg:grid-cols-2 xl:grid-cols-3"} gap-3`}>
            {filteredServices.map((service) => {
              if (!service) return null
              return <ServiceItem key={`${service.id}-${service.name}`} item={service} onAdd={onAdd} />
            })}
          </div>
        ) : (
          <div className="text-center text-sm text-gray-500 py-8">Không tìm thấy dịch vụ nào</div>
        )}
      </div>
    </div>
  )
}
