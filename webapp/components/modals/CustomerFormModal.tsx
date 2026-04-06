"use client";

import { Button } from "@/components/ui/button";
import { DateInputPicker } from "@/components/ui/date-input-picker";
import { Input } from "@/components/ui/input";
import type { CustomerUpdateBody } from "@/lib/api/customers";
import { queryClient } from "@/queries";
import { useCustomerCreate } from "@/queries/useCustomers";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  UserPlus,
  X,
  User,
  Phone,
  MapPin,
  Calendar,
  Briefcase,
} from "lucide-react";
import React from "react";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { format } from "date-fns";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

interface CustomerFormModalProps {
  onClose: () => void;
  showToast: (message: string) => void;
}

const optionalNumberField = (label: string, max: number) =>
  z.preprocess(
    (value) => {
      if (value === "" || value === null || value === undefined) return undefined;
      if (typeof value === "number" && Number.isNaN(value)) return undefined;
      const parsed = Number(value);
      return Number.isFinite(parsed) ? parsed : undefined;
    },
    z
      .number()
      .min(1, `${label} phải lớn hơn 0`)
      .max(max, `${label} không hợp lệ`)
      .optional(),
  );

const optionalSelectNumber = z.preprocess(
  (value) => {
    if (value === "" || value === null || value === undefined) return undefined;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  },
  z.number().int().optional(),
);

const formSchema = z.object({
  full_name: z.string().min(1, "Tên khách hàng là bắt buộc"),
  gender: optionalSelectNumber,
  height: optionalNumberField("Chiều cao", 350),
  weight: optionalNumberField("Cân nặng", 500),
  phone_number: z.string().min(1, "Số điện thoại là bắt buộc").regex(/^[0-9]{10}$/, "Số điện thoại phải có 10 chữ số"),
  email: z.string().email("Email không hợp lệ").optional().or(z.literal("")),
  zalo_number: z.string().optional(),
  facebook: z.string().optional(),
  web_site: z.string().optional(),
  birth_date: z.string().optional(),
  source: optionalSelectNumber,
  referrer_name: z.string().optional(),
  address_line: z.string().optional(),
  company_name: z.string().optional(),
  job_title: z.string().optional(),
  card_code: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export const CustomerFormModal = ({
  onClose,
  showToast,
}: CustomerFormModalProps) => {
  const { mutate: createCustomer } = useCustomerCreate();

  const form = useForm<FormValues>({
    mode: "onBlur",
    resolver: zodResolver(formSchema),
    defaultValues: {
      full_name: "",
      gender: 0,
      phone_number: "",
      email: "",
      zalo_number: "",
      facebook: "",
      web_site: "",
      referrer_name: "",
      address_line: "",
      company_name: "",
      job_title: "",
      card_code: "",
      source: undefined,
    },
  });

  const onSubmit = (values: FormValues) => {
    const payload: Partial<CustomerUpdateBody> = {
      full_name: values.full_name.trim(),
      phone_number: values.phone_number.trim(),
      gender: values.gender,
      height: values.height,
      weight: values.weight,
      email: values.email?.trim() || undefined,
      zalo_number: values.zalo_number?.trim() || undefined,
      facebook: values.facebook?.trim() || undefined,
      web_site: values.web_site?.trim() || undefined,
      birth_date: values.birth_date || undefined,
      client_source: values.source,
      referral_name: values.referrer_name?.trim() || undefined,
      address_line: values.address_line?.trim() || undefined,
      company_name: values.company_name?.trim() || undefined,
      job_title: values.job_title?.trim() || undefined,
      card_code: values.card_code?.trim() || undefined,
    };

    createCustomer(payload, {
      onSuccess: () => {
        onClose();
        showToast("Thêm khách hàng thành công!");
        queryClient.invalidateQueries({
          queryKey: ["customers"],
        });
        queryClient.invalidateQueries({
          queryKey: ["customer-dashboard"],
        });
      },
      onError: (err) => {
        console.error("ERR>>>>>", err);
        const responseData = (err as any)?.response?.data;
        const errorMessage =
          (typeof responseData === "string" && responseData.trim()) ||
          responseData?.message ||
          responseData?.errorMessage ||
          (err as Error)?.message ||
          "Lỗi khi thêm khách hàng!";
        showToast(errorMessage);
      },
    });
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
        {/* Header with gradient */}
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white">
          <h2 className="text-lg font-semibold flex items-center gap-2.5">
            <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
              <UserPlus className="w-4.5 h-4.5" />
            </div>
            Thêm khách hàng mới
          </h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0 hover:bg-white/20 rounded-lg text-white"
          >
            <X className="w-4.5 h-4.5" />
          </Button>
        </div>

        {/* Form content with scroll */}
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex-1 flex flex-col overflow-hidden"
          >
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Thông tin cơ bản */}
              <div className="bg-gradient-to-br from-blue-50/80 to-blue-100/40 rounded-lg p-5 border border-blue-200/60 shadow-sm">
                <div className="flex items-center gap-2.5 mb-4">
                  <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center">
                    <User className="w-4 h-4 text-white" />
                  </div>
                  <h3 className="text-sm font-semibold text-blue-900">
                    Thông tin cơ bản
                  </h3>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="full_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-medium text-slate-700">
                          Tên khách hàng <span className="text-red-500">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            className="h-10 text-sm border-slate-300 focus:border-blue-500 focus:ring-blue-500/20 bg-white"
                            placeholder="Nhập tên khách hàng"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="gender"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-medium text-slate-700">
                          Giới tính
                        </FormLabel>
                        <FormControl>
                          <select
                            className="w-full h-10 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 px-3 text-sm bg-white"
                            {...field}
                            value={field.value}
                            onChange={(e) => field.onChange(Number(e.target.value))}
                          >
                            <option value={0}>Nam</option>
                            <option value={1}>Nữ</option>
                            <option value={2}>Khác</option>
                          </select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="height"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-medium text-slate-700">
                          Chiều cao (cm)
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1}
                            className="h-10 text-sm border-slate-300 focus:border-blue-500 focus:ring-blue-500/20 bg-white"
                            placeholder="Để trống nếu chưa có"
                            {...field}
                            onChange={(e) =>
                              field.onChange(
                                e.target.value === ""
                                  ? undefined
                                  : e.target.valueAsNumber,
                              )
                            }
                            value={field.value ?? ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="weight"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-medium text-slate-700">
                          Cân nặng (kg)
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1}
                            className="h-10 text-sm border-slate-300 focus:border-blue-500 focus:ring-blue-500/20 bg-white"
                            placeholder="Để trống nếu chưa có"
                            {...field}
                            onChange={(e) =>
                              field.onChange(
                                e.target.value === ""
                                  ? undefined
                                  : e.target.valueAsNumber,
                              )
                            }
                            value={field.value ?? ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Thông tin liên hệ */}
              <div className="bg-gradient-to-br from-emerald-50/80 to-emerald-100/40 rounded-lg p-5 border border-emerald-200/60 shadow-sm">
                <div className="flex items-center gap-2.5 mb-4">
                  <div className="w-8 h-8 bg-gradient-to-br from-emerald-600 to-emerald-700 rounded-lg flex items-center justify-center">
                    <Phone className="w-4 h-4 text-white" />
                  </div>
                  <h3 className="text-sm font-semibold text-emerald-900">
                    Thông tin liên hệ
                  </h3>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="phone_number"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-medium text-slate-700">
                          Số điện thoại <span className="text-red-500">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            className="h-10 text-sm border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/20 bg-white"
                            placeholder="Nhập số điện thoại"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-medium text-slate-700">
                          Email
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            className="h-10 text-sm border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/20 bg-white"
                            placeholder="email@example.com"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="zalo_number"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-medium text-slate-700">
                          SĐT Zalo
                        </FormLabel>
                        <FormControl>
                          <Input
                            className="h-10 text-sm border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/20 bg-white"
                            placeholder="Nhập số Zalo"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="facebook"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-medium text-slate-700">
                          Facebook
                        </FormLabel>
                        <FormControl>
                          <Input
                            className="h-10 text-sm border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/20 bg-white"
                            placeholder="Nhập Facebook"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="col-span-2">
                    <FormField
                      control={form.control}
                      name="web_site"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs font-medium text-slate-700">
                            Website
                          </FormLabel>
                          <FormControl>
                            <Input
                              className="h-10 text-sm border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/20 bg-white"
                              placeholder="Nhập website"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </div>

              {/* Ngày sinh & Nguồn */}
              <div className="bg-gradient-to-br from-violet-50/80 to-violet-100/40 rounded-lg p-5 border border-violet-200/60 shadow-sm">
                <div className="flex items-center gap-2.5 mb-4">
                  <div className="w-8 h-8 bg-gradient-to-br from-violet-600 to-violet-700 rounded-lg flex items-center justify-center">
                    <Calendar className="w-4 h-4 text-white" />
                  </div>
                  <h3 className="text-sm font-semibold text-violet-900">
                    Ngày sinh & Nguồn khách
                  </h3>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="birth_date"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-medium text-slate-700">
                          Ngày sinh
                        </FormLabel>
                        <FormControl>
                          <DateInputPicker
                            value={field.value ? new Date(field.value) : null}
                            onChange={(date) =>
                              field.onChange(date ? format(date, "yyyy-MM-dd") : "")
                            }
                            inputClassName="w-full h-10 text-sm border-slate-300 focus:border-violet-500 focus:ring-violet-500/20 bg-white justify-between"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="source"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-medium text-slate-700">
                          Nguồn khách hàng
                        </FormLabel>
                        <FormControl>
                          <select
                            className="w-full h-10 border border-slate-300 rounded-md focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 px-3 text-sm bg-white"
                            {...field}
                            value={field.value ?? ""}
                            onChange={(e) => field.onChange(Number(e.target.value))}
                          >
                            <option value="">Chọn nguồn</option>
                            <option value={0}>Trực tiếp</option>
                            <option value={1}>Nhân viên giới thiệu</option>
                            <option value={2}>Website</option>
                            <option value={3}>Facebook</option>
                          </select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="col-span-2">
                    <FormField
                      control={form.control}
                      name="referrer_name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs font-medium text-slate-700">
                            Người giới thiệu
                          </FormLabel>
                          <FormControl>
                            <Input
                              className="h-10 text-sm border-slate-300 focus:border-violet-500 focus:ring-violet-500/20 bg-white"
                              placeholder="Nhập tên người giới thiệu"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </div>

              {/* Địa chỉ */}
              <div className="bg-gradient-to-br from-amber-50/80 to-amber-100/40 rounded-lg p-5 border border-amber-200/60 shadow-sm">
                <div className="flex items-center gap-2.5 mb-4">
                  <div className="w-8 h-8 bg-gradient-to-br from-amber-600 to-amber-700 rounded-lg flex items-center justify-center">
                    <MapPin className="w-4 h-4 text-white" />
                  </div>
                  <h3 className="text-sm font-semibold text-amber-900">
                    Địa chỉ
                  </h3>
                </div>
                <div>
                  <FormField
                    control={form.control}
                    name="address_line"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-medium text-slate-700">
                          Địa chỉ
                        </FormLabel>
                        <FormControl>
                          <Input
                            className="h-10 text-sm border-slate-300 focus:border-amber-500 focus:ring-amber-500/20 bg-white"
                            placeholder="Số nhà, tên đường..."
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Thông tin công việc */}
              <div className="bg-gradient-to-br from-rose-50/80 to-rose-100/40 rounded-lg p-5 border border-rose-200/60 shadow-sm">
                <div className="flex items-center gap-2.5 mb-4">
                  <div className="w-8 h-8 bg-gradient-to-br from-rose-600 to-rose-700 rounded-lg flex items-center justify-center">
                    <Briefcase className="w-4 h-4 text-white" />
                  </div>
                  <h3 className="text-sm font-semibold text-rose-900">
                    Thông tin công việc & Thẻ
                  </h3>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="company_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-medium text-slate-700">
                          Công ty
                        </FormLabel>
                        <FormControl>
                          <Input
                            className="h-10 text-sm border-slate-300 focus:border-rose-500 focus:ring-rose-500/20 bg-white"
                            placeholder="Nhập tên công ty"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="job_title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-medium text-slate-700">
                          Nghề nghiệp
                        </FormLabel>
                        <FormControl>
                          <Input
                            className="h-10 text-sm border-slate-300 focus:border-rose-500 focus:ring-rose-500/20 bg-white"
                            placeholder="Nhập nghề nghiệp"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="col-span-2">
                    <FormField
                      control={form.control}
                      name="card_code"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs font-medium text-slate-700">
                            Mã thẻ
                          </FormLabel>
                          <FormControl>
                            <Input
                              className="h-10 text-sm border-slate-300 focus:border-rose-500 focus:ring-rose-500/20 bg-white"
                              placeholder="Nhập mã thẻ thành viên"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Footer with buttons */}
            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/50 flex items-center justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="px-5 h-10 rounded-lg border-slate-300 hover:bg-slate-100 text-sm font-medium bg-transparent"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white px-6 h-10 rounded-lg shadow-md transition-all duration-200 hover:shadow-lg text-sm font-medium"
              >
                Tạo mới
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
};
