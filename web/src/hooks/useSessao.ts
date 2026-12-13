"use client";

import { useEffect, useState } from "react";
import { garantirSessao, mensagemErro } from "@/lib/supabase";

/** Entra anonimamente (se preciso) e devolve o id do usuário. */
export function useSessao() {
  const [userId, setUserId] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    garantirSessao().then(setUserId).catch((e) => setErro(mensagemErro(e)));
  }, []);
  return { userId, erro };
}
