import { type FormEvent, useState } from 'react'
import { ArrowRight, Lock, Mail } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/hooks/use-auth'
import { useServiceAction } from '@/hooks/use-service-action'

type LoginFormState = {
  login: string
  password: string
}

const content = {
  badge: 'Optimizacion de procesos',
  heading: 'Bienvenido a EASY DMO',
  intro:
    'Desde aqui su equipo podra optimizar procesos internos, centralizar operaciones y mejorar la ejecucion diaria dentro de la compania.',
  loginTitle: 'Iniciar sesion',
  loginDescription: 'Escribe tu correo o usuario y contrasena para continuar.',
  emailLabel: 'Correo o usuario',
  emailPlaceholder: 'nombre@empresa.com o usuario',
  passwordLabel: 'Contrasena',
  forgotPassword: 'Olvide mi contrasena',
  submit: 'Entrar',
  submitPending: 'Ingresando...',
} as const

const initialFormState: LoginFormState = {
  login: '',
  password: '',
}

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { signIn } = useAuth()
  const [formState, setFormState] = useState<LoginFormState>(initialFormState)
  const { execute: executeLogin, isLoading, error, clearError } = useServiceAction(signIn)
  const t = content
  const redirectPath =
    ((location.state as { from?: { pathname?: string } } | null)?.from?.pathname) || '/'
  const isSubmitDisabled = isLoading || formState.login.trim() === '' || formState.password === ''

  function handleFieldChange(field: keyof LoginFormState, value: string) {
    if (error) {
      clearError()
    }

    setFormState((currentState) => ({
      ...currentState,
      [field]: value,
    }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const session = await executeLogin({
      login: formState.login.trim(),
      password: formState.password,
    })

    if (!session) {
      return
    }

    navigate(redirectPath, { replace: true })
  }

  return (
    <main
      lang="es"
      className="relative min-h-screen overflow-hidden bg-[#0a2e68] text-[#f5f7fb]"
    >
      <img
        src="/images/login-bg-water.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,rgba(10,46,104,0.74)_8%,rgba(10,46,104,0.54)_46%,rgba(10,46,104,0.7)_100%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(201,133,6,0.09),transparent_34%),radial-gradient(circle_at_bottom_right,rgba(201,133,6,0.07),transparent_28%)]" />
      <div className="pointer-events-none absolute top-0 left-0 h-40 w-40 rounded-br-[5rem] bg-[#c98506]/7" />
      <div className="pointer-events-none absolute right-0 bottom-0 h-36 w-36 rounded-tl-[4.5rem] bg-[#c98506]/10" />

      <section className="relative mx-auto grid min-h-screen w-full max-w-6xl items-center gap-8 px-4 py-8 md:grid-cols-[1.1fr_0.9fr] md:px-8">
        <article className="rounded-3xl border border-[#c98506]/35 bg-[#0a2e68]/44 p-8 shadow-2xl shadow-[#0a2e68]/30 backdrop-blur-md">
          <img
            src="/images/logo.png"
            alt="EASY DMO"
            className="mb-6 h-auto w-80 max-w-full"
          />
          <p className="mb-4 inline-flex items-center rounded-full border border-[#c98506]/65 bg-[#c98506]/15 px-3 py-1 text-xs font-medium tracking-wide text-[#c98506]">
            {t.badge}
          </p>
          <h1 className="text-balance text-3xl font-semibold leading-tight text-white md:text-4xl">
            {t.heading}
          </h1>
          <p className="mt-4 max-w-xl text-pretty text-slate-100/90">{t.intro}</p>
        </article>

        <Card className="border-[#c98506]/40 bg-[#0a2e68]/76 text-white shadow-2xl shadow-black/45 backdrop-blur-xl">
          <CardHeader className="space-y-2">
            <CardTitle className="text-2xl font-semibold">{t.loginTitle}</CardTitle>
            <CardDescription className="text-slate-200/90">
              {t.loginDescription}
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form className="space-y-5" onSubmit={handleSubmit}>
              {error ? (
                <div
                  role="alert"
                  className="rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-100"
                >
                  {error}
                </div>
              ) : null}

              <div className="space-y-2">
                <label htmlFor="login" className="text-sm font-medium text-slate-100">
                  {t.emailLabel}
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#c98506]" />
                  <Input
                    id="login"
                    name="login"
                    type="text"
                    autoComplete="username"
                    value={formState.login}
                    onChange={(event) => handleFieldChange('login', event.target.value)}
                    placeholder={t.emailPlaceholder}
                    className="h-11 border-[#c98506]/45 bg-[#0a2e68]/75 pl-9 text-white placeholder:text-slate-300 focus-visible:border-[#c98506] focus-visible:ring-[#c98506]/35"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-4">
                  <label
                    htmlFor="password"
                    className="text-sm font-medium text-slate-100"
                  >
                    {t.passwordLabel}
                  </label>
                  <a
                    href="#"
                    className="text-sm font-medium text-[#c98506] transition hover:opacity-90"
                  >
                    {t.forgotPassword}
                  </a>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#c98506]" />
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    value={formState.password}
                    onChange={(event) => handleFieldChange('password', event.target.value)}
                    placeholder="••••••••"
                    className="h-11 border-[#c98506]/45 bg-[#0a2e68]/75 pl-9 text-white placeholder:text-slate-300 focus-visible:border-[#c98506] focus-visible:ring-[#c98506]/35"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={isSubmitDisabled}
                className="h-11 w-full border border-[#c98506] bg-[#c98506] text-[#0a2e68] hover:opacity-90"
              >
                {isLoading ? t.submitPending : t.submit}
                <ArrowRight className="size-4" />
              </Button>
            </form>
          </CardContent>
        </Card>
      </section>
    </main>
  )
}
