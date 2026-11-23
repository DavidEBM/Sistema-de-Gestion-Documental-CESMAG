import { InstitutionalErrorView } from "@/components/errors/InstitutionalErrorView";

export default function ProtectedNotFound() {
  return (
    <InstitutionalErrorView
      status="404"
      eyebrow="Sección institucional no disponible"
      title="No encontramos esta sección"
      message="Verifica el enlace o utiliza el menú lateral para volver a una sección disponible del sistema."
    />
  );
}
