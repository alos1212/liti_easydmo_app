export type GeographyReference = {
  id: number
  name: string
}

export type AuthenticatedDmo = {
  id: number
  name: string
  entity_type: string
  continent_id: number | null
  country_id: number | null
  state_id: number | null
  city_id: number | null
  continent: GeographyReference | null
  country: GeographyReference | null
  state: GeographyReference | null
  city: GeographyReference | null
  contact_email: string | null
  contact_phone: string | null
  website: string | null
  primary_color: string
  secondary_color: string
  title_color: string
  logo_url: string | null
  icon_url: string | null
  description: string | null
}

export type AuthenticatedUser = {
  id: number
  name: string
  username: string
  email: string
  roles: string[]
  permissions: string[]
  dmo: AuthenticatedDmo | null
}

export type AuthSession = {
  token: string
  tokenType: string
  user: AuthenticatedUser
}

export type LoginPayload = {
  login: string
  password: string
  deviceName?: string
}

export type LoginResponse = {
  message: string
  data: {
    token: string
    token_type: string
    user: AuthenticatedUser
  }
}

export type ProfileResponse = {
  data: {
    user: AuthenticatedUser
  }
}
