/**
 * React Query hooks for school groups (chains). See services/api/groupsApi.ts.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  groupsService,
  type AddMemberPayload,
  type CreateGroupSchoolPayload,
  type GroupId,
} from '../services/api/groupsApi'

export const groupKeys = {
  all: ['groups'] as const,
  mine: ['groups', 'mine'] as const,
  dashboard: (id: GroupId) => ['groups', id, 'dashboard'] as const,
  billing: (id: GroupId) => ['groups', id, 'billing'] as const,
  platform: ['groups', 'platform'] as const,
  platformDetail: (id: GroupId) => ['groups', 'platform', id] as const,
  members: (id: GroupId) => ['groups', 'platform', id, 'members'] as const,
}

export function useMyGroups(enabled = true) {
  return useQuery({ queryKey: groupKeys.mine, queryFn: () => groupsService.getMyGroups(), enabled })
}

export function useGroupDashboard(groupId: GroupId | undefined) {
  return useQuery({
    queryKey: groupKeys.dashboard(groupId ?? ''),
    queryFn: () => groupsService.getDashboard(groupId!),
    enabled: groupId !== undefined,
  })
}

export function useGroupBilling(groupId: GroupId | undefined, enabled = true) {
  return useQuery({
    queryKey: groupKeys.billing(groupId ?? ''),
    queryFn: () => groupsService.getBilling(groupId!),
    enabled: groupId !== undefined && enabled,
  })
}

export function useCreateGroupSchool(groupId: GroupId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateGroupSchoolPayload) => groupsService.createSchool(groupId, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: groupKeys.mine })
      void qc.invalidateQueries({ queryKey: groupKeys.dashboard(groupId) })
      void qc.invalidateQueries({ queryKey: groupKeys.billing(groupId) })
    },
  })
}

// super_admin ---------------------------------------------------------------

export function usePlatformGroups(enabled = true) {
  return useQuery({ queryKey: groupKeys.platform, queryFn: () => groupsService.listPlatformGroups(), enabled })
}

export function usePlatformGroup(id: GroupId | undefined) {
  return useQuery({
    queryKey: groupKeys.platformDetail(id ?? ''),
    queryFn: () => groupsService.getPlatformGroup(id!),
    enabled: id !== undefined,
  })
}

export function useGroupMembers(id: GroupId | undefined) {
  return useQuery({
    queryKey: groupKeys.members(id ?? ''),
    queryFn: () => groupsService.listMembers(id!),
    enabled: id !== undefined,
  })
}

/** Everything a platform-group change can touch: the lists, the group, its members, and the organizations table. */
function usePlatformInvalidate() {
  const qc = useQueryClient()
  return () => {
    void qc.invalidateQueries({ queryKey: groupKeys.platform })
    void qc.invalidateQueries({ queryKey: ['organizations'] })
  }
}

export function useCreatePlatformGroup() {
  const done = usePlatformInvalidate()
  return useMutation({
    mutationFn: (payload: { name: string; slug?: string }) => groupsService.createPlatformGroup(payload),
    onSuccess: done,
  })
}

export function useDeletePlatformGroup() {
  const done = usePlatformInvalidate()
  return useMutation({ mutationFn: (id: GroupId) => groupsService.deletePlatformGroup(id), onSuccess: done })
}

export function useAttachSchool(id: GroupId) {
  const done = usePlatformInvalidate()
  return useMutation({ mutationFn: (slug: string) => groupsService.attachSchool(id, slug), onSuccess: done })
}

export function useDetachSchool(id: GroupId) {
  const done = usePlatformInvalidate()
  return useMutation({ mutationFn: (slug: string) => groupsService.detachSchool(id, slug), onSuccess: done })
}

export function useAddGroupMember(id: GroupId) {
  const done = usePlatformInvalidate()
  return useMutation({ mutationFn: (payload: AddMemberPayload) => groupsService.addMember(id, payload), onSuccess: done })
}

export function useRemoveGroupMember(id: GroupId) {
  const done = usePlatformInvalidate()
  return useMutation({ mutationFn: (username: string) => groupsService.removeMember(id, username), onSuccess: done })
}
