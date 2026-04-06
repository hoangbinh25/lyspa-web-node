import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Briefcase, Plus } from "lucide-react";
import { useState } from "react";
import { useCreatePosition, useGetListPosition } from "@/queries/position";
import { IPositionListItem } from "@/lib/api/position";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { toast } from "sonner";

export const EmployeePositionFilter = ({
  onSelectPosition,
}: {
  onSelectPosition: (position: string) => void;
}) => {
  const { mutate: createPosition } = useCreatePosition();
  const [positionFilter, setPositionFilter] = useState<string>("all");
  const { data: positions } = useGetListPosition();
  const positionItems = positions?.items ?? [];

  const [isPositionModalOpen, setIsPositionModalOpen] = useState(false);
  const [newPositionName, setNewPositionName] = useState("");

  const selectedPositionLabel =
    positionFilter === "all"
      ? "Tất cả chức vụ"
      : positionItems.find((position: IPositionListItem) => position.id.toString() === positionFilter)?.name ||
        "Chọn chức vụ";

  const handleCreatePosition = () => {
    const trimmedName = newPositionName.trim();
    if (!trimmedName) return;

    createPosition(
      { name: trimmedName },
      {
        onSuccess: (createdPosition) => {
          setIsPositionModalOpen(false);
          setNewPositionName("");
          if (createdPosition?.id) {
            const nextValue = createdPosition.id.toString();
            setPositionFilter(nextValue);
            onSelectPosition(nextValue);
          }
          toast.success("Đã thêm chức vụ thành công");
        },
        onError: () => {
          toast.error("Không thể thêm chức vụ");
        },
      }
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 mb-2">
        <Label className="text-sm font-bold text-slate-800">Chức vụ</Label>
        <Button
          variant="ghost"
          className="flex items-center w-8 h-8 gap-2"
          onClick={() => setIsPositionModalOpen(true)}
        >
          <Plus className="h-3 w-3" />
        </Button>
      </div>
      <div className="relative">
        <Select
          value={positionFilter}
          onValueChange={(value) => {
            onSelectPosition(value);
            setPositionFilter(value);
          }}
        >
          <SelectTrigger className="h-10 w-full border-2 border-slate-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/10 bg-white rounded-lg font-medium text-sm">
            <div className="flex min-w-0 items-center gap-2">
              <Briefcase className="h-3.5 w-3.5 text-purple-500" />
              <span className="truncate text-sm text-slate-700">
                {selectedPositionLabel}
              </span>
            </div>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả chức vụ</SelectItem>
            {positionItems.map((position: IPositionListItem) => (
              <SelectItem
                key={position.id}
                value={position.id.toString()}
                textValue={position.name}
              >
                {position.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Dialog open={isPositionModalOpen} onOpenChange={setIsPositionModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Thêm mới Chức vụ</DialogTitle>
            <DialogDescription>
              Nhập tên chức vụ mới để thêm vào danh sách
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="position-name">Tên Chức vụ</Label>
              <Input
                id="position-name"
                placeholder="Nhập tên chức vụ..."
                value={newPositionName}
                onChange={(e) => setNewPositionName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newPositionName.trim()) {
                    handleCreatePosition();
                  }
                }}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsPositionModalOpen(false);
                setNewPositionName("");
              }}
            >
              Hủy
            </Button>
            <Button
              onClick={handleCreatePosition}
              disabled={!newPositionName.trim()}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Lưu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
