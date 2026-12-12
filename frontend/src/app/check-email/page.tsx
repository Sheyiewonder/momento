
"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  LoaderCircle,
  Mail,
} from "lucide-react";

import AuthShell from "@/components/auth/auth-shell";
import api, { getApiError } from "@/lib/api";

function CheckEmailContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email") ?? "";

  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const resend = async () => {
    if (!email || sending) return;

    setSending(true);
    setError("");
    setSent(false);

    try {
      await api.post("/auth/resend-verification", { email });
      setSent(true);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <AuthShell
      eyebrow="One last step"
      title="Check your inbox."
      description="You're almost there. Verify your email address to activate your Momento account."
      footer={
        <>
          Already verified?{" "}
          <Link
            href="/login"
            className="font-semibold text-charcoal underline decoration-[#D9DDE1] underline-offset-4 hover:decoration-charcoal"
          >
            Sign in
          </Link>
        </>
      }
    >
      <div className="rounded-2xl border border-border bg-platinum/60 p-6 sm:p-7">
        <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-white bg-white shadow-sm">
          <Mail size={27} strokeWidth={1.5} className="text-graphite" />
        </div>

        <h2 className="font-display text-2xl text-charcoal">
          Your invitation is on its way.
        </h2>

        <p className="mt-3 text-sm leading-7 text-slate">
          We've sent a verification link to:
        </p>

        <p className="mt-1 break-all font-semibold text-charcoal">
          {email || "Your registered email address"}
        </p>

        <div className="mt-6 rounded-xl border border-white bg-white p-4">
          <p className="text-xs leading-6 text-slate">
            Open the email from Momento and follow the verification link.
            The link expires after 30 minutes. If you don't see the email,
            check your spam or junk folder.
          </p>
        </div>
      </div>

      {sent && (
        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
          <p>A fresh verification email has been requested.</p>
        </div>
      )}

      {error && (
        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          <CircleAlert size={17} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      <button
        type="button"
        onClick={resend}
        disabled={sending || !email}
        className="mt-6 flex h-[52px] w-full items-center justify-center gap-2 rounded-xl border border-silver bg-white text-sm font-semibold text-charcoal transition hover:border-graphite hover:bg-platinum disabled:cursor-not-allowed disabled:opacity-50"
      >
        {sending ? (
          <>
            <LoaderCircle size={17} className="animate-spin" />
            Sending...
          </>
        ) : (
          <>
            Resend verification email
            <ArrowRight size={16} />
          </>
        )}
      </button>

      <p className="mt-5 text-center text-xs leading-6 text-slate">
        Once you've verified your email, you can sign in and start creating
        your moments.
      </p>
    </AuthShell>
  );
}

export default function CheckEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-white text-sm text-slate">
          Loading...
        </div>
      }
    >
      <CheckEmailContent />
    </Suspense>
  );
}
