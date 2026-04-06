"use client"

import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { ShieldAlert, ArrowLeft, Home } from "lucide-react"

export default function ForbiddenPage() {
  const router = useRouter()

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-orange-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full text-center">
        <div className="bg-white rounded-2xl shadow-2xl p-8 border border-red-100">
          {/* Icon */}
          <div className="w-20 h-20 bg-gradient-to-r from-red-500 to-orange-500 rounded-full mx-auto mb-6 flex items-center justify-center">
            <ShieldAlert className="h-10 w-10 text-white" />
          </div>

          {/* Title */}
          <h1 className="text-4xl font-bold text-gray-800 mb-2">403</h1>
          <h2 className="text-xl font-semibold text-gray-700 mb-4">Truy cập bị từ chối</h2>

          {/* Message */}
          <p className="text-gray-600 mb-8">
            Bạn không có quyền truy cập vào trang này. Vui lòng liên hệ quản trị viên nếu bạn cho rằng đây là lỗi.
          </p>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button onClick={() => router.back()} variant="outline" className="flex items-center justify-center gap-2">
              <ArrowLeft className="h-4 w-4" />
              Quay lại
            </Button>
            <Button
              onClick={() => router.push("/")}
              className="flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700"
            >
              <Home className="h-4 w-4" />
              Trang chủ
            </Button>
          </div>
        </div>

        {/* Additional info */}
        <p className="text-gray-500 text-sm mt-6">Mã lỗi: 403 Forbidden</p>
      </div>
    </div>
  )
}
