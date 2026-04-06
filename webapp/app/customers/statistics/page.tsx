"use client"

import { CustomerStatistics } from "@/components/views/CustomerStatistics"
import { useRouter } from "next/navigation"

export default function CustomerStatisticsPage() {
  const router = useRouter()

  return <CustomerStatistics onBack={() => router.push("/customers")} />
}
