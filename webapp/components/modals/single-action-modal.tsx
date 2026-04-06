"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DateInputPicker } from "@/components/ui/date-input-picker";
import { IUsedVoucher } from "@/lib/api/voucher";
import { useState } from "react";
import { Textarea } from "../ui/textarea";
import { useUpdateStatusCustomerVoucher } from "@/queries/voucher";
import { toast } from "sonner";
import { VoucherStatus } from "@/lib/types/voucher";

interface SingleActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  actionModalType:
    | "extend"
    | "lock"
    | "unlock"
    | "recall"
    | "delete"
    | "reissue"
    | null;
  selected: IUsedVoucher | null;
}

export function SingleActionModal({
  isOpen,
  onClose,
  actionModalType,
  selected,
}: SingleActionModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        {actionModalType === "extend" && (
          <Extend onClose={onClose} selected={selected} />
        )}
        {actionModalType === "lock" && (
          <Lock onClose={onClose} selected={selected} />
        )}
        {actionModalType === "unlock" && (
          <Unlock onClose={onClose} selected={selected} />
        )}
        {actionModalType === "recall" && (
          <Recall onClose={onClose} selected={selected} />
        )}
        {actionModalType === "delete" && (
          <Delete onClose={onClose} selected={selected} />
        )}
        {actionModalType === "reissue" && (
          <Reissue onClose={onClose} selected={selected} />
        )}
      </DialogContent>
    </Dialog>
  );
}

const Extend = ({
  onClose,
  selected,
}: {
  onClose: () => void;
  selected: IUsedVoucher | null;
}) => {
  const [date, setDate] = useState("");
  const { mutate } = useUpdateStatusCustomerVoucher();

  const handleConfirm = () => {
    if (!date) {
      toast("Vui lòng nhập ngày hết hạn");
      return;
    }

    if (!selected?.id) {
      toast("Vui lòng chọn thẻ");
      return;
    }

    mutate(
      {
        id: selected?.id,
        expire_at: date,
      },
      {
        onSuccess: () => {
          toast("Gia hạn thẻ thành công!!");
          onClose();
        },
        onError: (error) => {
          toast("Lỗi khi gia hạn thẻ: " + error.message);
        },
      }
    );
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-lg font-semibold">Thông báo</DialogTitle>
      </DialogHeader>

      <p className="text-sm text-gray-600 mb-4">
        Vui lòng nhập vào ngày hết hạn mới cho thẻ được chọn.
      </p>

      <div className="flex flex-col items-start space-y-2">
        <label className="text-sm font-medium text-gray-700 w-32">
          Chọn thời gian:
        </label>
        <div className="relative flex-1">
          <DateInputPicker
            value={date ? new Date(date) : null}
            onChange={(nextDate) => setDate(nextDate ? nextDate.toISOString() : "")}
            inputClassName="w-full justify-between"
          />
          {/* <CalendarDays className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" /> */}
        </div>
      </div>

      <DialogFooter className="flex justify-end space-x-2 mt-6">
        <Button variant="outline" onClick={onClose}>
          Không
        </Button>
        <Button
          onClick={handleConfirm}
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          Có
        </Button>
      </DialogFooter>
    </>
  );
};

const Lock = ({
  onClose,
  selected,
}: {
  onClose: () => void;
  selected: IUsedVoucher | null;
}) => {
  const [reason, setReason] = useState("");
  const { mutate } = useUpdateStatusCustomerVoucher();

  const handleConfirm = () => {
    if (reason && selected?.id) {
      mutate(
        {
          id: selected?.id,
          status: VoucherStatus.Inactive,
          reason,
        },
        {
          onSuccess: () => {
            toast("Khóa thẻ thành công!!");
            onClose();
          },
          onError: (error) => {
            toast("Lỗi khi khóa thẻ: " + error.message);
          },
        }
      );
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-lg font-semibold">Thông báo</DialogTitle>
      </DialogHeader>

      <div className="gap-2 flex flex-col">
        <label className="text-sm font-medium text-gray-700">
          Lý do khóa thẻ <span className="text-red-500">*</span>
        </label>
        <div className="relative flex-1">
          <Textarea
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Nhập thông tin"
            className="w-full min-h-[100px] max-h-[200px] border border-gray-300 rounded-md p-2"
          />
        </div>
      </div>

      <DialogFooter className="flex justify-end space-x-2 mt-6">
        <Button variant="outline" onClick={onClose}>
          Hủy
        </Button>
        <Button
          onClick={handleConfirm}
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          Xác nhận
        </Button>
      </DialogFooter>
    </>
  );
};

const Unlock = ({
  onClose,
  selected,
}: {
  onClose: () => void;
  selected: IUsedVoucher | null;
}) => {
  const { mutate } = useUpdateStatusCustomerVoucher();

  const handleConfirm = () => {
    if (selected?.id) {
      mutate(
        {
          id: selected?.id,
          status: VoucherStatus.Active,
        },
        {
          onSuccess: () => {
            toast("Mở khóa thẻ thành công!!");
            onClose();
          },
          onError: (error) => {
            toast("Lỗi khi mở khóa thẻ: " + error.message);
          },
        }
      );
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-lg font-semibold">Thông báo</DialogTitle>
      </DialogHeader>

      <div className="flex items-center space-x-2">
        <label className="text-sm font-medium text-gray-700">
          Bạn có muốn mở khóa thẻ được chọn không?
        </label>
      </div>

      <DialogFooter className="flex justify-end space-x-2 mt-6">
        <Button variant="outline" onClick={onClose}>
          Hủy
        </Button>
        <Button
          onClick={handleConfirm}
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          Xác nhận
        </Button>
      </DialogFooter>
    </>
  );
};

const Recall = ({
  onClose,
  selected,
}: {
  onClose: () => void;
  selected: IUsedVoucher | null;
}) => {
  const [reason, setReason] = useState("");
  const { mutate } = useUpdateStatusCustomerVoucher();

  const handleConfirm = () => {
    if (reason && selected?.id) {
      mutate(
        {
          id: selected?.id,
          status: VoucherStatus.Recall,
          reason,
        },
        {
          onSuccess: () => {
            toast("Thu hồi thẻ thành công!!");
            onClose();
          },
          onError: (error) => {
            toast("Lỗi khi thu hồi thẻ: " + error.message);
          },
        }
      );
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-lg font-semibold">Thông báo</DialogTitle>
      </DialogHeader>

      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-gray-700">
          Lý do thu hồi thẻ <span className="text-red-500">*</span>
        </label>
        <div className="relative w-full flex-1">
          <Textarea
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Nhập thông tin"
            className="w-full min-h-[100px] max-h-[200px] border border-gray-300 rounded-md p-2"
          />
        </div>
      </div>

      <DialogFooter className="flex justify-end space-x-2 mt-6">
        <Button variant="outline" onClick={onClose}>
          Hủy
        </Button>
        <Button
          onClick={handleConfirm}
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          Xác nhận
        </Button>
      </DialogFooter>
    </>
  );
};

const Reissue = ({
  onClose,
  selected,
}: {
  onClose: () => void;
  selected: IUsedVoucher | null;
}) => {
  const { mutate } = useUpdateStatusCustomerVoucher();

  const handleConfirm = () => {
    if (selected?.id) {
      mutate(
        {
          id: selected?.id,
          status: VoucherStatus.Active,
        },
        {
          onSuccess: () => {
            toast("Phát hành lại thẻ thành công!!");
            onClose();
          },
          onError: (error) => {
            toast("Lỗi khi phát hành lại thẻ: " + error.message);
          },
        }
      );
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-lg font-semibold">Thông báo</DialogTitle>
      </DialogHeader>

      <div className="flex items-center space-x-2">
        <label className="text-sm font-medium text-gray-700">
          Bạn có muốn phát hành lại thẻ được chọn không?
        </label>
      </div>

      <DialogFooter className="flex justify-end space-x-2 mt-6">
        <Button variant="outline" onClick={onClose}>
          Hủy
        </Button>
        <Button
          onClick={handleConfirm}
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          Xác nhận
        </Button>
      </DialogFooter>
    </>
  );
};

const Delete = ({
  onClose,
  selected,
}: {
  onClose: () => void;
  selected: IUsedVoucher | null;
}) => {
  const { mutate } = useUpdateStatusCustomerVoucher();

  const handleConfirm = () => {
    if (selected?.id) {
      mutate(
        {
          id: selected?.id,
          status: VoucherStatus.Remove,
        },
        {
          onSuccess: () => {
            toast("Xóa thẻ thành công!!");
            onClose();
          },
          onError: (error) => {
            toast("Lỗi khi xóa thẻ: " + error.message);
          },
        }
      );
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-lg font-semibold">Thông báo</DialogTitle>
      </DialogHeader>

      <div className="flex items-center space-x-2">
        <label className="text-sm font-medium text-gray-700">
          Bạn có muốn xóa thẻ được chọn không?
        </label>
      </div>

      <DialogFooter className="flex justify-end space-x-2 mt-6">
        <Button variant="outline" onClick={onClose}>
          Hủy
        </Button>
        <Button
          onClick={handleConfirm}
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          Xác nhận
        </Button>
      </DialogFooter>
    </>
  );
};
