"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="es">
      <body style={{ margin: 0, minHeight: "100vh", background: "#f4f7fb", color: "#152033", fontFamily: '"Trebuchet MS", "Segoe UI", sans-serif' }}>
        <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
          <section style={{ width: "min(520px, 100%)", background: "#ffffff", border: "1px solid #e1e7ef", borderRadius: 20, boxShadow: "0 24px 70px rgba(8,22,46,.14)", padding: 36, textAlign: "center" }}>
            <div style={{ width: 56, height: 56, margin: "0 auto 18px", display: "grid", placeItems: "center", borderRadius: 16, background: "#fff1f2", color: "#b83d46", fontSize: 28 }}>!</div>
            <div style={{ color: "#718096", fontSize: 12, fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase" }}>SIGED · Error del sistema</div>
            <h1 style={{ margin: "12px 0 10px", color: "#152033", fontSize: 26 }}>El sistema necesita reiniciarse</h1>
            <p style={{ margin: "0 auto 24px", maxWidth: 420, color: "#64748b", lineHeight: 1.6 }}>Ocurrió un error inesperado en la aplicación. Intenta cargarla nuevamente para continuar.</p>
            <button type="button" onClick={reset} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: 42, border: 0, borderRadius: 9, padding: "0 18px", background: "#214c91", color: "#ffffff", fontWeight: 700, cursor: "pointer" }}>Reintentar</button>
          </section>
        </main>
      </body>
    </html>
  );
}
