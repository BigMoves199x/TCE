"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
  Phone,
  UserRound,
  CircleAlert,
  Check,
} from "lucide-react";
import { signIn } from "next-auth/react";
import {
  type FormEvent,
  type ReactNode,
  useRef,
  useState,
} from "react";

type SignUpFormProps = {
  callbackUrl?: string;
};

type SignUpFormState = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
};

type FieldErrors = Partial<
  Record<keyof SignUpFormState, string[]>
>;

type RegisterResponse = {
  success: boolean;
  error?: string;
  message?: string;
  fields?: FieldErrors;
};

const initialForm: SignUpFormState = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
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

    if (
      url.origin !== base ||
      url.pathname.startsWith("//")
    ) {
      return "/account";
    }

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/account";
  }
}

export default function SignUpForm({
  callbackUrl = "/account",
}: SignUpFormProps) {
  const [form, setForm] =
    useState<SignUpFormState>(initialForm);

  const [fieldErrors, setFieldErrors] =
    useState<FieldErrors>({});

  const [formError, setFormError] =
    useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [submissionStage, setSubmissionStage] =
    useState<"registering" | "signing-in">("registering");

  const submittingRef = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

  const safeCallbackUrl = getSafeCallbackUrl(callbackUrl);

  const passwordRequirements = [
    {
      label: "At least 8 characters",
      met: form.password.length >= 8,
    },
    {
      label: "Passwords match",
      met:
        form.confirmPassword.length > 0 &&
        form.password === form.confirmPassword,
    },
  ];

  function updateField(
    field: keyof SignUpFormState,
    value: string,
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setFieldErrors((current) => ({
      ...current,
      [field]: undefined,
      ...(field === "password" && {
        confirmPassword: undefined,
      }),
    }));

    setFormError(null);
  }

  function focusFirstError(errors: FieldErrors) {
    const firstField = Object.keys(errors).find(
      (key) =>
        errors[key as keyof SignUpFormState]?.length,
    );

    if (!firstField) return;

    const input = formRef.current?.elements.namedItem(
      firstField,
    );

    if (input instanceof HTMLInputElement) {
      input.focus();
    }
  }

  function validateForm() {
    const errors: FieldErrors = {};

    if (!form.firstName.trim()) {
      errors.firstName = ["Enter your first name."];
    }

    if (!form.lastName.trim()) {
      errors.lastName = ["Enter your last name."];
    }

    if (!form.email.trim()) {
      errors.email = ["Enter your email address."];
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        form.email.trim(),
      )
    ) {
      errors.email = ["Enter a valid email address."];
    }

    if (form.password.length < 8) {
      errors.password = [
        "Password must contain at least 8 characters.",
      ];
    }

    if (!form.confirmPassword) {
      errors.confirmPassword = [
        "Confirm your password.",
      ];
    } else if (
      form.password !== form.confirmPassword
    ) {
      errors.confirmPassword = [
        "Your passwords do not match.",
      ];
    }

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      focusFirstError(errors);
      return false;
    }

    return true;
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (submittingRef.current) return;

    setFormError(null);

    if (!validateForm()) return;

    submittingRef.current = true;
    setIsSubmitting(true);
    setSubmissionStage("registering");

    let accountCreated = false;
    let navigating = false;

    const signInUrl =
      `/sign-in?registered=true&callbackUrl=${encodeURIComponent(
        safeCallbackUrl,
      )}`;

    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          email: form.email.trim().toLowerCase(),
          phone: form.phone.trim(),
          password: form.password,
          confirmPassword: form.confirmPassword,
        }),
      });

      const result =
        (await response.json()) as RegisterResponse;

      if (!response.ok || !result.success) {
        setFieldErrors(result.fields ?? {});

        setFormError(
          result.error ??
            "Your account could not be created.",
        );

        return;
      }

      accountCreated = true;
      setSubmissionStage("signing-in");

      const signInResult = await signIn("credentials", {
        email: form.email.trim().toLowerCase(),
        password: form.password,
        redirect: false,
        redirectTo: safeCallbackUrl,
      });

      if (
        !signInResult ||
        signInResult.error ||
        !signInResult.ok
      ) {
        window.location.assign(signInUrl);
        navigating = true;
        return;
      }

      setForm(initialForm);

      window.location.assign(safeCallbackUrl);
      navigating = true;
    } catch {
      if (accountCreated) {
        window.location.assign(signInUrl);
        navigating = true;
        return;
      }

      setFormError(
        "Unable to create your account right now. Please try again.",
      );
    } finally {
      if (!navigating) {
        submittingRef.current = false;
        setIsSubmitting(false);
      }
    }
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      aria-busy={isSubmitting}
      className="space-y-4"
    >
      {/* REGISTRATION ERROR */}

      {formError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[#CA1551]/20 bg-[#CA1551]/5 p-4"
        >
          <CircleAlert
            className="mt-0.5 size-5 shrink-0 text-[#CA1551]"
            strokeWidth={1.8}
          />

          <div>
            <p className="text-sm font-semibold text-[#CA1551]">
              Unable to create account
            </p>

            <p className="mt-1 text-xs leading-6 text-[#07111F]/70">
              {formError}
            </p>
          </div>
        </div>
      )}

      {/* PERSONAL INFORMATION */}

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          name="firstName"
          label="First name"
          type="text"
          value={form.firstName}
          placeholder="First name"
          autoComplete="given-name"
          icon={<UserRound className="size-4" strokeWidth={1.5} />}
          error={firstError(fieldErrors.firstName)}
          disabled={isSubmitting}
          onChange={(value) =>
            updateField("firstName", value)
          }
        />

        <TextField
          name="lastName"
          label="Last name"
          type="text"
          value={form.lastName}
          placeholder="Last name"
          autoComplete="family-name"
          icon={<UserRound className="size-4" strokeWidth={1.5} />}
          error={firstError(fieldErrors.lastName)}
          disabled={isSubmitting}
          onChange={(value) =>
            updateField("lastName", value)
          }
        />
      </div>

      {/* CONTACT INFORMATION */}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          name="email"
          label="Email address"
          type="email"
          value={form.email}
          placeholder="you@example.com"
          autoComplete="email"
          icon={<Mail className="size-4" strokeWidth={1.5} />}
          error={firstError(fieldErrors.email)}
          disabled={isSubmitting}
          onChange={(value) =>
            updateField("email", value)
          }
        />

        <TextField
          name="phone"
          label="Phone number"
          type="tel"
          value={form.phone}
          placeholder="+234 800 000 0000"
          autoComplete="tel"
          icon={<Phone className="size-4" strokeWidth={1.5} />}
          error={firstError(fieldErrors.phone)}
          disabled={isSubmitting}
          onChange={(value) =>
            updateField("phone", value)
          }
        />
      </div>

      {/* PASSWORDS */}

      <div className="grid gap-4 sm:grid-cols-2">
        <PasswordField
          name="password"
          label="Password"
          value={form.password}
          placeholder="Create password"
          visible={showPassword}
          error={firstError(fieldErrors.password)}
          disabled={isSubmitting}
          onToggle={() =>
            setShowPassword((current) => !current)
          }
          onChange={(value) =>
            updateField("password", value)
          }
        />

        <PasswordField
          name="confirmPassword"
          label="Confirm password"
          value={form.confirmPassword}
          placeholder="Repeat password"
          visible={showConfirmPassword}
          error={firstError(
            fieldErrors.confirmPassword,
          )}
          disabled={isSubmitting}
          onToggle={() =>
            setShowConfirmPassword(
              (current) => !current,
            )
          }
          onChange={(value) =>
            updateField("confirmPassword", value)
          }
        />
      </div>

      {/* PASSWORD REQUIREMENTS */}

      <div className="flex flex-wrap gap-x-5 gap-y-2 rounded-lg border border-[#07111F]/10 bg-[#EEE8DB]/45 px-3 py-3">
        {passwordRequirements.map((requirement) => (
          <div
            key={requirement.label}
            className="flex items-center gap-2"
          >
            <span
              className={`grid size-4 shrink-0 place-items-center rounded-full border transition-colors ${
                requirement.met
                  ? "border-[#03CEA4]/30 bg-[#03CEA4]/15 text-[#087D65]"
                  : "border-[#07111F]/15 text-[#07111F]/30"
              }`}
            >
              {requirement.met ? (
                <Check className="size-2.5" strokeWidth={2.5} />
              ) : (
                <span className="size-1 rounded-full bg-current" />
              )}
            </span>

            <span
              className={`text-[11px] ${
                requirement.met
                  ? "text-[#087D65]"
                  : "text-[#07111F]/55"
              }`}
            >
              {requirement.label}
            </span>
          </div>
        ))}
      </div>

      {/* TERMS */}

      <p className="text-xs leading-6 text-[#07111F]/55">
        By creating an account, you agree to TCE&apos;s
        terms of service and privacy policy.
      </p>

      {/* CREATE ACCOUNT */}

      <button
        type="submit"
        disabled={isSubmitting}
        className="group relative flex min-h-[50px] w-full items-center justify-center gap-3 rounded-xl bg-[#07111F] px-6 text-sm font-semibold text-white transition-colors duration-300 hover:bg-[#345995] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#345995] disabled:cursor-wait disabled:opacity-70"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="size-4 animate-spin" />

            {submissionStage === "registering"
              ? "Creating account..."
              : "Signing you in..."}
          </>
        ) : (
          <>
            Create account

            <ArrowUpRight
              className="absolute right-5 size-[18px] transition-transform duration-300 motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5"
              strokeWidth={1.8}
            />
          </>
        )}
      </button>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#07111F]/10 pt-4">
        <p className="text-xs text-[#07111F]/65">
          Already have an account?{" "}
          <Link
            href={`/sign-in?callbackUrl=${encodeURIComponent(safeCallbackUrl)}`}
            className="font-semibold text-[#345995] underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </p>
        <span className="inline-flex items-center gap-1.5 text-[11px] text-[#07111F]/60">
          <LockKeyhole className="size-3 text-[#087D65]" />
          Secure account access
        </span>
      </div>
    </form>
  );
}

/* REUSABLE TEXT FIELD */

type TextFieldProps = {
  name: keyof SignUpFormState;
  label: string;
  type: string;
  value: string;
  placeholder: string;
  autoComplete: string;
  icon: ReactNode;
  error?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
};

function TextField({
  name,
  label,
  type,
  value,
  placeholder,
  autoComplete,
  icon,
  error,
  disabled,
  onChange,
}: TextFieldProps) {
  const id = `sign-up-${name}`;

  return (
    <div className="min-w-0 space-y-2">
      <label
        htmlFor={id}
        className="block text-xs font-semibold text-[#07111F]"
      >
        {label}
      </label>

      <div className="group relative">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#07111F]/35 transition-colors group-focus-within:text-[#345995]"
        >
          {icon}
        </span>

        <input
          id={id}
          name={name}
          type={type}
          value={value}
          onChange={(event) =>
            onChange(event.target.value)
          }
          placeholder={placeholder}
          autoComplete={autoComplete}
          autoCapitalize={
            type === "email" ? "none" : undefined
          }
          disabled={disabled}
          required={name !== "phone"}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? `${id}-error` : undefined
          }
          className={`${inputClasses(Boolean(error))} pr-4`}
        />
      </div>

      {error && (
        <p
          id={`${id}-error`}
          className="text-xs leading-5 text-[#CA1551]"
        >
          {error}
        </p>
      )}
    </div>
  );
}

/* REUSABLE PASSWORD FIELD */

type PasswordFieldProps = {
  name: "password" | "confirmPassword";
  label: string;
  value: string;
  placeholder: string;
  visible: boolean;
  error?: string;
  disabled?: boolean;
  onToggle: () => void;
  onChange: (value: string) => void;
};

function PasswordField({
  name,
  label,
  value,
  placeholder,
  visible,
  error,
  disabled,
  onToggle,
  onChange,
}: PasswordFieldProps) {
  const id = `sign-up-${name}`;

  return (
    <div className="min-w-0 space-y-2">
      <label
        htmlFor={id}
        className="block text-xs font-semibold text-[#07111F]"
      >
        {label}
      </label>

      <div className="group relative">
        <LockKeyhole
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[#07111F]/35 transition-colors group-focus-within:text-[#345995]"
          strokeWidth={1.5}
        />

        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) =>
            onChange(event.target.value)
          }
          placeholder={placeholder}
          autoComplete="new-password"
          disabled={disabled}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? `${id}-error` : undefined
          }
          className={`${inputClasses(Boolean(error))} pr-12`}
        />

        <button
          type="button"
          onClick={onToggle}
          aria-label={
            visible
              ? `Hide ${label.toLowerCase()}`
              : `Show ${label.toLowerCase()}`
          }
          aria-pressed={visible}
          className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-[#07111F]/45 transition-colors hover:bg-[#07111F]/5 hover:text-[#07111F] focus-visible:outline-2 focus-visible:outline-[#345995]"
        >
          {visible ? (
            <EyeOff className="size-4" strokeWidth={1.5} />
          ) : (
            <Eye className="size-4" strokeWidth={1.5} />
          )}
        </button>
      </div>

      {error && (
        <p
          id={`${id}-error`}
          className="text-xs leading-5 text-[#CA1551]"
        >
          {error}
        </p>
      )}
    </div>
  );
}

/* SHARED INPUT STYLING */

function inputClasses(hasError: boolean) {
  return [
    "min-h-[48px] w-full rounded-lg border bg-white/80 py-3 pl-11 text-base text-[#07111F] outline-none transition-all duration-200 sm:text-sm",
    "placeholder:text-[#07111F]/45 focus:bg-white focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60",
    hasError
      ? "border-[#CA1551]/50 focus:border-[#CA1551] focus:ring-[#CA1551]/10"
      : "border-[#07111F]/15 hover:border-[#07111F]/25 focus:border-[#345995] focus:ring-[#345995]/10",
  ].join(" ");
}

function firstError(errors: string[] | undefined) {
  return errors?.[0];
}
