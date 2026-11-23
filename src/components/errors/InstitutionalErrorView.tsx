"use client";

import Link from "next/link";
import { AlertTriangle, Home, RotateCcw, SearchX } from "lucide-react";

type InstitutionalErrorViewProps = {
  status: string;
  eyebrow: string;
  title: string;
  message: string;
  reset?: () => void;
};

export function InstitutionalErrorView({ status, eyebrow, title, message, reset }: InstitutionalErrorViewProps) {
  const Icon = status === "404" ? SearchX : AlertTriangle;

  return (
    <main className="system-page" aria-labelledby="system-error-title">
      <section className="error-card">
        <div className="error-card-mark"><Icon size={26} /></div>
        <div className="error-card-code">{status}</div>
        <div className="eyebrow">{eyebrow}</div>
        <h1 id="system-error-title">{title}</h1>
        <p>{message}</p>
        <div className="error-card-actions">
          {reset && <button className="primary" type="button" onClick={reset}><RotateCcw size={16} /> Intentar de nuevo</button>}
          <Link className={reset ? "secondary" : "primary"} href="/dashboard"><Home size={16} /> Ir al inicio</Link>
        </div>
        <div className="error-card-footer">SIGED · Gestión Documental Institucional</div>
      </section>
    </main>
  );
}
