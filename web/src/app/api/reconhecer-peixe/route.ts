import { NextResponse } from "next/server";
import {
  ESPECIES_VALIDAS,
  normalizarEspecie,
  type Confianca,
  type ErroReconhecimento,
  type EspecieChave,
  type RespostaReconhecimento,
  type ResultadoReconhecimento,
} from "@/lib/reconhecimento";

const MODELO_PADRAO = "gemini-3.1-flash-lite";
const TIMEOUT_MS = 30_000;
const LIMITE_BYTES = 4 * 1024 * 1024; // 4 MB
const TIPOS_ACEITOS = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);

interface ErroInterno extends ErroReconhecimento {
  status: number;
}

function respostaErro(titulo: string, mensagem: string, status: number) {
  const corpo: RespostaReconhecimento = { ok: false, erro: { titulo, mensagem } };
  return NextResponse.json(corpo, { status });
}

function montarPayloadGemini(base64Imagem: string, mimeType: string) {
  const prompt = [
    "Você é um assistente especialista em pescado regional de Belém e da Amazônia (Pará, Brasil).",
    "Analise a imagem enviada e responda estritamente no JSON definido pelo schema:",
    "1) Se a imagem NÃO mostrar um peixe (inteiro, em postas ou filé), retorne eh_peixe=false, especie='outra', nome_cientifico='', confianca='alta', alternativas=[] e explique no campo motivo, em português simples, o que aparece na foto.",
    `2) Se a imagem mostrar um peixe, retorne eh_peixe=true, escolha a espécie mais provável entre: ${ESPECIES_VALIDAS.join(", ")}.`,
    "3) Informe nome_cientifico (ou string vazia se incerto), confianca ('alta', 'media' ou 'baixa'), até 2 alternativas da mesma lista e um motivo curto em português com sinais visuais observados.",
    "4) NUNCA informe ou invente preço.",
  ].join("\n");

  return {
    contents: [
      {
        role: "user",
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType,
              data: base64Imagem,
            },
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: {
          eh_peixe: { type: "BOOLEAN" },
          especie: {
            type: "STRING",
            enum: [...ESPECIES_VALIDAS],
          },
          nome_cientifico: { type: "STRING" },
          confianca: {
            type: "STRING",
            enum: ["alta", "media", "baixa"],
          },
          alternativas: {
            type: "ARRAY",
            items: { type: "STRING" },
          },
          motivo: { type: "STRING" },
        },
        required: ["eh_peixe", "especie", "nome_cientifico", "confianca", "alternativas", "motivo"],
      },
    },
  };
}

function traduzirErroGemini(status: number | null, corpoErro: unknown, errObj: unknown): ErroInterno {
  if (errObj instanceof Error && errObj.name === "AbortError") {
    return {
      status: 504,
      titulo: "Tempo esgotado (30s)",
      mensagem: "A análise demorou mais de 30 segundos. Verifique a conexão e tente novamente.",
    };
  }
  if (errObj && status === null) {
    return {
      status: 502,
      titulo: "Falha de conexão com o serviço de visão",
      mensagem: "Não foi possível alcançar o serviço Gemini no momento. Tente novamente em instantes.",
    };
  }

  let detalheApi = "";
  if (
    corpoErro &&
    typeof corpoErro === "object" &&
    "error" in corpoErro &&
    corpoErro.error &&
    typeof corpoErro.error === "object" &&
    "message" in corpoErro.error
  ) {
    detalheApi = String(corpoErro.error.message ?? "");
  }

  if (status === 400 && /API_KEY_INVALID|API key not valid/i.test(detalheApi)) {
    return {
      status: 502,
      titulo: "Chave da API inválida no servidor",
      mensagem: "O serviço recusou a chave configurada no servidor. Avise o administrador.",
    };
  }
  if (status === 401 || status === 403) {
    return {
      status: 502,
      titulo: "Serviço sem permissão",
      mensagem: "A chave configurada no servidor não tem permissão para este modelo.",
    };
  }
  if (status === 404) {
    return {
      status: 502,
      titulo: "Modelo indisponível",
      mensagem: "O modelo de reconhecimento configurado não foi encontrado no serviço.",
    };
  }
  if (status === 429) {
    return {
      status: 429,
      titulo: "Muitas análises em seguida",
      mensagem: "O limite temporário do serviço foi atingido. Aguarde alguns segundos e tente novamente.",
    };
  }
  if (status !== null && status >= 500) {
    return {
      status: 502,
      titulo: "Instabilidade temporária",
      mensagem: "Os servidores do Gemini retornaram um erro temporário. Tente novamente em instantes.",
    };
  }
  return {
    status: 502,
    titulo: "Erro ao analisar a foto",
    mensagem: "Resposta inesperada do serviço de visão. Tente novamente.",
  };
}

function extrairResultadoJson(respostaApi: unknown): ResultadoReconhecimento {
  const api = respostaApi as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: unknown }> } }>;
    promptFeedback?: { blockReason?: string };
  } | null;

  const candidatos = api?.candidates;
  if (!Array.isArray(candidatos) || candidatos.length === 0) {
    const bloqueio = api?.promptFeedback?.blockReason;
    throw {
      status: 502,
      titulo: "Resposta bloqueada ou vazia",
      mensagem: bloqueio
        ? `O serviço não retornou análise (motivo: ${bloqueio}). Tente outra foto.`
        : "O serviço retornou uma resposta vazia. Tente novamente.",
    } satisfies ErroInterno;
  }

  const partes = candidatos[0]?.content?.parts;
  let texto = "";
  if (Array.isArray(partes)) {
    for (const parte of partes) {
      if (typeof parte?.text === "string") texto += parte.text;
    }
  }

  texto = texto
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  let dados: Record<string, unknown>;
  try {
    dados = JSON.parse(texto) as Record<string, unknown>;
  } catch {
    throw {
      status: 502,
      titulo: "Resposta fora do formato esperado",
      mensagem: "Não foi possível interpretar o retorno do serviço. Tente novamente.",
    } satisfies ErroInterno;
  }

  if (typeof dados.eh_peixe !== "boolean") {
    throw {
      status: 502,
      titulo: "Resposta incompleta",
      mensagem: "O serviço não informou se a imagem contém um peixe. Tente novamente.",
    } satisfies ErroInterno;
  }

  const confBruta = String(dados.confianca ?? "media").toLowerCase();
  const confianca: Confianca = confBruta === "alta" || confBruta === "media" || confBruta === "baixa" ? confBruta : "media";

  const especie = normalizarEspecie(dados.especie);
  const alternativasBrutas = Array.isArray(dados.alternativas) ? dados.alternativas : [];
  const alternativas: EspecieChave[] = [];
  for (const alt of alternativasBrutas) {
    const norm = normalizarEspecie(alt);
    if (norm !== especie && norm !== "outra" && !alternativas.includes(norm)) {
      alternativas.push(norm);
    }
    if (alternativas.length >= 2) break;
  }

  return {
    eh_peixe: dados.eh_peixe,
    especie,
    nome_cientifico: String(dados.nome_cientifico ?? "").trim(),
    confianca,
    alternativas,
    motivo: String(dados.motivo ?? "").trim(),
  };
}

async function lerImagemDaRequisicao(req: Request): Promise<{ base64: string; mimeType: string }> {
  const contentType = req.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData();
    const arquivo = form.get("imagem");
    if (!(arquivo instanceof Blob) || arquivo.size === 0) {
      throw {
        status: 400,
        titulo: "Imagem não enviada",
        mensagem: "Envie uma foto no campo 'imagem' para fazer o reconhecimento.",
      } satisfies ErroInterno;
    }
    if (arquivo.size > LIMITE_BYTES) {
      throw {
        status: 413,
        titulo: "Imagem muito grande",
        mensagem: "A foto excede o limite de 4 MB. Tire outra foto ou reduza o tamanho.",
      } satisfies ErroInterno;
    }
    const mime = (arquivo.type || "image/jpeg").toLowerCase();
    if (!TIPOS_ACEITOS.has(mime)) {
      throw {
        status: 400,
        titulo: "Formato não suportado",
        mensagem: "Envie uma imagem JPEG, PNG ou WebP.",
      } satisfies ErroInterno;
    }
    const buffer = Buffer.from(await arquivo.arrayBuffer());
    return {
      base64: buffer.toString("base64"),
      mimeType: mime === "image/jpg" ? "image/jpeg" : mime,
    };
  }

  if (contentType.includes("application/json")) {
    let body: { imagemBase64?: unknown; mimeType?: unknown };
    try {
      body = (await req.json()) as { imagemBase64?: unknown; mimeType?: unknown };
    } catch {
      throw {
        status: 400,
        titulo: "Requisição inválida",
        mensagem: "Envie um JSON válido ou um formulário com a imagem.",
      } satisfies ErroInterno;
    }
    const bruto = typeof body.imagemBase64 === "string" ? body.imagemBase64.trim() : "";
    const semPrefixo = bruto.replace(/^data:image\/[a-z0-9.+-]+;base64,/i, "");
    if (!semPrefixo) {
      throw {
        status: 400,
        titulo: "Imagem não enviada",
        mensagem: "Informe o campo 'imagemBase64' com a foto do peixe.",
      } satisfies ErroInterno;
    }
    const bytesEstimados = Math.ceil((semPrefixo.length * 3) / 4);
    if (bytesEstimados > LIMITE_BYTES) {
      throw {
        status: 413,
        titulo: "Imagem muito grande",
        mensagem: "A foto excede o limite de 4 MB. Envie uma imagem menor.",
      } satisfies ErroInterno;
    }
    const mime = typeof body.mimeType === "string" && body.mimeType ? body.mimeType.toLowerCase() : "image/jpeg";
    if (!TIPOS_ACEITOS.has(mime)) {
      throw {
        status: 400,
        titulo: "Formato não suportado",
        mensagem: "Envie uma imagem JPEG, PNG ou WebP.",
      } satisfies ErroInterno;
    }
    return {
      base64: semPrefixo,
      mimeType: mime === "image/jpg" ? "image/jpeg" : mime,
    };
  }

  throw {
    status: 400,
    titulo: "Tipo de requisição não suportado",
    mensagem: "Envie a foto como multipart/form-data (campo 'imagem') ou JSON.",
  } satisfies ErroInterno;
}

export async function POST(req: Request) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return respostaErro(
      "Reconhecimento indisponível",
      "A chave GEMINI_API_KEY não está configurada no servidor.",
      503,
    );
  }

  let imagem: { base64: string; mimeType: string };
  try {
    imagem = await lerImagemDaRequisicao(req);
  } catch (err) {
    const e = err as Partial<ErroInterno>;
    return respostaErro(
      e.titulo ?? "Imagem inválida",
      e.mensagem ?? "Não foi possível ler a imagem enviada.",
      e.status ?? 400,
    );
  }

  const modelo = process.env.GEMINI_MODEL?.trim() || MODELO_PADRAO;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`;
  const payload = montarPayloadGemini(imagem.base64, imagem.mimeType);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const resp = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    let corpo: unknown = null;
    try {
      corpo = await resp.json();
    } catch {
      corpo = null;
    }

    if (!resp.ok) {
      const trad = traduzirErroGemini(resp.status, corpo, null);
      return respostaErro(trad.titulo, trad.mensagem, trad.status);
    }

    const resultado = extrairResultadoJson(corpo);
    const resposta: RespostaReconhecimento = { ok: true, resultado };
    return NextResponse.json(resposta);
  } catch (err) {
    if (err && typeof err === "object" && "status" in err && "titulo" in err && "mensagem" in err) {
      const e = err as ErroInterno;
      return respostaErro(e.titulo, e.mensagem, e.status);
    }
    const trad = traduzirErroGemini(null, null, err);
    return respostaErro(trad.titulo, trad.mensagem, trad.status);
  } finally {
    clearTimeout(timer);
  }
}
