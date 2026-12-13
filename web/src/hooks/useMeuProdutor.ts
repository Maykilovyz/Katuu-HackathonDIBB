"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase, mensagemErro } from "@/lib/supabase";
import { useSessao } from "./useSessao";
import type { Produtor } from "@/lib/tipos";

/** Perfil de produtor do usuário logado (undefined = carregando, null = não cadastrado). */
export function useMeuProdutor() {
  const { userId, erro: erroSessao } = useSessao();
  const [produtor, setProdutor] = useState<Produtor | null | undefined>(undefined);
  const [erro, setErro] = useState<string | null>(null);

  const recarregar = useCallback(() => {
    if (!userId) return;
    supabase()
      .from("produtores")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) setErro(mensagemErro(error));
        else setProdutor(data as Produtor | null);
      });
  }, [userId]);

  useEffect(recarregar, [recarregar]);

  return { userId, produtor, erro: erro ?? erroSessao, recarregar };
}
