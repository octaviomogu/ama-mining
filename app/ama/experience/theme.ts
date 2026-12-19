export type AmaTheme = 'dark' | 'light'
export const THEME_STORAGE_KEY = 'ama-experience-theme-v1'
export const DEFAULT_THEME: AmaTheme = 'dark'

export const PALETTES = {
 dark: {
  bg:'#0B0D10', surface:'#15191E', raised:'#242B33', field:'#11161C', line:'#394550',
  text:'#F1F5F9', muted:'#A1ADB9', accent:'#F4C44E', brand:'#D4A017',
  action:'#F4C44E', 'on-action':'#111418',
  danger:'#FCA5A5', success:'#86EFAC', warning:'#FCD34D', info:'#7DD3FC',
 },
 light: {
  bg:'#F1F5F9', surface:'#FFFFFF', raised:'#E8EDF2', field:'#FFFFFF', line:'#8896A6',
  text:'#15202D', muted:'#475569', accent:'#765006', brand:'#D4A017',
  action:'#F4C44E', 'on-action':'#111418',
  danger:'#B91C1C', success:'#166534', warning:'#82510E', info:'#075985',
 },
} as const

export function normalizeTheme(value: unknown): AmaTheme {
 return value === 'light' ? 'light' : DEFAULT_THEME
}
export function themeVariables(theme: AmaTheme): Record<string,string> {
 return Object.fromEntries(Object.entries(PALETTES[theme]).map(([key,value])=>['--ama-'+key,value]))
}
