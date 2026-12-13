"use client";

/* eslint-disable @next/next/no-img-element -- prévia local de blob/foto do aparelho */
import { useEffect, useId, useRef, useState } from "react";
import { comprimir } from "@/lib/imagem";
import { formatarReais } from "@/lib/preco";
import {
  CATALOGO_ESPECIES,
  ESPECIES_VALIDAS,
  obterInfoEspecie,
  type Confianca,
  type ErroReconhecimento,
  type EspecieChave,
  type RespostaReconhecimento,
  type ResultadoReconhecimento,
} from "@/lib/reconhecimento";
import { Icone } from "@/components/Icone";

export interface ReconhecimentoConfirmado {
  arquivo: File;
  blobComprimido: Blob;
  previaUrl: string;
  especieChave: EspecieChave;
  especieRotulo: string;
  resultado: ResultadoReconhecimento;
}

export interface PropsReconhecerPeixe {
  /** Mostra caixa com preço de referência de exemplo (catálogo do site). */
  mostrarReferencia?: boolean;
  /** Título opcional no topo do cartão de captura. */
  titulo?: string;
  /** Subtítulo opcional no cartão de captura. */
  subtitulo?: string;
  /** Chamado quando há um peixe reconhecido/corrigido ou quando limpa/falha/recusa (null). */
  onAlterar?: (dados: ReconhecimentoConfirmado | null) => void;
  /** Chamado com o motivo quando a foto é recusada por não ser peixe, ou null nos demais estados. */
  onRecusa?: (motivo: string | null) => void;
  /** Chamado quando entra ou sai do estado de análise. */
  onAnalisando?: (analisando: boolean) => void;
}

type Estado =
  | { fase: "inicial" }
  | { fase: "analisando"; etapa: string; previaUrl: string | null; infoFoto: string }
  | { fase: "erro"; erro: ErroReconhecimento; previaUrl: string | null }
  | { fase: "recusa"; motivo: string; previaUrl: string; infoFoto: string }
  | {
      fase: "resultado";
      resultado: ResultadoReconhecimento;
      especieSelecionada: EspecieChave;
      outraEspecie: string;
      previaUrl: string;
      infoFoto: string;
    };

function classeConfianca(conf: Confianca): string {
  if (conf === "alta") return "bg-folha-claro text-folha-forte";
  if (conf === "baixa") return "bg-miriti-claro text-miriti-escuro";
  return "bg-azul-claro text-azul";
}

function rotuloConfianca(conf: Confianca): string {
  if (conf === "alta") return "Confiança alta";
  if (conf === "baixa") return "Confiança baixa";
  return "Confiança média";
}

function rotuloFinalEspecie(chave: EspecieChave, outraEspecie: string): string {
  if (chave === "outra" && outraEspecie.trim()) return outraEspecie.trim();
  return obterInfoEspecie(chave).rotulo;
}

export function ReconhecerPeixe({
  mostrarReferencia = false,
  titulo = "Envie uma foto do peixe",
  subtitulo = "A foto é reduzida automaticamente antes de ir para a análise.",
  onAlterar,
  onRecusa,
  onAnalisando,
}: PropsReconhecerPeixe) {
  const selectId = useId();
  const outraId = useId();

  const inputCameraRef = useRef<HTMLInputElement>(null);
  const inputGaleriaRef = useRef<HTMLInputElement>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const arquivoAtualRef = useRef<File | null>(null);
  const blobAtualRef = useRef<Blob | null>(null);
  const previaAtualRef = useRef<string | null>(null);

  const [estado, setEstado] = useState<Estado>({ fase: "inicial" });

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
      if (previaAtualRef.current) URL.revokeObjectURL(previaAtualRef.current);
    };
  }, []);

  function substituirPrevia(novaUrl: string | null) {
    if (previaAtualRef.current && previaAtualRef.current !== novaUrl) {
      URL.revokeObjectURL(previaAtualRef.current);
    }
    previaAtualRef.current = novaUrl;
  }

  function limpar() {
    controllerRef.current?.abort();
    controllerRef.current = null;
    arquivoAtualRef.current = null;
    blobAtualRef.current = null;
    substituirPrevia(null);
    setEstado({ fase: "inicial" });
    onAnalisando?.(false);
    onRecusa?.(null);
    onAlterar?.(null);
  }

  async function analisarBlob(arquivo: File, blob: Blob, previaUrl: string, infoFoto: string) {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    onAnalisando?.(true);
    onRecusa?.(null);
    onAlterar?.(null);
    setEstado({
      fase: "analisando",
      etapa: "Identificando espécie…",
      previaUrl,
      infoFoto,
    });

    try {
      const form = new FormData();
      form.append("imagem", blob, "peixe.jpg");

      const resp = await fetch("/api/reconhecer-peixe", {
        method: "POST",
        body: form,
        signal: controller.signal,
      });

      let dados: RespostaReconhecimento | null = null;
      try {
        dados = (await resp.json()) as RespostaReconhecimento;
      } catch {
        dados = null;
      }

      if (!resp.ok || !dados || !dados.ok) {
        const erro: ErroReconhecimento =
          dados && !dados.ok
            ? dados.erro
            : {
                titulo: "Não foi possível analisar a foto",
                mensagem: "O servidor retornou uma resposta inesperada. Tente novamente.",
              };
        setEstado({ fase: "erro", erro, previaUrl });
        return;
      }

      const resultado = dados.resultado;
      if (!resultado.eh_peixe) {
        const motivo = resultado.motivo || "A foto enviada não parece mostrar um peixe.";
        setEstado({ fase: "recusa", motivo, previaUrl, infoFoto });
        onRecusa?.(motivo);
        onAlterar?.(null);
        return;
      }

      const especieInicial = resultado.especie;
      setEstado({
        fase: "resultado",
        resultado,
        especieSelecionada: especieInicial,
        outraEspecie: "",
        previaUrl,
        infoFoto,
      });
      onRecusa?.(null);
      onAlterar?.({
        arquivo,
        blobComprimido: blob,
        previaUrl,
        especieChave: especieInicial,
        especieRotulo: rotuloFinalEspecie(especieInicial, ""),
        resultado,
      });
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
      setEstado({
        fase: "erro",
        erro: {
          titulo: "Falha de conexão",
          mensagem: "Verifique sua internet e tente novamente.",
        },
        previaUrl,
      });
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null;
      }
      onAnalisando?.(false);
    }
  }

  async function processarArquivo(arquivo: File | undefined) {
    if (!arquivo) return;
    onAnalisando?.(true);
    onRecusa?.(null);
    onAlterar?.(null);
    setEstado({ fase: "analisando", etapa: "Reduzindo foto…", previaUrl: null, infoFoto: "" });

    try {
      const blob = await comprimir(arquivo, 1280, 0.8);
      const previaUrl = URL.createObjectURL(blob);
      substituirPrevia(previaUrl);
      arquivoAtualRef.current = arquivo;
      blobAtualRef.current = blob;
      const kb = Math.max(1, Math.round(blob.size / 1024));
      const infoFoto = `${kb} KB · JPEG`;
      await analisarBlob(arquivo, blob, previaUrl, infoFoto);
    } catch (err) {
      onAnalisando?.(false);
      setEstado({
        fase: "erro",
        erro: {
          titulo: "Não foi possível ler a imagem",
          mensagem: err instanceof Error ? err.message : "Escolha outra foto do aparelho.",
        },
        previaUrl: null,
      });
    }
  }

  function abrirCamera() {
    if (inputCameraRef.current) {
      inputCameraRef.current.value = "";
      inputCameraRef.current.click();
    }
  }

  function abrirGaleria() {
    if (inputGaleriaRef.current) {
      inputGaleriaRef.current.value = "";
      inputGaleriaRef.current.click();
    }
  }

  function tentarNovamente() {
    const arq = arquivoAtualRef.current;
    const blob = blobAtualRef.current;
    const previa = previaAtualRef.current;
    if (arq && blob && previa) {
      const kb = Math.max(1, Math.round(blob.size / 1024));
      void analisarBlob(arq, blob, previa, `${kb} KB · JPEG`);
    } else {
      limpar();
    }
  }

  function atualizarEspecie(novaChave: EspecieChave, novaOutra?: string) {
    if (estado.fase !== "resultado") return;
    const outra = novaOutra ?? estado.outraEspecie;
    const arq = arquivoAtualRef.current;
    const blob = blobAtualRef.current;
    setEstado({
      ...estado,
      especieSelecionada: novaChave,
      outraEspecie: outra,
    });
    if (arq && blob) {
      onAlterar?.({
        arquivo: arq,
        blobComprimido: blob,
        previaUrl: estado.previaUrl,
        especieChave: novaChave,
        especieRotulo: rotuloFinalEspecie(novaChave, outra),
        resultado: estado.resultado,
      });
    }
  }

  const inputsOcultos = (
    <>
      {/* Ocultos: abertos pelos botões "Tirar foto" e "Galeria" (que têm o rótulo visível). */}
      <input
        ref={inputCameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(e) => void processarArquivo(e.target.files?.[0])}
        hidden
      />
      <input
        ref={inputGaleriaRef}
        type="file"
        accept="image/*"
        onChange={(e) => void processarArquivo(e.target.files?.[0])}
        hidden
      />
    </>
  );

  if (estado.fase === "inicial") {
    return (
      <section className="cartao p-5">
        {inputsOcultos}
        <h2 className="text-lg font-extrabold">{titulo}</h2>
        <p className="mt-1 text-sm text-suave">{subtitulo}</p>
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button type="button" onClick={abrirCamera} className="botao-primario min-h-14 px-4 text-base">
            <Icone nome="camera" tamanho={20} />
            Fotografar peixe
          </button>
          <button type="button" onClick={abrirGaleria} className="botao-secundario min-h-14 px-4 text-base">
            <Icone nome="lista" tamanho={20} />
            Escolher da galeria
          </button>
        </div>
      </section>
    );
  }

  if (estado.fase === "analisando") {
    return (
      <section className="cartao p-5" aria-busy="true">
        {inputsOcultos}
        {estado.previaUrl && (
          <div className="relative mb-4 overflow-hidden rounded-2xl bg-marinho-escuro">
            <img src={estado.previaUrl} alt="Prévia da foto enviada" className="max-h-64 w-full object-cover" />
            {estado.infoFoto && (
              <span className="absolute bottom-2 right-2 rounded-full bg-marinho/85 px-3 py-1 text-xs font-bold text-branco">
                {estado.infoFoto}
              </span>
            )}
          </div>
        )}
        <div className="flex flex-col items-center gap-3 py-3 text-center">
          <span
            aria-hidden
            className="size-10 animate-spin rounded-full border-4 border-borda border-t-azul"
          />
          <p className="text-lg font-extrabold text-tinta">{estado.etapa}</p>
          <p className="text-sm text-suave">Verificando se há um peixe na foto e reconhecendo espécies regionais do Pará.</p>
          <button
            type="button"
            onClick={limpar}
            className="mt-1 rounded-full bg-fundo px-4 py-2 text-sm font-bold text-marinho hover:bg-marinho-claro"
          >
            Cancelar
          </button>
        </div>
      </section>
    );
  }

  if (estado.fase === "erro") {
    return (
      <section className="cartao p-5">
        {inputsOcultos}
        <div role="alert" className="rounded-2xl bg-miriti-claro p-4 text-miriti-escuro">
          <p className="text-base font-extrabold">{estado.erro.titulo}</p>
          <p className="mt-1 text-sm">{estado.erro.mensagem}</p>
        </div>
        {estado.previaUrl && (
          <div className="mt-4 overflow-hidden rounded-2xl bg-marinho-escuro">
            <img src={estado.previaUrl} alt="Foto que falhou ao enviar" className="max-h-56 w-full object-cover" />
          </div>
        )}
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button type="button" onClick={tentarNovamente} className="botao-primario min-h-12 text-base">
            Tentar novamente
          </button>
          <button type="button" onClick={limpar} className="botao-secundario min-h-12 text-base">
            Escolher outra foto
          </button>
        </div>
      </section>
    );
  }

  if (estado.fase === "recusa") {
    return (
      <section className="cartao p-5">
        {inputsOcultos}
        <div role="alert" className="rounded-2xl border border-miriti/40 bg-miriti-claro p-4 text-miriti-escuro">
          <p className="text-base font-extrabold">Isso não parece ser um peixe</p>
          <p className="mt-1 text-sm">{estado.motivo}</p>
        </div>
        <div className="relative mt-4 overflow-hidden rounded-2xl bg-marinho-escuro">
          <img src={estado.previaUrl} alt="Foto recusada por não conter peixe" className="max-h-60 w-full object-cover" />
          <span className="absolute bottom-2 right-2 rounded-full bg-marinho/85 px-3 py-1 text-xs font-bold text-branco">
            {estado.infoFoto}
          </span>
        </div>
        <p className="mt-3 text-sm text-suave">
          Para manter a vitrine confiável, a Katuu aceita apenas fotos de peixe fresco.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button type="button" onClick={abrirCamera} className="botao-primario min-h-12 text-base">
            <Icone nome="camera" tamanho={20} />
            Fotografar peixe
          </button>
          <button type="button" onClick={abrirGaleria} className="botao-secundario min-h-12 text-base">
            Escolher outra foto
          </button>
        </div>
      </section>
    );
  }

  // estado.fase === "resultado"
  const info = obterInfoEspecie(estado.especieSelecionada);
  const alternativas = estado.resultado.alternativas.filter((a) => a !== estado.especieSelecionada);

  return (
    <section className="cartao p-5">
      {inputsOcultos}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-marinho-claro px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-marinho">
            Reconhecido
          </span>
          <span
            className={`rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wide ${classeConfianca(estado.resultado.confianca)}`}
          >
            {rotuloConfianca(estado.resultado.confianca)}
          </span>
        </div>
        <button
          type="button"
          onClick={limpar}
          className="rounded-full bg-fundo px-3.5 py-1.5 text-xs font-bold text-marinho hover:bg-marinho-claro"
        >
          Trocar foto
        </button>
      </div>

      <div className="relative mt-3 overflow-hidden rounded-2xl bg-marinho-escuro">
        <img src={estado.previaUrl} alt={`Foto de ${info.rotulo}`} className="max-h-64 w-full object-cover" />
        <span className="absolute bottom-2 right-2 rounded-full bg-marinho/85 px-3 py-1 text-xs font-bold text-branco">
          {estado.infoFoto}
        </span>
      </div>

      <div className="mt-4">
        <h3 className="text-xl font-extrabold text-tinta">
          {rotuloFinalEspecie(estado.especieSelecionada, estado.outraEspecie)}
        </h3>
        {estado.resultado.nome_cientifico && estado.especieSelecionada === estado.resultado.especie && (
          <p className="text-sm italic text-suave">{estado.resultado.nome_cientifico}</p>
        )}
        {estado.resultado.motivo && <p className="mt-1.5 text-sm text-tinta">{estado.resultado.motivo}</p>}
      </div>

      {alternativas.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-bold text-suave">Outras possibilidades (toque para trocar):</p>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {alternativas.map((alt) => (
              <button
                key={alt}
                type="button"
                onClick={() => atualizarEspecie(alt)}
                className="rounded-full border border-borda bg-fundo px-3.5 py-1.5 text-sm font-bold text-marinho hover:border-azul hover:bg-azul-claro"
              >
                {CATALOGO_ESPECIES[alt].rotulo}
              </button>
            ))}
          </div>
        </div>
      )}

      {mostrarReferencia && (
        <div className="mt-4 rounded-2xl bg-turquesa-claro p-4">
          <p className="text-xs font-extrabold uppercase tracking-wide text-turquesa-forte">
            Preço de referência de exemplo
          </p>
          <p className="mt-1 text-xl font-extrabold text-tinta">
            {info.precoReferenciaKg !== null ? `${formatarReais(info.precoReferenciaKg)} / kg` : "Sem preço cadastrado"}
          </p>
          <p className="mt-0.5 text-xs text-suave">{info.detalheReferencia}</p>
        </div>
      )}

      <div className="mt-4 flex flex-col gap-3">
        <div>
          <label htmlFor={selectId} className="block text-sm font-bold text-tinta">
            Espécie (você pode corrigir se necessário)
          </label>
          <select
            id={selectId}
            value={estado.especieSelecionada}
            onChange={(e) => atualizarEspecie(e.target.value as EspecieChave)}
            className="campo mt-1.5"
          >
            {ESPECIES_VALIDAS.map((chave) => (
              <option key={chave} value={chave}>
                {CATALOGO_ESPECIES[chave].rotulo}
              </option>
            ))}
          </select>
        </div>

        {estado.especieSelecionada === "outra" && (
          <div>
            <label htmlFor={outraId} className="block text-sm font-bold text-tinta">
              Nome popular da espécie
            </label>
            <input
              id={outraId}
              type="text"
              placeholder="Ex.: Aracu, Pacu, Sarda…"
              value={estado.outraEspecie}
              onChange={(e) => atualizarEspecie("outra", e.target.value)}
              className="campo mt-1.5"
            />
          </div>
        )}
      </div>
    </section>
  );
}
