/** How wide a page's content may be. Most pages use the default; wide data screens opt out of the cap, forms opt in to a narrower one. */
export type AdminPageWidth = 'default' | 'wide' | 'narrow'

export const ADMIN_PAGE_WIDTH_CLASS: Record<AdminPageWidth, string> = {
  default: 'max-w-7xl',
  wide: '',
  narrow: 'max-w-4xl',
}
