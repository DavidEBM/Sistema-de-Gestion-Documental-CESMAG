"use client";

import { useEffect } from "react";
import { InstitutionalErrorView } from "@/components/errors/InstitutionalErrorView";

export default function RootError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Error no controlado en SIGED", error);
  }, [error]);

  return (
    <InstitutionalErrorView
      status="500"
      eyebrow="Interrupción temporal"
      title="No pudimos cargar esta página"
      message="Ocurrió un problema inesperado al cargar la sección. Puedes intentarlo de nuevo o volver al inicio del sistema."
      reset={reset}
    />
  );
}
