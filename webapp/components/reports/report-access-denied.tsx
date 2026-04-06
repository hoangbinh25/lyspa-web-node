"use client"

import { Lock } from "lucide-react"

export function ReportAccessDenied() {
  return (
    <div className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-center">
      <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-600">
        <Lock className="h-7 w-7" />
      </div>
      <h2 className="text-lg font-semibold text-slate-900">Không có quyền truy cập</h2>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        Tài khoản hiện tại chưa được cấp quyền xem báo cáo này.
      </p>
    </div>
  )
}
