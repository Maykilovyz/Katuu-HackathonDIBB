import { Suspense } from "react";
import { NavegacaoPescador } from "./componentes";

export default function PescadorLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Suspense fallback={null}>
        <NavegacaoPescador />
      </Suspense>
    </>
  );
}
