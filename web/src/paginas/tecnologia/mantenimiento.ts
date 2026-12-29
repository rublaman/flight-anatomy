import { trad, ingles } from "../../idioma";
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
    selector.add(new Option(caso.inserciones.join(" + ") + trad(" rows · limit ", " filas · límite ") + caso.limite, caso.id));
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
    elemento("fuente-f6").textContent = (ingles ? `Recorded test · DuckDB ${ensayo.duckdb} and DuckLake ${ensayo.ducklake} · Automatic compaction ${caso.compactacion ? "enabled" : "disabled"}. The flush was explicitly requested in a temporary catalog.` : `Captura reproducible · DuckDB ${ensayo.duckdb} y DuckLake ${ensayo.ducklake} · Compactación automática ${caso.compactacion ? "habilitada" : "deshabilitada"}. El volcado se solicitó expresamente en un catálogo temporal.`);
    comentario.textContent = prediccion.value ? trad("Check your prediction against the recorded result.", "Tu predicción está por comprobar en la captura.") : "";
    if (paso) {
      const datos = caso[paso];
      const motivo = caso.limite === 0 ? trad("A limit of 0 disables data inlining.", "El límite 0 desactiva el almacenamiento de filas en el catálogo.")
        : caso.inserciones.map(n => trad("The batch of ", "El lote de ") + n + trad(" rows", " filas") + (n > caso.limite ? trad(" exceeds", " supera") : trad(" does not exceed", " no supera")) + trad(" the limit of ", " el límite de ") + caso.limite + ".").join(" ");
      comentario.textContent = (lugar === prediccion.value ? trad("You got it right. ", "Acertaste. ") : trad("Review your prediction. ", "Revisa tu predicción. ")) + motivo +
        (ingles ? ` At commit time, there were ${antes.catalogo} rows in the catalog and ${antes.parquet} in Parquet.` : ` Al confirmar había ${antes.catalogo} filas en el catálogo y ${antes.parquet} en Parquet.`);
      confirmado.setAttribute("aria-pressed", String(paso === "confirmado"));
      volcado.setAttribute("aria-pressed", String(paso === "volcado"));
      const archivo = datos.archivos === 1 ? trad("1 file", "1 archivo") : datos.archivos + trad(" files", " archivos");
      mapa.replaceChildren();
      for (const [titulo, filas, detalle] of [
        [trad("Catalog", "Catálogo"), datos.catalogo, trad("Metadata for ", "Metadatos de ") + archivo],
        ["Parquet", datos.parquet, archivo + trad(" containing row data", " de datos")],
      ] as const) {
        const zona = nodo("div");
        const marcas = nodo("div", undefined, "f6-marcas");
        marcas.setAttribute("aria-hidden", "true");
        for (const id of datos.filas) marcas.append(nodo("i", undefined, id <= filas ? "ocupada" : ""));
        zona.append(nodo("strong", titulo), nodo("span", filas + trad(" rows", " filas")), marcas, nodo("small", detalle));
        mapa.append(zona);
      }
      const tabla = nodo("div", undefined, "f6-tabla");
      tabla.append(nodo("strong", trad("Logical table · ", "Tabla lógica · ") + datos.filas.length + trad(" rows", " filas")),
        nodo("code", "SELECT count(*), list(id ORDER BY id) FROM lago." + caso.id + ";"),
        nodo("span", datos.filas.join("  ")));
      if (paso === "volcado") tabla.append(nodo("span", antes.catalogo
        ? (ingles ? `${antes.catalogo} rows were transferred to Parquet. The identifiers remain the same.` : `Se trasladaron ${antes.catalogo} filas a Parquet. Los identificadores siguen siendo los mismos.`)
        : trad("All rows were already in Parquet. The flush did not create a new file.", "Todas las filas ya estaban en Parquet. El volcado no creó otro archivo.")));
      mapa.append(tabla);
    }
    if (!guardarEstadoLocal(clave, { caso: caso.id, prediccion: prediccion.value, paso }))
      comentario.append(trad(" Progress could not be saved in this browser.", " No se pudo guardar el progreso en este navegador."));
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
