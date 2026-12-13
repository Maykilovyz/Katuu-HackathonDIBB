"use client";

import { useState } from "react";
import { supabase, mensagemErro, comTempoLimite } from "@/lib/supabase";
import { BELEM, TIPOS_PRODUTOR } from "@/lib/categorias";
import { Icone, type NomeIcone } from "@/components/Icone";
import { Topo } from "@/components/Topo";
import type { TipoProdutor } from "@/lib/tipos";

const ICONE_TIPO: Record<TipoProdutor, NomeIcone> = {
  pescador: "peixe",
  agricultor: "verduras",
  ribeirinho: "acai",
  extrativista: "farinha",
};

/** Pede a localização uma vez; se a pessoa negar ou demorar, usa o centro de Belém. */
function pegarLocalizacao(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve) => {
    if (!("geolocation" in navigator)) return resolve(BELEM);
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => resolve(BELEM),
      { timeout: 8000 },
    );
  });
}

export function CadastroProdutor({ userId, onCadastrado }: { userId: string; onCadastrado: () => void }) {
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [tipo, setTipo] = useState<TipoProdutor>("pescador");
  const [comunidade, setComunidade] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErro(null);
    const local = await pegarLocalizacao();
    const digitos = telefone.replace(/\D/g, "");
    const { error } = await comTempoLimite(supabase()
      .from("produtores")
      .insert({
        user_id: userId,
        nome: nome.trim(),
        telefone: digitos ? `+55${digitos.replace(/^55/, "")}` : null,
        tipo,
        comunidade: comunidade.trim() || null,
        lat: local.lat,
        lng: local.lng,
      })).catch((e: Error) => ({ error: { code: "", message: e.message } }));
    if (error) {
      setErro(error.code === "23505" ? "Esse WhatsApp já tem cadastro." : mensagemErro(error));
      setEnviando(false);
    } else onCadastrado();
  }

  return (
    <>
      <Topo />
      <h1 className="mt-2 text-[2rem] font-extrabold leading-[1.05]">Venda o que <span className="text-terracota-forte">sobrou hoje.</span></h1>
      <p className="mt-2 text-base text-suave">Faça seu cadastro uma vez só.</p>

      <form onSubmit={salvar} className="cartao mt-5 flex flex-col gap-5 p-5">
        <fieldset>
          <legend className="text-lg font-bold">Você é</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {TIPOS_PRODUTOR.map((t) => (
              <label
                key={t.valor}
                className={`flex min-h-20 cursor-pointer flex-col justify-center gap-2 rounded-2xl p-3 text-base font-bold transition-colors ${
                  tipo === t.valor ? "bg-mata text-creme" : "bg-fundo text-acai"
                }`}
              >
                <input type="radio" name="tipo" checked={tipo === t.valor} onChange={() => setTipo(t.valor)} className="sr-only" />
                <span className={tipo === t.valor ? "text-creme" : "text-rio"}><Icone nome={ICONE_TIPO[t.valor]} /></span>
                {t.rotulo}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="nome" className="text-lg font-bold">Seu nome</label>
          <input id="nome" required autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} className="campo mt-2 h-14 text-lg" />
        </div>

        <div>
          <label htmlFor="tel" className="text-lg font-bold">Seu WhatsApp</label>
          <input id="tel" type="tel" required autoComplete="tel" placeholder="(91) 9 9999-9999" value={telefone} onChange={(e) => setTelefone(e.target.value)} className="campo mt-2 h-14 text-lg" />
        </div>

        <div>
          <label htmlFor="com" className="text-lg font-bold">Onde você vende?</label>
          <input id="com" placeholder="Ex: Ver-o-Peso, Ilha do Combu" value={comunidade} onChange={(e) => setComunidade(e.target.value)} className="campo mt-2 h-14 text-lg" />
        </div>

        <p className="flex gap-2 text-base text-suave">
          <Icone nome="local" tamanho={20} className="mt-0.5 shrink-0 text-rio" />
          O celular vai pedir sua localização, para mostrar seus produtos a quem está perto.
        </p>

        {erro && <p role="alert" className="rounded-2xl bg-terracota-claro p-4 text-base text-terracota-escuro">{erro}</p>}

        <button type="submit" disabled={enviando} className="botao-primario min-h-16 text-lg">
          {enviando ? "Aguarde…" : "Criar cadastro"}
        </button>
      </form>
    </>
  );
}
