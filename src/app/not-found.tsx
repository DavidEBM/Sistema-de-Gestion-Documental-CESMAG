import { InstitutionalErrorView } from "@/components/errors/InstitutionalErrorView";

export default function NotFound() {
  return (
    <InstitutionalErrorView
      status="404"
      eyebrow="Ruta no disponible"
      title="No encontramos esta página"
      message="La dirección puede haber cambiado o la sección ya no está disponible. Regresa al inicio para continuar con tu trabajo institucional."
    />
  );
}
