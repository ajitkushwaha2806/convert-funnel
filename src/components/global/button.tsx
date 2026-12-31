"use client";

import Link from "next/link";
import * as React from "react";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";

export const globalButtonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 cursor-pointer active:scale-[0.98]",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-xs shadow-indigo-600/20 hover:bg-primary/95 hover:shadow-md hover:shadow-indigo-600/25",
        destructive:
          "bg-destructive text-destructive-foreground shadow-xs hover:bg-destructive/90",
        success:
          "bg-emerald-600 text-white shadow-xs hover:bg-emerald-700",
        outline:
          "border border-input bg-card shadow-xs hover:bg-accent hover:text-accent-foreground hover:border-indigo-200 dark:hover:border-zinc-700",
        secondary:
          "bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline active:scale-100",
      },
      size: {
        xs: "h-7 rounded-sm px-2.5 text-xs gap-1.5",
        sm: "h-8 rounded-md px-3 text-xs",
        default: "h-9 px-4 py-2",
        lg: "h-10 rounded-md px-6 text-base",
        icon: "h-9 w-9",
      },
      fullWidth: {
        true: "w-full",
        false: "",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
      fullWidth: false,
    },
  }
);

export interface GlobalButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children">,
    VariantProps<typeof globalButtonVariants> {
  text?: React.ReactNode;
  children?: React.ReactNode;
  href?: string;
  download?: boolean | string;
  external?: boolean;
  target?: React.HTMLAttributeAnchorTarget;
  rel?: string;
  action?: () => void | Promise<void>;
  loading?: boolean;
  loadingText?: React.ReactNode;
  icon?: React.ReactNode;
  iconPosition?: "left" | "right";
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

function isExternalHref(href: string, external?: boolean): boolean {
  if (external) return true;
  return /^(https?:\/\/|mailto:|tel:)/i.test(href);
}

export const GlobalButton = React.forwardRef<
  HTMLButtonElement,
  GlobalButtonProps
>(
  (
    {
      className,
      variant,
      size,
      fullWidth,
      text,
      children,
      href,
      download,
      external,
      target,
      rel,
      action,
      onClick,
      loading = false,
      loadingText,
      icon,
      iconPosition = "left",
      leftIcon,
      rightIcon,
      disabled = false,
      type = "button",
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || loading;
    const resolvedLeftIcon =
      leftIcon ?? (icon && iconPosition === "left" ? icon : null);
    const resolvedRightIcon =
      rightIcon ?? (icon && iconPosition === "right" ? icon : null);

    const displayText = loading && loadingText ? loadingText : (text ?? children);

    const classes = cn(
      globalButtonVariants({ variant, size, fullWidth }),
      isDisabled && "pointer-events-none opacity-50",
      className
    );

    const content = (
      <>
        {loading ? (
          <Loader2 className="animate-spin" aria-hidden="true" />
        ) : (
          resolvedLeftIcon
        )}
        {displayText != null && <span>{displayText}</span>}
        {!loading && resolvedRightIcon}
      </>
    );

    const handleButtonClick: React.MouseEventHandler<HTMLButtonElement> = (e) => {
      if (isDisabled) {
        e.preventDefault();
        return;
      }
      onClick?.(e);
      if (action) {
        void action();
      }
    };

    if (href && !isDisabled) {
      const anchorRel =
        target === "_blank" ? (rel ?? "noopener noreferrer") : rel;

      if (isExternalHref(href, external) || download) {
        return (
          <a
            href={href}
            download={download}
            target={target}
            rel={anchorRel}
            className={classes}
            aria-busy={loading || undefined}
            onClick={() => {
              if (action) void action();
            }}
          >
            {content}
          </a>
        );
      }

      return (
        <Link
          href={href}
          target={target}
          rel={anchorRel}
          className={classes}
          aria-busy={loading || undefined}
          onClick={() => {
            if (action) void action();
          }}
        >
          {content}
        </Link>
      );
    }

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-disabled={isDisabled || undefined}
        aria-busy={loading || undefined}
        className={classes}
        onClick={handleButtonClick}
        {...props}
      >
        {content}
      </button>
    );
  }
);

GlobalButton.displayName = "GlobalButton";
