import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileSearch,
  Loader2,
  MessageSquare,
  SlidersHorizontal,
} from 'lucide-react';
import { TARGET_ROLE_GROUPS } from '../data/sampleCvs';
import {
  validateCreateAccountInput,
  validateSignInInput,
} from '../utils/accountValidation';
import {
  confirmUserSignUp,
  resendVerificationCode,
  signInUser,
  signUpUser,
} from '../services/auth';

interface WelcomeLandingViewProps {
  onCreateAccount: (payload: {
    fullName: string;
    email: string;
    targetRole: string;
  }) => void;
  onSignIn: (payload: { email: string; fullName?: string }) => void;
}

interface IntroSlide {
  id: string;
  step: string;
  heading: string;
  description: string;
  previewType: 'parse' | 'ats' | 'assistant';
}

const INTRO_SLIDES: IntroSlide[] = [
  {
    id: 'slide-intro',
    step: '01 Â· Structured Parsing',
    heading: 'Every section of your CV, organised clearly.',
    description:
      'Upload a PDF or DOCX and inspect your extracted experience, skills, education, and projects in a calm, editable workspace.',
    previewType: 'parse',
  },
  {
    id: 'slide-ats',
    step: '02 Â· ATS & Role Benchmarking',
    heading: 'Know how your profile stands against target roles.',
    description:
      'Review an objective CV score, ATS compatibility checks, missing keywords, and tailored suggestions across 64 career tracks.',
    previewType: 'ats',
  },
  {
    id: 'slide-assistant',
    step: '03 Â· AI Career Guidance',
    heading: 'Ask questions and refine your story in minutes.',
    description:
      'Use the built-in AI Career Assistant to rewrite your summary, spot skill gaps, prepare for interviews, and export clean PDF or text reports.',
    previewType: 'assistant',
  },
];

const SLIDE_EASE = [0.16, 1, 0.3, 1] as const;
const PRESS_SPRING = { type: 'spring' as const, stiffness: 520, damping: 28 };

export function WelcomeLandingView({
  onCreateAccount,
  onSignIn,
}: WelcomeLandingViewProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [slideDirection, setSlideDirection] = useState<1 | -1>(1);
  const [isPaused, setIsPaused] = useState(false);
  const [viewMode, setViewMode] = useState<'welcome' | 'signup' | 'verify' | 'signin'>('welcome');
  const [logoError, setLogoError] = useState(false);

  // Auth form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [targetRole, setTargetRole] = useState('Staff Full-Stack Engineer');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authInfo, setAuthInfo] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (viewMode !== 'welcome' || isPaused) return;
    const timer = window.setInterval(() => {
      setSlideDirection(1);
      setActiveSlide((prev) => (prev + 1) % INTRO_SLIDES.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [viewMode, isPaused]);

  const goToSlide = (nextIndex: number) => {
    setSlideDirection(nextIndex >= activeSlide ? 1 : -1);
    setActiveSlide(nextIndex);
  };

  const handlePrevSlide = () => {
    setSlideDirection(-1);
    setActiveSlide((prev) => (prev - 1 + INTRO_SLIDES.length) % INTRO_SLIDES.length);
  };

  const handleNextSlide = () => {
    setSlideDirection(1);
    setActiveSlide((prev) => (prev + 1) % INTRO_SLIDES.length);
  };

  const openMode = (mode: 'welcome' | 'signup' | 'verify' | 'signin') => {
    setAuthError(null);
    setAuthInfo(null);
    setViewMode(mode);
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateCreateAccountInput({ fullName, email, password });
    if (!result.valid) {
      setAuthError(result.error ?? 'Please check your account details.');
      return;
    }

    setAuthError(null);
    setAuthInfo(null);
    setIsSubmitting(true);

    try {
      const cleanEmail = email.trim();
      const cleanName = fullName.trim();
      const { userConfirmed } = await signUpUser(cleanEmail, password, cleanName);

      if (userConfirmed) {
        await signInUser(cleanEmail, password);
        onCreateAccount({
          fullName: cleanName,
          email: cleanEmail,
          targetRole,
        });
      } else {
        setAuthInfo(`We sent a 6-digit verification code to ${cleanEmail}.`);
        setViewMode('verify');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to create account.';
      setAuthError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!verificationCode.trim()) {
      setAuthError('Enter the verification code sent to your email.');
      return;
    }

    setAuthError(null);
    setAuthInfo(null);
    setIsSubmitting(true);

    try {
      await confirmUserSignUp(cleanEmail, verificationCode);

      if (password) {
        const session = await signInUser(cleanEmail, password);
        const tokenName = String(session.getIdToken().payload.name ?? '').trim();
        onCreateAccount({
          fullName: fullName.trim() || tokenName || cleanEmail.split('@')[0],
          email: cleanEmail,
          targetRole,
        });
      } else {
        setAuthInfo('Email verified. You can sign in now.');
        setViewMode('signin');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Invalid verification code.';
      setAuthError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendCode = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setAuthError('Enter your email address first.');
      return;
    }
    setAuthError(null);
    setIsSubmitting(true);
    try {
      await resendVerificationCode(cleanEmail);
      setAuthInfo(`A fresh verification code was sent to ${cleanEmail}.`);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to resend code.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateSignInInput({ email, password });
    if (!result.valid) {
      setAuthError(result.error ?? 'Please check your sign-in details.');
      return;
    }

    setAuthError(null);
    setAuthInfo(null);
    setIsSubmitting(true);

    try {
      const cleanEmail = email.trim();
      const session = await signInUser(cleanEmail, password);
      const tokenName = String(session.getIdToken().payload.name ?? '').trim();
      onSignIn({
        email: cleanEmail,
        fullName: tokenName || undefined,
      });
    } catch (err: unknown) {
      const errObj = err as { code?: string; name?: string; message?: string };
      if (
        errObj?.code === 'UserNotConfirmedException' ||
        errObj?.name === 'UserNotConfirmedException'
      ) {
        setAuthInfo(`Your email ${email.trim()} isn't verified yet. Enter your code below.`);
        setViewMode('verify');
      } else {
        setAuthError(errObj?.message || 'Sign in failed. Check your email and password.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentSlide = INTRO_SLIDES[activeSlide];

  return (
    <div className="min-h-screen flex flex-col text-slate-900">
      <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-sm border-b border-slate-200/80">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-6">
          <button
            type="button"
            onClick={() => openMode('welcome')}
            aria-label="ceev home"
            className="flex items-center hover:opacity-85 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            {!logoError ? (
              <span className="relative block w-[108px] sm:w-[124px] h-[32px] sm:h-[36px] overflow-hidden shrink-0">
                <img
                  src="/assets/aistudio/Gemini_Generated_Image_cveyhvcveyhvcvey_f4f46462.jpg"
                  alt="ceev"
                  referrerPolicy="no-referrer"
                  onError={() => setLogoError(true)}
                  className="absolute max-w-none w-[210px] h-[118px] sm:w-[240px] sm:h-[135px] left-1/2 -translate-x-1/2 -top-[39px] sm:-top-[45px] brightness-[1.05] contrast-[1.09] mix-blend-multiply select-none pointer-events-none"
                />
              </span>
            ) : (
              <span className="font-semibold text-[19px] tracking-tight text-[#587A88]">
                ceev<span className="text-[#6BA8A4]">.</span>
              </span>
            )}
          </button>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {viewMode !== 'signin' && (
              <button
                type="button"
                onClick={() => openMode('signin')}
                className="px-2.5 sm:px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign in
              </button>
            )}
            {viewMode !== 'signup' && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.965, y: 1 }}
                transition={PRESS_SPRING}
                onClick={() => openMode('signup')}
                className="btn-matte-primary px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                Create an account
              </motion.button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <AnimatePresence mode="wait">
          {viewMode === 'welcome' ? (
            <motion.div
              key="welcome-stage"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35, ease: SLIDE_EASE }}
              className="w-full max-w-[1040px] grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center"
            >
              <div className="lg:col-span-6 space-y-6">
                <p className="text-xs font-medium text-[#235A84] tracking-wide">
                  AI Career Intelligence Â· Your CV, Decoded
                </p>

                <h1 className="text-4xl sm:text-[44px] font-semibold text-slate-900 tracking-tight leading-[1.12] text-balance">
                  Welcome to ceev. Make your next career move count.
                </h1>

                <p className="text-base text-slate-600 leading-relaxed max-w-[52ch]">
                  Create an account to upload your CV, uncover ATS readiness, benchmark against
                  target roles, and refine your career profile with AI guidance.
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-4">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.965, y: 1 }}
                    transition={PRESS_SPRING}
                    onClick={() => openMode('signup')}
                    className="btn-matte-primary inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Create an Account</span>
                    <ArrowRight className="w-4 h-4" />
                  </motion.button>

                  <button
                    type="button"
                    onClick={() => openMode('signin')}
                    className="btn-matte-secondary px-5 py-3 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Sign in
                  </button>
                </div>

                <p className="text-xs text-slate-500">
                  No credit card required Â· Ready in under a minute
                </p>
              </div>

              <div
                className="lg:col-span-6"
                onMouseEnter={() => setIsPaused(true)}
                onMouseLeave={() => setIsPaused(false)}
              >
                <div
                  aria-roledescription="carousel"
                  aria-label="Introduction to ceev"
                  className="surface-matte rounded-2xl p-6 sm:p-8 overflow-hidden"
                >
                  <div className="flex items-center justify-between gap-4 pb-5 border-b border-slate-100">
                    <span className="text-xs font-mono font-medium text-[#235A84] tabular-nums">
                      {currentSlide.step}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        transition={PRESS_SPRING}
                        onClick={handlePrevSlide}
                        aria-label="Previous introduction slide"
                        className="btn-matte-secondary w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </motion.button>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        transition={PRESS_SPRING}
                        onClick={handleNextSlide}
                        aria-label="Next introduction slide"
                        className="btn-matte-secondary w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </motion.button>
                    </div>
                  </div>

                  <div className="relative min-h-[275px] sm:min-h-[265px] pt-6">
                    <AnimatePresence mode="wait" custom={slideDirection}>
                      <motion.div
                        key={currentSlide.id}
                        custom={slideDirection}
                        initial={{ opacity: 0, x: slideDirection * 32 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: slideDirection * -32 }}
                        transition={{ duration: 0.38, ease: SLIDE_EASE }}
                        className="space-y-5"
                      >
                        <div>
                          <h2 className="text-lg sm:text-xl font-semibold text-slate-900 leading-snug text-balance">
                            {currentSlide.heading}
                          </h2>
                          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                            {currentSlide.description}
                          </p>
                        </div>

                        {currentSlide.previewType === 'parse' && (
                          <div className="rounded-xl bg-slate-50/90 border border-slate-200/70 p-4 space-y-2.5">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="inline-flex items-center gap-2 font-medium text-slate-800">
                                <FileSearch className="w-4 h-4 text-[#235A84] shrink-0" />
                                <span>Structured CV Extraction</span>
                              </span>
                              <span className="font-mono text-[11px] text-[#1F7A5A] whitespace-nowrap shrink-0">
                                7 sections parsed
                              </span>
                            </div>
                            <div className="grid grid-cols-2 gap-2 pt-1 text-xs text-slate-600">
                              <div className="bg-white rounded-lg px-3 py-2 border border-slate-200/70">
                                <p className="text-[11px] text-slate-400">Experience</p>
                                <p className="font-medium text-slate-800 mt-0.5">3 roles mapped</p>
                              </div>
                              <div className="bg-white rounded-lg px-3 py-2 border border-slate-200/70">
                                <p className="text-[11px] text-slate-400">Skills &amp; Projects</p>
                                <p className="font-medium text-slate-800 mt-0.5">Editable inline</p>
                              </div>
                            </div>
                          </div>
                        )}

                        {currentSlide.previewType === 'ats' && (
                          <div className="rounded-xl bg-slate-50/90 border border-slate-200/70 p-4 space-y-3">
                            <div className="flex items-center justify-between text-xs">
                              <span className="inline-flex items-center gap-2 font-medium text-slate-800">
                                <SlidersHorizontal className="w-4 h-4 text-[#235A84]" />
                                <span>Role Benchmark Snapshot</span>
                              </span>
                              <span className="font-mono font-semibold text-[#1F7A5A] tabular-nums">
                                86/100 Â· ATS Ready
                              </span>
                            </div>
                            <div className="space-y-2">
                              <div>
                                <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                                  <span>Keyword Alignment</span>
                                  <span className="font-mono tabular-nums text-slate-700">88%</span>
                                </div>
                                <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                                  <div className="h-full w-[88%] rounded-full bg-[#235A84]" />
                                </div>
                              </div>
                              <div>
                                <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                                  <span>Quantified Impact</span>
                                  <span className="font-mono tabular-nums text-slate-700">82%</span>
                                </div>
                                <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                                  <div className="h-full w-[82%] rounded-full bg-[#1F7A5A]" />
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {currentSlide.previewType === 'assistant' && (
                          <div className="rounded-xl bg-slate-50/90 border border-slate-200/70 p-4 space-y-2.5">
                            <div className="flex items-center gap-2 text-xs font-medium text-slate-800">
                              <MessageSquare className="w-4 h-4 text-[#235A84]" />
                              <span>AI Career Assistant</span>
                            </div>
                            <div className="space-y-1.5 text-xs">
                              <div className="bg-white rounded-lg px-3 py-2 border border-slate-200/70 text-slate-700">
                                &ldquo;What improvements should I make to my CV?&rdquo;
                              </div>
                              <div className="flex items-center gap-2 text-[11px] text-[#1F7A5A] pt-0.5">
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                <span>Tailored suggestions + exportable PDF &amp; TXT reports</span>
                              </div>
                            </div>
                          </div>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  <div className="pt-5 mt-2 border-t border-slate-100 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2" role="tablist" aria-label="Introduction slides">
                      {INTRO_SLIDES.map((slide, idx) => {
                        const isActive = idx === activeSlide;
                        return (
                          <button
                            key={slide.id}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            aria-label={`View slide ${idx + 1}: ${slide.step}`}
                            onClick={() => goToSlide(idx)}
                            className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                              isActive
                                ? 'w-8 bg-[#235A84]'
                                : 'w-2.5 bg-slate-300 hover:bg-slate-400'
                            }`}
                          />
                        );
                      })}
                    </div>

                    <span className="text-[11px] font-mono tabular-nums text-slate-400">
                      0{activeSlide + 1} / 0{INTRO_SLIDES.length}
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : viewMode === 'signup' ? (
            <motion.div
              key="signup-stage"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.3, ease: SLIDE_EASE }}
              className="w-full max-w-md"
            >
              <div className="surface-matte rounded-2xl p-7 sm:p-8 space-y-6">
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => openMode('welcome')}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to welcome</span>
                  </button>
                  <h1 className="text-2xl font-semibold text-slate-900">
                    Create your ceev account
                  </h1>
                  <p className="text-sm text-slate-600">
                    Private & encrypted. Your parsed CVs sync privately across sessions.
                  </p>
                </div>

                <form onSubmit={handleSignUpSubmit} noValidate className="space-y-4">
                  <div>
                    <label
                      htmlFor="signup-name"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      Full Name
                    </label>
                    <input
                      id="signup-name"
                      type="text"
                      autoComplete="name"
                      placeholder="e.g. Alex Taylor"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:border-[#235A84]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="signup-email"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      Email Address
                    </label>
                    <input
                      id="signup-email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:border-[#235A84]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="signup-password"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      Password
                    </label>
                    <input
                      id="signup-password"
                      type="password"
                      autoComplete="new-password"
                      placeholder="8+ chars (uppercase, lowercase, number, symbol)"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:border-[#235A84]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="signup-role"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      Target Role for Benchmarking
                    </label>
                    <select
                      id="signup-role"
                      value={targetRole}
                      onChange={(e) => setTargetRole(e.target.value)}
                      className="select-matte w-full px-3.5 py-2.5 rounded-lg text-sm text-slate-900 cursor-pointer"
                    >
                      {TARGET_ROLE_GROUPS.map((group) => (
                        <optgroup key={group.category} label={group.category}>
                          {group.roles.map((role) => (
                            <option key={role} value={role}>
                              {role}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>

                  {authError && (
                    <p role="alert" className="text-xs text-rose-700">
                      {authError}
                    </p>
                  )}

                  <motion.button
                    type="submit"
                    disabled={isSubmitting}
                    whileTap={{ scale: 0.97, y: 1 }}
                    transition={PRESS_SPRING}
                    className="btn-matte-primary w-full py-2.5 px-4 rounded-xl text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{isSubmitting ? 'Creating Account...' : 'Create Account & Continue'}</span>
                  </motion.button>
                </form>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>Already have an account?</span>
                  <button
                    type="button"
                    onClick={() => openMode('signin')}
                    className="font-medium text-[#235A84] hover:text-[#163B57] cursor-pointer"
                  >
                    Sign in
                  </button>
                </div>
              </div>
            </motion.div>
          ) : viewMode === 'verify' ? (
            <motion.div
              key="verify-stage"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.3, ease: SLIDE_EASE }}
              className="w-full max-w-md"
            >
              <div className="surface-matte rounded-2xl p-7 sm:p-8 space-y-6">
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => openMode('signin')}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to sign in</span>
                  </button>
                  <h1 className="text-2xl font-semibold text-slate-900">Verify your email</h1>
                  <p className="text-sm text-slate-600">
                    Enter the verification code sent to{' '}
                    <span className="font-medium text-slate-900">{email || 'your inbox'}</span>.
                  </p>
                </div>

                <form onSubmit={handleVerifySubmit} noValidate className="space-y-4">
                  <div>
                    <label
                      htmlFor="verify-code"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      Verification Code
                    </label>
                    <input
                      id="verify-code"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      placeholder="123456"
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white text-sm font-mono tracking-widest text-slate-900 focus:border-[#235A84]"
                    />
                  </div>

                  {authInfo && <p className="text-xs text-[#1F7A5A]">{authInfo}</p>}
                  {authError && (
                    <p role="alert" className="text-xs text-rose-700">
                      {authError}
                    </p>
                  )}

                  <motion.button
                    type="submit"
                    disabled={isSubmitting}
                    whileTap={{ scale: 0.97, y: 1 }}
                    transition={PRESS_SPRING}
                    className="btn-matte-primary w-full py-2.5 px-4 rounded-xl text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{isSubmitting ? 'Verifying...' : 'Verify & Sign In'}</span>
                  </motion.button>
                </form>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>Didn&apos;t receive the email?</span>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleResendCode}
                    className="font-medium text-[#235A84] hover:text-[#163B57] cursor-pointer disabled:opacity-60"
                  >
                    Resend code
                  </button>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="signin-stage"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.3, ease: SLIDE_EASE }}
              className="w-full max-w-md"
            >
              <div className="surface-matte rounded-2xl p-7 sm:p-8 space-y-6">
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => openMode('welcome')}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to welcome</span>
                  </button>
                  <h1 className="text-2xl font-semibold text-slate-900">Sign in to ceev</h1>
                  <p className="text-sm text-slate-600">
                    Access your saved CVs, ATS reports, and cloud career profile.
                  </p>
                </div>

                <form onSubmit={handleSignInSubmit} noValidate className="space-y-4">
                  <div>
                    <label
                      htmlFor="signin-email"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      Email Address
                    </label>
                    <input
                      id="signin-email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:border-[#235A84]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="signin-password"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      Password
                    </label>
                    <input
                      id="signin-password"
                      type="password"
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:border-[#235A84]"
                    />
                  </div>

                  {authInfo && <p className="text-xs text-[#1F7A5A]">{authInfo}</p>}
                  {authError && (
                    <p role="alert" className="text-xs text-rose-700">
                      {authError}
                    </p>
                  )}

                  <motion.button
                    type="submit"
                    disabled={isSubmitting}
                    whileTap={{ scale: 0.97, y: 1 }}
                    transition={PRESS_SPRING}
                    className="btn-matte-primary w-full py-2.5 px-4 rounded-xl text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{isSubmitting ? 'Signing in...' : 'Sign in'}</span>
                  </motion.button>
                </form>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>New to ceev?</span>
                  <button
                    type="button"
                    onClick={() => openMode('signup')}
                    className="font-medium text-[#235A84] hover:text-[#163B57] cursor-pointer"
                  >
                    Create an account
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="border-t border-slate-200/70 bg-white/80">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p>ceev Â· AI Career Intelligence Â· Your CV, Decoded</p>
          <p>Private Career Workspace</p>
        </div>
      </footer>
    </div>
  );
}


