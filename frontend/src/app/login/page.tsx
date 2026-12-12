
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CircleAlert, LoaderCircle, LogIn } from "lucide-react";

import AuthShell from "@/components/auth/auth-shell";
import AuthField from "@/components/auth/auth-field";
import api, { getApiError } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const response = await api.post("/auth/login", {
        email: email.trim().toLowerCase(),
        password,
      });

      // The current backend returns a bearer token rather than
      // setting an HttpOnly cookie. This is a temporary MVP approach.
      sessionStorage.setItem(
        "momento_access_token",
        response.data.access_token
      );

      sessionStorage.setItem(
        "momento_username",
        response.data.username
      );

      router.push("/dashboard");
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Good to have you back."
      description="Sign in to revisit your moments, see the wishes you've received and keep your memories close."
      footer={
        <>
          New to Momento?{" "}
          <Link
            href="/register"
            className="font-semibold text-charcoal underline decoration-[#D9DDE1] underline-offset-4 transition hover:decoration-charcoal"
          >
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <AuthField
          label="Email address"
          name="email"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={setEmail}
          autoComplete="email"
        />

        <div className="space-y-2">
          <AuthField
            label="Password"
            name="password"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
          />

          <div className="flex justify-end">
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-slate transition hover:text-charcoal"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
            <CircleAlert size={17} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="flex h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-charcoal px-5 text-sm font-semibold text-white shadow-[0_8px_22px_rgba(32,35,39,0.13)] transition hover:bg-graphite disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? (
            <>
              <LoaderCircle size={17} className="animate-spin" />
              Signing in...
            </>
          ) : (
            <>
              Sign in
              <LogIn size={17} />
            </>
          )}
        </button>
      </form>
    </AuthShell>
  );
}
