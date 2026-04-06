"use client";

import type { ComponentType, ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Percent,
  Receipt,
  Wallet,
} from "lucide-react";
import { ORDER_ADJUSTMENT_APPROVAL_ENABLED } from "@/lib/utils/order-features";

type OrderEditGuideModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

function GuideSection({
  icon: Icon,
  title,
  children,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-4 w-4" />
        </div>
        <h3 className="text-base font-semibold text-foreground">{title}</h3>
      </div>
      <div className="space-y-3 rounded-xl border bg-white p-4 text-sm leading-6 text-muted-foreground shadow-sm">
        {children}
      </div>
    </section>
  );
}

function GuideList({
  items,
  ordered = false,
}: {
  items: ReactNode[];
  ordered?: boolean;
}) {
  const ListTag = ordered ? "ol" : "ul";

  return (
    <ListTag
      className={
        ordered
          ? "list-decimal space-y-1.5 pl-5"
          : "list-disc space-y-1.5 pl-5"
      }
    >
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ListTag>
  );
}

function GuideCallout({
  tone = "info",
  title,
  children,
}: {
  tone?: "info" | "warn" | "success";
  title: string;
  children: ReactNode;
}) {
  const toneClasses =
    tone === "warn"
      ? "border-amber-200 bg-amber-50 text-amber-900"
      : tone === "success"
        ? "border-emerald-200 bg-emerald-50 text-emerald-900"
        : "border-blue-200 bg-blue-50 text-blue-900";

  return (
    <div className={`rounded-xl border p-3 ${toneClasses}`}>
      <p className="text-sm font-semibold">{title}</p>
      <div className="mt-1 text-sm leading-6">{children}</div>
    </div>
  );
}

export function OrderEditGuideModal({
  open,
  onOpenChange,
}: OrderEditGuideModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:w-[70vw] sm:max-w-[70vw] h-[88vh] overflow-hidden p-0 gap-0 flex flex-col">
        <DialogHeader className="border-b bg-gradient-to-r from-primary/10 via-primary/5 to-transparent px-6 py-4 flex-shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge className="bg-primary/10 text-primary hover:bg-primary/10">
                  Hướng dẫn sử dụng
                </Badge>
                <Badge
                  variant="outline"
                  className="border-emerald-200 bg-emerald-50 text-emerald-700"
                >
                  Dành cho khách hàng non-tech
                </Badge>
              </div>
              <DialogTitle className="text-xl font-semibold text-foreground">
                Giải thích toàn bộ luồng chỉnh sửa hoá đơn
              </DialogTitle>
              <p className="text-sm leading-6 text-muted-foreground">
                Mở hướng dẫn này bất cứ lúc nào khi cần xem lại thứ tự thao tác,
                ý nghĩa từng khu vực và các lỗi thường gặp khi sửa đơn.
              </p>
            </div>
          </div>
        </DialogHeader>

        <ScrollArea className="min-h-0 flex-1 px-6 py-5">
          <div className="space-y-6 pb-2">
            <GuideCallout title="Trang này dùng để làm gì?">
              Bạn có thể sửa sản phẩm hoặc dịch vụ, thêm thẻ dịch vụ hoặc thẻ
              tiền, áp dụng giảm giá và coupon, cập nhật thanh toán, rồi lưu lại
              {ORDER_ADJUSTMENT_APPROVAL_ENABLED
                ? " hoặc gửi điều chỉnh nếu đơn đã hoàn thành."
                : " trực tiếp kể cả khi đơn đã hoàn thành."}
            </GuideCallout>

            <GuideSection icon={Receipt} title="1. Kiểm tra trạng thái đơn trước khi sửa">
              <p>
                Khi mở trang, hệ thống tự tải sẵn mã đơn, trạng thái đơn, thông
                tin khách hàng, sản phẩm hoặc dịch vụ đã có, thẻ đã sử dụng và
                lịch sử thanh toán.
              </p>
              <div className="flex flex-wrap gap-2">
                <Badge
                  variant="outline"
                  className="border-blue-200 bg-blue-50 text-blue-700"
                >
                  Chưa thanh toán / Đang thực hiện: sửa trực tiếp
                </Badge>
                <Badge
                  variant="outline"
                  className="border-emerald-200 bg-emerald-50 text-emerald-700"
                >
                  {ORDER_ADJUSTMENT_APPROVAL_ENABLED
                    ? "Hoàn thành: gửi điều chỉnh"
                    : "Hoàn thành: lưu trực tiếp"}
                </Badge>
                <Badge
                  variant="outline"
                  className="border-rose-200 bg-rose-50 text-rose-700"
                >
                  Đã hủy: không sửa được
                </Badge>
              </div>
            </GuideSection>

            <GuideSection
              icon={Receipt}
              title='2. Khu vực "Sản phẩm & Dịch vụ"'
            >
              <p>Đây là nơi sửa nội dung chính của hoá đơn.</p>

              <div className="space-y-2">
                <p className="font-medium text-foreground">
                  Thêm sản phẩm hoặc dịch vụ
                </p>
                <GuideList
                  ordered
                  items={[
                    <>Bấm <strong>`Thêm`</strong>.</>,
                    <>Chọn tab <strong>`Dịch vụ`</strong> hoặc <strong>`Sản phẩm`</strong>.</>,
                    <>Chọn món cần thêm.</>,
                    <>
                      Trong cửa sổ mở ra, nhập <strong>`Số lượng`</strong>,
                      giảm giá theo tiền hoặc %, và chọn nhân sự nếu cần.
                    </>,
                    <>Bấm <strong>`Thêm`</strong>.</>,
                  ]}
                />
              </div>

              <div className="space-y-2">
                <p className="font-medium text-foreground">
                  Sửa hoặc xoá dòng đã có
                </p>
                <GuideList
                  items={[
                    <>Bấm biểu tượng cây bút để sửa số lượng, giảm giá hoặc nhân sự.</>,
                    <>Bấm biểu tượng thùng rác để xoá dòng khỏi hoá đơn.</>,
                    <>
                      Nếu một dịch vụ có gắn nhân viên, tên nhân viên sẽ hiện
                      ngay bên dưới dòng đó.
                    </>,
                  ]}
                />
              </div>

              <GuideCallout title="Lưu ý">
                <strong>`Giảm giá theo dòng`</strong> được tính tự động từ từng
                sản phẩm hoặc dịch vụ, nên bạn không sửa trực tiếp ở khu vực
                tổng giảm giá.
              </GuideCallout>
            </GuideSection>

            <GuideSection
              icon={CreditCard}
              title='3. Khu vực "Thẻ dịch vụ sử dụng"'
            >
              <p>
                Khu vực này chỉ hữu ích khi hoá đơn đang gắn với một khách hàng
                cụ thể.
              </p>

              <div className="space-y-2">
                <p className="font-medium text-foreground">
                  Thêm thẻ lượt hoặc thẻ combo
                </p>
                <GuideList
                  ordered
                  items={[
                    <>Bấm <strong>`Chọn thẻ`</strong>.</>,
                    <>
                      Ở bước chọn thẻ:
                      {" "}
                      với <strong>`Thẻ lượt`</strong>, chọn thẻ và nhập số lượt
                      muốn dùng;
                      {" "}
                      với <strong>`Thẻ combo`</strong>, chọn từng dịch vụ trong
                      combo và nhập số lượng cho từng dịch vụ.
                    </>,
                    <>Bấm <strong>`Tiếp theo`</strong>.</>,
                    <>
                      Ở bước gán nhân viên, chọn
                      {" "}
                      <strong>`Nhân viên thực hiện`</strong> cho tất cả thẻ hoặc
                      dịch vụ combo đã chọn.
                    </>,
                    <>Bấm <strong>`Xác nhận`</strong>.</>,
                  ]}
                />
              </div>

              <div className="space-y-2">
                <p className="font-medium text-foreground">Thêm thẻ tiền</p>
                <GuideList
                  ordered
                  items={[
                    <>Bấm <strong>`Thẻ tiền`</strong>.</>,
                    <>
                      Nhập <strong>`ID Thẻ`</strong> và
                      {" "}
                      <strong>`Số tiền sử dụng`</strong>.
                    </>,
                    <>Bấm <strong>`Lưu`</strong>.</>,
                  ]}
                />
                <p>
                  Khi thêm thẻ tiền, số tiền cần thanh toán sẽ tự giảm ở phần
                  tổng kết đơn hàng.
                </p>
              </div>

              <div className="space-y-2">
                <p className="font-medium text-foreground">
                  Sửa hoặc xoá thẻ đã thêm
                </p>
                <GuideList
                  items={[
                    <>Bấm cây bút để đổi số lượng dùng, dịch vụ dùng hoặc nhân viên.</>,
                    <>Bấm nút xoá để bỏ thẻ khỏi hoá đơn.</>,
                  ]}
                />
              </div>
            </GuideSection>

            <GuideSection
              icon={Percent}
              title='4. Khu vực "Giảm giá & Coupon"'
            >
              <div className="space-y-2">
                <p className="font-medium text-foreground">Giảm giá theo đơn</p>
                <GuideList
                  ordered
                  items={[
                    <>Bấm <strong>`Chọn`</strong> ở ô <strong>`Giảm giá theo đơn`</strong>.</>,
                    <>
                      Chọn mức % có sẵn hoặc tự nhập
                      {" "}
                      <strong>`Phần trăm giảm`</strong> hay
                      {" "}
                      <strong>`Số tiền giảm`</strong>.
                    </>,
                    <>Bấm <strong>`Áp dụng`</strong>.</>,
                  ]}
                />
              </div>

              <div className="space-y-2">
                <p className="font-medium text-foreground">Coupon</p>
                <GuideList
                  ordered
                  items={[
                    <>Bấm <strong>`Chọn`</strong> hoặc <strong>`Đổi`</strong>.</>,
                    <>
                      Hệ thống sẽ chia coupon thành
                      {" "}
                      <strong>`Đủ điều kiện`</strong> và
                      {" "}
                      <strong>`Chưa đủ điều kiện`</strong>.
                    </>,
                    <>Bấm vào coupon hợp lệ để áp dụng.</>,
                    <>
                      Nếu muốn bỏ coupon hiện tại, bấm dấu
                      {" "}
                      <strong>`X`</strong> cạnh coupon.
                    </>,
                  ]}
                />
              </div>

              <div className="space-y-2">
                <p className="font-medium text-foreground">Thuế và phụ phí</p>
                <p>
                  Bạn có thể nhập trực tiếp vào hai ô
                  {" "}
                  <strong>`Thuế`</strong> và <strong>`Phụ phí`</strong>.
                </p>
              </div>
            </GuideSection>

            <GuideSection icon={Wallet} title='5. Khu vực "Thanh toán"'>
              <p>
                Phần này dùng để ghi nhận khách đã trả bao nhiêu và trả bằng
                cách nào.
              </p>

              <div className="space-y-2">
                <p className="font-medium text-foreground">
                  Ghi nhận một lần thanh toán
                </p>
                <GuideList
                  ordered
                  items={[
                    <>Chọn <strong>`Phương thức`</strong>.</>,
                    <>Nhập <strong>`Khách thanh toán thêm`</strong>.</>,
                    <>Có thể nhập <strong>`Mã giao dịch`</strong> nếu cần.</>,
                    <>Bấm <strong>`Xác nhận`</strong>.</>,
                  ]}
                />
                <p>
                  Nếu là <strong>`Chuyển khoản`</strong> hoặc
                  {" "}
                  <strong>`Quẹt thẻ`</strong>, bạn phải chọn thêm
                  {" "}
                  <strong>`Tài khoản nhận`</strong> và
                  {" "}
                  <strong>`Thời gian CK`</strong>.
                </p>
              </div>

              <div className="space-y-2">
                <p className="font-medium text-foreground">
                  Ghi nhận nhiều lần thanh toán
                </p>
                <GuideList
                  ordered
                  items={[
                    <>Dùng nút <strong>`Thêm dòng`</strong>.</>,
                    <>Nhập từng dòng thanh toán riêng theo đúng số tiền và phương thức.</>,
                    <>Sửa hoặc xoá từng dòng ngay trong bảng bên dưới.</>,
                  ]}
                />
                <p>
                  Hệ thống sẽ tự cộng tổng đã thanh toán và tự tính số tiền còn
                  lại.
                </p>
              </div>

              <div className="space-y-2">
                <p className="font-medium text-foreground">
                  Ô <strong>`Tiền khách đưa`</strong>
                </p>
                <GuideList
                  items={[
                    <>Nếu đơn chỉ có 1 dòng thanh toán, sửa tại đây sẽ cập nhật luôn dòng đó.</>,
                    <>Nếu đơn có nhiều dòng, nên sửa trực tiếp từng dòng trong bảng để tránh nhầm.</>,
                  ]}
                />
              </div>

              <GuideCallout title="Lịch sử thanh toán (hệ thống)">
                Đây là các lần thanh toán đã được ghi nhận trước đó. Phần này
                chỉ để xem, không sửa trực tiếp tại đây.
              </GuideCallout>
            </GuideSection>

            <GuideSection
              icon={CheckCircle2}
              title="6. Ghi chú, tổng kết và cách lưu"
            >
              <GuideList
                items={[
                  <>
                    Bạn có thể nhập hoặc sửa <strong>`Ghi chú đơn hàng`</strong>
                    {" "}
                    ở cuối cột bên phải.
                  </>,
                  <>
                    Phần <strong>`Tổng kết đơn hàng`</strong> sẽ tự cập nhật
                    tạm tính, giảm giá dòng, giảm giá đơn, coupon, thẻ tiền,
                    thuế, phụ phí và tổng cộng.
                  </>,
                ]}
              />

              <Separator />

              <div className="space-y-2">
                <p className="font-medium text-foreground">
                  Nếu đơn chưa hoàn thành
                </p>
                <GuideList
                  ordered
                  items={[
                    <>Kiểm tra lại các thay đổi.</>,
                    <>Bấm <strong>`Lưu thay đổi`</strong>.</>,
                    <>
                      Nếu lưu thành công, hệ thống sẽ báo thành công và quay về
                      danh sách đơn hàng.
                    </>,
                  ]}
                />
              </div>

              <div className="space-y-2">
                <p className="font-medium text-foreground">
                  Nếu đơn đã hoàn thành
                </p>
                {ORDER_ADJUSTMENT_APPROVAL_ENABLED ? (
                  <GuideList
                    ordered
                    items={[
                      <>Bấm <strong>`Gửi điều chỉnh`</strong>.</>,
                      <>Nhập <strong>`Lý do điều chỉnh`</strong> bắt buộc.</>,
                      <>
                        Chọn <strong>`Phương thức thanh toán ưu tiên`</strong> nếu
                        cần xử lý công nợ hoặc hoàn tiền.
                      </>,
                      <>Bấm <strong>`Gửi điều chỉnh`</strong> một lần nữa.</>,
                    ]}
                  />
                ) : (
                  <GuideList
                    ordered
                    items={[
                      <>Kiểm tra lại các thay đổi.</>,
                      <>Bấm <strong>`Lưu thay đổi`</strong>.</>,
                      <>
                        Nếu lưu thành công, hệ thống sẽ cập nhật trực tiếp đơn
                        hàng và quay về danh sách đơn.
                      </>,
                    ]}
                  />
                )}
              </div>

              <GuideCallout tone="success" title="Điểm cần nhớ">
                {ORDER_ADJUSTMENT_APPROVAL_ENABLED
                  ? "Nếu không có thay đổi thực tế, hệ thống sẽ không gửi điều chỉnh. Một số tài khoản quản lý có thể thấy thêm ô cho phép điều chỉnh vượt khóa thời gian. Nếu đơn đang chờ duyệt, không nên thao tác tiếp."
                  : "Hiện tại hệ thống đang dùng luồng lưu trực tiếp cho cả đơn đã hoàn thành, nên bạn không cần chờ phê duyệt trước khi áp dụng thay đổi."}
              </GuideCallout>
            </GuideSection>

            <GuideSection
              icon={AlertTriangle}
              title="7. Lỗi thường gặp và cách hiểu nhanh"
            >
              <div className="space-y-3">
                <div>
                  <p className="font-medium text-foreground">
                    Không lưu được khi chọn chuyển khoản hoặc quẹt thẻ
                  </p>
                  <p>
                    Thường là đang thiếu tài khoản nhận, tên ngân hàng, số tài
                    khoản, tên chủ tài khoản hoặc thời gian giao dịch.
                  </p>
                </div>

                <div>
                  <p className="font-medium text-foreground">
                    Không xác nhận được thẻ dịch vụ
                  </p>
                  <p>
                    Thường là chưa chọn <strong>`Nhân viên thực hiện`</strong>
                    {" "}
                    cho tất cả thẻ hoặc dịch vụ combo đã chọn.
                  </p>
                </div>

                <div>
                  <p className="font-medium text-foreground">
                    Không áp dụng được coupon
                  </p>
                  <p>
                    Thường là đơn chưa đạt giá trị tối thiểu, coupon không còn
                    hợp lệ hoặc đã hết số lượng.
                  </p>
                </div>

                <div>
                  <p className="font-medium text-foreground">
                    Không sửa được đơn
                  </p>
                  <p>
                    Kiểm tra lại trạng thái đơn: đơn <strong>`Đã hủy`</strong>
                    {" "}
                    thì không sửa được
                    {ORDER_ADJUSTMENT_APPROVAL_ENABLED
                      ? (
                        <>
                          , còn đơn <strong>`Hoàn thành`</strong> phải đi theo
                          luồng <strong>`Gửi điều chỉnh`</strong>.
                        </>
                      )
                      : (
                        <>
                          ; đơn <strong>`Hoàn thành`</strong> hiện vẫn có thể
                          lưu trực tiếp như bình thường.
                        </>
                      )}
                  </p>
                </div>
              </div>
            </GuideSection>

            <GuideCallout title="Checklist nhanh trước khi bấm lưu">
              <GuideList
                ordered
                items={[
                  <>Sản phẩm hoặc dịch vụ đã đúng số lượng chưa.</>,
                  <>Thẻ dịch vụ hoặc thẻ tiền đã áp dụng đúng chưa.</>,
                  <>Coupon và giảm giá đã đúng chưa.</>,
                  <>Tổng thanh toán và số còn lại đã khớp chưa.</>,
                  <>
                    Nếu là chuyển khoản hoặc quẹt thẻ, đã chọn đúng tài khoản
                    nhận chưa.
                  </>,
                ]}
              />
            </GuideCallout>
          </div>
        </ScrollArea>

        <DialogFooter className="border-t px-6 py-4 flex-shrink-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Đóng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
