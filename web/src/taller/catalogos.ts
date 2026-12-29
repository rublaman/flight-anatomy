import { elemento } from "../ui/formato";
import { resaltarSql } from "../duckdb/resaltado-sql";
import duckdb from "../sql/catalogos/catalogo-duckdb.sql?raw";
import postgres from "../sql/catalogos/catalogo-postgres.sql?raw";
import sqlite from "../sql/catalogos/catalogo-sqlite.sql?raw";

const opciones = {
  duckdb: {
    sql: duckdb,
    ayuda: "Para un proceso local. Ejecuta el ejemplo en una carpeta vacía con permiso de escritura. El catálogo queda en catalogo.duckdb y los datos en parquet_local/. Para abrirlo desde varios procesos, usa solo lectura en todos.",
  },
  postgres: {
    sql: postgres,
    ayuda: "Para varios clientes. En PostgreSQL prepara la base ducklake_catalog y el esquema aviacion_meta. Sustituye host, puerto, usuario y RUTA_ABSOLUTA_COMPARTIDA por los de tu entorno. Todos los clientes deben resolver la misma ruta. La autenticación se configura fuera del SQL.",
  },
  sqlite: {
    sql: sqlite,
    ayuda: "Para procesos del mismo equipo. SQLite serializa las escrituras. La extensión sqlite abre el archivo catalogo.sqlite y DuckLake escribe los Parquet en parquet_sqlite/. Usa una carpeta local vacía y accesible a los procesos.",
  },
};

export function montarCatalogo() {
  const selector = elemento<HTMLSelectElement>("catalogo-tipo");
  function configurar() {
    const { sql, ayuda } = opciones[selector.value as keyof typeof opciones];
    elemento("catalogo-ayuda").textContent = ayuda;
    resaltarSql(elemento("catalogo-sql"), sql.trim());
    const reconectar = document.getElementById("reconectar");
    if (reconectar) {
      const identificador = sql.split(" AS lago")[0].split("ATTACH ")[1];
      const esquema = selector.value === "postgres" ? ", METADATA_SCHEMA 'aviacion_meta'" : "";
      resaltarSql(reconectar, "ATTACH " + identificador + " AS lago (READ_ONLY" + esquema + ");\nSELECT * FROM lago.main.salidas ORDER BY id;");
    }
    const instrucciones = document.getElementById("preparar-postgres");
    if (instrucciones) instrucciones.hidden = selector.value !== "postgres";
  }
  selector.addEventListener("change", configurar);
  configurar();
}
