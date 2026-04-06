export interface MenuItem {
  label: string
  href: string
  adminOnly?: boolean
}

export type MegaMenuData = {
  [key: string]: {
    [category: string]: MenuItem[]
  }
}
