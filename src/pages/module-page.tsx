import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

type ModulePageProps = {
  eyebrow: string
  title: string
  description: string
}

export function ModulePage({ eyebrow, title, description }: ModulePageProps) {
  const t = content

  return (
    <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
      <Card className="border-[#0a2e68] bg-white shadow-sm">
        <CardHeader className="space-y-3">
          <p className="text-[0.72rem] font-semibold uppercase tracking-[0.24em] text-[#0a2e68]">
            {eyebrow}
          </p>
          <CardTitle className="text-3xl text-[#0a2e68]">{title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm leading-6 text-[#475569]">
          <p>{description}</p>
          <p>
            {t.protectedDescription}
          </p>
        </CardContent>
      </Card>

      <Card className="border-[#0a2e68] bg-[#0a2e68] text-white shadow-xl shadow-[#0a2e68]/18">
        <CardHeader>
          <CardTitle className="text-xl">{t.readyTitle}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-slate-300">
          <p>{t.body}</p>
          <div className="rounded-3xl border border-[#c98506]/25 bg-white/5 px-4 py-4">
            <p className="text-xs uppercase tracking-[0.2em] text-[#c98506]">
              {t.nextStepLabel}
            </p>
            <p className="mt-2 text-base font-medium text-white">
              {t.nextStepBody}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

const content = {
  protectedDescription:
    'Esta ruta ya esta protegida por el shell autenticado, asi que la misma regla de acceso se aplicara a los siguientes modulos que construyas aqui.',
  readyTitle: 'Lista para crecer',
  body: 'Usa esta seccion para filtros, tablas, flujos de aprobacion o KPIs ligados a este modulo.',
  nextStepLabel: 'Siguiente paso sugerido',
  nextStepBody: 'Conecta aqui la primera vista protegida con datos reales desde la capa de servicios.',
} as const
