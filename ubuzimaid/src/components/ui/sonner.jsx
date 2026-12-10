"use client";
import { useTheme } from "next-themes";
import { AlertCircle, CheckCircle2, Info, TriangleAlert } from "lucide-react";
import { Toaster as Sonner } from "sonner";

const Toaster = ({ ...props }) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme}
      className="toaster group"
      icons={{
        success: <CheckCircle2 className="h-5 w-5 text-secondary" />,
        error: <AlertCircle className="h-5 w-5 text-destructive" />,
        info: <Info className="h-5 w-5 text-primary" />,
        warning: <TriangleAlert className="h-5 w-5 text-chart-3" />
      }}
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:rounded-2xl group-[.toaster]:border group-[.toaster]:bg-card group-[.toaster]:px-4 group-[.toaster]:py-3.5 group-[.toaster]:font-body group-[.toaster]:shadow-xl group-[.toaster]:shadow-primary/10 group-[.toaster]:border-border",
          success: "group-[.toast]:border-secondary/50",
          error: "group-[.toast]:border-destructive/50",
          title:
            "group-[.toast]:font-heading group-[.toast]:text-sm group-[.toast]:font-semibold group-[.toast]:text-foreground",
          description: "group-[.toast]:text-xs group-[.toast]:text-muted-foreground",
          actionButton:
            "group-[.toast]:rounded-full group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton:
            "group-[.toast]:rounded-full group-[.toast]:bg-muted group-[.toast]:text-muted-foreground"
        }
      }}
      {...props}
    />
  );
};

export { Toaster };