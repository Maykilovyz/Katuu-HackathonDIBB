"use client";

import { supabase } from "./supabase";

/**
 * Reduz a foto para no máximo 1280px em JPEG antes de enviar.
 * Uma foto de celular cai de ~4MB para ~200KB, o que ajuda muito com sinal fraco.
 */
export async function comprimir(arquivo: File, lado = 1280, qualidade = 0.75): Promise<Blob> {
  const bitmap = await createImageBitmap(arquivo);
  try {
    const escala = Math.min(1, lado / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * escala));
    canvas.height = Math.max(1, Math.round(bitmap.height * escala));
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((ok, falha) =>
      canvas.toBlob((b) => (b ? ok(b) : falha(new Error("Não foi possível processar a foto"))), "image/jpeg", qualidade),
    );
  } finally {
    bitmap.close();
  }
}

/** Envia para o bucket "fotos" na pasta do usuário e devolve a URL pública. */
export async function enviarFoto(arquivo: File, userId: string): Promise<string> {
  const blob = await comprimir(arquivo);
  const caminho = `${userId}/${crypto.randomUUID()}.jpg`;
  const sb = supabase();
  const { error } = await sb.storage.from("fotos").upload(caminho, blob, { contentType: "image/jpeg" });
  if (error) throw error;
  return sb.storage.from("fotos").getPublicUrl(caminho).data.publicUrl;
}
