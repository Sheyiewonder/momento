
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, CircleAlert, LoaderCircle, Sparkles } from "lucide-react";

import AuthShell from "@/components/auth/auth-shell";
import AuthField from "@/components/auth/auth-field";
import api, { getApiError } from "@/lib/api";
import { useNotification } from "@/components/providers/notification-provider";

interface UsernameCheck {
  available: boolean;
  suggestions: string[];
}

export default function RegisterPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [usernameCheck, setUsernameCheck] = useState<UsernameCheck | null>(null);
  const [checkingUsername, setCheckingUsername] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { showError, showSuccess } = useNotification();

  useEffect(() => {
    const normalized = username.trim().toLowerCase();

    setUsernameCheck(null);

    if (!/^[a-z0-9_]{3,30}$/.test(normalized)) {
      setCheckingUsername(false);
      return;
    }

    const timer = window.setTimeout(async () => {
      setCheckingUsername(true);

      try {
        const response = await api.get<UsernameCheck>(
          "/auth/username/check",
          { params: { username: normalized } }
        );

        setUsernameCheck(response.data);
      } catch {
        setUsernameCheck(null);
      } finally {
        setCheckingUsername(false);
      }
    }, 450);

    return () => window.clearTimeout(timer);
  }, [username]);

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = username.trim().toLowerCase();

    if (!/^[a-z0-9_]{3,30}$/.test(normalizedUsername)) {
      showError(
        "Your username must be 3–30 characters and contain only letters, numbers or underscores.",
        "Invalid username"
      );
      return;
    }

    if (password.length < 8) {
      showError(
        "Your password must contain at least 8 characters.",
        "Password too short"
      );
      return;
    }

    if (usernameCheck?.available === false) {
      showError(
        "That username is already taken. Please choose another.",
        "Username unavailable"
      );
      return;
    }

    setSubmitting(true);

    try {
      await api.post("/auth/register", {
        email: normalizedEmail,
        username: normalizedUsername,
        password,
      });

      showSuccess(
        "Your account has been created. Check your email for the verification link.",
        "Welcome to Momento"
      );

      router.push(
        `/check-email?email=${encodeURIComponent(normalizedEmail)}`
      );
    } catch (err) {
      showError(getApiError(err), "Registration failed");
    } finally {
      setSubmitting(false);
    }
  };

  const usernameValid = /^[a-z0-9_]{3,30}$/.test(username.trim().toLowerCase());

  return (
    <AuthShell
      eyebrow="Your story starts here"
      title="Create your account."
      description="A beautiful space for life's special moments. Join Momento and start collecting memories that matter."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-charcoal underline decoration-[#D9DDE1] underline-offset-4 transition hover:decoration-charcoal"
          >
            Sign in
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
            label="Choose a username"
            name="username"
            placeholder="e.g. alex_morgan"
            value={username}
            onChange={(value) => setUsername(value.toLowerCase().replace(/\s/g, ""))}
            autoComplete="username"
            hint="This will be your unique Momento identity."
          />

          {username.length > 0 && (
            <div className="flex items-center gap-2 text-xs">
              {checkingUsername ? (
                <>
                  <LoaderCircle size={13} className="animate-spin text-slate" />
                  <span className="text-slate">Checking availability...</span>
                </>
              ) : usernameCheck?.available ? (
                <>
                  <Check size={14} className="text-emerald-600" />
                  <span className="text-emerald-700">Username is available</span>
                </>
              ) : usernameCheck?.available === false ? (
                <span className="text-red-600">This username is taken.</span>
              ) : !usernameValid ? (
                <span className="text-slate">
                  Use 3–30 letters, numbers or underscores.
                </span>
              ) : null}
            </div>
          )}

          {usernameCheck?.available === false &&
            usernameCheck.suggestions.length > 0 && (
              <div className="rounded-xl border border-border bg-platinum/70 p-3">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate">
                  Available suggestions
                </p>
                <div className="flex flex-wrap gap-2">
                  {usernameCheck.suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => setUsername(suggestion)}
                      className="rounded-lg border border-silver bg-white px-3 py-1.5 text-xs font-medium text-graphite transition hover:border-graphite"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}
        </div>

        <AuthField
          label="Create a password"
          name="password"
          type="password"
          placeholder="At least 8 characters"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          hint="Use at least 8 characters."
        />

        <button
          type="submit"
          disabled={submitting || checkingUsername}
          className="flex h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-charcoal px-5 text-sm font-semibold text-white shadow-[0_8px_22px_rgba(32,35,39,0.13)] transition hover:bg-graphite disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? (
            <>
              <LoaderCircle size={17} className="animate-spin" />
              Creating your account...
            </>
          ) : (
            <>
              Create account
              <Sparkles size={16} />
            </>
          )}
        </button>

        <p className="text-center text-[11px] leading-5 text-slate">
          By creating an account, you agree to use Momento respectfully and
          responsibly.
        </p>
      </form>
    </AuthShell>
  );
}
