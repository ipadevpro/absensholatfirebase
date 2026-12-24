"use client"

import { Toaster as Sonner } from "sonner"

type ToasterProps = React.ComponentProps<typeof Sonner>

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast !font-sans !text-sm !rounded-xl !shadow-[0_8px_24px_rgba(16,36,28,0.07)]",
          description: "group-[.toaster]:text-muted-foreground",
          actionButton:
            "!h-11 !rounded-lg !bg-primary !px-3 !text-sm !font-semibold !text-primary-foreground md:!h-9",
          cancelButton:
            "group-[.toaster]:bg-muted group-[.toaster]:text-muted-foreground",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
