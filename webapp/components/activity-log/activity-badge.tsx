import { type IconColor, IconColorMap } from "@/lib/api/activity-log";

interface ActivityBadgeProps {
    color: IconColor;
    label: string;
    className?: string;
}

export function ActivityBadge({ color, label, className = "" }: ActivityBadgeProps) {
    const bgColorClass = {
        green: "bg-green-100 text-green-700 border-green-200",
        blue: "bg-blue-100 text-blue-700 border-blue-200",
        red: "bg-red-100 text-red-700 border-red-200",
        gray: "bg-gray-100 text-gray-700 border-gray-200",
    }[color];

    const dotColor = IconColorMap[color];

    return (
        <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${bgColorClass} ${className}`}
        >
            <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: dotColor }}
            />
            {label}
        </span>
    );
}
