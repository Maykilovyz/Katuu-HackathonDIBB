"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, CircleMarker } from "react-leaflet";
import Link from "next/link";
import { CAMINHOS } from "./Icone";
import { formatarReais } from "@/lib/preco";
import type { OfertaProxima } from "@/lib/tipos";

function iconeOferta(o: OfertaProxima) {
  return L.divIcon({
    className: "",
    iconSize: [44, 44],
    iconAnchor: [22, 44],
    html: `<div style="display:grid;place-items:center;width:44px;height:44px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#173f2c;border:3px solid #fdf8ec;box-shadow:0 6px 14px -4px rgba(59,36,54,.45)"><svg style="transform:rotate(45deg)" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fdf8ec" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${CAMINHOS[o.categoria]}"/></svg></div>`,
  });
}

export default function Mapa({
  centro,
  ofertas,
}: {
  centro: { lat: number; lng: number; real: boolean };
  ofertas: OfertaProxima[];
}) {
  // Ofertas do mesmo produtor ficam no mesmo ponto: agrupa por produtor.
  const porProdutor = new Map<string, OfertaProxima[]>();
  for (const o of ofertas) porProdutor.set(o.produtor_id, [...(porProdutor.get(o.produtor_id) ?? []), o]);

  return (
    <div className="cartao overflow-hidden p-1.5">
      <MapContainer center={[centro.lat, centro.lng]} zoom={11} className="h-[calc(100dvh-16rem)] min-h-80 w-full rounded-[1.2rem]">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {centro.real && (
          <CircleMarker center={[centro.lat, centro.lng]} radius={8} pathOptions={{ color: "#fdf8ec", fillColor: "#155e75", fillOpacity: 1, weight: 3 }} />
        )}
        {[...porProdutor.values()].map((lista) => (
          <Marker key={lista[0].produtor_id} position={[lista[0].lat, lista[0].lng]} icon={iconeOferta(lista[0])}>
            <Popup>
              <strong>{lista[0].produtor_nome}</strong>
              <br />
              {lista.map((o) => (
                <Link key={o.id} href={`/oferta/${o.id}`} style={{ display: "block", color: "#173f2c", fontWeight: 600 }}>
                  {o.produto}: {formatarReais(o.preco_atual)}/{o.unidade}
                </Link>
              ))}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
