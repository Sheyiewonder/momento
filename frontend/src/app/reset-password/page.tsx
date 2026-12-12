
"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  CircleAlert,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";

import AuthShell from "@/components/auth/auth-shell";
import api, { getApiError } from "@/lib/api";

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!success) return;

    const timer = window.setTimeout(() => {
      router.replace("/login");
    }, 3000);

    return () => window.clearTimeout(timer);
  }, [success, router]);

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");

    if (!token) {
      setError(
        "This password reset link is invalid or incomplete. Please request a new one."
      );
      return;
    }

    if (password.length < 8) {
      setError("Your password must contain at least 8 characters.");
      return;
    }

    if (password.length > 128) {
      setError("Your password cannot exceed 128 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Your passwords do not match. Please try again.");
      return;
    }

    setLoading(true);

    try {
      await api.post("/auth/reset-password", {
        token,
        new_password: password,
      });

      setSuccess(true);
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(
        getApiError(
          err,
          "We couldn't reset your password. Your link may have expired. Please request a new one."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <AuthShell
        eyebrow="Password updated"
        title="You're all set."
        description="Your Momento account now has a new password. You can sign in securely with your updated credentials."
      >
        <div className="rounded-2xl border border-border bg-platinum/60 p-6 sm:p-7">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white bg-white shadow-sm">
            <CheckCircle2
              size={29}
              strokeWidth={1.6}
              className="text-graphite"
            />
          </div>

          <h2 className="mt-6 font-display text-2xl text-charcoal">
            Password reset successful.
          </h2>

          <p className="mt-3 text-sm leading-7 text-slate">
            Your password has been updated successfully. You can now access
            your account using your new password.
          </p>
        </div>

        <Link
          href="/login"
          className="mt-6 flex h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-charcoal text-sm font-semibold text-white transition hover:bg-graphite"
        >
          Continue to sign in
          <ArrowLeft size={17} className="rotate-180" />
        </Link>

        <p className="mt-5 text-center text-xs text-slate">
          You'll be redirected to sign in shortly.
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      eyebrow="Account recovery"
      title="Create a new password."
      description="Choose a secure password to protect your Momento account and all the memories that matter."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {!token && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
          >
            <CircleAlert size={18} className="mt-0.5 shrink-0" />
            <p>
              Your reset link is missing its token. Please request a new
              password reset link.
            </p>
          </div>
        )}

        <div>
          <label
            htmlFor="password"
            className="mb-2 block text-sm font-semibold text-graphite"
          >
            New password
          </label>

          <div className="relative">
            <LockKeyhole
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate"
            />

            <input
              id="password"
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={128}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (error) setError("");
              }}
              placeholder="Enter your new password"
              disabled={loading}
              className="h-[54px] w-full rounded-xl border border-border bg-white pl-12 pr-12 text-sm text-charcoal outline-none transition placeholder:text-sterling focus:border-graphite focus:ring-2 focus:ring-silver/40 disabled:cursor-not-allowed disabled:opacity-60"
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate transition hover:text-charcoal"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <p className="mt-2 text-xs text-slate">
            Use between 8 and 128 characters.
          </p>
        </div>

        <div>
          <label
            htmlFor="confirmPassword"
            className="mb-2 block text-sm font-semibold text-graphite"
          >
            Confirm new password
          </label>

          <div className="relative">
            <LockKeyhole
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate"
            />

            <input
              id="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              name="confirmPassword"
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={128}
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                if (error) setError("");
              }}
              placeholder="Confirm your new password"
              disabled={loading}
              className="h-[54px] w-full rounded-xl border border-border bg-white pl-12 pr-12 text-sm text-charcoal outline-none transition placeholder:text-sterling focus:border-graphite focus:ring-2 focus:ring-silver/40 disabled:cursor-not-allowed disabled:opacity-60"
            />

            <button
              type="button"
              onClick={() =>
                setShowConfirmPassword(!showConfirmPassword)
              }
              aria-label={
                showConfirmPassword
                  ? "Hide confirm password"
                  : "Show confirm password"
              }
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate transition hover:text-charcoal"
            >
              {showConfirmPassword ? (
                <EyeOff size={18} />
              ) : (
                <Eye size={18} />
              )}
            </button>
          </div>

          {confirmPassword && (
            <p
              className={`mt-2 text-xs ${
                password === confirmPassword
                  ? "text-emerald-700"
                  : "text-red-600"
              }`}
            >
              {password === confirmPassword
                ? "Passwords match."
                : "Passwords do not match."}
            </p>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
          >
            <CircleAlert size={18} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        <div className="flex items-start gap-3 rounded-xl border border-border bg-platinum/60 p-4">
          <ShieldCheck
            size={19}
            className="mt-0.5 shrink-0 text-graphite"
          />
          <p className="text-xs leading-6 text-slate">
            Your password is securely protected. Your reset link is
            time-limited and can only be used once.
          </p>
        </div>

        <button
          type="submit"
          disabled={
            loading ||
            !token ||
            !password ||
            !confirmPassword
          }
          className="flex h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-charcoal text-sm font-semibold text-white transition hover:bg-graphite disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <>
              <LoaderCircle size={18} className="animate-spin" />
              Updating password...
            </>
          ) : (
            <>
              <LockKeyhole size={17} />
              Reset password
            </>
          )}
        </button>
      </form>

      <Link
        href="/forgot-password"
        className="mt-7 flex items-center justify-center gap-2 text-sm font-semibold text-slate transition hover:text-charcoal"
      >
        <ArrowLeft size={16} />
        Request a new reset link
      </Link>
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-white text-sm text-slate">
          Loading...
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
