// Trazos en una cuadrícula de 24 px, compartidos por las siete páginas.
const trazos = {
  inicio: "M3 10 12 3l9 7v11h-6v-7H9v7H3z",
  libro: "M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14",
  datos: "M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0",
  vuelo: "M2 21h20M3 13l4 4 13-6a2 2 0 0 0-1.6-3.7l-4.1 1.8-4.9-3-2.2 1 3.2 3.8-3.4 1.5-2.4-1.2Z",
  mapa: "M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4m-6 4v-4h12v4",
  laboratorio: "M9 3h6m-5 0v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M7 15h10",
  meta: "M5 22V4c5-4 9 4 15 0v11c-6 4-10-4-15 0",
  sql: "M3 5h18v14H3zM7 9l3 3-3 3m6 0h4",
  tabla: "M3 4h18v16H3zM3 9h18M3 14h18M10 9v11",
  archivo: "M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h4",
  carpeta: "M2 5h8l2 3h10v12H2zM2 11h20",
  historial: "M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l3 2",
  reloj: "M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 7v5l3 2",
  salto: "m9 6 6 6-6 6",
  capas: "m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5",
  comparar: "M4 8h16l-4-4M20 16H4l4 4",
  buscar: "M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0M15 15l6 6",
  validar: "M20 12v8H4V4h11m-7 7 4 4 9-10",
  filtro: "M3 4h18l-7 8v6l-4 2v-8z",
  orden: "M4 5h10M4 10h7M4 15h4m9-7v12l-4-4m4 4 4-4",
  unir: "M2 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0M8 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0",
  guardar: "M4 4h13l3 3v13H4zM8 4v6h8V4M8 20v-6h8v6",
  barras: "M3 3v18h18M8 16v-4m5 4V6m5 10V9",
  puerta: "M3 21h18M6 21V4h12v17M14 12h1",
  lista: "M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5",
  avion: "M12 2c1 0 2 1 2 3v5l7 4v2l-7-2v4l2 2v2l-4-1-4 1v-2l2-2v-4l-7 2v-2l7-4V5c0-2 1-3 2-3Z",
};

export type IconoGuia = keyof typeof trazos;

export function iconoGuia(nombre: IconoGuia) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const trazo = document.createElementNS(svg.namespaceURI, "path");
  trazo.setAttribute("d", trazos[nombre]);
  svg.classList.add("icono");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.append(trazo);
  return svg;
}
