"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { vi } from "date-fns/locale";
import {
    Calendar,
    Filter,
    RefreshCw,
    Search,
    Activity,
    ChevronDown,
    ChevronRight,
    ArrowUpRight,
    Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ActivityBadge } from "@/components/activity-log/activity-badge";
import { useActivityLogs } from "@/queries/activity-log";
import {
    ActivityTypeLabels,
    getDisplayActivityAction,
    getDisplayActivityTitle,
    getActivityTypeOptions,
    type IActivityLogItem,
    type IActivityLogResponse,
    sanitizeActivityText,
    translateEntityType,
    type IActivityLogParams,
    type ActivityType,
    getActivityLogHref,
    getActivityLogTargetLabel,
} from "@/lib/api/activity-log";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { useRouter } from "next/navigation";

export default function ActivityLogPage() {
    const router = useRouter();
    const activityTypeOptions = useMemo(() => getActivityTypeOptions(), []);
    const [filters, setFilters] = useState<IActivityLogParams>({
        pageIndex: 1,
        pageSize: 50,
    });
    const [expandedLogId, setExpandedLogId] = useState<number | null>(null);
    const [lastNonEmptyData, setLastNonEmptyData] = useState<IActivityLogResponse | null>(null);
    const deferredCreatedBy = useDeferredValue(filters.createdBy?.trim() ?? "");
    const selectedTypes = filters.types ?? [];
    const normalizedTypes =
        selectedTypes.length > 0 && selectedTypes.length < activityTypeOptions.length
            ? selectedTypes
            : undefined;
    const queryFilters = useMemo<IActivityLogParams>(
        () => ({
            ...filters,
            type: undefined,
            createdBy: deferredCreatedBy || undefined,
            types: normalizedTypes,
        }),
        [deferredCreatedBy, filters, normalizedTypes]
    );

    const { data, isLoading, refetch, isFetching } = useActivityLogs(queryFilters);
    useEffect(() => {
        if (data && data.items.length > 0) {
            setLastNonEmptyData(data);
        }
    }, [data]);

    const displayData = useMemo<IActivityLogResponse | undefined>(() => {
        if (isFetching && data && data.items.length === 0 && lastNonEmptyData) {
            return lastNonEmptyData;
        }

        return data;
    }, [data, isFetching, lastNonEmptyData]);

    const hasActiveFilters = Boolean(
        filters.fromDate || filters.toDate || normalizedTypes?.length || filters.createdBy?.trim()
    );
    const activeFilterCount = useMemo(
        () =>
            [
                filters.fromDate,
                filters.toDate,
                normalizedTypes?.length ? "types" : undefined,
                filters.createdBy?.trim(),
            ].filter(Boolean).length,
        [filters.createdBy, filters.fromDate, filters.toDate, normalizedTypes]
    );

    const handleFilterChange = (key: keyof IActivityLogParams, value: any) => {
        setFilters((prev) => ({
            ...prev,
            [key]: value,
            pageIndex: 1, // Reset to first page when filters change
        }));
    };

    const handleReset = () => {
        setFilters({
            pageIndex: 1,
            pageSize: 50,
        });
    };

    const handleActivityTypeToggle = (type: ActivityType) => {
        setFilters((prev) => {
            const currentTypes = prev.types ?? [];
            const nextTypes = currentTypes.includes(type)
                ? currentTypes.filter((item) => item !== type)
                : [...currentTypes, type];

            return {
                ...prev,
                types:
                    nextTypes.length === 0 || nextTypes.length === activityTypeOptions.length
                        ? undefined
                        : nextTypes,
                pageIndex: 1,
            };
        });
    };

    const handleShowAllTypes = () => {
        setFilters((prev) => ({
            ...prev,
            types: undefined,
            pageIndex: 1,
        }));
    };

    const selectedTypeOptions = useMemo(
        () => activityTypeOptions.filter((option) => selectedTypes.includes(option.value)),
        [activityTypeOptions, selectedTypes]
    );
    const activityTypeSummary = useMemo(() => {
        if (!normalizedTypes?.length) {
            return "Xem tất cả hoạt động";
        }

        if (selectedTypeOptions.length === 1) {
            return selectedTypeOptions[0].label;
        }

        return `${selectedTypeOptions.length} loại hoạt động`;
    }, [normalizedTypes, selectedTypeOptions]);

    const formatDate = (dateString: string) => {
        try {
            return format(new Date(dateString), "dd/MM/yyyy HH:mm", { locale: vi });
        } catch {
            return dateString;
        }
    };
    const resolveTitle = (log: IActivityLogItem) => getDisplayActivityTitle(log);
    const resolveActionText = (log: IActivityLogItem) => getDisplayActivityAction(log);
    const resolveIconColor = (log: IActivityLogItem) =>
        log.iconColorHex
            ? log.iconColorHex
            : log.iconColor === "green"
                ? "#10b981"
                : log.iconColor === "blue"
                    ? "#3b82f6"
                    : log.iconColor === "red"
                        ? "#ef4444"
                        : "#6b7280";

    const toReadableAction = (log: IActivityLogItem) => {
        const action = resolveActionText(log).trim();
        if (!action) return "thực hiện thao tác";
        return action.charAt(0).toLowerCase() + action.slice(1);
    };

    const getReadableHeadline = (log: IActivityLogItem) => {
        const actor = log.createdBy || "Hệ thống";
        const action = toReadableAction(log);
        return `${actor} đã ${action}`;
    };

    const getRawFallbackDetail = (log: IActivityLogItem) => {
        const raw = typeof log.data === "string" ? log.data.trim() : "";
        if (!raw || raw.startsWith("{") || raw.startsWith("[")) {
            return "";
        }

        return sanitizeActivityText(raw);
    };

    const getDetailLines = (log: IActivityLogItem) => {
        const detailText =
            sanitizeActivityText(log.detailSummary) || getRawFallbackDetail(log);
        if (!detailText) {
            return [];
        }

        return detailText
            .split(/\n+|•|\.\s+|;\s+/g)
            .map((line: string) =>
                line
                    .trim()
                    .replace(/^[-*]\s*/, "")
                    .replace(/\.+$/, "")
            )
            .filter(Boolean);
    };

    const getContextInfo = (log: IActivityLogItem) => {
        const items = [
            log.orderCode ? { label: "Đơn hàng", value: log.orderCode } : null,
            log.customerName ? { label: "Khách hàng", value: log.customerName } : null,
            log.branchName ? { label: "Cơ sở", value: log.branchName } : null,
            log.employeeName ? { label: "Nhân viên", value: log.employeeName } : null,
            log.productName ? { label: "Sản phẩm", value: log.productName } : null,
            log.relatedEntityType
                ? {
                    label: "Đối tượng",
                    value: `${translateEntityType(log.relatedEntityType)}${log.relatedId ? ` #${log.relatedId}` : ""}`,
                }
                : null,
        ].filter(
            (item): item is { label: string; value: string } => item !== null
        );

        return items;
    };

    const getMetaInfo = (log: IActivityLogItem) => [
        {
            label: "Người thực hiện",
            value: log.createdBy || "Hệ thống",
        },
        {
            label: "Thời gian",
            value: formatDate(log.createdDate),
        },
        {
            label: "Loại hoạt động",
            value: ActivityTypeLabels[log.type] || "Khác",
        },
    ];

    const getPreviewText = (log: IActivityLogItem, detailLines: string[]) => {
        if (detailLines.length > 0) {
            return detailLines[0];
        }

        return sanitizeActivityText(log.detailSummary) || getRawFallbackDetail(log);
    };

    const handleNavigateToLogTarget = (
        event: React.MouseEvent<HTMLButtonElement>,
        href: string
    ) => {
        event.stopPropagation();
        router.push(href);
    };

    return (
        <ProtectedRoute requiredRoles={["Admin", "Manager"]}>
            <div className="flex-1 overflow-auto bg-gradient-to-br from-slate-50 via-white to-slate-100 p-3 md:p-4">
                <div className="mx-auto max-w-[1500px]">
                    <div className="grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)] 2xl:grid-cols-[340px_minmax(0,1fr)]">
                        <aside className="space-y-4 xl:sticky xl:top-4 xl:self-start">
                            <Card className="overflow-hidden border-slate-200 shadow-sm">
                                <CardContent className="p-0">
                                    <div className="border-b border-slate-200 bg-gradient-to-br from-blue-600 via-blue-500 to-cyan-500 px-5 py-5 text-white">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex min-w-0 items-start gap-3">
                                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm">
                                                    <Activity className="h-6 w-6" />
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <h1 className="text-[26px] font-bold tracking-tight">
                                                            Nhật ký hoạt động
                                                        </h1>
                                                        {displayData && (
                                                            <span className="inline-flex items-center rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold text-white/95">
                                                                {displayData.totalCount} hoạt động
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="mt-1 text-sm leading-5 text-white/85">
                                                        Theo dõi thay đổi mới nhất và truy vết thao tác trong hệ thống.
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-px bg-slate-200">
                                        <div className="bg-white px-4 py-3">
                                            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                                                Trang hiện tại
                                            </div>
                                            <div className="mt-1 text-lg font-semibold text-slate-900">
                                                {displayData?.pageIndex || filters.pageIndex || 1}
                                            </div>
                                        </div>
                                        <div className="bg-white px-4 py-3">
                                            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                                                Bộ lọc
                                            </div>
                                            <div className="mt-1 text-lg font-semibold text-slate-900">
                                                {activeFilterCount}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-3 px-4 py-4">
                                        <Button
                                            onClick={() => refetch()}
                                            disabled={isFetching}
                                            className="h-10 w-full bg-blue-600 hover:bg-blue-700"
                                        >
                                            <RefreshCw
                                                className={`mr-2 h-4 w-4 ${isFetching ? "animate-spin" : ""}`}
                                            />
                                            Làm mới dữ liệu
                                        </Button>
                                        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-600">
                                            {hasActiveFilters ? (
                                                <span>
                                                    Đang áp dụng{" "}
                                                    <span className="font-semibold text-slate-900">
                                                        {activeFilterCount}
                                                    </span>{" "}
                                                    điều kiện lọc để thu hẹp danh sách hoạt động.
                                                </span>
                                            ) : (
                                                <span>
                                                    Chưa có bộ lọc nào được áp dụng. Danh sách đang hiển thị toàn bộ bản ghi gần nhất.
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="border-slate-200 shadow-sm">
                                <CardContent className="p-4">
                                    <div className="mb-4 flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                                            <Filter className="h-4 w-4" />
                                            Bộ lọc nhanh
                                        </div>
                                        <Button
                                            onClick={handleReset}
                                            variant="outline"
                                            size="sm"
                                            className="h-8 px-3 text-slate-700"
                                        >
                                            Xóa bộ lọc
                                        </Button>
                                    </div>

                                    <div className="space-y-3">
                                        <div className="space-y-1.5">
                                            <label className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                                                Từ ngày
                                            </label>
                                            <div className="relative">
                                                <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 transform text-gray-400" />
                                                <Input
                                                    type="date"
                                                    value={filters.fromDate || ""}
                                                    onChange={(e) =>
                                                        handleFilterChange("fromDate", e.target.value)
                                                    }
                                                    className="h-10 pl-9"
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-1.5">
                                            <label className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                                                Đến ngày
                                            </label>
                                            <div className="relative">
                                                <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 transform text-gray-400" />
                                                <Input
                                                    type="date"
                                                    value={filters.toDate || ""}
                                                    onChange={(e) =>
                                                        handleFilterChange("toDate", e.target.value)
                                                    }
                                                    className="h-10 pl-9"
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-1.5">
                                            <label className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                                                Loại hoạt động
                                            </label>
                                            <Popover>
                                                <PopoverTrigger asChild>
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        className="h-auto min-h-10 w-full justify-between px-3 py-2 text-left text-sm font-normal"
                                                    >
                                                        <span className="truncate">{activityTypeSummary}</span>
                                                        <ChevronDown className="ml-2 h-4 w-4 shrink-0 text-slate-500" />
                                                    </Button>
                                                </PopoverTrigger>
                                                <PopoverContent
                                                    align="start"
                                                    className="w-[var(--radix-popover-trigger-width)] p-0"
                                                >
                                                    <div className="border-b border-slate-100 p-2">
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            className="h-9 w-full justify-start px-2 text-sm font-medium text-slate-700"
                                                            onClick={handleShowAllTypes}
                                                        >
                                                            <span className="mr-2 inline-flex h-4 w-4 items-center justify-center">
                                                                {!normalizedTypes?.length && <Check className="h-4 w-4 text-blue-600" />}
                                                            </span>
                                                            Xem tất cả
                                                        </Button>
                                                    </div>
                                                    <div className="max-h-72 space-y-1 overflow-y-auto p-2">
                                                        {activityTypeOptions.map((option) => {
                                                            const isChecked = selectedTypes.includes(option.value);

                                                            return (
                                                                <label
                                                                    key={option.value}
                                                                    className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm text-slate-700 transition-colors hover:bg-slate-50"
                                                                >
                                                                    <Checkbox
                                                                        checked={isChecked}
                                                                        onCheckedChange={() =>
                                                                            handleActivityTypeToggle(option.value)
                                                                        }
                                                                    />
                                                                    <span className="flex-1">{option.label}</span>
                                                                </label>
                                                            );
                                                        })}
                                                    </div>
                                                </PopoverContent>
                                            </Popover>
                                            <div className="flex min-h-6 flex-wrap gap-1.5">
                                                {!normalizedTypes?.length ? (
                                                    <Badge
                                                        variant="outline"
                                                        className="rounded-full border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700"
                                                    >
                                                        Xem tất cả
                                                    </Badge>
                                                ) : (
                                                    <>
                                                        {selectedTypeOptions.slice(0, 2).map((option) => (
                                                            <Badge
                                                                key={option.value}
                                                                variant="outline"
                                                                className="rounded-full px-2 py-0.5 text-[11px] font-medium text-slate-700"
                                                            >
                                                                {option.label}
                                                            </Badge>
                                                        ))}
                                                        {selectedTypeOptions.length > 2 && (
                                                            <Badge
                                                                variant="outline"
                                                                className="rounded-full px-2 py-0.5 text-[11px] font-medium text-slate-700"
                                                            >
                                                                +{selectedTypeOptions.length - 2} loại
                                                            </Badge>
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                        </div>

                                        <div className="space-y-1.5">
                                            <label className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                                                Người thực hiện
                                            </label>
                                            <div className="relative">
                                                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 transform text-gray-400" />
                                                <Input
                                                    type="text"
                                                    placeholder="Tìm theo tên..."
                                                    value={filters.createdBy || ""}
                                                    onChange={(e) =>
                                                        handleFilterChange("createdBy", e.target.value)
                                                    }
                                                    className="h-10 pl-9"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </aside>

                        <Card className="min-w-0 border-slate-200 shadow-sm">
                            <CardHeader className="px-4 py-3">
                                <div className="flex flex-col gap-3 border-b border-slate-100 pb-3 sm:flex-row sm:items-end sm:justify-between">
                                    <div className="min-w-0">
                                        <CardTitle className="text-base font-semibold text-slate-900">
                                            Danh sách hoạt động
                                        </CardTitle>
                                        <p className="mt-1 text-sm text-slate-500">
                                            Hiển thị theo thời gian gần nhất, mở từng bản ghi để xem chi tiết thay đổi.
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2 text-xs">
                                        {displayData && (
                                            <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-600">
                                                {displayData.totalCount} bản ghi
                                            </span>
                                        )}
                                        {hasActiveFilters && (
                                            <span className="rounded-full bg-blue-50 px-2.5 py-1 font-medium text-blue-700">
                                                {activeFilterCount} bộ lọc đang bật
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="px-4 pb-4 pt-0">
                            {!displayData && isLoading ? (
                                <div className="flex min-h-[560px] items-center justify-center py-12">
                                    <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
                                </div>
                            ) : !displayData || displayData.items.length === 0 ? (
                                <div className="flex min-h-[560px] items-center justify-center py-12 text-center text-gray-500">
                                  <div>
                                    <Activity className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                                    <p className="text-lg font-medium">Không có hoạt động nào</p>
                                    <p className="text-sm mt-1">
                                        Thử thay đổi bộ lọc để xem thêm kết quả
                                    </p>
                                  </div>
                                </div>
                            ) : (
                                <div className="relative min-h-[560px] space-y-1.5">
                                    {isFetching && (
                                        <div className="sticky top-0 z-10 flex justify-end pb-1">
                                            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/95 px-2.5 py-1 text-[11px] font-medium text-slate-600 shadow-sm backdrop-blur">
                                                <RefreshCw className="h-3.5 w-3.5 animate-spin text-blue-600" />
                                                Đang cập nhật kết quả
                                            </div>
                                        </div>
                                    )}
                                    {displayData.items.map((log: IActivityLogItem) => {
                                        const isExpanded = expandedLogId === log.id;
                                        const metaInfo = getMetaInfo(log);
                                        const contextInfo = getContextInfo(log);
                                        const detailLines = getDetailLines(log);
                                        const previewText = getPreviewText(log, detailLines);
                                        const compactContextInfo = contextInfo.slice(0, 3);
                                        const targetHref = getActivityLogHref(log);
                                        const targetLabel = getActivityLogTargetLabel(log);
                                        const extraDetailCount = Math.max(
                                            0,
                                            detailLines.length - (detailLines.length > 0 ? 1 : 0)
                                        );

                                        return (
                                            <Collapsible
                                                key={log.id}
                                                open={isExpanded}
                                                onOpenChange={(open) =>
                                                    setExpandedLogId(open ? log.id : null)
                                                }
                                            >
                                                <div className="rounded-lg border border-slate-200 bg-white transition-shadow hover:shadow-sm">
                                                    <CollapsibleTrigger asChild>
                                                        <div
                                                            role="button"
                                                            tabIndex={0}
                                                            className="w-full px-3 py-2.5 text-left focus:outline-none"
                                                            onKeyDown={(event) => {
                                                                if (event.key === "Enter" || event.key === " ") {
                                                                    event.preventDefault();
                                                                    event.currentTarget.click();
                                                                }
                                                            }}
                                                        >
                                                            <div className="flex items-start gap-2.5">
                                                                <div
                                                                    className="mt-0.5 h-11 w-1 shrink-0 rounded-full"
                                                                    style={{
                                                                        backgroundColor: resolveIconColor(log),
                                                                    }}
                                                                />

                                                                <div className="min-w-0 flex-1">
                                                                    <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
                                                                        <div className="min-w-0 space-y-1">
                                                                            <p className="text-sm font-semibold leading-5 text-slate-900">
                                                                                {getReadableHeadline(log)}
                                                                            </p>
                                                                            <p className="text-xs leading-4 text-slate-600">
                                                                                {resolveTitle(log)}
                                                                            </p>
                                                                        </div>

                                                                        <div className="flex shrink-0 flex-wrap items-center gap-1.5 lg:justify-end">
                                                                            {targetHref && (
                                                                                <Button
                                                                                    type="button"
                                                                                    variant="outline"
                                                                                    size="sm"
                                                                                    className="h-7 rounded-full border-slate-200 px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                                                                                    onClick={(event) =>
                                                                                        handleNavigateToLogTarget(
                                                                                            event,
                                                                                            targetHref
                                                                                        )
                                                                                    }
                                                                                >
                                                                                    <ArrowUpRight className="mr-1 h-3.5 w-3.5" />
                                                                                    Mở {targetLabel}
                                                                                </Button>
                                                                            )}
                                                                            <ActivityBadge
                                                                                color={log.iconColor}
                                                                                label={ActivityTypeLabels[log.type]}
                                                                                className="px-2 py-0.5 text-[10px]"
                                                                            />
                                                                            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-500">
                                                                                {isExpanded ? (
                                                                                    <ChevronDown className="h-3.5 w-3.5" />
                                                                                ) : (
                                                                                    <ChevronRight className="h-3.5 w-3.5" />
                                                                                )}
                                                                            </span>
                                                                        </div>
                                                                    </div>

                                                                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                                                                        <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                                                                            {formatDate(log.createdDate)}
                                                                        </span>
                                                                        {compactContextInfo.map((item) => (
                                                                            <span
                                                                                key={item.label}
                                                                                className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-slate-600"
                                                                            >
                                                                                {item.label}:{" "}
                                                                                <span className="font-semibold text-slate-800">
                                                                                    {item.value}
                                                                                </span>
                                                                            </span>
                                                                        ))}
                                                                    </div>

                                                                    {previewText ? (
                                                                        <div className="mt-1.5 rounded-md bg-slate-50 px-2.5 py-1.5">
                                                                            <div className="flex items-start gap-2">
                                                                                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                                                                                <div className="min-w-0 flex-1">
                                                                                    <p className="line-clamp-1 text-xs leading-5 text-slate-700">
                                                                                        {previewText}
                                                                                    </p>
                                                                                    {!isExpanded && extraDetailCount > 0 && (
                                                                                        <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                                                                                            +{extraDetailCount} thay đổi khác
                                                                                        </p>
                                                                                    )}
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    ) : (
                                                                        <p className="mt-1.5 text-[11px] text-slate-500">
                                                                            {isExpanded
                                                                                ? "Bản ghi này chưa có mô tả chi tiết."
                                                                                : "Bấm để xem chi tiết thay đổi"}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </CollapsibleTrigger>

                                                    <CollapsibleContent>
                                                        <div className="border-t border-slate-200 px-3 py-2.5">
                                                            <div className="grid gap-2.5 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,1fr)]">
                                                                <div className="rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-2.5">
                                                                    <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                                                                        Nội dung thay đổi
                                                                    </div>

                                                                    {detailLines.length > 0 ? (
                                                                        <div className="mt-2 space-y-1.5">
                                                                            {detailLines.map((line, index) => (
                                                                                <div
                                                                                    key={`${log.id}-${index}-${line}`}
                                                                                    className="flex items-start gap-2 text-sm leading-5 text-slate-700"
                                                                                >
                                                                                    <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                                                                                    <span>{line}</span>
                                                                                </div>
                                                                            ))}
                                                                        </div>
                                                                    ) : (
                                                                        <p className="mt-2 text-sm leading-5 text-slate-500">
                                                                            Bản ghi này chưa có mô tả chi tiết cụ thể.
                                                                        </p>
                                                                    )}
                                                                </div>

                                                                <div className="space-y-2.5">
                                                                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-1">
                                                                        {metaInfo.map((item) => (
                                                                            <div
                                                                                key={item.label}
                                                                                className="rounded-lg border border-slate-200 bg-white px-3 py-2"
                                                                            >
                                                                                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                                                                    {item.label}
                                                                                </div>
                                                                                <div className="mt-1 break-words text-sm font-medium text-slate-900">
                                                                                    {item.value}
                                                                                </div>
                                                                            </div>
                                                                        ))}
                                                                    </div>

                                                                    {contextInfo.length > 0 && (
                                                                        <div className="rounded-lg border border-slate-200 bg-white px-3 py-2.5">
                                                                            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                                                                                Thông tin liên quan
                                                                            </div>
                                                                            {targetHref && (
                                                                                <Button
                                                                                    type="button"
                                                                                    variant="outline"
                                                                                    size="sm"
                                                                                    className="mt-2 h-7 border-slate-200 px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                                                                                    onClick={(event) =>
                                                                                        handleNavigateToLogTarget(
                                                                                            event,
                                                                                            targetHref
                                                                                        )
                                                                                    }
                                                                                >
                                                                                    <ArrowUpRight className="mr-1 h-3.5 w-3.5" />
                                                                                    Đi tới {targetLabel}
                                                                                </Button>
                                                                            )}
                                                                            <div className="mt-2 flex flex-wrap gap-1.5">
                                                                                {contextInfo.map((item) => (
                                                                                    <span
                                                                                        key={item.label}
                                                                                        className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-600"
                                                                                    >
                                                                                        {item.label}:{" "}
                                                                                        <span className="ml-1 font-semibold text-slate-800">
                                                                                            {item.value}
                                                                                        </span>
                                                                                    </span>
                                                                                ))}
                                                                            </div>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </CollapsibleContent>
                                                </div>
                                            </Collapsible>
                                        );
                                    })}
                                </div>
                            )}

                            {/* Pagination */}
                            {data && data.totalPages > 1 && (
                                <div className="mt-5 flex items-center justify-between border-t pt-4">
                                    <div className="text-sm text-gray-600">
                                        Trang {data.pageIndex} / {data.totalPages}
                                    </div>
                                    <div className="flex gap-2">
                                        <Button
                                            onClick={() =>
                                                handleFilterChange("pageIndex", filters.pageIndex! - 1)
                                            }
                                            disabled={filters.pageIndex === 1}
                                            variant="outline"
                                            size="sm"
                                        >
                                            Trang trước
                                        </Button>
                                        <Button
                                            onClick={() =>
                                                handleFilterChange("pageIndex", filters.pageIndex! + 1)
                                            }
                                            disabled={filters.pageIndex === data.totalPages}
                                            variant="outline"
                                            size="sm"
                                        >
                                            Trang sau
                                        </Button>
                                    </div>
                                </div>
                            )}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </ProtectedRoute>
    );
}
