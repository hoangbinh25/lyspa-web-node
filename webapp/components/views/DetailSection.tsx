import type { LucideIcon } from "lucide-react"

interface InfoFieldProps {
  label: string
  value: string
}

interface DetailSectionProps {
  title: string
  icon: LucideIcon
  fields: InfoFieldProps[]
}

export const DetailSection = ({ title, icon: Icon, fields }: DetailSectionProps) => {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-2.5">
      <div className="mb-1.5 flex items-center gap-1.5">
        <Icon className="h-3.5 w-3.5 text-blue-600" />
        <h4 className="text-[11px] font-semibold text-slate-700">{title}</h4>
      </div>
      <div className="space-y-1">
        {fields.map((field, index) => (
          <div key={index} className="flex items-start justify-between gap-2 text-[11px]">
            <span className="shrink-0 text-slate-500">{field.label}</span>
            <span className="truncate text-right font-medium leading-4 text-slate-900">{field.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
