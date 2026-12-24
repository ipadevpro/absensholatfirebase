"use client"

import * as React from "react"
import { X } from "lucide-react"
import { Dialog, DialogClose, DialogDescription, DialogOverlay, DialogPortal, DialogTitle } from "@/components/ui/dialog"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { useLastOpen, useRestoreFocus } from "@/hooks/useOverlay"
import { cn } from "@/lib/utils"

interface SheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: React.ReactNode
  description?: React.ReactNode
  className?: string
  children: React.ReactNode
}

/** Panel samping di layar lebar, panel bawah di ponsel. Fokus terkunci dan dikembalikan oleh Radix. */
export function Sheet({ open, onOpenChange, ...content }: SheetProps) {
  const { title, description, className, children } = useLastOpen(open, content)
  const restoreFocus = useRestoreFocus()
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          {...restoreFocus}
          {...(description ? {} : { "aria-describedby": undefined })}
          className={cn(
            "fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col rounded-t-2xl border border-border bg-card shadow-[0_16px_48px_rgba(16,36,28,0.07)] outline-none duration-200",
            "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:slide-in-from-bottom-8 data-[state=closed]:slide-out-to-bottom-8",
            "sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-full sm:max-w-md sm:rounded-none sm:border-y-0 sm:border-r-0 sm:data-[state=open]:slide-in-from-bottom-0 sm:data-[state=closed]:slide-out-to-bottom-0 sm:data-[state=open]:slide-in-from-right-8 sm:data-[state=closed]:slide-out-to-right-8",
            className
          )}
        >
          <div className="flex items-start gap-3 border-b border-border py-4 pl-5 pr-3">
            <div className="min-w-0 flex-1 pt-1.5">
              <DialogTitle>{title}</DialogTitle>
              {description && <DialogDescription className="mt-1">{description}</DialogDescription>}
            </div>
            <DialogClose
              aria-label="Tutup"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground md:h-10 md:w-10"
            >
              <X className="h-5 w-5" aria-hidden />
            </DialogClose>
          </div>
          {children}
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  )
}

export function SheetBody({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("min-h-0 flex-1 space-y-5 overflow-y-auto p-5", className)} {...props} />
}

export function SheetFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex gap-2 border-t border-border p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] [&>*]:flex-1 sm:justify-end sm:[&>*]:flex-none",
        className
      )}
      {...props}
    />
  )
}
