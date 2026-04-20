import React from "react";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "elevated" | "outlined";
  className?: string;
  children: React.ReactNode;
}

export function Card({
  variant = "default",
  className = "",
  children,
  ...props
}: CardProps) {
  const baseClasses = "rounded-card p-6 app-glass";

  const variantClasses = {
    default: "",
    elevated:
      "shadow-lg shadow-black/6 dark:shadow-black/35",
    outlined:
      "bg-transparent border border-light-text-secondary/25 dark:border-dark-text-secondary/35 shadow-none",
  };

  return (
    <div
      className={`${baseClasses} ${variantClasses[variant]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
