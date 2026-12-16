import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  identityApi,
  type AuthorityInput,
  type IdentityField,
} from '../services/api/identityApi'
import { useRefreshBranding } from '../lib/branding'
import { applySchoolTheme } from '../lib/schoolTheme'

export const IDENTITY_KEYS = {
  identity: ['school-identity'] as const,
  authorities: ['school-authorities'] as const,
}

export function useSchoolIdentity() {
  return useQuery({ queryKey: IDENTITY_KEYS.identity, queryFn: () => identityApi.getIdentity() })
}

/** Upload or replace the logo and/or cover. Refreshes branding so the sidebar updates at once. */
export function useSaveIdentity() {
  const qc = useQueryClient()
  const refreshBranding = useRefreshBranding()
  return useMutation({
    mutationFn: (files: { logo?: File | null; cover?: File | null }) => identityApi.saveIdentity(files),
    onSuccess: async (saved) => {
      qc.setQueryData(IDENTITY_KEYS.identity, saved)
      await refreshBranding()
    },
  })
}

/**
 * Saves (or, with null, resets) the theme colour. The new colour is applied to the page straight
 * away and the branding query is refreshed so the login page / portals pick it up too.
 */
export function useSaveThemeColor() {
  const qc = useQueryClient()
  const refreshBranding = useRefreshBranding()
  return useMutation({
    mutationFn: (themeColor: string | null) => identityApi.saveThemeColor(themeColor),
    onSuccess: async (saved, themeColor) => {
      qc.setQueryData(IDENTITY_KEYS.identity, saved)
      const color = saved.theme_color === undefined ? themeColor : saved.theme_color
      applySchoolTheme(color, saved.theme_foreground)
      await refreshBranding()
    },
  })
}

export function useRemoveIdentityImage() {
  const qc = useQueryClient()
  const refreshBranding = useRefreshBranding()
  return useMutation({
    mutationFn: (field: IdentityField) => identityApi.removeIdentityImage(field),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: IDENTITY_KEYS.identity })
      await refreshBranding()
    },
  })
}

export function useAuthorities() {
  return useQuery({ queryKey: IDENTITY_KEYS.authorities, queryFn: () => identityApi.listAuthorities() })
}

export function useCreateAuthority() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: AuthorityInput) => identityApi.createAuthority(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: IDENTITY_KEYS.authorities }),
  })
}

export function useUpdateAuthority() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<AuthorityInput> }) =>
      identityApi.updateAuthority(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: IDENTITY_KEYS.authorities }),
  })
}

export function useDeactivateAuthority() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => identityApi.deactivateAuthority(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: IDENTITY_KEYS.authorities }),
  })
}

export type SignaturePayload =
  | { kind: 'data_url'; dataUrl: string }
  | { kind: 'file'; file: File }

export function useSetSignature() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload, consent }: { id: string; payload: SignaturePayload; consent: boolean }) =>
      payload.kind === 'data_url'
        ? identityApi.setSignatureFromDataUrl(id, payload.dataUrl, consent)
        : identityApi.setSignatureFromFile(id, payload.file, consent),
    onSuccess: () => qc.invalidateQueries({ queryKey: IDENTITY_KEYS.authorities }),
  })
}
