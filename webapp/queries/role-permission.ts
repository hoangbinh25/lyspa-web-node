import { useMutation, useQuery } from "@tanstack/react-query"
import { queryClient } from "./"
import { getRolePermissions, updateRolePermissions, RoleName } from "@/lib/api/role"

export const useGetRolePermissions = (role: RoleName, options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: ["role-permissions", role],
    queryFn: () => getRolePermissions(role),
    enabled: options?.enabled ?? true,
  })
}

export const useUpdateRolePermissions = () => {
  return useMutation({
    mutationFn: ({ role, permissionCodes }: { role: RoleName; permissionCodes: string[] }) =>
      updateRolePermissions(role, permissionCodes),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["role-permissions", variables.role] })
    },
  })
}
