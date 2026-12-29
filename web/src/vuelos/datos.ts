import { trad, ingles } from "../idioma";
import type { AsyncDuckDBConnection } from "@duckdb/duckdb-wasm";
import { abrirMotor } from "../duckdb/motor";
import varianteViajes from "../sql/vuelos/variante-viajes.sql?raw";
import consultaVuelos from "../sql/vuelos/vuelos.sql?raw";
import consultaHitos from "../sql/vuelos/hitos.sql?raw";
import consultaAdsb from "../sql/vuelos/adsb.sql?raw";

export type Fase = "tierra_salida" | "aire" | "tierra_llegada";
export type TipoHito = "salida_puerta" | "despegue" | "aterrizaje" | "llegada_puerta";

export const fases = [
  { fase: "tierra_salida", etiqueta: trad("Before takeoff", "Antes de despegar"), inicio: "salida_puerta", fin: "despegue" },
  { fase: "aire", etiqueta: trad("In the air", "En el aire"), inicio: "despegue", fin: "aterrizaje" },
  { fase: "tierra_llegada", etiqueta: trad("After landing", "Tras aterrizar"), inicio: "aterrizaje", fin: "llegada_puerta" },
] as const;

export const nombresHitos = {
  salida_puerta: trad("Gate departure", "Salida de puerta"),
  despegue: trad("Takeoff", "Despegue"),
  aterrizaje: trad("Landing", "Aterrizaje"),
  llegada_puerta: trad("Arrival at gate", "Llegada a puerta"),
};

export type Vuelo = {
  id_vuelo: string;
  dof: string;
  origen: string;
  aerolinea: string;
  numero: string;
  matricula: string | null;
  programada: string;
  estado_operacion: string;
  retraso_salida_min: number | null;
  retraso_llegada_min: number | null;
  retraso_nas_min: number | null;
  retraso_meteo_min: number | null;
  retraso_aerolinea_min: number | null;
  retraso_avion_anterior_min: number | null;
  primera_salida_puerta_local: string | null;
  tiempo_adicional_tierra_min: number | null;
  mayor_tramo_adicional_tierra_min: number | null;
  total_reportado_min: number | null;
} & Record<`${Fase}_us`, string | null> & Record<`estado_${Fase}`, string>;

export type Hito = {
  id_vuelo: string;
  tipo_hito: TipoHito;
  campo_bts: string;
  reloj_local: string | null;
  aeropuerto: string;
  instante_utc_us: string | null;
  estado: string;
  id_evento: string | null;
  estado_meteo: string;
  metar_utc_us: string | null;
  metar: string | null;
  viento_direccion_grados: number | null;
  viento_kt: number | null;
  racha_kt: number | null;
  visibilidad_mi: number | null;
  techo_ft: number | null;
  fenomenos: string | null;
};

export type Subfase = {
  id_vuelo: string;
  fase: Fase;
  subfase: string;
  estado: string;
  duracion_us: string;
  inicio_utc_us: string | null;
  fin_utc_us: string | null;
};

export type Detalle = { hitos: Hito[] };
type Archivo = "vuelos.parquet" | "hitos.parquet" | "adsb.parquet";
type Manifiesto = {
  version: number;
  ruta: { origen: string; destino: string };
  ventana: { inicio_inclusivo: string; fin_exclusivo: string };
  id_catalogo: string;
  snapshots: { id: number };
  par_inicial: string[];
  recuentos: { vuelos: number; operados: number; hitos: number; hitos_con_meteo: number; vuelos_comparables: number; cancelados: number; desviados: number };
  archivos: Record<string, { sha256: string; filas: number } | undefined>;
};

type Tabla = Awaited<ReturnType<AsyncDuckDBConnection["query"]>>;
type ParVuelos = readonly [string, string];

export const consultasTecnicas = {
  vuelos: { sql: consultaVuelos, archivo: "vuelos.parquet", conPar: false },
  hitos: { sql: consultaHitos, archivo: "hitos.parquet", conPar: true },
  adsb: { sql: consultaAdsb, archivo: "adsb.parquet", conPar: true },
} as const;
export type ConsultaTecnica = keyof typeof consultasTecnicas;

export type LecturaParquet = {
  bytes: number;
  duracionMs: number;
  origen: "memoria" | "en_curso" | "descarga";
};

function filas<T>(tabla: Tabla): T[] {
  const campos = tabla.schema.fields.map((campo) => campo.name);
  return tabla.toArray().map((fila) => Object.fromEntries(
    campos.map((campo) => [campo, fila[campo]]),
  ) as T);
}

export async function abrirDatos({ mes, carpeta }: { mes: string; carpeta: string }) {
  const baseDatos = `${import.meta.env.BASE_URL}datos/${carpeta ? carpeta + "/" : ""}`;
  async function recurso(nombre: string) {
    const respuesta = await fetch(baseDatos + nombre);
    if (!respuesta.ok) throw new Error(`${nombre}: HTTP ${respuesta.status}`);
    return respuesta;
  }
  const manifiesto = await (await recurso("manifest.json")).json() as Manifiesto;
  if (manifiesto.version !== 3 || manifiesto.ruta.origen !== "JFK" || manifiesto.ruta.destino !== "LAX") {
    throw new Error(trad("This export doesn’t match the JFK–LAX pilot route", "La entrega no corresponde al piloto JFK–LAX"));
  }
  const inicio = mes + "-01";
  const fin = new Date(inicio + "T00:00:00Z");
  fin.setUTCMonth(fin.getUTCMonth() + 1);
  if (manifiesto.ventana.inicio_inclusivo !== inicio || manifiesto.ventana.fin_exclusivo !== fin.toISOString().slice(0, 10)) {
    throw new Error(trad("This export doesn’t match the selected month", "La entrega no corresponde al mes seleccionado"));
  }
  const { motor: db, conexion, inicioWorkerMs } = await abrirMotor();
  try {
    // Un tamaño indica que el archivo ya pasó SHA-256 y está registrado en el worker.
    const registrados = new Map<Archivo, number | Promise<number>>();

    function registrar(nombre: Archivo): number | Promise<number> {
      const previo = registrados.get(nombre);
      if (previo !== undefined) return previo;
      const pendiente = (async () => {
        const entrada = manifiesto.archivos[nombre];
        if (!entrada?.sha256.match(/^[a-f0-9]{64}$/)) throw new Error((ingles ? `Missing hash for ${nombre}` : `Falta la huella de ${nombre}`));
        const bytes = await (await recurso(nombre)).arrayBuffer();
        const tamano = bytes.byteLength;
        const resumen = await crypto.subtle.digest("SHA-256", bytes);
        const sha256 = Array.from(new Uint8Array(resumen), (byte) => byte.toString(16).padStart(2, "0")).join("");
        if (sha256 !== entrada.sha256) throw new Error((ingles ? `Hash of ${nombre} does not match` : `La huella de ${nombre} no coincide`));
        await db.registerFileBuffer(nombre, new Uint8Array(bytes));
        registrados.set(nombre, tamano);
        return tamano;
      })().catch((error: unknown) => {
        registrados.delete(nombre);
        throw error;
      });
      registrados.set(nombre, pendiente);
      return pendiente;
    }

    async function consultarTabla(sql: string, par?: ParVuelos): Promise<Tabla> {
      if (!par) return conexion.query(sql);
      const consulta = await conexion.prepare(sql);
      try {
        return await consulta.query(...par);
      } finally {
        await consulta.close();
      }
    }

    await registrar("vuelos.parquet");
    const vuelos = filas<Vuelo>(await consultarTabla(consultasTecnicas.vuelos.sql));
    if (vuelos.length < 2) throw new Error(trad("Flight data missing from the export", "Faltan vuelos en la entrega"));

    async function detalle(a: string, b: string): Promise<Detalle> {
      await registrar("hitos.parquet");
      const hitos = filas<Hito>(await consultarTabla(consultasTecnicas.hitos.sql, [a, b]));
      return { hitos };
    }

    async function trazas(a: string, b: string) {
      await registrar("adsb.parquet");
      return filas<Subfase>(await consultarTabla(consultasTecnicas.adsb.sql, [a, b]));
    }

    async function ejecutarConsulta(
      consulta: ConsultaTecnica, par: ParVuelos, verPlan: boolean,
      parquetListo: (lectura: LecturaParquet) => void,
    ) {
      const { sql, archivo, conPar } = consultasTecnicas[consulta];
      const previo = registrados.get(archivo);
      const inicioArchivo = performance.now();
      const bytes = await registrar(archivo);
      parquetListo({
        bytes,
        duracionMs: performance.now() - inicioArchivo,
        origen: typeof previo === "number" ? "memoria" : previo ? "en_curso" : "descarga",
      });
      return ejecutarSql(sql, verPlan, conPar ? par : undefined);
    }

    async function ejecutarSql(sql: string, verPlan: boolean, par?: ParVuelos, limite = 8) {
      const inicio = performance.now();
      const tabla = await consultarTabla(verPlan ? "EXPLAIN (ANALYZE, FORMAT JSON)\n" + sql : sql, par);
      const duracionMs = performance.now() - inicio;
      if (verPlan) {
        return { tipo: "plan" as const, duracionMs, plan: String(tabla.get(0)?.explain_value ?? "") };
      }
      return {
        tipo: "resultado" as const, duracionMs, totalFilas: tabla.numRows,
        muestra: filas<Record<string, unknown>>(tabla.slice(0, limite)),
      };
    }

    // Solo los ejemplos fijos de la guía. Cada archivo se valida antes de registrarlo.
    async function ejemplo(sql: string, verPlan: boolean, conHitos: boolean) {
      if (conHitos) await registrar("hitos.parquet");
      return ejecutarSql(sql, verPlan, undefined, 25);
    }

    async function prepararInvestigacion(vista: string) {
      await registrar("hitos.parquet");
      await conexion.query(vista);
      return async (texto: string, prueba = false) => {
        const sql = texto.trim().replace(/;\s*$/, "");
        if (!sql || sql.includes(";")) throw new Error(trad("Enter a single read-only query.", "Escribe una sola consulta de lectura."));
        const variante = prueba ? varianteViajes : "";
        const tabla = await conexion.query(variante + "\nSELECT * FROM (\n" + sql + "\n) AS resultado LIMIT 870");
        const columnas = tabla.schema.fields.map((campo) => campo.name);
        return tabla.toArray().map(f => columnas.map(c => String(f[c])));
      };
    }

    function lectura(sql: string) {
      // Una fila adicional permite avisar de que la vista previa se ha recortado.
      return conexion.query("SELECT * FROM (\n" + sql + "\n) AS resultado LIMIT 11");
    }

    return { cerrar: () => db.terminate(), manifiesto, vuelos, detalle, trazas, baseDatos, ejecutarConsulta, inicioWorkerMs, ejemplo, prepararInvestigacion, lectura };
  } catch (error) {
    await db.terminate();
    throw error;
  }
}
