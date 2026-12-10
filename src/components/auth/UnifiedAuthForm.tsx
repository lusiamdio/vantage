/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Unified Sign-In & Sign-Up Portal + Cryptographic Admin Command Access
 * Includes 12deg Y-axis mode cross-morph, focus left-to-right underline draw,
 * amber subtle horizontal shake errors, and circular progress -> checkmark completion morph.
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { UserRole, UserProfile } from '../../types';
import {
  unifiedLogin,
  supabaseSignUp,
  supabaseOAuthSignIn,
  supabaseResetPassword,
  registerPlatformUser,
  checkAdminSetupStatus,
  claimAdminSetup,
  ADMIN_COMMAND_EMAIL,
} from '../../services/supabase';
import { useI18n } from '../../services/i18nContext';

interface UnifiedAuthFormProps {
  initialMode?: 'signin' | 'signup';
  preferredRole?: UserRole;
  supabaseConnected?: boolean;
  inviteContext?: {
    token: string;
    campaignName?: string;
    organizationName?: string;
  } | null;
  onConnectionMade?: () => void;
  onModeChange?: (mode: 'signin' | 'signup') => void;
  onAuthenticate: (role: UserRole, profile: UserProfile) => void;
  onNavigateToPolicy?: (policyView: string) => void;
  compact?: boolean;
}

const PUBLIC_ROLE_PRESETS = [
  {
    role: 'individual' as UserRole,
    title: 'Candidate / Learner',
    badge: 'B2C',
    description: 'Personal profiling & career discovery',
    defaultOrg: 'Independent Candidate',
  },
  {
    role: 'institution_admin' as UserRole,
    title: 'University & Enterprise HR',
    badge: 'B2B',
    description: 'Cohort analytics & skills-gap analysis',
    defaultOrg: 'Higher Education / Enterprise Partner',
  },
  {
    role: 'government_analyst' as UserRole,
    title: 'Ministry of Labour / TVET',
    badge: 'B2G',
    description: 'National workforce & policy telemetry',
    defaultOrg: 'Ministry of Labour & TVET Authority',
  },
];

const EASE_CALM = [0.22, 1, 0.36, 1] as const;

/**
 * Reusable Auth Input wrapper with left-to-right focus underline + amber error underline
 */
const MotionField: React.FC<{
  delayIndex?: number;
  hasError?: boolean;
  children: (onFocusChange: (focused: boolean) => void) => React.ReactNode;
}> = ({ delayIndex = 0, hasError = false, children }) => {
  const prefersReduced = useReducedMotion();
  const [focused, setFocused] = useState(false);

  return (
    <motion.div
      initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        prefersReduced
          ? { duration: 0 }
          : { duration: 0.32, delay: delayIndex * 0.06, ease: EASE_CALM }
      }
      className="relative"
    >
      {children(setFocused)}
      {/* Track baseline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-3 right-3 bottom-0 h-[2px] rounded-full bg-slate-800/60 overflow-hidden"
      >
        <motion.div
          initial={false}
          animate={{
            scaleX: focused || hasError ? 1 : 0,
            opacity: focused || hasError ? 1 : 0,
          }}
          transition={prefersReduced ? { duration: 0 } : { duration: 0.28, ease: EASE_CALM }}
          style={{ transformOrigin: 'left center' }}
          className={`w-full h-full ${
            hasError
              ? 'bg-[#F5B544] shadow-[0_0_10px_rgba(245,181,68,0.55)]'
              : 'bg-[#2DD4BF] shadow-[0_0_12px_rgba(45,212,191,0.5)]'
          }`}
        />
      </div>
    </motion.div>
  );
};

export const UnifiedAuthForm: React.FC<UnifiedAuthFormProps> = ({
  initialMode = 'signin',
  preferredRole = 'individual',
  supabaseConnected = true,
  inviteContext = null,
  onConnectionMade,
  onModeChange,
  onAuthenticate,
  onNavigateToPolicy,
  compact = false,
}) => {
  const { tr } = useI18n();
  const prefersReduced = useReducedMotion();
  const safeInitialRole: UserRole =
    preferredRole === 'platform_superadmin' ? 'individual' : preferredRole;

  const localizedRolePresets = PUBLIC_ROLE_PRESETS.map((p) => {
    if (p.role === 'individual') {
      return {
        ...p,
        title: tr('Candidate / Learner', 'Candidat / Apprenant', 'Candidato / Estudante'),
        description: tr('Personal profiling & career discovery', 'Profilage & orientation professionnelle', 'Perfilamento e descoberta de carreira'),
      };
    }
    if (p.role === 'institution_admin') {
      return {
        ...p,
        title: tr('University & Enterprise HR', 'Université & RH Entreprise', 'Universidade e RH'),
        description: tr('Cohort analytics & skills-gap analysis', 'Analyse de cohortes & compétences', 'Análise de coortes e competências'),
      };
    }
    return {
      ...p,
      title: tr('Ministry of Labour / TVET', 'Ministère du Travail / EFTP', 'Ministério do Trabalho / EFTP'),
      description: tr('National workforce & policy telemetry', 'Télémétrie nationale de l’emploi', 'Telemetria nacional do emprego'),
    };
  });

  const [authMode, setAuthMode] = useState<'signin' | 'signup'>(initialMode);
  const [morphTilt, setMorphTilt] = useState<number>(0);
  const [selectedRole, setSelectedRole] = useState<UserRole>(safeInitialRole);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('');
  const [country, setCountry] = useState('Ghana');
  const [recoveryMessage, setRecoveryMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [shakeCount, setShakeCount] = useState(0);

  // First-run Superadmin Password Initialization state (when no password exists yet)
  const [needsAdminSetup, setNeedsAdminSetup] = useState(false);
  const [resolvedAdminEmail, setResolvedAdminEmail] = useState(ADMIN_COMMAND_EMAIL);
  const [showAdminClaimPanel, setShowAdminClaimPanel] = useState(false);
  const [adminClaimConfirm, setAdminClaimConfirm] = useState('');

  useEffect(() => {
    switchMode(initialMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMode]);

  useEffect(() => {
    if (preferredRole !== 'platform_superadmin') {
      setSelectedRole(preferredRole);
    }
  }, [preferredRole]);

  useEffect(() => {
    let active = true;
    checkAdminSetupStatus().then((status) => {
      if (active) {
        setNeedsAdminSetup(Boolean(status?.needsAdminSetup));
        if (status?.adminEmail) {
          setResolvedAdminEmail(status.adminEmail.trim().toLowerCase());
        }
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const normalized = email.trim().toLowerCase();
    const isAdminEmail =
      normalized === resolvedAdminEmail || normalized === ADMIN_COMMAND_EMAIL;
    if (isAdminEmail && needsAdminSetup && authMode === 'signin') {
      setShowAdminClaimPanel(true);
    } else if (!isAdminEmail) {
      setShowAdminClaimPanel(false);
    }
  }, [email, needsAdminSetup, authMode, resolvedAdminEmail]);

  const triggerError = (msg: string) => {
    setAuthError(msg);
    setShakeCount((c) => c + 1);
  };

  const switchMode = (nextMode: 'signin' | 'signup', notifyParent = false) => {
    if (nextMode !== authMode && !prefersReduced) {
      setMorphTilt(nextMode === 'signup' ? 12 : -12);
      setTimeout(() => setMorphTilt(0), 180);
    }
    setAuthMode(nextMode);
    setAuthError(null);
    if (nextMode === 'signup') setInfoMessage(null);
    if (notifyParent && nextMode !== initialMode) {
      onModeChange?.(nextMode);
    }
  };

  const completeWithPulse = (role: UserRole, profile: UserProfile) => {
    setSubmitSuccess(true);
    onConnectionMade?.();
    const delayMs = prefersReduced ? 50 : 620;
    setTimeout(() => {
      onAuthenticate(role, profile);
    }, delayMs);
  };

  const validateStrongPassword = (pwd: string): string | null => {
    if (pwd.length < 8) {
      return tr(
        'Password must be at least 8 characters long.',
        'Le mot de passe doit contenir au moins 8 caractères.',
        'A palavra-passe deve ter pelo menos 8 caracteres.'
      );
    }
    if (!/[A-Z]/.test(pwd) || !/[a-z]/.test(pwd) || !/[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(pwd)) {
      return tr(
        'Password must include uppercase, lowercase, and a number or symbol.',
        'Le mot de passe doit inclure majuscule, minuscule et chiffre ou symbole.',
        'A palavra-passe deve incluir maiúscula, minúscula e número ou símbolo.'
      );
    }
    return null;
  };

  const handleOAuthSignIn = async (provider: 'google' | 'azure') => {
    setIsLoading(true);
    setAuthError(null);
    setInfoMessage(null);

    try {
      const { error } = await supabaseOAuthSignIn(provider);
      if (error) {
        triggerError(
          tr(
            `Single Sign-On could not start (${error.message}). Please use your email and password below.`,
            `L’authentification unique n’a pas pu démarrer (${error.message}). Utilisez votre e-mail et mot de passe ci-dessous.`,
            `Não foi possível iniciar o início de sessão único (${error.message}). Use o seu e-mail e palavra-passe abaixo.`
          )
        );
      }
    } catch (err: any) {
      triggerError(
        err?.message ||
          tr(
            'Unable to initiate OAuth sign-in.',
            'Impossible d’initier la connexion OAuth.',
            'Não foi possível iniciar a sessão OAuth.'
          )
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setAuthError(null);
    setRecoveryMessage(null);
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) {
      triggerError(
        tr(
          'Enter your registered email address first to receive recovery instructions.',
          'Saisissez d’abord votre adresse e-mail pour recevoir le lien de récupération.',
          'Introduza primeiro o seu e-mail registado para receber instruções de recuperação.'
        )
      );
      return;
    }
    if (trimmed === resolvedAdminEmail || trimmed === ADMIN_COMMAND_EMAIL) {
      triggerError(
        tr(
          'Platform Administrator credentials are managed by CogniSacra Governance Security.',
          'Les identifiants administrateur sont gérés par la gouvernance de sécurité.',
          'As credenciais de administrador são geridas pela governança de segurança.'
        )
      );
      return;
    }

    setIsLoading(true);
    const { error } = await supabaseResetPassword(trimmed);
    setIsLoading(false);

    if (error) {
      triggerError(error.message);
    } else {
      setRecoveryMessage(
        tr(
          `Password recovery link dispatched to ${trimmed}. Check your inbox.`,
          `Lien de réinitialisation envoyé à ${trimmed}. Vérifiez votre boîte de réception.`,
          `Link de recuperação enviado para ${trimmed}. Verifique a sua caixa de entrada.`
        )
      );
      setTimeout(() => setRecoveryMessage(null), 6000);
    }
  };

  const handleAdminClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setInfoMessage(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (trimmedEmail !== resolvedAdminEmail && trimmedEmail !== ADMIN_COMMAND_EMAIL) {
      triggerError(`Enter the authorized administrator address (${resolvedAdminEmail}) to initialize.`);
      return;
    }
    const pwdIssue = validateStrongPassword(password);
    if (pwdIssue) {
      triggerError(pwdIssue);
      return;
    }
    if (password !== adminClaimConfirm) {
      triggerError('Administrator passwords do not match.');
      return;
    }

    setIsLoading(true);
    try {
      const { profile, error } = await claimAdminSetup(trimmedEmail, password);
      if (error || !profile) {
        triggerError(error?.message || 'Unable to initialize administrator password.');
        return;
      }
      setNeedsAdminSetup(false);
      setShowAdminClaimPanel(false);
      completeWithPulse('platform_superadmin', profile);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (showAdminClaimPanel) {
      await handleAdminClaimSubmit(e);
      return;
    }

    setIsLoading(true);
    setAuthError(null);
    setInfoMessage(null);

    const trimmedEmail = email.trim().toLowerCase();

    try {
      if (authMode === 'signup') {
        if (trimmedEmail === resolvedAdminEmail || trimmedEmail === ADMIN_COMMAND_EMAIL) {
          triggerError(
            tr(
              'Administrator email cannot be registered publicly. Use Sign In instead.',
              'L’adresse administrateur ne peut pas être inscrite publiquement. Utilisez Connexion.',
              'O e-mail de administrador não pode ser registado publicamente. Utilize Iniciar Sessão.'
            )
          );
          return;
        }
        if (!fullName.trim() || fullName.trim().length < 2) {
          triggerError(
            tr(
              'Please enter your full legal name.',
              'Veuillez saisir votre nom complet.',
              'Por favor, introduza o seu nome completo.'
            )
          );
          return;
        }
        const pwdIssue = validateStrongPassword(password);
        if (pwdIssue) {
          triggerError(pwdIssue);
          return;
        }

        const preset =
          PUBLIC_ROLE_PRESETS.find((r) => r.role === selectedRole) || PUBLIC_ROLE_PRESETS[0];

        const { user, profile, requiresEmailConfirmation, error } = await supabaseSignUp({
          email: trimmedEmail,
          password,
          fullName: fullName.trim(),
          role: selectedRole,
          country,
          organization: organization.trim() || inviteContext?.organizationName || preset.defaultOrg,
        });

        if (error) {
          triggerError(
            error.message ||
              tr(
                'Account registration failed. Please verify your details.',
                'Échec de l’inscription. Vérifiez vos informations.',
                'Falha no registo da conta. Verifique os seus dados.'
              )
          );
          return;
        }

        // Persist every real user into the backend platform store immediately
        const regRes = await registerPlatformUser({
          id: user?.id || profile?.id,
          role: selectedRole,
          fullName: profile?.fullName || fullName.trim(),
          email: profile?.email || trimmedEmail,
          country: profile?.country || country,
          organizationName: organization.trim() || inviteContext?.organizationName || undefined,
        });

        if (requiresEmailConfirmation) {
          setInfoMessage(
            tr(
              `Verification link sent to ${trimmedEmail}. Please confirm your email address, then sign in.`,
              `Lien de vérification envoyé à ${trimmedEmail}. Confirmez votre adresse puis connectez-vous.`,
              `Link de verificação enviado para ${trimmedEmail}. Confirme o seu e-mail e inicie sessão.`
            )
          );
          switchMode('signin');
          setPassword('');
          return;
        }

        if (user && profile) {
          completeWithPulse(selectedRole, {
            ...profile,
            organizationId: regRes?.organizationId || profile.organizationId,
          });
          return;
        }

        triggerError(
          tr(
            'Unable to finalize registration session. Please try signing in.',
            'Impossible de finaliser la session. Veuillez vous connecter.',
            'Não foi possível finalizar o registo. Tente iniciar sessão.'
          )
        );
      } else {
        // Unified Sign-In: Cryptographic Admin verification + strict Supabase GoTrue auth
        const { user, profile, role, error } = await unifiedLogin(trimmedEmail, password);

        if (error || !profile) {
          if ((error as any)?.needsAdminSetup) {
            setNeedsAdminSetup(true);
            setShowAdminClaimPanel(true);
            setAuthError(null);
            setInfoMessage(
              tr(
                'First-run Superadmin setup: Choose a strong administrator password below to claim your console.',
                'Configuration initiale Superadmin : définissez un mot de passe robuste ci-dessous.',
                'Configuração inicial Superadmin: defina uma palavra-passe forte abaixo.'
              )
            );
            return;
          }
          triggerError(
            error?.message ||
              tr(
                'Invalid email or password.',
                'Adresse e-mail ou mot de passe invalide.',
                'E-mail ou palavra-passe inválidos.'
              )
          );
          return;
        }

        if (role !== 'platform_superadmin') {
          await registerPlatformUser({
            id: profile.id,
            role,
            fullName: profile.fullName,
            email: profile.email,
            country: profile.country,
            organizationId: profile.organizationId,
            organizationName: user?.user_metadata?.organization || undefined,
          });
        }

        completeWithPulse(role, profile);
      }
    } catch (err: any) {
      triggerError(
        err?.message ||
          tr(
            'Authentication failed. Please try again.',
            'Échec de l’authentification. Veuillez réessayer.',
            'Falha na autenticação. Por favor, tente novamente.'
          )
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      style={{ perspective: 1200 }}
      animate={
        prefersReduced
          ? { rotateY: 0, x: 0 }
          : {
              rotateY: morphTilt,
              x: shakeCount > 0 ? [0, -4, 4, -4, 4, 0] : 0,
            }
      }
      key={`morph-wrapper-${shakeCount > 0 ? 'err' : 'ok'}`}
      transition={{ duration: 0.34, ease: EASE_CALM }}
      className="space-y-5"
    >
      {/* Cohort Invitation Banner */}
      {inviteContext && (
        <div className="p-3.5 rounded-xl bg-[#2DD4BF]/10 text-xs text-teal-100 space-y-1">
          <div className="text-xs text-[#2DD4BF] font-semibold">
            {tr('Cohort Invitation', 'Invitation de cohorte', 'Convite de Coorte')}
          </div>
          <div>
            {tr('You have been invited by ', 'Vous êtes invité(e) par ', 'Foi convidado(a) por ')}
            <strong className="text-white">{inviteContext.organizationName || 'Partner Institution'}</strong>
            {inviteContext.campaignName ? ` (${inviteContext.campaignName})` : ''}.{' '}
            {tr(
              'Sign in or create an account below to launch your battery.',
              'Connectez-vous ou créez un compte ci-dessous pour démarrer votre évaluation.',
              'Inicie sessão ou crie uma conta abaixo para iniciar a sua bateria.'
            )}
          </div>
        </div>
      )}

      {/* Header & Mode Switcher */}
      <div className="space-y-4">
        <div>
          <h2 className={`${compact ? 'text-xl' : 'text-xl sm:text-2xl'} font-extrabold text-white tracking-tight`}>
            {showAdminClaimPanel
              ? tr('Initialize Superadmin Console', 'Initialiser la console Superadmin', 'Inicializar Consola Superadmin')
              : authMode === 'signin'
                ? tr('Sign in to Vantage', 'Connexion à Vantage', 'Entrar na Vantage')
                : tr('Create Account', 'Créer un compte', 'Criar Conta')}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {showAdminClaimPanel
              ? tr(
                  'First-run security setup: create a strong password to initialize platform administrator access.',
                  'Configuration initiale : créez un mot de passe robuste pour activer l’accès administrateur.',
                  'Configuração de segurança inicial: crie uma palavra-passe forte para ativar o acesso administrador.'
                )
              : authMode === 'signin'
                ? tr(
                    'Unified access for candidates, universities, ministries, and authorized platform administrators.',
                    'Accès unifié pour candidats, universités, ministères et administrateurs autorisés.',
                    'Acesso unificado para candidatos, universidades, ministérios e administradores autorizados.'
                  )
                : tr(
                    'Create a candidate, institutional, or ministry profile to access live assessments and analytics.',
                    'Créez un profil candidat, institutionnel ou ministériel pour accéder aux évaluations et analyses.',
                    'Crie um perfil de candidato, institucional ou ministerial para aceder a avaliações e análises.'
                  )}
          </p>
        </div>

        {/* Amber Error Notice (calm, never harsh bright red) */}
        <AnimatePresence>
          {authError && (
            <motion.div
              role="alert"
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="p-3 rounded-xl bg-[#F5B544]/12 text-amber-100 text-xs font-medium"
            >
              {authError}
            </motion.div>
          )}
        </AnimatePresence>

        {infoMessage && (
          <div
            role="status"
            className="p-3 rounded-xl bg-[#2DD4BF]/12 text-teal-100 text-xs font-medium"
          >
            {infoMessage}
          </div>
        )}

        {/* Segmented Tab Toggle */}
        <div className="flex items-center gap-1 p-1 bg-[#0B1026]/80 rounded-xl text-xs font-semibold">
          <button
            type="button"
            onClick={() => switchMode('signin', true)}
            className={`flex-1 py-2 rounded-lg transition-all ${
              authMode === 'signin'
                ? 'bg-slate-800/90 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {tr('Sign In', 'Connexion', 'Entrar')}
          </button>
          <button
            type="button"
            onClick={() => switchMode('signup', true)}
            className={`flex-1 py-2 rounded-lg transition-all ${
              authMode === 'signup'
                ? 'bg-slate-800/90 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {tr('Create Account', 'Créer un compte', 'Criar Conta')}
          </button>
        </div>
      </div>

      {/* OAuth Providers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={isLoading || submitSuccess}
          onClick={() => handleOAuthSignIn('google')}
          className="w-full py-2.5 px-3.5 rounded-xl bg-[#0B1026]/85 hover:bg-slate-800/75 text-slate-200 hover:text-white transition-all text-xs font-semibold flex items-center justify-center gap-2.5 shadow-sm disabled:opacity-50"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
          </svg>
          <span>Google Workspace</span>
        </button>

        <button
          type="button"
          disabled={isLoading || submitSuccess}
          onClick={() => handleOAuthSignIn('azure')}
          className="w-full py-2.5 px-3.5 rounded-xl bg-[#0B1026]/85 hover:bg-slate-800/75 text-slate-200 hover:text-white transition-all text-xs font-semibold flex items-center justify-center gap-2.5 shadow-sm disabled:opacity-50"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 23 23">
            <path fill="#f35325" d="M1 1h10v10H1z" />
            <path fill="#81bc06" d="M12 1h10v10H12z" />
            <path fill="#05a6f0" d="M1 12h10v10H1z" />
            <path fill="#ffba08" d="M12 12h10v10H12z" />
          </svg>
          <span>Microsoft 365</span>
        </button>
      </div>

      {/* Divider */}
      <div className="flex items-center gap-3 py-1">
        <div className="flex-1 h-px bg-slate-800/70" />
        <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">
          {authMode === 'signin'
            ? tr('Or sign in with credentials', 'Ou connectez-vous par e-mail', 'Ou entre com as suas credenciais')
            : tr('Or register with email', 'Ou inscrivez-vous par e-mail', 'Ou registe-se com e-mail')}
        </span>
        <div className="flex-1 h-px bg-slate-800/70" />
      </div>

      {/* Mode Cross-Morph Animated Fields Container */}
      <AnimatePresence mode="wait">
        <motion.form
          key={authMode}
          onSubmit={handleSubmit}
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, x: authMode === 'signup' ? 14 : -14 }}
          animate={{ opacity: 1, x: 0 }}
          exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: authMode === 'signup' ? -14 : 14 }}
          transition={prefersReduced ? { duration: 0 } : { duration: 0.24, ease: EASE_CALM }}
          className="space-y-3.5"
        >
          {/* Account Type Selector (Sign Up only) */}
          {authMode === 'signup' && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">
                {tr('Account Type', 'Type de compte', 'Tipo de Conta')}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {localizedRolePresets.map((preset) => {
                  const isSelected = selectedRole === preset.role;
                  return (
                    <button
                      type="button"
                      key={preset.role}
                      onClick={() => setSelectedRole(preset.role)}
                      className={`p-2.5 rounded-xl text-left transition-all ${
                        isSelected
                          ? 'bg-[#2DD4BF]/15 text-teal-100 ring-1 ring-[#2DD4BF]/60 shadow-sm'
                          : 'bg-[#0B1026]/80 text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <span className="text-xs font-bold text-white truncate">{preset.title}</span>
                        <span className="text-[9px] font-mono text-[#2DD4BF] shrink-0">
                          {preset.badge}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400 block line-clamp-1">{preset.description}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {authMode === 'signup' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <MotionField delayIndex={0} hasError={Boolean(authError && !fullName.trim())}>
                {(setFocused) => (
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      {tr('Full Legal Name', 'Nom complet', 'Nome Completo')}
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onFocus={() => setFocused(true)}
                      onBlur={() => setFocused(false)}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={tr('Enter your full legal name', 'Saisissez votre nom complet', 'Introduza o seu nome completo')}
                      className="w-full bg-[#0B1026]/85 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none"
                    />
                  </div>
                )}
              </MotionField>

              <MotionField delayIndex={1}>
                {(setFocused) => (
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      {tr('Country', 'Pays', 'País')}
                    </label>
                    <select
                      value={country}
                      onFocus={() => setFocused(true)}
                      onBlur={() => setFocused(false)}
                      onChange={(e) => setCountry(e.target.value)}
                      className="w-full bg-[#0B1026]/85 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none"
                    >
                      <option value="Ghana">Ghana</option>
                      <option value="Kenya">Kenya</option>
                      <option value="Nigeria">Nigeria</option>
                      <option value="South Africa">{tr('South Africa', 'Afrique du Sud', 'África do Sul')}</option>
                      <option value="Angola">Angola</option>
                      <option value="Mozambique">{tr('Mozambique', 'Mozambique', 'Moçambique')}</option>
                      <option value="Côte d'Ivoire">Côte d&apos;Ivoire</option>
                      <option value="Senegal">{tr('Senegal', 'Sénégal', 'Senegal')}</option>
                      <option value="Rwanda">Rwanda</option>
                      <option value="Uganda">{tr('Uganda', 'Ouganda', 'Uganda')}</option>
                      <option value="Tanzania">{tr('Tanzania', 'Tanzanie', 'Tanzânia')}</option>
                      <option value="International">International</option>
                    </select>
                  </div>
                )}
              </MotionField>
            </div>
          )}

          <MotionField delayIndex={authMode === 'signup' ? 2 : 0} hasError={Boolean(authError)}>
            {(setFocused) => (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {authMode === 'signin'
                    ? tr('Email Address', 'Adresse e-mail', 'Endereço de E-mail')
                    : tr('Work or Academic Email', 'E-mail professionnel ou académique', 'E-mail Profissional ou Académico')}
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@organization.org"
                  className="w-full bg-[#0B1026]/85 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none"
                />
              </div>
            )}
          </MotionField>

          <MotionField delayIndex={authMode === 'signup' ? 3 : 1} hasError={Boolean(authError)}>
            {(setFocused) => (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-slate-300">
                    {showAdminClaimPanel
                      ? tr('Choose Superadmin Password', 'Choisir le mot de passe Superadmin', 'Definir palavra-passe Superadmin')
                      : tr('Password', 'Mot de passe', 'Palavra-passe')}
                  </label>
                  {authMode === 'signin' && !showAdminClaimPanel && (
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      className="text-[11px] text-[#2DD4BF] hover:text-white transition-colors"
                    >
                      {tr('Forgot password?', 'Mot de passe oublié ?', 'Esqueceu-se da palavra-passe?')}
                    </button>
                  )}
                </div>
                {recoveryMessage && (
                  <div className="mb-2 p-2 rounded-lg bg-[#2DD4BF]/15 text-teal-200 text-[11px]">
                    {recoveryMessage}
                  </div>
                )}
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete={authMode === 'signin' && !showAdminClaimPanel ? 'current-password' : 'new-password'}
                    value={password}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full bg-[#0B1026]/85 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none pr-14"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 text-xs"
                  >
                    {showPassword ? tr('Hide', 'Masquer', 'Ocultar') : tr('Show', 'Afficher', 'Mostrar')}
                  </button>
                </div>
                {(authMode === 'signup' || showAdminClaimPanel) && (
                  <p className="text-[10px] text-slate-500 mt-1">
                    {tr(
                      'Minimum 8 characters with uppercase, lowercase, and a number or symbol.',
                      '8 caractères minimum avec majuscule, minuscule et chiffre ou symbole.',
                      'Mínimo 8 caracteres com maiúscula, minúscula e número ou símbolo.'
                    )}
                  </p>
                )}
              </div>
            )}
          </MotionField>

          {showAdminClaimPanel && (
            <MotionField delayIndex={2} hasError={Boolean(authError)}>
              {(setFocused) => (
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    {tr('Confirm Superadmin Password', 'Confirmer le mot de passe Superadmin', 'Confirmar palavra-passe Superadmin')}
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={adminClaimConfirm}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    onChange={(e) => setAdminClaimConfirm(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full bg-[#0B1026]/85 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none"
                  />
                </div>
              )}
            </MotionField>
          )}

          {authMode === 'signup' && selectedRole !== 'individual' && (
            <MotionField delayIndex={4}>
              {(setFocused) => (
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    {tr('Institution, Ministry or Organization Name', 'Nom de l’institution, ministère ou entreprise', 'Nome da Instituição, Ministério ou Organização')}
                  </label>
                  <input
                    type="text"
                    required
                    value={organization}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder={tr('Organization, university, or ministry name', 'Nom de l’organisation ou université', 'Nome da organização, universidade ou ministério')}
                    className="w-full bg-[#0B1026]/85 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none"
                  />
                </div>
              )}
            </MotionField>
          )}

          {/* Morphing Submit Button -> Circular Progress Ring -> Checkmark */}
          <div className="pt-2 flex justify-center">
            <motion.button
              type="submit"
              disabled={isLoading || submitSuccess}
              layout={!prefersReduced}
              transition={{ duration: 0.3, ease: EASE_CALM }}
              className={`h-11 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg transition-colors ${
                submitSuccess
                  ? 'w-12 rounded-full bg-[#2DD4BF] text-[#0B1026]'
                  : isLoading
                  ? 'w-12 rounded-full bg-[#2DD4BF]/25 text-[#2DD4BF] cursor-not-allowed'
                  : 'w-full px-4 text-[#0B1026] bg-[#2DD4BF] hover:bg-teal-300'
              }`}
            >
              {submitSuccess ? (
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                  <motion.path
                    d="M5 13l4 4L19 7"
                    stroke="#0B1026"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.35, ease: EASE_CALM }}
                  />
                </svg>
              ) : isLoading ? (
                <svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="9" stroke="rgba(45,212,191,0.25)" strokeWidth="2.5" />
                  <path
                    d="M12 3a9 9 0 0 1 9 9"
                    stroke="#2DD4BF"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </svg>
              ) : showAdminClaimPanel ? (
                tr('Initialize & Enter Admin Console', 'Initialiser et accéder à la console', 'Inicializar e aceder à consola')
              ) : authMode === 'signin' ? (
                tr('Sign In to Vantage', 'Se connecter à Vantage', 'Entrar na Vantage')
              ) : (
                tr('Create Free Account', 'Créer un compte gratuit', 'Criar Conta Gratuita')
              )}
            </motion.button>
          </div>
        </motion.form>
      </AnimatePresence>

      {/* Terms & Privacy Statement */}
      <p className="text-[11px] text-slate-500 text-center leading-relaxed pt-1">
        {tr('By authenticating, you agree to Vantage’s ', 'En vous connectant, vous acceptez les ', 'Ao autenticar-se, aceita os ')}{' '}
        {onNavigateToPolicy ? (
          <>
            <button
              type="button"
              onClick={() => onNavigateToPolicy('gov_ethical_ai')}
              className="text-slate-400 underline hover:text-white"
            >
              {tr('Terms of Service', 'Conditions d’utilisation', 'Termos de Serviço')}
            </button>{' '}
            {tr('and', 'et la', 'e a')}{' '}
            <button
              type="button"
              onClick={() => onNavigateToPolicy('gov_privacy_framework')}
              className="text-slate-400 underline hover:text-white"
            >
              {tr('POPIA/GDPR Privacy Policy', 'Politique de confidentialité POPIA/RGPD', 'Política de Privacidade POPIA/RGPD')}
            </button>
          </>
        ) : (
          <span>
            {tr(
              'Terms of Service and POPIA/GDPR Privacy Policy',
              'Conditions d’utilisation et Politique de confidentialité POPIA/RGPD',
              'Termos de Serviço e Política de Privacidade POPIA/RGPD'
            )}
          </span>
        )}
        .
      </p>
    </motion.div>
  );
};
