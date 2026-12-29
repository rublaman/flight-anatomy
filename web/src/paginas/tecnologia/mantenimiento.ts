import { elemento, nodo } from "../../ui/formato";
import { esRegistro, guardarEstadoLocal, leerEstadoLocal } from "../../taller/laboratorio-estado";
import ensayo from "../../datos/capturas/mantenimiento.json";
import "./mantenimiento.css";

const clave = "vuelo.volcado.v1";
type Paso = "confirmado" | "volcado";

export function iniciarVolcado() {
  const selector = elemento<HTMLSelectElement>("caso-f6");
  const prediccion = elemento<HTMLSelectElement>("prediccion-f6");
  const formulario = elemento<HTMLFormElement>("ensayo-f6");
  const comentario = elemento("comentario-f6");
  const mapa = elemento("mapa-f6");
  const confirmado = elemento("confirmado-f6");
  const volcado = elemento("volcado-f6");
  for (const caso of ensayo.casos) {
    selector.add(new Option(caso.inserciones.join(" + ") + " filas · límite " + caso.limite, caso.id));
  }
  selector.value = "diez";
  let paso: Paso | undefined;
  const previo = leerEstadoLocal(clave);
  if (esRegistro(previo) && typeof previo.caso === "string" && ensayo.casos.some(c => c.id === previo.caso)) {
    selector.value = previo.caso;
    if (typeof previo.prediccion === "string") prediccion.value = previo.prediccion;
    if (prediccion.value && (previo.paso === "volcado" || previo.paso === "confirmado")) paso = previo.paso;
  }

  function mostrar(momento?: Paso) {
    paso = momento;
    const caso = ensayo.casos[selector.selectedIndex];
    const antes = caso.confirmado;
    const lugar = antes.catalogo === 0 ? "parquet" : antes.parquet === 0 ? "catalogo" : "ambos";
    elemento("captura-f6").hidden = !paso;
    elemento("fuente-f6").textContent = `Captura reproducible · DuckDB ${ensayo.duckdb} y DuckLake ${ensayo.ducklake} · Compactación automática ${caso.compactacion ? "habilitada" : "deshabilitada"}. El volcado se solicitó expresamente en un catálogo temporal.`;
    comentario.textContent = prediccion.value ? "Tu predicción está por comprobar en la captura." : "";
    if (paso) {
      const datos = caso[paso];
      const motivo = caso.limite === 0 ? "El límite 0 desactiva el almacenamiento de filas en el catálogo."
        : caso.inserciones.map(n => "El lote de " + n + " filas" + (n > caso.limite ? " supera" : " no supera") + " el límite de " + caso.limite + ".").join(" ");
      comentario.textContent = (lugar === prediccion.value ? "Acertaste. " : "Revisa tu predicción. ") + motivo +
        ` Al confirmar había ${antes.catalogo} filas en el catálogo y ${antes.parquet} en Parquet.`;
      confirmado.setAttribute("aria-pressed", String(paso === "confirmado"));
      volcado.setAttribute("aria-pressed", String(paso === "volcado"));
      const archivo = datos.archivos === 1 ? "1 archivo" : datos.archivos + " archivos";
      mapa.replaceChildren();
      for (const [titulo, filas, detalle] of [
        ["Catálogo", datos.catalogo, "Metadatos de " + archivo],
        ["Parquet", datos.parquet, archivo + " de datos"],
      ] as const) {
        const zona = nodo("div");
        const marcas = nodo("div", undefined, "f6-marcas");
        marcas.setAttribute("aria-hidden", "true");
        for (const id of datos.filas) marcas.append(nodo("i", undefined, id <= filas ? "ocupada" : ""));
        zona.append(nodo("strong", titulo), nodo("span", filas + " filas"), marcas, nodo("small", detalle));
        mapa.append(zona);
      }
      const tabla = nodo("div", undefined, "f6-tabla");
      tabla.append(nodo("strong", "Tabla lógica · " + datos.filas.length + " filas"),
        nodo("code", "SELECT count(*), list(id ORDER BY id) FROM lago." + caso.id + ";"),
        nodo("span", datos.filas.join("  ")));
      if (paso === "volcado") tabla.append(nodo("span", antes.catalogo
        ? `Se trasladaron ${antes.catalogo} filas a Parquet. Los identificadores siguen siendo los mismos.`
        : "Todas las filas ya estaban en Parquet. El volcado no creó otro archivo."));
      mapa.append(tabla);
    }
    if (!guardarEstadoLocal(clave, { caso: caso.id, prediccion: prediccion.value, paso }))
      comentario.append(" No se pudo guardar el progreso en este navegador.");
  }
  selector.onchange = () => { prediccion.value = ""; mostrar(); };
  prediccion.onchange = () => mostrar();
  formulario.onsubmit = evento => { evento.preventDefault(); mostrar("confirmado"); };
  formulario.onreset = evento => {
    evento.preventDefault();
    selector.value = "diez";
    prediccion.value = "";
    mostrar();
  };
  confirmado.onclick = () => mostrar("confirmado");
  volcado.onclick = () => mostrar("volcado");
  mostrar(paso);
}
