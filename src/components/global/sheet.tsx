"use client";

import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";

export interface GlobalSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  side?: "top" | "bottom" | "left" | "right";
  hideCloseButton?: boolean;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}

export function GlobalSheet({
  open,
  onOpenChange,
  title,
  side = "right",
  hideCloseButton = false,
  footer,
  children,
  className,
  bodyClassName,
}: GlobalSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={side}
        hideCloseButton={hideCloseButton}
        className={cn(
          "flex flex-col p-0 gap-0 bg-white dark:bg-zinc-950 overflow-hidden",
          side === "bottom" && "max-h-[90vh] rounded-t-sm",
          className
        )}
      >
        {title ? (
          <SheetHeader className="px-4 py-3 border-b border-slate-100 dark:border-zinc-800 shrink-0">
            <SheetTitle className="text-sm font-bold text-slate-900 dark:text-zinc-100">
              {title}
            </SheetTitle>
          </SheetHeader>
        ) : (
          <SheetHeader className="sr-only">
            <SheetTitle>Panel</SheetTitle>
          </SheetHeader>
        )}

        <div className={cn("flex-1 overflow-y-auto p-4", bodyClassName)}>
          {children}
        </div>

        {footer && (
          <div className="sticky bottom-0 z-10 shrink-0 bg-white dark:bg-zinc-950 border-t border-slate-100 dark:border-zinc-800 p-3">
            {footer}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
