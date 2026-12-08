'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ShieldAlert,
  ShieldCheck,
  Lock,
  Mail,
  Eye,
  EyeOff,
  Server,
  Cpu,
  ArrowLeft,
  Activity,
  CheckCircle2,
} from 'lucide-react';
import { NexeraLogo } from '@/components/brand/NexeraLogo';
import Alert from '@/components/ui/alert/Alert';
import Button from '@/components/ui/button/Button';
import Input from '@/components/form/input/InputField';
import Label from '@/components/form/Label';
import Checkbox from '@/components/form/input/Checkbox';
import { ThemeToggleButton } from '@/components/common/ThemeToggleButton';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { signInSchema, type SignInFormValues } from '@/modules/auth/schemas/signIn.schema';
import { ApiValidationError } from '@/shared/core/ApiValidationError';
import { AUTH_ROUTES } from '@/modules/auth/constants/routes';
import { LoadingBlock, useActionFeedbackStore } from '@/shared/components/feedback';

export default function PlatformLoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const { login, isLoading, error, clearError } = useAuth();
  const isRedirecting = useActionFeedbackStore((state) => state.isRedirecting);
  const redirectMessage = useActionFeedbackStore((state) => state.redirectMessage);

  React.useEffect(() => {
    document.title = "Connexion Super Administrateur | Nexera SaaS Control Plane";
  }, []);

  const {
    register,
    control,
    handleSubmit,
    setError: setFieldError,
    formState: { errors },
  } = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: '',
      password: '',
      rememberMe: false,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    clearError();
    try {
      await login(values, 'platform');
    } catch (err: any) {
      if (err instanceof ApiValidationError) {
        Object.entries(err.fieldErrors).forEach(([field, msg]) => {
          if (field === 'email' || field === 'password') {
            setFieldError(field, { type: 'server', message: msg });
          }
        });
      } else if (err?.statusCode === 401) {
        setFieldError('password', {
          type: 'server',
          message: 'Vérifiez votre adresse email et votre mot de passe.',
        });
      }
    }
  });

  if (isRedirecting) {
    return (
      <LoadingBlock
        fullScreen
        label={redirectMessage ?? "Redirection vers la Console Super Administrateur..."}
      />
    );
  }

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-slate-950 text-slate-100 selection:bg-indigo-600 selection:text-white">
      {/* Colonne Gauche : Formulaire de connexion Super Admin */}
      <div className="w-full lg:w-1/2 flex flex-col justify-between p-4 sm:p-8 lg:p-16 z-10 bg-slate-950/90 backdrop-blur-md">
        {/* En-tête / Retour */}
        <div className="flex items-center justify-between">
          <Link
            href={AUTH_ROUTES.signIn}
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Espace Entreprise / Cabinet</span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-indigo-500/40 bg-indigo-500/15 text-[11px] font-mono font-semibold text-indigo-300 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              CONSOLE SUPER ADMIN
            </span>
            <ThemeToggleButton />
          </div>
        </div>

        {/* Corps central du formulaire */}
        <div className="my-auto max-w-md w-full mx-auto py-8">
          {/* Logo & Titre */}
          <div className="mb-8">
            <div className="mb-4">
              <NexeraLogo workspace="platform" showContext={true} />
            </div>

            {/* Bandeau d'avertissement et d'identification Super Admin explicite */}
            <div className="p-3.5 rounded-xl bg-gradient-to-r from-indigo-950 via-indigo-900/60 to-purple-950/40 border border-indigo-500/40 text-indigo-200 mb-4 shadow-sm space-y-1">
              <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wider text-indigo-300">
                <ShieldAlert className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>Portail Super Administrateur Global</span>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">
                Plateforme de supervision multi-tenant et gestion centralisée des accès SaaS Nexera.
              </p>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white mb-2">
              Connexion Super Administrateur
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Accès réservé exclusivement aux administrateurs de la plateforme. Cet espace permet le contrôle global de toutes les entreprises et infrastructures.
            </p>
          </div>

          {/* Alertes d'erreur */}
          {error && (
            <div className="mb-6">
              <Alert variant="error" title="Échec d'authentification" message={error} />
            </div>
          )}

          {/* Formulaire */}
          <form onSubmit={onSubmit} className="space-y-5">
            <div>
              <Label className="text-xs font-medium text-slate-300">
                E-mail administrateur <span className="text-rose-400">*</span>
              </Label>
              <div className="relative mt-1">
                <Input
                  type="email"
                  placeholder="admin@nexera.erp"
                  {...register('email')}
                  error={Boolean(errors.email)}
                  hint={errors.email?.message}
                  className="bg-slate-900/90 border-slate-800 text-white placeholder-slate-500 focus:border-indigo-500 focus:ring-indigo-500/30 text-xs py-2.5"
                />
                <Mail className="w-4 h-4 text-slate-500 absolute right-3.5 top-3 pointer-events-none" />
              </div>
            </div>

            <div>
              <Label className="text-xs font-medium text-slate-300">
                Mot de passe maître <span className="text-rose-400">*</span>
              </Label>
              <div className="relative mt-1">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••••••"
                  {...register('password')}
                  error={Boolean(errors.password)}
                  hint={errors.password?.message}
                  className="bg-slate-900/90 border-slate-800 text-white placeholder-slate-500 focus:border-indigo-500 focus:ring-indigo-500/30 text-xs py-2.5 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-white transition-colors p-0.5"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <Controller
                name="rememberMe"
                control={control}
                render={({ field }) => (
                  <label className="flex items-center gap-2 cursor-pointer text-slate-300 hover:text-white">
                    <Checkbox
                      checked={field.value ?? false}
                      onChange={field.onChange}
                    />
                    <span>Maintenir la session active</span>
                  </label>
                )}
              />

              <span className="text-[11px] text-slate-500 font-mono">
                2FA &amp; RLS Actifs
              </span>
            </div>

            <div>
              <Button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2.5 shadow-lg shadow-indigo-600/30 transition-all text-sm"
                size="sm"
                disabled={isLoading}
                loading={isLoading}
                startIcon={<Lock className="w-4 h-4" />}
              >
                {isLoading ? 'Vérification des accès Super Admin...' : 'Se connecter en tant que Super Admin'}
              </Button>
            </div>
          </form>

          {/* Avis de sécurité */}
          <div className="mt-8 p-3.5 rounded-xl border border-indigo-900/40 bg-slate-900/60 text-[11px] text-slate-400 space-y-1">
            <div className="flex items-center gap-2 font-semibold text-indigo-300">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
              <span>Zone Sécurisée — Accès Restreint Super Admin</span>
            </div>
            <p className="leading-relaxed">
              Toutes les actions et connexions sur cette console sont enregistrées de façon inaltérable dans le registre d&apos;audit (Append-Only) avec horodatage, empreinte et adresse IP.
            </p>
          </div>
        </div>

        {/* Pied de page */}
        <div className="pt-6 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500 gap-2">
          <span>&copy; {new Date().getFullYear()} NEXERA ERP • Infrastructure Cloud</span>
          <div className="flex items-center gap-4">
            <Link href={AUTH_ROUTES.signIn} className="hover:text-slate-300 transition-colors">
              Connexion Entreprise
            </Link>
            <span className="text-slate-700">•</span>
            <span>Version 2.0.0</span>
          </div>
        </div>
      </div>

      {/* Colonne Droite : Panneau de présentation technique Super Admin */}
      <div className="hidden lg:flex w-1/2 bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 p-12 flex-col justify-between relative overflow-hidden border-l border-slate-800/60">
        {/* Arrière-plan décoratif */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(99,102,241,0.15),transparent_70%)] pointer-events-none" />
        <div className="absolute -right-24 -bottom-24 w-96 h-96 rounded-full bg-indigo-600/10 blur-3xl pointer-events-none" />

        {/* En-tête droite */}
        <div className="flex items-center justify-between z-10">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-indigo-400" />
            <span className="text-xs font-mono font-semibold tracking-wider text-indigo-300">
              NEXERA GLOBAL PLATFORM ENGINE
            </span>
          </div>
          <span className="text-xs text-slate-400 font-mono">SLA 99.98%</span>
        </div>

        {/* Bloc central illustré */}
        <div className="my-auto max-w-lg z-10 space-y-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 shadow-inner">
            <Server className="w-7 h-7" />
          </div>

          <div className="space-y-3">
            <h2 className="text-3xl font-extrabold text-white tracking-tight leading-snug">
              Pilotage centralisé de tous vos tenants et entreprises clientes
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Supervisez l&apos;ensemble de l&apos;écosystème NEXERA sans aucune restriction de périmètre entreprise : quotas de stockage, sessions d&apos;assistance JIT, santé technique et audits inaltérables.
            </p>
          </div>

          {/* Grille de métriques clés */}
          <div className="grid grid-cols-2 gap-3 pt-4">
            <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/60 backdrop-blur-sm space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-indigo-300 font-medium">
                <Cpu className="w-3.5 h-3.5" />
                <span>Multi-Tenancy</span>
              </div>
              <span className="text-lg font-bold text-white font-mono">Isolation RLS</span>
              <p className="text-[11px] text-slate-400">PostgreSQL partitionné sécurisé</p>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/60 backdrop-blur-sm space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-emerald-300 font-medium">
                <Activity className="w-3.5 h-3.5" />
                <span>Supervision</span>
              </div>
              <span className="text-lg font-bold text-white font-mono">Temps Réel</span>
              <p className="text-[11px] text-slate-400">Télémétrie, crons &amp; incidents</p>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/60 backdrop-blur-sm space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-sky-300 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Support JIT</span>
              </div>
              <span className="text-lg font-bold text-white font-mono">Zero-Knowledge</span>
              <p className="text-[11px] text-slate-400">Sessions éphémères contrôlées</p>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/60 backdrop-blur-sm space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-amber-300 font-medium">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Audit Trail</span>
              </div>
              <span className="text-lg font-bold text-white font-mono">Append-Only</span>
              <p className="text-[11px] text-slate-400">Journalisation cryptographique</p>
            </div>
          </div>
        </div>

        {/* Pied droite */}
        <div className="flex items-center justify-between text-xs text-slate-400 z-10 pt-4 border-t border-slate-800/80 font-mono">
          <span>Control Plane Region : eu-west-3</span>
          <span className="text-indigo-400 font-medium">Statut : OPÉRATIONNEL</span>
        </div>
      </div>
    </div>
  );
}
