"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  label?: string;
  helperText?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className = "", type = "text", error, label, helperText, id, ...props }, ref) => {
    const [showPassword, setShowPassword] = React.useState(false);
    const isPassword = type === "password";
    const resolvedType = isPassword ? (showPassword ? "text" : "password") : type;
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-xs font-semibold text-[#24211F]"
          >
            {label}
            {props.required && <span className="text-[#B84A4A] ml-1">*</span>}
          </label>
        )}
        <div className="relative">
          <input
            id={inputId}
            type={resolvedType}
            ref={ref}
            className={`flex h-11 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#24211F] placeholder:text-[#766F69]/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315C4C] disabled:cursor-not-allowed disabled:opacity-50 ${
              isPassword ? "pr-10" : ""
            } ${
              error
                ? "border-[#B84A4A] focus-visible:ring-[#B84A4A]"
                : "border-[#E8E1DC] focus-visible:border-[#315C4C]"
            } ${className}`}
            {...props}
          />
          {isPassword && (
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#766F69] hover:text-[#315C4C] hover:bg-[#F7F3F0] transition cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          )}
        </div>
        {helperText && !error && (
          <p className="text-[11px] text-[#766F69]">{helperText}</p>
        )}
        {error && (
          <p className="text-xs font-medium text-[#B84A4A]">{error}</p>
        )}
      </div>
    );
  }
);
Input.displayName = "Input";
