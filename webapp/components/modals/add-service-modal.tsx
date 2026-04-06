"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { X, Upload } from "lucide-react";
import { toMinutes } from "@/lib/utils/time";

interface AddServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: any) => void;
  onDelete?: () => void;
  title: string;
  data?: any;
  fields: Array<{
    key: string;
    label: string;
    type: "text" | "textarea" | "select" | "number" | "file";
    options?: Array<{ value: string; label: string }>;
    required?: boolean;
    valueType?: "time" | null;
  }>;
}

export function AddServiceModal({
  isOpen,
  onClose,
  onSave,
  onDelete,
  title,
  data,
  fields,
  mode,
}: AddServiceModalProps) {
  const [formData, setFormData] = useState<any>({});
  const [errors, setErrors] = useState<any>({});

  useEffect(() => {
    if (data) {
      setFormData(data);
    } else {
      setFormData({});
    }
    setErrors({});
  }, [data, isOpen]);

  const handleInputChange = (key: string, value: any) => {
    setFormData((prev: any) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev: any) => ({ ...prev, [key]: null }));
    }
  };

  const validateForm = () => {
    const newErrors: any = {};
    fields.forEach((field) => {
      if (
        field.required &&
        (!formData[field.key] || formData[field.key].toString().trim() === "")
      ) {
        newErrors[field.key] = `${field.label} là bắt buộc`;
      }
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = () => {
    if (validateForm()) {
      onSave(formData);
      onClose();
    }
  };

  const handleDelete = () => {
    if (onDelete && window.confirm("Bạn có chắc chắn muốn xóa mục này?")) {
      onDelete();
      onClose();
    }
  };

  const renderField = (field: any) => {
    const isDisabled = mode === "view";

    switch (field.type) {
      case "textarea":
        return (
          <Textarea
            value={formData[field.key] || ""}
            onChange={(e) => handleInputChange(field.key, e.target.value)}
            disabled={isDisabled}
            className={`${
              errors[field.key] ? "border-red-500" : ""
            } border border-gray-200`}
          />
        );
      case "select": {
        // Lấy giá trị hiện tại
        const cur = formData[field.key];

        // Helper ép kiểu ngược khi lưu
        const castFromString = (v: string) => {
          switch (field.valueType) {
            case "boolean":
              return v === "true";
            case "number":
              return Number(v);
            default:
              return v; // string
          }
        };

        return (
          <Select
            // Đặt undefined để hiện placeholder, KHÔNG dùng "" để tránh nhầm
            value={
              cur === undefined || cur === null ? undefined : String(cur) // radix only accepts string
            }
            onValueChange={(v) =>
              handleInputChange(field.key, castFromString(v))
            }
            disabled={isDisabled}
          >
            <SelectTrigger
              className={`${
                errors[field.key] ? "border-red-500" : ""
              } border border-gray-200`}
            >
              <SelectValue placeholder={`Chọn ${field.label.toLowerCase()}`} />
            </SelectTrigger>

            <SelectContent className="border border-gray-200">
              {field.options?.map((option: any) => (
                <SelectItem
                  key={String(option.value)} // key phải là string/number
                  value={String(option.value)} // radix value luôn là string
                >
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      }
      case "file":
        return (
          <div className="space-y-2">
            <div
              onClick={() => {
                const input = document.querySelector(
                  `input[type="file"]`
                ) as HTMLInputElement;
                input?.click();
              }}
              className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center"
            >
              <Upload className="w-8 h-8 mx-auto text-gray-400 mb-2" />
              <p className="text-sm text-gray-600">
                Kéo thả hoặc click để chọn ảnh
              </p>
              <input
                type="file"
                accept="image/*"
                onChange={(e) =>
                  handleInputChange(field.key, e.target.files?.[0])
                }
                disabled={isDisabled}
                className="hidden"
              />
            </div>
            {!!formData[field.key] && formData[field.key] instanceof File && (
              //render preview image
              <div className="flex items-center space-x-2">
                <img
                  src={
                    formData[field.key]
                      ? URL.createObjectURL(formData[field.key])
                      : ""
                  }
                  alt="Preview"
                  className="w-24 h-24 object-cover"
                />
                <div className="text-sm text-gray-600">
                  Đã chọn:{" "}
                  {typeof formData[field.key] === "string"
                    ? formData[field.key]
                    : formData[field.key]?.name}
                </div>
              </div>
            )}
          </div>
        );
      default:
        return (
          <Input
            type={field.type}
            value={formData[field.key] || ""}
            onChange={(e) => handleInputChange(field.key, e.target.value)}
            onBlur={(e) => {
              if (field.valueType === "time") {
                handleInputChange(field.key, toMinutes(e.target.value));
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault(); // chặn submit form
                (e.currentTarget as HTMLInputElement).blur(); // trigger onBlur ở trên
              }
            }}
            disabled={isDisabled}
            className={`${
              errors[field.key] ? "border-red-500" : ""
            } border border-gray-200`}
          />
        );
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent showCloseButton={false} className="max-w-2xl max-h-[90vh] overflow-y-auto scrollbar-thin">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            {title}
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {fields.map((field) => (
            <div key={field.key} className="space-y-2">
              <Label htmlFor={field.key} className="text-sm font-medium">
                {field.label}
                {field.required && <span className="text-red-500 ml-1">*</span>}
              </Label>
              {renderField(field)}
              {errors[field.key] && (
                <p className="text-red-500 text-xs">{errors[field.key]}</p>
              )}
            </div>
          ))}
        </div>

        <DialogFooter className="flex justify-between">
          <div>
            {mode === "edit" && onDelete && (
              <Button variant="destructive" onClick={handleDelete}>
                Xóa
              </Button>
            )}
          </div>
          <div className="flex space-x-2">
            <Button variant="outline" onClick={onClose}>
              {mode === "view" ? "Đóng" : "Hủy"}
            </Button>
            {mode !== "view" && (
              <Button
                onClick={handleSave}
                className="bg-gradient-to-r from-[#4a90e2] to-[#3f7bc0] text-white"
              >
                {mode === "create" ? "Tạo mới" : "Cập nhật"}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
