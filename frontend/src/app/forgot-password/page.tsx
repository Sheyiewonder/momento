"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";

import AuthShell from "@/components/auth/auth-shell";
import api, {  getApiError } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setError("Please enter your email address.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await api.post("/auth/forgot-password", {
        email: normalizedEmail,
      });

      setSubmitted(true);
    } catch (err) {
      setError(
        getApiError(
          err,
          "We couldn't process your request. Please try again."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Account recovery"
      title={submitted ? "Check your inbox." : "Forgot your password?"}
      description={
        submitted
          ? "If an eligible Momento account exists for that email address, you'll receive instructions to reset your password."
          : "It happens. Enter the email address associated with your Momento account and we'll help you regain access."
      }
    >
      {submitted ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-border bg-platinum/60 p-6 sm:p-7">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white bg-white shadow-sm">
              <CheckCircle2 size={28} className="text-graphite" />
            </div>

            <h2 className="mt-6 font-display text-2xl text-charcoal">
              Recovery request received.
            </h2>

            <p className="mt-3 break-all text-sm font-semibold text-graphite">
              {email.trim().toLowerCase()}
            </p>

            <p className="mt-3 text-sm leading-7 text-slate">
              If an eligible account exists for this address, password reset
              instructions will arrive shortly. Please check your inbox and
              spam folder.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              setEmail("");
              setError("");
            }}
            className="flex h-[54px] w-full items-center justify-center rounded-xl border border-border bg-white text-sm font-semibold text-graphite transition hover:bg-platinum"
          >
            Try another email address
          </button>
        </div>
      ) : (
        <>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold text-graphite"
              >
                Email address
              </label>

              <div className="relative">
                <Mail
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate"
                />

                <input
                  id="email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (error) setError("");
                  }}
                  placeholder="you@example.com"
                  disabled={loading}
                  className="h-[54px] w-full rounded-xl border border-border bg-white pl-12 pr-4 text-sm text-charcoal outline-none transition placeholder:text-sterling focus:border-graphite focus:ring-2 focus:ring-silver/40 disabled:cursor-not-allowed disabled:opacity-60"
                />
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
              >
                {error}
              </div>
            )}

            <div className="flex items-start gap-3 rounded-xl border border-border bg-platinum/60 p-4">
              <ShieldCheck
                size={19}
                className="mt-0.5 shrink-0 text-graphite"
              />
              <p className="text-xs leading-6 text-slate">
                Your account security matters. Recovery instructions are only
                sent when the email address belongs to an eligible account.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading || !email.trim()}
              className="flex h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-charcoal text-sm font-semibold text-white transition hover:bg-graphite disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Sending request...
                </>
              ) : (
                <>
                  <LockKeyhole size={17} />
                  Send reset instructions
                </>
              )}
            </button>
          </form>
        </>
      )}

      <Link
        href="/login"
        className="mt-7 flex items-center justify-center gap-2 text-sm font-semibold text-slate transition hover:text-charcoal"
      >
        <ArrowLeft size={16} />
        Return to sign in
      </Link>
    </AuthShell>
  );
}
