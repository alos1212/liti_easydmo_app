import type { CSSProperties } from 'react'

import type { AuthenticatedDmo } from '@/services/auth/types'

const DEFAULT_PRIMARY_COLOR = '#0A2E68'
const DEFAULT_SECONDARY_COLOR = '#C98506'

export type BrandingTheme = {
  name: string
  primaryColor: string
  secondaryColor: string
  titleColor: string
  primaryForeground: string
  secondaryForeground: string
  primarySoft: string
  primaryBorder: string
  primaryShadow: string
  secondarySoft: string
  secondaryBorder: string
  logoUrl: string | null
}

export function resolveBranding(dmo?: AuthenticatedDmo | null): BrandingTheme {
  const primaryColor = normalizeHexColor(dmo?.primary_color, DEFAULT_PRIMARY_COLOR)
  const secondaryColor = normalizeHexColor(dmo?.secondary_color, DEFAULT_SECONDARY_COLOR)
  const titleColor = normalizeHexColor(dmo?.title_color, getContrastingColor(primaryColor))

  return {
    name: dmo?.name ?? 'EASY DMO',
    primaryColor,
    secondaryColor,
    titleColor,
    primaryForeground: getContrastingColor(primaryColor),
    secondaryForeground: getContrastingColor(secondaryColor),
    primarySoft: withAlpha(primaryColor, 0.08),
    primaryBorder: withAlpha(primaryColor, 0.18),
    primaryShadow: withAlpha(primaryColor, 0.22),
    secondarySoft: withAlpha(secondaryColor, 0.14),
    secondaryBorder: withAlpha(secondaryColor, 0.3),
    logoUrl: dmo?.logo_url ?? null,
  }
}

export function buildBrandingCssVariables(branding: BrandingTheme): CSSProperties {
  return {
    '--theme-primary': branding.primaryColor,
    '--theme-primary-foreground': branding.primaryForeground,
    '--theme-primary-title': branding.titleColor,
    '--theme-primary-soft': branding.primarySoft,
    '--theme-primary-border': branding.primaryBorder,
    '--theme-primary-shadow': branding.primaryShadow,
    '--theme-secondary': branding.secondaryColor,
    '--theme-secondary-foreground': branding.secondaryForeground,
    '--theme-secondary-soft': branding.secondarySoft,
    '--theme-secondary-border': branding.secondaryBorder,
    '--sidebar': branding.primaryColor,
    '--sidebar-foreground': '#f5f7fb',
    '--sidebar-primary': branding.secondaryColor,
    '--sidebar-primary-foreground': branding.secondaryForeground,
    '--sidebar-accent': branding.secondarySoft,
    '--sidebar-accent-foreground': '#f5f7fb',
    '--sidebar-border': branding.secondaryBorder,
    '--sidebar-ring': branding.secondaryColor,
  } as CSSProperties
}

function normalizeHexColor(value: string | null | undefined, fallback: string) {
  if (!value || !/^#[0-9A-Fa-f]{6}$/.test(value)) {
    return fallback
  }

  return value.toUpperCase()
}

function withAlpha(hex: string, alpha: number) {
  const normalizedAlpha = Math.max(0, Math.min(1, alpha))
  const rgb = hexToRgb(hex)

  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${normalizedAlpha})`
}

function getContrastingColor(hex: string) {
  const rgb = hexToRgb(hex)
  const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255

  return luminance > 0.62 ? '#0A2540' : '#FFFFFF'
}

function hexToRgb(hex: string) {
  const value = hex.replace('#', '')

  return {
    r: Number.parseInt(value.slice(0, 2), 16),
    g: Number.parseInt(value.slice(2, 4), 16),
    b: Number.parseInt(value.slice(4, 6), 16),
  }
}
