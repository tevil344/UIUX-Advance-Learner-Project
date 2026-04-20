import React from "react";
import { Loader2 } from "lucide-react";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  title: string;
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

export function Button({
  title,
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  className = "",
  ...props
}: ButtonProps) {
  const baseClasses =
    "inline-flex items-center justify-center rounded-btn flex-row transition-all duration-200 font-semibold tracking-[0.01em]";

  const variantClasses = {
    primary:
      "bg-brand text-white shadow-sm shadow-brand/20 hover:-translate-y-0.5 hover:bg-brand-dark hover:shadow-md hover:shadow-brand/25 active:translate-y-0",
    secondary:
      "bg-light-bg dark:bg-dark-bg border border-light-text-secondary/25 text-light-text dark:text-dark-text hover:bg-light-bg-secondary dark:hover:bg-dark-bg-secondary active:opacity-85",
    ghost:
      "bg-transparent text-brand hover:bg-brand/10 active:opacity-75 dark:hover:bg-brand/20",
  };

  const sizeClasses = {
    sm: "px-4 py-2",
    md: "px-6 py-3.5",
    lg: "px-8 py-4",
  };

  const textVariantClasses = {
    primary: "text-white",
    secondary: "text-light-text dark:text-dark-text",
    ghost: "text-brand",
  };

  const textSizeClasses = {
    sm: "text-[14px]",
    md: "text-body",
    lg: "text-heading-sm",
  };

  const isDisabled = disabled || loading;

  return (
    <button
      className={`${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${
        isDisabled
          ? "opacity-50 cursor-not-allowed shadow-none hover:translate-y-0"
          : "cursor-pointer"
      } ${className}`}
      disabled={isDisabled}
      aria-busy={loading}
      {...props}
    >
      {loading && (
        <Loader2
          size={16}
          className={`mr-2 animate-spin ${variant === "primary" ? "text-white" : "text-brand"}`}
        />
      )}
      <span
        className={`font-medium ${textVariantClasses[variant]} ${textSizeClasses[size]}`}
      >
        {title}
      </span>
    </button>
  );
}
