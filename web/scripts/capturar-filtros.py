"""Compara filtros en el mismo catálogo y snapshot que el explorador de Arquitectura."""

import json
from pathlib import Path

import duckdb

SRC = Path(__file__).resolve().parents[1] / "src"
CATALOGO = SRC.parents[1] / "data/lake/catalog.duckdb"
ORIGEN = "origen = 'JFK'"
FECHA = "dof = DATE '2026-09-25'"
FILTROS = {
    "origen": ORIGEN,
    "fecha": FECHA,
    "ambos": f"{ORIGEN}\n  AND {FECHA}",
    "alguno": f"{ORIGEN}\n   OR {FECHA}",
}


def operadores(nodos):
    for nodo in nodos:
        yield nodo
        yield from operadores(nodo.get("children", []))


def capturar(con):
    perfil = json.loads((SRC / "datos/piloto/perfil-lago.json").read_text(encoding="utf-8"))
    snapshot = perfil["snapshot"]
    if snapshot != 13:
        raise ValueError("Revisa los filtros y la distribución de rutas antes de cambiar de snapshot")
    con.execute("LOAD ducklake")
    ruta = CATALOGO.as_posix().replace("'", "''")
    con.execute(f"ATTACH 'ducklake:{ruta}' AS lago (READ_ONLY, SNAPSHOT_VERSION {snapshot})")
    catalogo, = con.execute("SELECT id_catalogo FROM lago.identidad").fetchone()
    if catalogo != perfil["catalogo"]:
        raise ValueError("El catálogo no corresponde al inventario de Arquitectura")
    formato, = con.execute("SELECT value FROM lago.options() WHERE option_name = 'version'").fetchone()
    extension, = con.execute("""
        SELECT extension_version FROM duckdb_extensions() WHERE extension_name = 'ducklake'
    """).fetchone()

    tabla = f"lago.vuelos AT (VERSION => {snapshot})"
    archivos = {}
    rutas = {}
    for archivo, origen, destino, mes, filas in con.execute(f"""
        SELECT filename, origen, destino, strftime(dof, '%Y-%m'), count(*)
        FROM {tabla} GROUP BY ALL ORDER BY origen, destino, 4
    """).fetchall():
        ruta = f"{origen} → {destino}"
        meses = rutas.setdefault(ruta, {})
        if archivo in archivos or mes in meses:
            raise ValueError("Se esperaba un Parquet por ruta y mes")
        meses[mes] = archivos[archivo] = {"filas": filas}
    if len(rutas) != 6 or any(set(meses) != {"2026-08", "2026-09"} for meses in rutas.values()):
        raise ValueError("Faltan rutas o meses en la captura")
    if {Path(f).name: a["filas"] for f, a in archivos.items()} != {
        a["nombre"]: a["filas"] for a in perfil["archivos"]
    }:
        raise ValueError("Los archivos difieren del inventario de Arquitectura")

    consultas = {}
    for clave, filtro in FILTROS.items():
        fuente = f"FROM {tabla}\nWHERE {filtro}"
        sql = f"SELECT count(*)\n{fuente};"
        total, = con.execute(sql).fetchone()
        plan = con.execute("EXPLAIN (ANALYZE, FORMAT JSON) " + sql).fetchone()[1]
        lectura, = (op for op in operadores(json.loads(plan)["operator"]) if op["name"] == "DUCKLAKE_SCAN")
        leidos = int(lectura["extra_info"]["Total Files Read"])
        # El plan puede abreviar la lista de nombres. Cada archivo con aciertos
        # tuvo que leerse, pero solo podemos identificar todos si cuadran ambos recuentos.
        por_archivo = dict(con.execute(f"SELECT filename, count(*) {fuente} GROUP BY filename").fetchall())
        if leidos != len(por_archivo) or sum(por_archivo.values()) != total or not por_archivo.keys() <= archivos.keys():
            raise ValueError(f"No se pueden identificar todos los archivos leídos con {clave}")
        for archivo, datos in archivos.items():
            datos[clave] = por_archivo.get(archivo, 0)
        consultas[clave] = {"sql": sql, "leidos": leidos, "salida_lector": lectura["intermediate_rows"], "total": total}
    return {
        "catalogo": catalogo, "snapshot": snapshot, "motor": duckdb.__version__,
        "formato": formato, "extension": extension, "consultas": consultas, "rutas": rutas,
    }


if __name__ == "__main__":
    with duckdb.connect() as conexion:
        resultado = capturar(conexion)
    (SRC / "datos/piloto/filtros-lago.json").write_text(json.dumps(resultado, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
