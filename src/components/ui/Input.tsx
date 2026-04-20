import React from "react";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  containerClassName?: string;
}

export function Input({
  label,
  error,
  containerClassName = "",
  className = "",
  ...props
}: InputProps) {
  return (
    <div className={containerClassName}>
      {label && (
        <label className="block text-sm text-light-text-secondary dark:text-dark-text-secondary mb-2">
          {label}
        </label>
      )}
      <input
        className={`w-full bg-light-card/95 dark:bg-dark-card text-light-text dark:text-dark-text text-base rounded-btn px-4 py-3.5 outline-none transition-colors placeholder:text-light-text-secondary/70 dark:placeholder:text-dark-text-secondary/70 focus:ring-2 focus:ring-brand/50 ${
          error
            ? "border border-error"
            : "border border-light-text-secondary/20 dark:border-dark-text-secondary/30"
        } ${className}`}
        aria-invalid={Boolean(error)}
        {...props}
      />
      {error && (
        <span className="block text-xs text-error mt-1">{error}</span>
      )}
    </div>
  );
}
