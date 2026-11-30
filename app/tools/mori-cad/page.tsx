import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "MORI CAD | AMA MINING",
  description: "Editor CAD 2D experimental de AMA MINING para planos técnicos.",
};

export default function MoriCadPage() {
  return (
    <main style={{ width: "100%", minHeight: "100dvh", background: "#0b111a" }}>
      <iframe
        src="/mori-cad.html"
        title="MORI CAD — AMA MINING"
        style={{ display: "block", width: "100%", height: "100dvh", border: 0 }}
        allow="fullscreen"
      />
    </main>
  );
}
