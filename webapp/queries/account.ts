import {
  changeMyPassword,
  getMyProfile,
  updateMyAvatar,
  updateMyProfile,
  type IChangeMyPasswordBody,
  type IUpdateMyProfileBody,
} from "@/lib/api/account"
import { useMutation, useQuery } from "@tanstack/react-query"
import { queryClient } from "."

export const useGetMyProfile = () => {
  return useQuery({
    queryKey: ["my-profile"],
    queryFn: getMyProfile,
  })
}

export const useUpdateMyProfile = () => {
  return useMutation({
    mutationFn: (body: IUpdateMyProfileBody) => updateMyProfile(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-profile"] })
    },
  })
}

export const useUpdateMyAvatar = () => {
  return useMutation({
    mutationFn: (file: File) => updateMyAvatar(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-profile"] })
    },
  })
}

export const useChangeMyPassword = () => {
  return useMutation({
    mutationFn: (body: IChangeMyPasswordBody) => changeMyPassword(body),
  })
}
