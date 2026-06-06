import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/hooks/use-auth'
import type { AuthenticatedDmo } from '@/services/auth/types'

export function DashboardPage() {
  const { user } = useAuth()
  const currentDmo = user?.dmo ?? null

  return (
    <div className="space-y-6">
      <section className="space-y-1">
        <h1 className="text-3xl font-semibold text-[var(--theme-primary)]">{content.title}</h1>
        <p className="text-sm leading-6 text-[#475569]">
          {currentDmo ? content.assignedDescription : content.defaultDescription}
        </p>
      </section>

      {currentDmo ? (
        <Card className="border-[color:var(--theme-primary)] bg-white shadow-sm">
          <CardHeader className="space-y-1">
            <CardTitle className="text-xl text-[var(--theme-primary)]">
              {content.dmoTitle}
            </CardTitle>
            <p className="text-sm leading-6 text-[#475569]">{content.dmoDescription}</p>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              <DetailItem
                label={content.fields.name}
                value={currentDmo.name}
              />
              <DetailItem
                label={content.fields.entityType}
                value={currentDmo.entity_type}
              />
              <DetailItem
                label={content.fields.location}
                value={formatDmoGeography(currentDmo)}
              />
              <DetailItem
                label={content.fields.email}
                value={currentDmo.contact_email}
              />
              <DetailItem
                label={content.fields.phone}
                value={currentDmo.contact_phone}
              />
              <DetailItem
                label={content.fields.website}
                value={currentDmo.website}
              />
              <DetailItem
                label={content.fields.description}
                value={currentDmo.description}
                className="md:col-span-2"
              />
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}

function DetailItem({
  label,
  value,
  className,
}: {
  label: string
  value: string | null
  className?: string
}) {
  return (
    <div className={className}>
      <p className="text-xs uppercase tracking-[0.18em] text-[#64748b]">{label}</p>
      <p className="mt-2 text-sm leading-6 text-[#1e293b]">
        {value?.trim() ? value : content.notAvailable}
      </p>
    </div>
  )
}

function formatDmoGeography(dmo: AuthenticatedDmo) {
  const parts = [
    dmo.city?.name,
    dmo.state?.name,
    dmo.country?.name,
    dmo.continent?.name,
  ].filter(Boolean)

  return parts.length > 0 ? parts.join(' / ') : null
}

const content = {
  title: 'Inicio',
  defaultDescription: 'Pantalla temporal del sistema.',
  assignedDescription: 'Informacion basica del DMO asignado al usuario autenticado.',
  dmoTitle: 'Informacion del DMO',
  dmoDescription: 'Resumen basico de la entidad gestora asociada a tu cuenta.',
  notAvailable: 'No disponible',
  fields: {
    name: 'Nombre institucional',
    entityType: 'Tipo de entidad',
    location: 'Ubicacion',
    email: 'Correo de contacto',
    phone: 'Telefono',
    website: 'Sitio web',
    description: 'Descripcion',
  },
} as const
