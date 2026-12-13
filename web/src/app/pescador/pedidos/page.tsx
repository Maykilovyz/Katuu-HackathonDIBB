import type { Metadata } from "next";
import { ListaPedidosPescador } from "./ListaPedidosPescador";

export const metadata: Metadata = { title: "Pedidos do pescador" };

export default function PaginaPedidosPescador() {
  return <ListaPedidosPescador />;
}
