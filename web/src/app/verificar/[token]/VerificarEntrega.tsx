"use client";

import { useCallback, useEffect, useId, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { comTempoLimite, mensagemErro, modoDemonstracao, supabase } from "@/lib/supabase";
import { formatarJanela, rotuloDia } from "@/lib/agendamento";
import { formatarQtd, formatarReais } from "@/lib/preco";
import { useAgora } from "@/hooks/useAgora";
import { FotoOferta } from "@/components/FotoOferta";
import { Icone } from "@/components/Icone";
import { LogoKatuu } from "@/components/Logo";
import { TextoInteiro } from "@/components/TextoInteiro";
import type { ResultadoConfirmacaoQr, StatusReservaAgendada, VerificacaoQr } from "@/lib/tipos";

const FUSO_BELEM = "America/Belem";
const fmtDataHora = new Intl.DateTimeFormat("pt-BR", {
  timeZone: FUSO_BELEM,
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

function formatarDataHora(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return fmtDataHora.format(d).replace(", ", " às ");
}

const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const SITUACAO: Record<
  StatusReservaAgendada,
  { titulo: string; subtitulo: string; classeCard: string; classeSelo: string }
> = {
  reservada: {
    titulo: "Reservado",
    subtitulo: "Aguardando conferência do lote na coleta.",
    classeCard: "border-azul/30 bg-azul-claro text-tinta",
    classeSelo: "bg-azul text-branco",
  },
  conferida: {
    titulo: "Conferido",
    subtitulo: "Lote pesado. Aguardando o pagamento do comprador.",
    classeCard: "border-miriti/40 bg-miriti-claro text-miriti-escuro",
    classeSelo: "bg-miriti-forte text-branco",
  },
  paga: {
    titulo: "Pago",
    subtitulo: "Pronto para entrega. Peça o código de 4 dígitos ao comprador.",
    classeCard: "border-azul bg-marinho text-branco",
    classeSelo: "bg-folha text-marinho",
  },
  retirada: {
    titulo: "Entregue",
    subtitulo: "Entrega já confirmada no servidor. Não aceita nova baixa.",
    classeCard: "border-turquesa-forte bg-turquesa-claro text-tinta",
    classeSelo: "bg-turquesa-forte text-branco",
  },
  cancelada: {
    titulo: "Cancelado",
    subtitulo: "Este pedido foi cancelado e não deve ser entregue.",
    classeCard: "border-borda bg-superficie text-suave",
    classeSelo: "bg-borda text-suave",
  },
};

function ehFuncaoIndisponivel(erro: unknown): boolean {
  if (!erro || typeof erro !== "object") return false;
  const codigo = "code" in erro ? String((erro as { code?: unknown }).code ?? "") : "";
  const msg = "message" in erro ? String((erro as { message?: unknown }).message ?? "").toLowerCase() : "";
  return (
    codigo === "PGRST202" ||
    codigo === "42883" ||
    msg.includes("could not find the function") ||
    msg.includes("schema cache") ||
    msg.includes("does not exist")
  );
}

/** Tela pública aberta pela câmera do celular ao ler o QR Code do pedido. */
export function VerificarEntrega() {
  const { token } = useParams<{ token: string }>();
  const campoId = useId();
  const agora = useAgora();
  const demo = modoDemonstracao();

  const [dados, setDados] = useState<VerificacaoQr | null>(null);
  const [indisponivel, setIndisponivel] = useState(demo);
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [codigo, setCodigo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);
  const [confirmadoAgora, setConfirmadoAgora] = useState(false);

  const carregar = useCallback(async () => {
    if (demo) {
      setIndisponivel(true);
      return;
    }
    setErroCarga(null);
    setIndisponivel(false);
    try {
      const { data, error } = await comTempoLimite(
        supabase().rpc("obter_verificacao_qr", { p_token: decodeURIComponent(token ?? "") }),
      );
      if (error) {
        if (ehFuncaoIndisponivel(error)) {
          setIndisponivel(true);
          return;
        }
        throw error;
      }
      setDados((data as VerificacaoQr) ?? { encontrado: false });
    } catch (e) {
      setErroCarga(mensagemErro(e));
    }
  }, [demo, token]);

  useEffect(() => {
    let ativo = true;
    Promise.resolve().then(() => {
      if (ativo) void carregar();
    });
    return () => {
      ativo = false;
    };
  }, [carregar]);

  async function confirmarEntrega(e: React.FormEvent) {
    e.preventDefault();
    const limpo = codigo.replace(/\D/g, "").slice(0, 4);
    if (limpo.length !== 4 || ocupado) return;

    setOcupado(true);
    setErroEnvio(null);
    try {
      const { data, error } = await comTempoLimite(
        supabase().rpc("confirmar_entrega_qr", {
          p_token: decodeURIComponent(token ?? ""),
          p_codigo: limpo,
        }),
      );
      if (error) {
        if (ehFuncaoIndisponivel(error)) {
          setIndisponivel(true);
          return;
        }
        throw error;
      }

      const res = data as ResultadoConfirmacaoQr | null;
      if (!res) {
        setErroEnvio("Não foi possível confirmar agora. Tente novamente.");
        return;
      }

      if (res.ok) {
        setConfirmadoAgora(true);
        setCodigo("");
        await carregar();
        return;
      }

      setErroEnvio(res.mensagem || "Código incorreto.");
      if (res.motivo === "ja_entregue" || res.motivo === "nao_pago" || res.motivo === "nao_encontrado") {
        await carregar();
      } else if (typeof res.tentativas_restantes === "number") {
        const restantes = res.tentativas_restantes;
        setDados((atual) =>
          atual && atual.encontrado
            ? {
                ...atual,
                tentativas_restantes: restantes,
                bloqueado: res.motivo === "bloqueado" || restantes <= 0,
              }
            : atual,
        );
      }
    } catch (err) {
      setErroEnvio(mensagemErro(err));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <main className="px-4 pt-3 pb-10">
      <header className="flex items-center justify-between gap-3 py-2">
        <Link href="/" aria-label="Katuu, início" className="flex min-h-11 items-center">
          <LogoKatuu largura={116} prioridade />
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-superficie px-3 py-1.5 text-sm font-bold text-marinho shadow-cartao">
          <Icone nome="escudo" tamanho={16} /> Verificação
        </span>
      </header>

      {indisponivel && (
        <section className="cartao mt-3 p-6">
          <div className="flex items-start gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-azul-claro text-azul">
              <Icone nome="escudo" tamanho={22} />
            </span>
            <div>
              <h1 className="text-xl font-extrabold leading-snug">Verificação por QR indisponível aqui</h1>
              <p className="mt-2 text-base text-suave">
                {demo
                  ? "Este app está rodando no modo demonstração (sem banco conectado). A verificação de entrega por QR Code funciona apenas com o servidor ativo."
                  : "A verificação de entrega por QR Code ainda não foi ativada neste servidor."}
              </p>
            </div>
          </div>
          <Link href="/" className="botao-secundario mt-5 min-h-12 text-base">
            Voltar ao início
          </Link>
        </section>
      )}

      {!indisponivel && erroCarga && !dados && (
        <div role="alert" className="mt-3 rounded-2xl bg-miriti-claro p-5 text-base text-miriti-escuro">
          <p className="font-bold">Não conseguimos consultar este pedido agora.</p>
          <p className="mt-1 text-sm">{erroCarga}</p>
          <button
            type="button"
            onClick={() => carregar()}
            className="botao-secundario mt-4 min-h-12 border-miriti-escuro text-miriti-escuro"
          >
            Tentar de novo
          </button>
        </div>
      )}

      {!indisponivel && !erroCarga && (!dados || agora === null) && (
        <div className="cartao mt-3 h-80 animate-pulse" />
      )}

      {!indisponivel && dados && !dados.encontrado && (
        <section className="cartao mt-3 p-6 text-center">
          <h1 className="text-xl font-extrabold">Pedido não encontrado</h1>
          <p className="mt-2 text-base text-suave">
            Este QR Code não corresponde a nenhum pedido válido. Peça ao comprador para abrir o pedido atualizado no celular.
          </p>
          <Link href="/" className="botao-secundario mt-5 min-h-12 text-base">
            Ir para a Katuu
          </Link>
        </section>
      )}

      {!indisponivel && dados && dados.encontrado && agora !== null && (
        <ConteudoVerificacao
          dados={dados}
          agora={agora}
          campoId={campoId}
          codigo={codigo}
          setCodigo={setCodigo}
          ocupado={ocupado}
          erroEnvio={erroEnvio}
          confirmadoAgora={confirmadoAgora}
          onConfirmar={confirmarEntrega}
        />
      )}
    </main>
  );
}

function ConteudoVerificacao({
  dados,
  agora,
  campoId,
  codigo,
  setCodigo,
  ocupado,
  erroEnvio,
  confirmadoAgora,
  onConfirmar,
}: {
  dados: Extract<VerificacaoQr, { encontrado: true }>;
  agora: number;
  campoId: string;
  codigo: string;
  setCodigo: (v: string) => void;
  ocupado: boolean;
  erroEnvio: string | null;
  confirmadoAgora: boolean;
  onConfirmar: (e: React.FormEvent) => void;
}) {
  const situacao = SITUACAO[dados.status];
  const entrega = dados.entrega === "entrega";
  const dia = rotuloDia(dados.dia_coleta, new Date(agora));
  const janelaColeta = formatarJanela(dados.coleta_inicio, dados.coleta_fim);
  const pesoReal = dados.peso_real_kg != null ? Number(dados.peso_real_kg) : null;
  const valorFinal = dados.total != null ? Number(dados.total) : null;
  const entregueEm = formatarDataHora(dados.retirada_em);

  const etapas = [
    { rotulo: "Reservado", data: formatarDataHora(dados.criada_em), feito: Boolean(dados.criada_em) },
    { rotulo: "Lote conferido", data: formatarDataHora(dados.conferida_em), feito: Boolean(dados.conferida_em) },
    { rotulo: "Pago", data: formatarDataHora(dados.paga_em), feito: Boolean(dados.paga_em) },
    { rotulo: entrega ? "Entregue" : "Retirado", data: entregueEm, feito: dados.status === "retirada" },
  ];

  return (
    <>
      {/* Situação em destaque */}
      <section className={`relative mt-3 overflow-hidden rounded-3xl border-2 p-5 ${situacao.classeCard}`}>
        {dados.status === "paga" && <div aria-hidden className="faixa-katuu absolute inset-0" />}
        <div className="relative flex items-center justify-between gap-3">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-sm font-extrabold ${situacao.classeSelo}`}>
            {dados.status === "retirada" && <Icone nome="check" tamanho={16} espessura={2.6} />}
            {situacao.titulo}
          </span>
          <span className={`text-sm font-semibold ${dados.status === "paga" ? "text-branco/80" : "text-suave"}`}>
            {entrega ? "Entrega" : "Retirada"}
          </span>
        </div>
        <h1 className={`relative mt-3 text-2xl font-extrabold leading-tight ${dados.status === "paga" ? "text-branco" : "text-tinta"}`}>
          {confirmadoAgora && dados.status === "retirada" ? "Entrega confirmada!" : situacao.titulo}
        </h1>
        <p className={`relative mt-1 text-base ${dados.status === "paga" ? "text-branco/90" : "text-tinta/85"}`}>
          {dados.status === "retirada" && entregueEm ? `Confirmada em ${entregueEm}. Não aceita nova baixa.` : situacao.subtitulo}
        </p>
      </section>

      {/* Confirmação de entrega (somente quando pago) */}
      {dados.status === "paga" && (
        <section className="cartao mt-3 p-5">
          <h2 className="text-lg font-extrabold">Confirmar entrega</h2>
          {dados.bloqueado ? (
            <div role="alert" className="mt-3 rounded-2xl bg-miriti-claro p-4 text-base font-semibold text-miriti-escuro">
              Baixa bloqueada após 5 tentativas incorretas. Peça apoio à equipe da Katuu para liberar este pedido.
            </div>
          ) : (
            <form onSubmit={onConfirmar} className="mt-3">
              <label htmlFor={campoId} className="block text-base font-semibold text-tinta">
                Código de 4 dígitos do comprador
              </label>
              <p className="mt-0.5 text-sm text-suave">O comprador vê este código na tela do pedido dele.</p>
              <input
                id={campoId}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="one-time-code"
                maxLength={4}
                placeholder="0000"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 4))}
                disabled={ocupado}
                className="campo mt-3 h-14 text-center font-titulo text-3xl font-extrabold tracking-[0.35em]"
              />
              {erroEnvio && (
                <p role="alert" className="mt-3 rounded-2xl bg-miriti-claro p-3.5 text-sm font-semibold text-miriti-escuro">
                  {erroEnvio}
                  {dados.tentativas_restantes > 0 && dados.tentativas_restantes < 5 && (
                    <span className="mt-1 block font-normal">
                      {dados.tentativas_restantes === 1
                        ? "Resta 1 tentativa antes de bloquear."
                        : `Restam ${dados.tentativas_restantes} tentativas antes de bloquear.`}
                    </span>
                  )}
                </p>
              )}
              <button
                type="submit"
                disabled={ocupado || codigo.length !== 4}
                className="botao-primario mt-4 min-h-14 text-lg"
              >
                {ocupado ? "Confirmando…" : "Confirmar entrega"}
              </button>
            </form>
          )}
        </section>
      )}

      {/* Dados do pedido (somente campos públicos seguros) */}
      <section className="cartao mt-3 p-5">
        <div className="flex items-center gap-3">
          <FotoOferta
            url={dados.especie_foto_url}
            categoria="peixe"
            alt={dados.especie_nome}
            tamanhoIcone={28}
            className="size-16 shrink-0 rounded-2xl"
          />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-xl font-extrabold leading-tight">{dados.especie_nome}</h2>
            <p className="mt-0.5 truncate text-base text-suave">
              Pescador {dados.pescador_primeiro_nome}
              {dados.comunidade ? ` · ${dados.comunidade}` : ""}
            </p>
          </div>
        </div>

        <dl className="mt-4 divide-y divide-borda">
          <Linha rotulo="Peso estimado">{formatarQtd(Number(dados.quantidade_kg))} kg</Linha>
          {pesoReal != null && <Linha rotulo="Peso real">{formatarQtd(pesoReal)} kg</Linha>}
          <Linha rotulo={valorFinal != null ? "Valor" : "Valor estimado"}>
            {formatarReais(valorFinal != null ? valorFinal : Number(dados.total_estimado))}
          </Linha>
          <Linha rotulo="Modalidade">{entrega ? "Entrega em rota" : "Retirada no local"}</Linha>
          {entrega ? (
            <>
              {dados.rota_nome && <Linha rotulo="Rota">{dados.rota_nome}</Linha>}
              <Linha rotulo="Janela">
                {maiuscula(dia)}
                {dados.janela_entrega ? `, ${dados.janela_entrega}` : ""}
              </Linha>
            </>
          ) : (
            <>
              {dados.ponto_retirada && (
                <Linha rotulo="Local">
                  <TextoInteiro>{dados.ponto_retirada}</TextoInteiro>
                </Linha>
              )}
              <Linha rotulo="Janela">
                {maiuscula(dia)}, {janelaColeta}
              </Linha>
            </>
          )}
        </dl>
      </section>

      {/* Linha do tempo com data e hora */}
      {dados.status !== "cancelada" && (
        <section className="cartao mt-3 p-5">
          <h2 className="text-lg font-extrabold">Linha do tempo</h2>
          <ol className="mt-3 space-y-3">
            {etapas.map((etapa, i) => (
              <li key={etapa.rotulo} className="flex items-start gap-3">
                <span
                  className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-full text-xs font-extrabold ${
                    etapa.feito ? "bg-azul text-branco" : "bg-borda text-suave"
                  }`}
                >
                  {etapa.feito ? <Icone nome="check" tamanho={14} espessura={2.6} /> : i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`text-base ${etapa.feito ? "font-bold text-tinta" : "font-medium text-suave"}`}>{etapa.rotulo}</p>
                  <p className="text-sm text-suave">{etapa.data ?? "Pendente"}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Quadro "Por que esta verificação é segura" */}
      <section className="cartao mt-3 border border-borda p-5">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-azul-claro text-azul">
            <Icone nome="escudo" tamanho={20} />
          </span>
          <h2 className="text-lg font-extrabold leading-snug">Por que esta verificação é segura</h2>
        </div>
        <ul className="mt-3 space-y-2 text-sm leading-relaxed text-suave">
          <li>
            • <strong className="font-semibold text-tinta">Dados direto do servidor:</strong> o QR traz só um identificador aleatório; mudar o link não altera o pedido.
          </li>
          <li>
            • <strong className="font-semibold text-tinta">Código exclusivo e baixa única:</strong> a entrega só é confirmada com pedido pago e o código de 4 dígitos do comprador, uma única vez.
          </li>
          <li>
            • <strong className="font-semibold text-tinta">Limite de tentativas e transparência:</strong> após 5 erros a baixa bloqueia. O registro fica no servidor, mas não substitui conferir o peixe na entrega.
          </li>
        </ul>
      </section>
    </>
  );
}

function Linha({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <dt className="shrink-0 text-base text-suave">{rotulo}</dt>
      <dd className="text-right text-base font-bold text-tinta">{children}</dd>
    </div>
  );
}
