
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  LoaderCircle,
  MailCheck,
} from "lucide-react";

import AuthShell from "@/components/auth/auth-shell";
import api, { getApiError } from "@/lib/api";

type VerificationStatus = "loading" | "success" | "error";

export default function VerifyEmailPage() {
  const [status, setStatus] = useState<VerificationStatus>("loading");
  const [message, setMessage] = useState("");
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const token = new URLSearchParams(window.location.search).get("token");

    if (!token) {
      setStatus("error");
      setMessage("This verification link is incomplete or invalid.");
      return;
    }

    api
      .get("/auth/verify-email", {
        params: { token },
      })
      .then((response) => {
        setStatus("success");
        setMessage(
          response.data.message || "Your email has been verified successfully."
        );
      })
      .catch((error) => {
        setStatus("error");
        setMessage(getApiError(error));
      });
  }, []);

  return (
    <AuthShell
      eyebrow="Email verification"
      title={
        status === "loading"
          ? "Confirming your email."
          : status === "success"
            ? "You're all set."
            : "We couldn't verify your email."
      }
      description={
        status === "loading"
          ? "Please wait while we securely confirm your email address."
          : status === "success"
            ? "Your Momento account is now ready. Sign in and start collecting beautiful memories."
            : "Something prevented us from confirming this email address."
      }
    >
      <div className="rounded-2xl border border-border bg-platinum/60 p-7">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white bg-white shadow-sm">
          {status === "loading" && (
            <LoaderCircle size={28} className="animate-spin text-graphite" />
          )}

          {status === "success" && (
            <CheckCircle2 size={29} className="text-emerald-600" />
          )}

          {status === "error" && (
            <CircleAlert size={28} className="text-red-500" />
          )}
        </div>

        <h2 className="mt-6 font-display text-2xl text-charcoal">
          {status === "loading"
            ? "Just a moment..."
            : status === "success"
              ? "Email verified"
              : "Verification unsuccessful"}
        </h2>

        <p className="mt-3 break-words text-sm leading-7 text-slate">
          {status === "loading"
            ? "We're checking your verification link."
            : message}
        </p>
      </div>

      {status === "success" && (
        <Link
          href="/login"
          className="mt-6 flex h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-charcoal text-sm font-semibold text-white transition hover:bg-graphite"
        >
          Continue to sign in
          <ArrowRight size={17} />
        </Link>
      )}

      {status === "error" && (
        <div className="mt-6 space-y-3">
          <Link
            href="/check-email"
            className="flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-charcoal text-sm font-semibold text-white transition hover:bg-graphite"
          >
            Request a new verification link
            <MailCheck size={17} />
          </Link>

          <Link
            href="/login"
            className="flex h-[50px] w-full items-center justify-center rounded-xl border border-silver bg-white text-sm font-semibold text-charcoal transition hover:bg-platinum"
          >
            Back to sign in
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
