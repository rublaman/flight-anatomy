"""Captura operaciones reales en un catálogo DuckLake temporal para la guía web."""

import argparse
import hashlib
import json
import os
from datetime import UTC, datetime
from pathlib import Path
from tempfile import TemporaryDirectory
from textwrap import dedent

import duckdb


SALIDA = Path(__file__).resolve().parents[1] / "src" / "datos/capturas/laboratorio-ducklake.json"
PUBLICO = Path(__file__).resolve().parents[1] / "public"
HISTORIAL = PUBLICO / "capturas/historial.json"
EXPORTACION = HISTORIAL.with_name("salidas-v3.parquet")
CSV = """id,mes,vuelo,minutos
1,2026-09,DL752,10
2,2026-09,DL810,4
3,2026-09,DL752,6
"""
TIPOS = "{'id': 'INTEGER', 'mes': 'VARCHAR', 'vuelo': 'VARCHAR', 'minutos': 'INTEGER'}"
MES = "mes = '2026-09'"
ADJUNTAR = """ATTACH 'ducklake:catalogo.duckdb' AS lago (
  DATA_PATH 'parquet/', DUCKLAKE_VERSION '1.1',
  DATA_INLINING_ROW_LIMIT 0
);"""
VALIDAR = """
SELECT CASE WHEN count(*) <> count(DISTINCT id)
            THEN error('Hay identificadores duplicados')
       END
FROM lago.salidas;
"""


def resultado(conexion, sql, parametros=None):
    cursor = conexion.execute(sql, parametros)
    return {
        "columnas": [columna[0] for columna in cursor.description],
        "filas": cursor.fetchall(),
    }


def metadatos(con, versiones):
    cambios = """SELECT change_type, rowid, id, minutos
FROM lago.table_changes('salidas', 3, 3)
ORDER BY change_type DESC;"""
    imagenes = con.execute(cambios).fetchall()
    if imagenes != [("update_preimage", 0, 1, 10), ("update_postimage", 0, 1, 14)]:
        raise ValueError("El cambio 3 no conserva la identidad de la fila corregida")

    columnas = """SELECT v, t.table_id, c.column_id, c.column_name, c.column_type
FROM range(1, 8) AS versiones(v)
CROSS JOIN __ducklake_metadata_lago.ducklake_schema s
JOIN __ducklake_metadata_lago.ducklake_table t USING (schema_id)
JOIN __ducklake_metadata_lago.ducklake_column c USING (table_id)
WHERE s.schema_name = 'main' AND t.table_name = 'salidas'
  AND s.begin_snapshot <= v AND (s.end_snapshot IS NULL OR v < s.end_snapshot)
  AND t.begin_snapshot <= v AND (t.end_snapshot IS NULL OR v < t.end_snapshot)
  AND c.begin_snapshot <= v AND (c.end_snapshot IS NULL OR v < c.end_snapshot)
ORDER BY v, c.column_order;"""
    registros = con.execute(columnas).fetchall()
    esquemas = []
    for version, total in enumerate([20, 40, 44, 40, 37, 37, 37], 1):
        if sum(fila[3] for fila in versiones[version]["tabla"]["filas"]) != total:
            raise ValueError(f"Suma de minutos inesperada en la versión {version}")
        vigentes = [r for r in registros if r[0] == version]
        campos = [dict(id=i, nombre=n, tipo=t) for _, _, i, n, t in vigentes]
        if [c["nombre"] for c in campos] != versiones[version]["tabla"]["columnas"]:
            raise ValueError(f"El esquema no coincide con la lectura de la versión {version}")
        archivos, = con.execute("""
            SELECT count(*) FROM ducklake_list_files('lago', 'salidas', snapshot_version => ?)
        """, [version]).fetchone()
        esquemas.append(dict(version=version, tabla=vigentes[0][1], columnas=campos,
                             archivosTrasCompactar=archivos))
    final = versiones[7]
    internas = [c for c in final["archivos"][0]["contenido"]["columnas"]
                if c not in final["tabla"]["columnas"]]
    extension, = con.execute("""
        SELECT extension_version FROM duckdb_extensions() WHERE extension_name = 'ducklake'
    """).fetchone()
    return {
        "duckdb": duckdb.__version__, "ducklake": "1.1", "extension": extension,
        "sqlCambios": cambios, "sqlColumnas": columnas, "versiones": esquemas,
        "cambios": [dict(tipo=t, row_id=r, id=i, minutos=m) for t, r, i, m in imagenes],
        "internas": internas,
    }


def huella(datos):
    return hashlib.sha256(datos).hexdigest()


def firma(objeto):
    return huella(json.dumps(objeto, ensure_ascii=False, separators=(",", ":")).encode())


def publicar(con, referencias, versiones):
    lecturas = []
    rutas = [datos for datos, _ in referencias]
    for version, fisica, esperado in [(2, False, 16), (3, False, 20), (3, True, 30)]:
        origen = "read_parquet(?)" if fisica else f"lago.salidas AT (VERSION => {version})"
        sql = f"SELECT sum(minutos) AS minutos\nFROM {origen}\nWHERE mes = '2026-09' AND vuelo = 'DL752';"
        total, = con.execute(sql, [rutas] if fisica else []).fetchone()
        if total != esperado:
            raise ValueError(f"Lectura inesperada de {origen}")
        parametros = [[a["datos"] for a in versiones[3]["archivos"]]] if fisica else []
        lecturas.append(dict(version=version, fisica=fisica, sql=sql, parametros=parametros, total=total))
    if con.execute("SELECT sum(minutos) FROM read_parquet(?)", [rutas]).fetchone() != (54,):
        raise ValueError("Total físico inesperado en V3")
    sql = """COPY (SELECT * FROM lago.salidas AT (VERSION => 3) ORDER BY id)
TO 'salidas-v3.parquet' (FORMAT PARQUET);"""
    con.execute(sql)
    if resultado(con, "FROM read_parquet('salidas-v3.parquet') ORDER BY id") != versiones[3]["tabla"]:
        raise ValueError("La exportación de V3 no conserva todas las salidas")
    return lecturas, sql


def grabar():
    Path("salidas.csv").write_text(CSV, encoding="utf-8", newline="\n")
    with duckdb.connect() as con:
        # Mantiene estable el orden físico de las filas en la captura de compactación.
        con.execute("SET threads = 1")
        con.execute("INSTALL ducklake")
        con.execute("LOAD ducklake")
        con.execute(ADJUNTAR)
        nombres = {}
        cambios = []
        huellas = {"salidas.csv": huella(Path("salidas.csv").read_bytes())}
        versiones = {}
        operaciones = []

        def archivo(ruta, tipo):
            clave = ruta, tipo
            if clave not in nombres:
                # Los nombres físicos incluyen UUID. Usamos alias estables en la interfaz.
                contador = 1 + sum(previo == tipo for _, previo in nombres)
                nombres[clave] = f"{tipo}-{contador:02}.parquet"
                huellas[nombres[clave]] = huella(Path(ruta).read_bytes())
            return nombres[clave]

        def capturar():
            nonlocal lecturas, exportar
            version, = con.execute("SELECT max(snapshot_id) FROM lago.snapshots()").fetchone()
            if version in versiones:
                return version
            tabla = None
            archivos = []
            if version > 0:
                tabla = resultado(con, f"FROM lago.salidas AT (VERSION => {version}) ORDER BY id")
                referencias = con.execute("""
                    SELECT data_file, delete_file FROM ducklake_list_files(
                        'lago', 'salidas', snapshot_version => ?
                    ) ORDER BY data_file
                """, [version]).fetchall()
                for datos, borrados in referencias:
                    crudo = resultado(con, "FROM read_parquet(?)", [datos])
                    posiciones = []
                    if borrados:
                        posiciones = [pos for pos, in con.execute(
                            "SELECT pos FROM read_parquet(?) ORDER BY pos", [borrados]
                        ).fetchall()]
                    archivos.append({
                        "datos": archivo(datos, "datos"),
                        "borrados": archivo(borrados, "borrados") if borrados else None,
                        "contenido": crudo,
                        "posiciones": posiciones,
                    })
                archivos.sort(key=lambda ar: ar["datos"])
                visibles = []
                for ar in archivos:
                    for pos, fila in enumerate(ar["contenido"]["filas"]):
                        if pos not in ar["posiciones"]:
                            campos = dict(zip(ar["contenido"]["columnas"], fila, strict=True))
                            visibles.append(tuple(campos.get(c) for c in tabla["columnas"]))
                visibles.sort()
                if visibles != tabla["filas"] or len({f[0] for f in visibles}) != len(visibles):
                    raise ValueError(f"Filas o posiciones incompatibles en V{version}")
            versiones[version] = {"tabla": tabla, "archivos": archivos}
            if version == 3:
                lecturas, exportar = publicar(con, referencias, versiones)
            if 2 <= version <= 5:
                sql = f"""SELECT snapshot_id, change_type, rowid, id, mes, vuelo, minutos
FROM lago.table_changes('salidas', {version}, {version})
ORDER BY id, change_type DESC;"""
                cambios.append(dict(version=version, sql=sql, **resultado(con, sql)))
            return version

        def paso(clave, sql, *, rollback=False, salida_sql=None):
            sql = dedent(sql).strip()
            antes = capturar()
            try:
                con.execute(sql)
            except duckdb.InvalidInputException as error:
                if not rollback or "Hay identificadores duplicados" not in str(error):
                    raise
                con.execute("ROLLBACK")
                sql += "\n-- Si falla la comprobación anterior, ejecutar por separado:\nROLLBACK;"
            else:
                if rollback:
                    raise RuntimeError("La carga de prueba debía fallar")
            despues = capturar()
            if (despues == antes) != (rollback or salida_sql is not None):
                raise RuntimeError(f"El snapshot de {clave} no cambió como se esperaba")
            entrega = resultado(con, salida_sql) if salida_sql else None
            operaciones.append(dict(clave=clave, sql=sql, antes=antes, despues=despues, entrega=entrega))

        lecturas, exportar = None, None
        paso("cargar", f"""
            -- Preparar una tabla temporal con tipos fijados de antemano.
            CREATE TEMP TABLE entrada AS
            FROM read_csv('salidas.csv', header = true, columns = {TIPOS});

            BEGIN;
            CREATE TABLE lago.salidas (id INTEGER, mes VARCHAR, vuelo VARCHAR, minutos INTEGER);
            INSERT INTO lago.salidas SELECT * FROM entrada;
            COMMIT;
        """)
        paso("anadir", """
            -- Se recupera el lote histórico de agosto.
            INSERT INTO lago.salidas VALUES
              (4, '2026-08', 'DL810', 8),
              (5, '2026-08', 'DL752', 12);
        """)
        paso("corregir", """
            UPDATE lago.salidas SET minutos = 14 WHERE id = 1;
        """)
        paso("borrar", """
            DELETE FROM lago.salidas WHERE id = 2;
        """)
        paso("fallar", f"""
            BEGIN;
            DELETE FROM lago.salidas WHERE {MES};
            INSERT INTO lago.salidas VALUES
              (1, '2026-09', 'DL752', 14),
              (1, '2026-09', 'DL810', 3);
        """ + VALIDAR, rollback=True)
        paso("sustituir", f"""
            BEGIN;
            DELETE FROM lago.salidas WHERE {MES};
            INSERT INTO lago.salidas VALUES
              (1, '2026-09', 'DL752', 14),
              (6, '2026-09', 'DL810', 3);
        """ + VALIDAR + "COMMIT;")
        # Contrastar los intervalos solicitables con la concatenación de capturas unitarias.
        for inicio in range(2, 6):
            for fin in range(inicio + 1, 6):
                intervalo = con.execute("""
                    SELECT snapshot_id, change_type, rowid, id, mes, vuelo, minutos
                    FROM lago.table_changes('salidas', ?, ?)
                    ORDER BY snapshot_id, id, change_type DESC
                """, [inicio, fin]).fetchall()
                esperado = [f for c in cambios if inicio <= c["version"] <= fin for f in c["filas"]]
                if intervalo != esperado:
                    raise ValueError(f"No coinciden los cambios de V{inicio} a V{fin}")
        paso("evolucionar", """
            ALTER TABLE lago.salidas ADD COLUMN puerta VARCHAR;
        """)
        paso("compactar", """
            CALL ducklake_merge_adjacent_files('lago', 'salidas');
        """)
        paso("exportar", """
            COPY (SELECT * FROM lago.salidas AT (VERSION => 2) ORDER BY id)
            TO 'publico.parquet' (FORMAT PARQUET);
        """, salida_sql="FROM read_parquet('publico.parquet') ORDER BY id")

        antes = versiones[operaciones[5]["antes"]]["tabla"]["filas"]
        despues = versiones[operaciones[5]["despues"]]["tabla"]["filas"]
        if [f for f in antes if f[1] == "2026-08"] != [f for f in despues if f[1] == "2026-08"]:
            raise RuntimeError("La sustitución modificó agosto")
        if operaciones[-1]["entrega"] != versiones[2]["tabla"]:
            raise RuntimeError("El Parquet no coincide con el snapshot fijado")
        for version, captura in versiones.items():
            if captura["tabla"] is not None:
                historica = resultado(con, f"FROM lago.salidas AT (VERSION => {version}) ORDER BY id")
                if historica != captura["tabla"]:
                    raise RuntimeError(f"El snapshot {version} cambió tras compactar")
        base = {
            "duckdb": duckdb.__version__, "ducklake": "1.1", "csv": CSV,
            "preparacion": "INSTALL ducklake;\nLOAD ducklake;\n" + ADJUNTAR,
            "versiones": versiones, "operaciones": operaciones,
        }
        meta = metadatos(con, versiones)
        parquet = Path(EXPORTACION.name).read_bytes()
        historial = dict(
            escenario="laboratorio/salidas/2026-09/DL752", catalogo="laboratorio",
            tabla="main.salidas", duckdb=base["duckdb"], ducklake=base["ducklake"],
            extension=meta["extension"], fecha=datetime.now(UTC).isoformat(),
            entrada=firma(base), archivos=huellas, lecturas=lecturas, cambios=cambios,
            exportacion=dict(snapshot=3, sql=exportar, sha256=huella(parquet)),
        )
        return base, meta, historial, parquet


def comprobar(base, meta, historial):
    guardada = json.loads(HISTORIAL.read_text(encoding="utf-8"))
    meta["historial"] = firma(guardada)
    for ruta, datos in [(SALIDA, base), (SALIDA.with_name("metadatos.json"), meta)]:
        if firma(json.loads(ruta.read_text(encoding="utf-8"))) != firma(datos):
            raise ValueError(f"Captura incompatible: {ruta.name}")
    datetime.fromisoformat(guardada["fecha"])
    # Los borrados incluyen rutas con UUID nuevos. Sus referencias y posiciones se
    # verifican en la captura base. El CSV y los Parquet de datos sí son reproducibles.
    for nombre in historial["archivos"]:
        if nombre.startswith("borrados-"):
            historial["archivos"][nombre] = guardada["archivos"][nombre]
    historial["fecha"] = guardada["fecha"]
    if huella(EXPORTACION.read_bytes()) != guardada["exportacion"]["sha256"]:
        raise ValueError("La huella del archivo compartido no coincide")
    if firma(guardada) != firma(historial):
        raise ValueError("La evidencia de F4/M4 no coincide con la ejecución nativa")
    with duckdb.connect() as con:
        filas = resultado(con, "FROM read_parquet(?) ORDER BY id", [str(EXPORTACION)])
        if filas != base["versiones"][3]["tabla"]:
            raise ValueError("El archivo compartido no reproduce V3")
    print(f"DuckDB {base['duckdb']} / DuckLake {base['ducklake']} ({meta['extension']}) · "
          "V2, V3, Parquet: 16, 20, 30 · exportación V3 y cambios V2…V5 verificados")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--comprobar", action="store_true")
    args = parser.parse_args()
    directorio = Path.cwd()
    with TemporaryDirectory(prefix="laboratorio-ducklake-") as temporal:
        try:
            os.chdir(temporal)
            captura, catalogo, historial, parquet = grabar()
        finally:
            os.chdir(directorio)
    if args.comprobar:
        comprobar(captura, catalogo, historial)
        raise SystemExit
    HISTORIAL.parent.mkdir(exist_ok=True)
    EXPORTACION.write_bytes(parquet)
    catalogo["historial"] = firma(historial)
    for ruta, datos in [(SALIDA, captura), (SALIDA.with_name("metadatos.json"), catalogo),
                        (HISTORIAL, historial)]:
        ruta.write_text(json.dumps(datos, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
