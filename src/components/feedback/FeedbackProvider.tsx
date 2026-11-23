"use client";

import { AlertTriangle, CheckCircle2, CircleHelp, Info, TriangleAlert, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

type FeedbackVariant = "error" | "warning" | "success" | "info" | "confirm";

export type FeedbackOptions = {
  title: string;
  message: string;
  primaryLabel?: string;
  secondaryLabel?: string;
};

type ConfirmationOptions = FeedbackOptions & {
  confirmLabel?: string;
  cancelLabel?: string;
};

type FeedbackState = FeedbackOptions & {
  variant: FeedbackVariant;
  resolver?: (accepted: boolean) => void;
};

type FeedbackContextValue = {
  showError: (options: FeedbackOptions) => void;
  showWarning: (options: FeedbackOptions) => void;
  showSuccess: (options: FeedbackOptions) => void;
  showInfo: (options: FeedbackOptions) => void;
  confirm: (options: ConfirmationOptions) => Promise<boolean>;
};

const FeedbackContext = createContext<FeedbackContextValue | null>(null);

const variantCopy: Record<FeedbackVariant, { icon: typeof AlertTriangle; label: string; button: string }> = {
  error: { icon: TriangleAlert, label: "Error", button: "Entendido" },
  warning: { icon: AlertTriangle, label: "Atención", button: "Entendido" },
  success: { icon: CheckCircle2, label: "Completado", button: "Continuar" },
  info: { icon: Info, label: "Información", button: "Entendido" },
  confirm: { icon: CircleHelp, label: "Confirma la acción", button: "Confirmar" },
};

function FeedbackDialog({ dialog, close, accept }: { dialog: FeedbackState; close: () => void; accept: () => void }) {
  const copy = variantCopy[dialog.variant];
  const Icon = copy.icon;
  const isConfirmation = dialog.variant === "confirm";
  const primaryLabel = dialog.primaryLabel || (isConfirmation ? "Confirmar" : copy.button);
  const secondaryLabel = dialog.secondaryLabel || (isConfirmation ? "Cancelar" : "Cerrar");

  return (
    <div className="feedback-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
      <section className={`feedback-dialog feedback-${dialog.variant}`} role={isConfirmation || dialog.variant === "error" ? "alertdialog" : "dialog"} aria-modal="true" aria-labelledby="feedback-dialog-title" aria-describedby="feedback-dialog-message">
        <button className="feedback-close" type="button" aria-label="Cerrar" onClick={close}><X size={18} /></button>
        <div className="feedback-dialog-icon" aria-hidden="true"><Icon size={22} /></div>
        <div className="feedback-dialog-label">{copy.label}</div>
        <h2 id="feedback-dialog-title">{dialog.title}</h2>
        <p id="feedback-dialog-message">{dialog.message}</p>
        <div className="feedback-actions">
          {isConfirmation && <button className="secondary" type="button" onClick={close}>{secondaryLabel}</button>}
          {!isConfirmation && dialog.secondaryLabel && <button className="secondary" type="button" onClick={close}>{secondaryLabel}</button>}
          <button className={isConfirmation ? "feedback-danger-action" : "primary"} type="button" onClick={accept}>{primaryLabel}</button>
        </div>
      </section>
    </div>
  );
}

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [dialog, setDialog] = useState<FeedbackState | null>(null);

  const close = useCallback(() => {
    setDialog((current) => {
      current?.resolver?.(false);
      return null;
    });
  }, []);

  const accept = useCallback(() => {
    setDialog((current) => {
      current?.resolver?.(true);
      return null;
    });
  }, []);

  const replaceDialog = useCallback((next: FeedbackState) => {
    setDialog((current) => {
      current?.resolver?.(false);
      return next;
    });
  }, []);

  const showError = useCallback((options: FeedbackOptions) => replaceDialog({ ...options, variant: "error" }), [replaceDialog]);
  const showWarning = useCallback((options: FeedbackOptions) => replaceDialog({ ...options, variant: "warning" }), [replaceDialog]);
  const showSuccess = useCallback((options: FeedbackOptions) => replaceDialog({ ...options, variant: "success" }), [replaceDialog]);
  const showInfo = useCallback((options: FeedbackOptions) => replaceDialog({ ...options, variant: "info" }), [replaceDialog]);
  const confirm = useCallback((options: ConfirmationOptions) => new Promise<boolean>((resolve) => {
    replaceDialog({
      title: options.title,
      message: options.message,
      primaryLabel: options.confirmLabel,
      secondaryLabel: options.cancelLabel,
      variant: "confirm",
      resolver: resolve,
    });
  }), [replaceDialog]);

  useEffect(() => {
    if (!dialog) return undefined;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") close();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [dialog, close]);

  return (
    <FeedbackContext.Provider value={{ showError, showWarning, showSuccess, showInfo, confirm }}>
      {children}
      {dialog && <FeedbackDialog dialog={dialog} close={close} accept={accept} />}
    </FeedbackContext.Provider>
  );
}

export function useFeedback() {
  const context = useContext(FeedbackContext);
  if (!context) throw new Error("useFeedback debe utilizarse dentro de FeedbackProvider.");
  return context;
}
