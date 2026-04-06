"use client"

import type { ChangeEvent, FormEvent, ReactNode } from "react"
import { useEffect, useRef, useState } from "react"
import { format } from "date-fns"
import {
  BadgeCheck,
  Briefcase,
  Building2,
  Calendar,
  Camera,
  KeyRound,
  Loader2,
  Mail,
  Phone,
  Save,
  Shield,
  User2,
} from "lucide-react"
import { toast } from "sonner"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/contexts/auth-context"
import { type IMyProfile } from "@/lib/api/account"
import { useChangeMyPassword, useGetMyProfile, useUpdateMyAvatar, useUpdateMyProfile } from "@/queries/account"

const TARGET_SIZE = 160

const resizeToSquare160 = async (file: File): Promise<File> => {
  const url = URL.createObjectURL(file)

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new window.Image()
      image.onload = () => resolve(image)
      image.onerror = reject
      image.src = url
    })

    const side = Math.min(img.width, img.height)
    const sx = Math.max(0, (img.width - side) / 2)
    const sy = Math.max(0, (img.height - side) / 2)

    const canvas = document.createElement("canvas")
    canvas.width = TARGET_SIZE
    canvas.height = TARGET_SIZE
    const ctx = canvas.getContext("2d")

    if (!ctx) {
      return file
    }

    ctx.imageSmoothingQuality = "high"
    ctx.drawImage(img, sx, sy, side, side, 0, 0, TARGET_SIZE, TARGET_SIZE)

    const type = file.type && file.type.startsWith("image/") ? file.type : "image/jpeg"
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob((result) => resolve(result), type, 0.92))
    if (!blob) {
      return file
    }

    const parts = file.name.split(".")
    const ext = parts.length > 1 ? `.${parts.pop()}` : ""
    const base = parts.join(".") || "avatar"
    const processedName = `${base}-160x160${ext || (type.includes("png") ? ".png" : ".jpg")}`

    return new File([blob], processedName, { type })
  } finally {
    URL.revokeObjectURL(url)
  }
}

function formatDate(value?: string | null) {
  if (!value) return "Chưa cập nhật"

  try {
    return format(new Date(value), "dd/MM/yyyy")
  } catch {
    return "Chưa cập nhật"
  }
}

function initials(name?: string | null) {
  if (!name) return "TK"
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("")
}

function syncUserPayload(profile: IMyProfile) {
  return {
    id: String(profile.id),
    code: profile.code,
    name: profile.full_name,
    email: profile.email || "",
    phoneNumber: profile.phone_number || "",
    avatar: profile.avatar || undefined,
    positionId: profile.position_id,
    positionName: profile.position_name || undefined,
    branchIds: profile.branches.map((branch) => String(branch.id)),
  }
}

function InfoItem({
  icon,
  label,
  value,
}: {
  icon: ReactNode
  label: string
  value: ReactNode
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
      <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-600 shadow-sm">
          {icon}
        </span>
        {label}
      </div>
      <div className="text-sm font-medium text-slate-900">{value}</div>
    </div>
  )
}

export default function AccountPage() {
  const avatarInputRef = useRef<HTMLInputElement | null>(null)
  const { updateUser } = useAuth()
  const { data: profile, isLoading, error } = useGetMyProfile()
  const { mutate: saveProfile, isPending: isSavingProfile } = useUpdateMyProfile()
  const { mutate: uploadAvatar, isPending: isUploadingAvatar } = useUpdateMyAvatar()
  const { mutate: changePassword, isPending: isChangingPassword } = useChangeMyPassword()

  const [profileForm, setProfileForm] = useState({
    full_name: "",
    phone_number: "",
    email: "",
  })
  const [passwordForm, setPasswordForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  })

  useEffect(() => {
    if (!profile) return

    setProfileForm({
      full_name: profile.full_name || "",
      phone_number: profile.phone_number || "",
      email: profile.email || "",
    })
    updateUser(syncUserPayload(profile))
  }, [profile, updateUser])

  const handleProfileSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    saveProfile(
      {
        full_name: profileForm.full_name.trim(),
        phone_number: profileForm.phone_number.trim(),
        email: profileForm.email.trim() || null,
      },
      {
        onSuccess: (updatedProfile) => {
          setProfileForm({
            full_name: updatedProfile.full_name || "",
            phone_number: updatedProfile.phone_number || "",
            email: updatedProfile.email || "",
          })
          updateUser(syncUserPayload(updatedProfile))
          toast.success("Đã lưu thông tin tài khoản")
        },
        onError: (error) => {
          toast.error(error.message || "Không thể lưu thông tin tài khoản")
        },
      },
    )
  }

  const handlePasswordSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!passwordForm.current_password || !passwordForm.new_password || !passwordForm.confirm_password) {
      toast.error("Vui lòng nhập đầy đủ thông tin mật khẩu")
      return
    }

    if (passwordForm.new_password !== passwordForm.confirm_password) {
      toast.error("Mật khẩu mới và xác nhận mật khẩu chưa khớp")
      return
    }

    changePassword(passwordForm, {
      onSuccess: (message) => {
        setPasswordForm({
          current_password: "",
          new_password: "",
          confirm_password: "",
        })
        toast.success(message || "Đổi mật khẩu thành công")
      },
      onError: (error) => {
        toast.error(error.message || "Không thể đổi mật khẩu")
      },
    })
  }

  const handleAvatarChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""

    if (!file) {
      return
    }

    try {
      const processedFile = await resizeToSquare160(file)
      uploadAvatar(processedFile, {
        onSuccess: (updatedProfile) => {
          updateUser(syncUserPayload(updatedProfile))
          toast.success("Đã cập nhật ảnh đại diện")
        },
        onError: (error) => {
          toast.error(error.message || "Không thể cập nhật ảnh đại diện")
        },
      })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Không thể xử lý ảnh tải lên")
    }
  }

  if (isLoading || !profile) {
    if (!isLoading && error) {
      return (
        <div className="min-h-full bg-slate-50 p-4 md:p-6">
          <div className="mx-auto flex min-h-[60vh] max-w-6xl items-center justify-center">
            <Card className="w-full max-w-lg border-slate-200 bg-white shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg text-slate-900">Không thể tải thông tin tài khoản</CardTitle>
                <CardDescription>{error.message || "Vui lòng tải lại trang hoặc thử lại sau."}</CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      )
    }

    return (
      <div className="min-h-full bg-slate-50 p-4 md:p-6">
        <div className="mx-auto flex min-h-[60vh] max-w-6xl items-center justify-center">
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
            <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
            <span className="text-sm font-medium text-slate-700">Đang tải thông tin tài khoản...</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-full bg-slate-50 p-4 md:p-6">
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <Card className="overflow-hidden border-slate-200 bg-white py-0 shadow-sm">
          <div className="bg-[linear-gradient(135deg,_#0f172a_0%,_#1d4ed8_55%,_#eff6ff_140%)] px-6 py-7 text-white">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <Avatar className="h-20 w-20 border-4 border-white/20 shadow-lg">
                    <AvatarImage src={profile.avatar || undefined} alt={profile.full_name} className="object-cover" />
                    <AvatarFallback className="bg-white/15 text-xl font-semibold text-white">
                      {initials(profile.full_name)}
                    </AvatarFallback>
                  </Avatar>
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-white text-slate-900 shadow-md transition hover:scale-105"
                    aria-label="Đổi ảnh đại diện"
                    disabled={isUploadingAvatar}
                  >
                    {isUploadingAvatar ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
                  </button>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="rounded-full bg-white/15 px-3 py-1 text-white hover:bg-white/15">
                      Mã NV: {profile.code}
                    </Badge>
                    <Badge className="rounded-full bg-emerald-400/20 px-3 py-1 text-emerald-50 hover:bg-emerald-400/20">
                      {profile.employee_status_text}
                    </Badge>
                  </div>
                  <div>
                    <h1 className="text-2xl font-semibold tracking-tight">{profile.full_name}</h1>
                    <p className="mt-1 text-sm text-blue-100">
                      Bạn có thể tự cập nhật thông tin liên hệ, ảnh đại diện và mật khẩu tại đây.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid gap-3 rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm sm:grid-cols-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-blue-100">Vai trò</p>
                  <p className="mt-1 text-sm font-semibold">{profile.role_name || "Chưa phân quyền"}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-blue-100">Chức vụ</p>
                  <p className="mt-1 text-sm font-semibold">{profile.position_name || "Chưa cập nhật"}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-blue-100">Cơ sở lương</p>
                  <p className="mt-1 text-sm font-semibold">{profile.payroll_branch_name || "Chưa cập nhật"}</p>
                </div>
              </div>
            </div>
          </div>
        </Card>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_380px]">
          <div className="space-y-6">
            <Card className="border-slate-200 bg-white shadow-sm">
              <CardHeader className="border-b border-slate-100">
                <CardTitle className="text-lg text-slate-900">Thông tin cá nhân</CardTitle>
                <CardDescription>Các thông tin này sẽ hiển thị trong hệ thống và ở góc tài khoản của bạn.</CardDescription>
              </CardHeader>
              <CardContent>
                <form className="space-y-5" onSubmit={handleProfileSubmit}>
                  <div className="grid gap-5 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="full_name">Họ và tên</Label>
                      <Input
                        id="full_name"
                        value={profileForm.full_name}
                        onChange={(event) => setProfileForm((prev) => ({ ...prev, full_name: event.target.value }))}
                        placeholder="Nhập họ và tên"
                        className="h-11 border-slate-200"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone_number">Số điện thoại</Label>
                      <Input
                        id="phone_number"
                        value={profileForm.phone_number}
                        onChange={(event) => setProfileForm((prev) => ({ ...prev, phone_number: event.target.value }))}
                        placeholder="Nhập số điện thoại"
                        className="h-11 border-slate-200"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={profileForm.email}
                      onChange={(event) => setProfileForm((prev) => ({ ...prev, email: event.target.value }))}
                      placeholder="Nhập email để nhận thông báo"
                      className="h-11 border-slate-200"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-slate-900">Ảnh đại diện</p>
                      <p className="text-xs text-slate-500">Nên dùng ảnh vuông rõ mặt để hiển thị đẹp ở phần đầu trang.</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => avatarInputRef.current?.click()}
                      disabled={isUploadingAvatar}
                      className="border-slate-200"
                    >
                      {isUploadingAvatar ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Đang tải ảnh
                        </>
                      ) : (
                        <>
                          <Camera className="mr-2 h-4 w-4" />
                          Đổi ảnh đại diện
                        </>
                      )}
                    </Button>
                  </div>

                  <div className="flex justify-end">
                    <Button type="submit" className="min-w-[180px] bg-blue-600 hover:bg-blue-700" disabled={isSavingProfile}>
                      {isSavingProfile ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Đang lưu
                        </>
                      ) : (
                        <>
                          <Save className="mr-2 h-4 w-4" />
                          Lưu thay đổi
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card className="border-slate-200 bg-white shadow-sm">
              <CardHeader className="border-b border-slate-100">
                <CardTitle className="text-lg text-slate-900">Đổi mật khẩu</CardTitle>
                <CardDescription>
                  Mật khẩu mới nên đủ mạnh để bảo vệ tài khoản. Sau khi đổi, các phiên đăng nhập cũ sẽ không thể làm mới lại.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form className="space-y-5" onSubmit={handlePasswordSubmit}>
                  <div className="grid gap-5 md:grid-cols-3">
                    <div className="space-y-2">
                      <Label htmlFor="current_password">Mật khẩu hiện tại</Label>
                      <Input
                        id="current_password"
                        type="password"
                        value={passwordForm.current_password}
                        onChange={(event) =>
                          setPasswordForm((prev) => ({ ...prev, current_password: event.target.value }))
                        }
                        placeholder="Nhập mật khẩu hiện tại"
                        className="h-11 border-slate-200"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="new_password">Mật khẩu mới</Label>
                      <Input
                        id="new_password"
                        type="password"
                        value={passwordForm.new_password}
                        onChange={(event) => setPasswordForm((prev) => ({ ...prev, new_password: event.target.value }))}
                        placeholder="Ít nhất 6 ký tự"
                        className="h-11 border-slate-200"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="confirm_password">Xác nhận mật khẩu mới</Label>
                      <Input
                        id="confirm_password"
                        type="password"
                        value={passwordForm.confirm_password}
                        onChange={(event) =>
                          setPasswordForm((prev) => ({ ...prev, confirm_password: event.target.value }))
                        }
                        placeholder="Nhập lại mật khẩu mới"
                        className="h-11 border-slate-200"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <Button type="submit" variant="outline" className="min-w-[180px] border-slate-200" disabled={isChangingPassword}>
                      {isChangingPassword ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Đang cập nhật
                        </>
                      ) : (
                        <>
                          <KeyRound className="mr-2 h-4 w-4" />
                          Đổi mật khẩu
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="border-slate-200 bg-white shadow-sm">
              <CardHeader className="border-b border-slate-100">
                <CardTitle className="text-lg text-slate-900">Thông tin công việc</CardTitle>
                <CardDescription>Những thông tin này do quản trị hệ thống thiết lập để phân quyền và vận hành.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <InfoItem icon={<Shield className="h-4 w-4" />} label="Vai trò hệ thống" value={profile.role_name || "Chưa phân quyền"} />
                <InfoItem icon={<Briefcase className="h-4 w-4" />} label="Chức vụ" value={profile.position_name || "Chưa cập nhật"} />
                <InfoItem icon={<Building2 className="h-4 w-4" />} label="Cơ sở lương" value={profile.payroll_branch_name || "Chưa cập nhật"} />
                <InfoItem icon={<Calendar className="h-4 w-4" />} label="Ngày vào làm" value={formatDate(profile.started_date)} />
                <InfoItem icon={<BadgeCheck className="h-4 w-4" />} label="Trạng thái tài khoản" value={profile.employee_status_text || "Chưa cập nhật"} />
              </CardContent>
            </Card>

            <Card className="border-slate-200 bg-white shadow-sm">
              <CardHeader className="border-b border-slate-100">
                <CardTitle className="text-lg text-slate-900">Thông tin liên kết</CardTitle>
                <CardDescription>Dùng để bạn dễ đối chiếu khi cần hỗ trợ từ quản trị viên.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <InfoItem icon={<User2 className="h-4 w-4" />} label="Mã nhân viên" value={profile.code} />
                <InfoItem icon={<Phone className="h-4 w-4" />} label="Số điện thoại" value={profile.phone_number || "Chưa cập nhật"} />
                <InfoItem icon={<Mail className="h-4 w-4" />} label="Email" value={profile.email || "Chưa cập nhật"} />
                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                  <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-600 shadow-sm">
                      <Building2 className="h-4 w-4" />
                    </span>
                    Cơ sở được gán
                  </div>
                  {profile.branches.length ? (
                    <div className="flex flex-wrap gap-2">
                      {profile.branches.map((branch) => (
                        <Badge key={branch.id} variant="secondary" className="rounded-full bg-white px-3 py-1 text-slate-700 shadow-sm">
                          {branch.branch_name}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500">Tài khoản này chưa được gán cơ sở làm việc.</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
