"use client";

import { useEffect } from "react";
import { InstitutionalErrorView } from "@/components/errors/InstitutionalErrorView";

export default function ProtectedError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Error no controlado en una sección institucional", error);
  }, [error]);

  return (
    <InstitutionalErrorView
      status="500"
      eyebrow="Sección institucional"
      title="La sección necesita volver a cargarse"
      message="La información no pudo mostrarse correctamente. Intenta de nuevo para recuperar la vista sin perder tus datos guardados."
      reset={reset}
    />
  );
}
