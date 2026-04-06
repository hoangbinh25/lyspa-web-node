"use client";

import { useState, useMemo } from "react";
import { useActivityLogs } from "@/queries/activity-log";
import {
    ActivityType,
    ActivityTypeLabels,
    ActivityTypeColors,
} from "@/lib/api/activity-log";
import { Button } from "@/components/ui/button";
import { DateInputPicker } from "@/components/ui/date-input-picker";
import { Input } from "@/components/ui/input";
import {
    Search,
    Filter,
    ChevronDown,
    Activity,
    RefreshCw,
    CreditCard,
    PackagePlus,
    XCircle,
    UserPlus,
    CheckCircle2,
    FileText,
    User,
    Clock,
    Link,
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import { ProtectedRoute } from "@/components/auth/protected-route";

export default function ActivityLogPage() {
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedType, setSelectedType] = useState<ActivityType | null>(null);
    const [dateRange, setDateRange] = useState<{
        from?: string;
        to?: string;
    }>({});
    const [showFilters, setShowFilters] = useState(false);

    const queryParams = useMemo(
        () => ({
            created_by: searchTerm || undefined,
            type: selectedType || undefined,
            from_date: dateRange.from,
            to_date: dateRange.to,
            page_size: 30,
        }),
        [searchTerm, selectedType, dateRange]
    );

    const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage, refetch } =
        useActivityLogs(queryParams);

    const logs = useMemo(
        () => data?.pages?.flatMap((page) => page.items) || [],
        [data]
    );

    const totalCount = data?.pages?.[0]?.total_count || 0;

    const getActivityIcon = (type: ActivityType, color: string) => {
        const iconProps = { className: "w-5 h-5", style: { color } };

        const iconMap = {
            [ActivityType.Payment]: <CreditCard {...iconProps} />,
            [ActivityType.OrderCreated]: <PackagePlus {...iconProps} />,
            [ActivityType.OrderCancelled]: <XCircle {...iconProps} />,
            [ActivityType.CustomerRegistered]: <UserPlus {...iconProps} />,
            [ActivityType.ServiceCompleted]: <CheckCircle2 {...iconProps} />,
            [ActivityType.Other]: <FileText {...iconProps} />,
        };
        return iconMap[type] || <FileText {...iconProps} />;
    };

    const formatDate = (dateString: string) => {
        try {
            return formatDistanceToNow(new Date(dateString), {
                addSuffix: true,
                locale: vi,
            });
        } catch {
            return dateString;
        }
    };

    return (
        <ProtectedRoute requiredRoles={["Admin", "Manager"]}>
            <div className="min-h-screen bg-gray-50">
                <div className="max-w-7xl mx-auto p-4 lg:p-6">
                    {/* Compact Header */}
                    <div className="mb-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                                    <Activity className="w-5 h-5 text-blue-600" />
                                </div>
                                <div>
                                    <h1 className="text-xl font-bold text-gray-900">
                                        Nhật Ký Hoạt Động
                                    </h1>
                                    <p className="text-xs text-gray-500">
                                        {totalCount.toLocaleString()} hoạt động
                                    </p>
                                </div>
                            </div>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => refetch()}
                                className="gap-2"
                            >
                                <RefreshCw className="w-4 h-4" />
                                Làm mới
                            </Button>
                        </div>
                    </div>

                    {/* Compact Filters */}
                    <div className="bg-white rounded-lg border border-gray-200 shadow-sm mb-4">
                        <div className="p-3">
                            <div className="flex flex-col lg:flex-row gap-2">
                                {/* Search */}
                                <div className="flex-1 relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                    <Input
                                        placeholder="Tìm kiếm theo người thực hiện..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="pl-10 h-9 text-sm"
                                    />
                                </div>

                                {/* Type Filter */}
                                <select
                                    value={selectedType || ""}
                                    onChange={(e) =>
                                        setSelectedType(
                                            e.target.value ? Number(e.target.value) as ActivityType : null
                                        )
                                    }
                                    className="px-3 py-2 h-9 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                >
                                    <option value="">Tất cả loại</option>
                                    {Object.entries(ActivityTypeLabels).map(([key, label]) => (
                                        <option key={key} value={key}>
                                            {label}
                                        </option>
                                    ))}
                                </select>

                                {/* Advanced Filters Toggle */}
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setShowFilters(!showFilters)}
                                    className="gap-2 h-9"
                                >
                                    <Filter className="w-4 h-4" />
                                    <ChevronDown
                                        className={`w-4 h-4 transition-transform ${showFilters ? "rotate-180" : ""
                                            }`}
                                    />
                                </Button>
                            </div>

                            {/* Advanced Filters */}
                            {showFilters && (
                                <div className="mt-3 pt-3 border-t border-gray-200">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1">
                                                Từ ngày
                                            </label>
                                            <DateInputPicker
                                                value={dateRange.from ? new Date(dateRange.from) : null}
                                                onChange={(date) =>
                                                    setDateRange((prev) => ({
                                                        ...prev,
                                                        from: date ? format(date, "yyyy-MM-dd") : undefined,
                                                    }))
                                                }
                                                inputClassName="h-9 text-sm w-full justify-between"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1">
                                                Đến ngày
                                            </label>
                                            <DateInputPicker
                                                value={dateRange.to ? new Date(dateRange.to) : null}
                                                onChange={(date) =>
                                                    setDateRange((prev) => ({
                                                        ...prev,
                                                        to: date ? format(date, "yyyy-MM-dd") : undefined,
                                                    }))
                                                }
                                                inputClassName="h-9 text-sm w-full justify-between"
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Activity List */}
                    <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
                        {isLoading ? (
                            <div className="p-12 text-center">
                                <div className="inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
                                <p className="mt-4 text-sm text-gray-600">Đang tải...</p>
                            </div>
                        ) : logs.length === 0 ? (
                            <div className="p-12 text-center">
                                <Activity className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                                <p className="text-sm text-gray-600">Không có hoạt động nào</p>
                            </div>
                        ) : (
                            <>
                                <div className="divide-y divide-gray-100">
                                    {logs.map((log) => (
                                        <div
                                            key={log.id}
                                            className="p-3 hover:bg-gray-50 transition-colors"
                                        >
                                            <div className="flex gap-3">
                                                {/* Icon */}
                                                <div
                                                    className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 text-base"
                                                    style={{
                                                        backgroundColor: `${log.icon_color || ActivityTypeColors[log.type]
                                                            }15`,
                                                    }}
                                                >
                                                    {getActivityIcon(
                                                        log.type,
                                                        log.icon_color || ActivityTypeColors[log.type]
                                                    )}
                                                </div>

                                                {/* Content */}
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-start justify-between gap-2 mb-1">
                                                        <h3 className="font-semibold text-gray-900 text-sm leading-tight">
                                                            {log.title}
                                                        </h3>
                                                        <span
                                                            className="text-[10px] px-2 py-0.5 rounded-full font-medium whitespace-nowrap"
                                                            style={{
                                                                backgroundColor: `${log.icon_color || ActivityTypeColors[log.type]
                                                                    }15`,
                                                                color:
                                                                    log.icon_color || ActivityTypeColors[log.type],
                                                            }}
                                                        >
                                                            {ActivityTypeLabels[log.type]}
                                                        </span>
                                                    </div>

                                                    <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600">
                                                        <span className="flex items-center gap-1">
                                                            <User className="w-4 h-4" /> {log.created_by}
                                                        </span>
                                                        <span className="text-gray-300">•</span>
                                                        <span className="flex items-center gap-1">
                                                            <Clock className="w-4 h-4" /> {formatDate(log.created_date)}
                                                        </span>
                                                        {log.related_entity_type && log.related_id && (
                                                            <>
                                                                <span className="text-gray-300">•</span>
                                                                <span className="flex items-center gap-1">
                                                                    <Link className="w-4 h-4" /> {log.related_entity_type} #{log.related_id}
                                                                </span>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* Load More */}
                                {hasNextPage && (
                                    <div className="p-3 border-t border-gray-200">
                                        <Button
                                            onClick={() => fetchNextPage()}
                                            disabled={isFetchingNextPage}
                                            variant="outline"
                                            className="w-full"
                                            size="sm"
                                        >
                                            {isFetchingNextPage ? (
                                                <>
                                                    <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mr-2" />
                                                    Đang tải...
                                                </>
                                            ) : (
                                                "Xem thêm"
                                            )}
                                        </Button>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>
        </ProtectedRoute>
    );
}
