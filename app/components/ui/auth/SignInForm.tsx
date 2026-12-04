
"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
  CircleCheck,
  CircleAlert,
} from "lucide-react";
import { signIn } from "next-auth/react";
import { type FormEvent, useRef, useState } from "react";

type SignInFormProps = {
  callbackUrl?: string;
  registered?: boolean;
};

type SignInFormState = {
  email: string;
  password: string;
};

type FieldErrors = {
  email?: string;
  password?: string;
};

const initialForm: SignInFormState = {
  email: "",
  password: "",
};

function getSafeCallbackUrl(value: string) {
  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\")
  ) {
    return "/account";
  }

  try {
    const base = "https://tce.local";
    const url = new URL(value, base);

    return url.origin === base
      ? `${url.pathname}${url.search}${url.hash}`
      : "/account";
  } catch {
    return "/account";
  }
}

export default function SignInForm({
  callbackUrl = "/account",
  registered = false,
}: SignInFormProps) {
  const [form, setForm] = useState<SignInFormState>(initialForm);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const submittingRef = useRef(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const safeCallbackUrl = getSafeCallbackUrl(callbackUrl);

  function updateField(
    field: keyof SignInFormState,
    value: string,
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setFieldErrors((current) => ({
      ...current,
      [field]: undefined,
    }));

    setError(null);
  }

  function validateForm() {
    const errors: FieldErrors = {};

    if (!form.email.trim()) {
      errors.email = "Enter your email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errors.email = "Enter a valid email address.";
    }

    if (!form.password) {
      errors.password = "Enter your password.";
    } else if (form.password.length < 8) {
      errors.password = "Password must contain at least 8 characters.";
    }

    setFieldErrors(errors);

    if (errors.email) {
      emailRef.current?.focus();
    } else if (errors.password) {
      passwordRef.current?.focus();
    }

    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submittingRef.current) return;

    setError(null);

    if (!validateForm()) return;

    submittingRef.current = true;
    setIsSubmitting(true);

    let navigating = false;

    try {
      const result = await signIn("credentials", {
        email: form.email.trim().toLowerCase(),
        password: form.password,
        redirect: false,
        redirectTo: safeCallbackUrl,
      });

      if (!result || result.error || !result.ok) {
        setError(
          result?.error === "CredentialsSignin"
            ? "The email address or password is incorrect."
            : "Unable to sign you in right now. Please try again.",
        );

        return;
      }

      setForm(initialForm);

      // Reload the destination with the new authentication session.
      window.location.assign(safeCallbackUrl);
      navigating = true;
    } catch {
      setError(
        "Unable to sign you in right now. Please try again.",
      );
    } finally {
      if (!navigating) {
        submittingRef.current = false;
        setIsSubmitting(false);
      }
    }
  }

  const inputClasses =
    "min-h-[54px] w-full rounded-xl border bg-white/60 py-3 pl-12 text-base text-[#07111F] outline-none transition-all duration-200 placeholder:text-[#07111F]/35 focus:bg-white focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm";

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-busy={isSubmitting}
      className="space-y-6"
    >
      {/* REGISTRATION SUCCESS */}

      {registered && !error && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-[#03CEA4]/30 bg-[#03CEA4]/10 px-4 py-4"
        >
          <CircleCheck
            className="mt-0.5 size-5 shrink-0 text-[#087D65]"
            strokeWidth={1.8}
          />

          <div>
            <p className="text-sm font-semibold text-[#087D65]">
              Welcome to TCE!
            </p>

            <p className="mt-1 text-xs leading-6 text-[#07111F]/70">
              Your account has been created successfully.
              Sign in to begin your creative journey.
            </p>
          </div>
        </div>
      )}

      {/* AUTHENTICATION ERROR */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[#CA1551]/20 bg-[#CA1551]/5 px-4 py-4"
        >
          <CircleAlert
            className="mt-0.5 size-5 shrink-0 text-[#CA1551]"
            strokeWidth={1.8}
          />

          <div>
            <p className="text-sm font-semibold text-[#CA1551]">
              Sign in unsuccessful
            </p>

            <p className="mt-1 text-xs leading-6 text-[#07111F]/70">
              {error}
            </p>
          </div>
        </div>
      )}

      {/* EMAIL ADDRESS */}

      <div className="space-y-2.5">
        <label
          htmlFor="sign-in-email"
          className="block text-xs font-semibold text-[#07111F]"
        >
          Email address
        </label>

        <div className="group relative">
          <Mail
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-[#07111F]/35 transition-colors group-focus-within:text-[#345995]"
            strokeWidth={1.5}
          />

          <input
            ref={emailRef}
            id="sign-in-email"
            name="email"
            type="email"
            value={form.email}
            onChange={(event) =>
              updateField("email", event.target.value)
            }
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="you@example.com"
            disabled={isSubmitting}
            required
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={
              fieldErrors.email ? "email-error" : undefined
            }
            className={`${inputClasses} pr-4 ${
              fieldErrors.email
                ? "border-[#CA1551]/50 focus:ring-[#CA1551]/10"
                : "border-[#07111F]/15 hover:border-[#07111F]/25 focus:border-[#345995] focus:ring-[#345995]/10"
            }`}
          />
        </div>

        {fieldErrors.email && (
          <p
            id="email-error"
            className="text-xs leading-5 text-[#CA1551]"
          >
            {fieldErrors.email}
          </p>
        )}
      </div>

      {/* PASSWORD */}

      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-4">
          <label
            htmlFor="sign-in-password"
            className="text-xs font-semibold text-[#07111F]"
          >
            Password
          </label>

          <Link
            href="/forgot-password"
            className="text-xs font-medium text-[#345995] transition-colors hover:text-[#CA1551] hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <div className="group relative">
          <LockKeyhole
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-[#07111F]/35 transition-colors group-focus-within:text-[#345995]"
            strokeWidth={1.5}
          />

          <input
            ref={passwordRef}
            id="sign-in-password"
            name="password"
            type={showPassword ? "text" : "password"}
            value={form.password}
            onChange={(event) =>
              updateField("password", event.target.value)
            }
            autoComplete="current-password"
            placeholder="Enter your password"
            disabled={isSubmitting}
            required
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={
              fieldErrors.password ? "password-error" : undefined
            }
            className={`${inputClasses} pr-14 ${
              fieldErrors.password
                ? "border-[#CA1551]/50 focus:ring-[#CA1551]/10"
                : "border-[#07111F]/15 hover:border-[#07111F]/25 focus:border-[#345995] focus:ring-[#345995]/10"
            }`}
          />

          <button
            type="button"
            onClick={() =>
              setShowPassword((current) => !current)
            }
            aria-label={
              showPassword ? "Hide password" : "Show password"
            }
            aria-pressed={showPassword}
            className="absolute right-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-lg text-[#07111F]/45 transition-colors hover:bg-[#07111F]/5 hover:text-[#07111F] focus-visible:outline-2 focus-visible:outline-[#345995]"
          >
            {showPassword ? (
              <EyeOff className="size-[18px]" strokeWidth={1.5} />
            ) : (
              <Eye className="size-[18px]" strokeWidth={1.5} />
            )}
          </button>
        </div>

        {fieldErrors.password && (
          <p
            id="password-error"
            className="text-xs leading-5 text-[#CA1551]"
          >
            {fieldErrors.password}
          </p>
        )}
      </div>

      {/* SUBMIT BUTTON */}

      <button
        type="submit"
        disabled={isSubmitting}
        className="group relative flex min-h-[54px] w-full items-center justify-center gap-3 overflow-hidden rounded-xl bg-[#07111F] px-6 text-sm font-semibold text-white transition-all duration-300 hover:bg-[#345995] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#345995] disabled:cursor-wait disabled:opacity-70"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Signing in...
          </>
        ) : (
          <>
            Sign in

            <ArrowUpRight
              className="absolute right-5 size-[18px] transition-transform duration-300 motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5"
              strokeWidth={1.8}
            />
          </>
        )}
      </button>

      {/* SECURITY NOTE */}

      <div className="flex items-center justify-center gap-2">
        <LockKeyhole
          className="size-3 text-[#087D65]"
          strokeWidth={1.8}
        />

        <p className="text-[11px] text-[#07111F]/55">
          Secure access to your TCE account
        </p>
      </div>

      {/* DIVIDER */}

      <div className="flex items-center gap-4 pt-1">
        <span className="h-px flex-1 bg-[#07111F]/10" />

        <span className="text-[10px] font-medium uppercase tracking-[0.15em] text-[#07111F]/40">
          New here?
        </span>

        <span className="h-px flex-1 bg-[#07111F]/10" />
      </div>

      {/* CREATE ACCOUNT */}

      <Link
        href={`/sign-up?callbackUrl=${encodeURIComponent(
          safeCallbackUrl,
        )}`}
        className="group flex min-h-[52px] w-full items-center justify-center gap-3 rounded-xl border border-[#07111F]/15 px-5 text-xs font-semibold text-[#07111F] transition-all duration-300 hover:border-[#07111F] hover:bg-[#07111F]/5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#345995]"
      >
        Create an account

        <ArrowUpRight
          className="size-4 transition-transform duration-300 motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5"
          strokeWidth={1.5}
        />
      </Link>
    </form>
  );
}
