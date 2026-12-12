
"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

interface AuthFieldProps {
  label: string;
  name: string;
  type?: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  disabled?: boolean;
}

export default function AuthField({
  label,
  name,
  type = "text",
  placeholder,
  value,
  onChange,
  autoComplete,
  required = true,
  hint,
  error,
  disabled,
}: AuthFieldProps) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";

  return (
    <div className="space-y-2">
      <label
        htmlFor={name}
        className="block text-[13px] font-semibold text-graphite"
      >
        {label}
      </label>

      <div className="relative">
        <input
          id={name}
          name={name}
          type={isPassword && visible ? "text" : type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          className={`h-[52px] w-full rounded-xl border bg-white px-4 text-sm text-charcoal outline-none transition placeholder:text-[#AEB4BC] focus:border-graphite focus:ring-4 focus:ring-[#343A40]/[0.06] disabled:cursor-not-allowed disabled:bg-platinum ${
            error ? "border-red-300 focus:border-red-400" : "border-border"
          } ${isPassword ? "pr-12" : ""}`}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((current) => !current)}
            aria-label={visible ? "Hide password" : "Show password"}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate transition hover:text-charcoal"
          >
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>

      {error ? (
        <p className="text-xs text-red-600">{error}</p>
      ) : hint ? (
        <p className="text-xs leading-5 text-slate">{hint}</p>
      ) : null}
    </div>
  );
}
