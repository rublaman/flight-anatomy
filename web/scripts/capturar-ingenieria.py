"""Ensayos aislados de ingeniería. Solo se leen las entregas públicas y la captura de M4."""

import argparse
import hashlib
import json
from contextlib import chdir
from datetime import UTC, datetime
from pathlib import Path
from tempfile import TemporaryDirectory

import duckdb

WEB = Path(__file__).resolve().parents[1]
PUBLICO = WEB / "public"
CAPTURAS = WEB / "src/datos/capturas"
DESTINO = PUBLICO / "capturas/ingenieria.json"
FIRMA = CAPTURAS / "ingenieria.json"


def leer(ruta):
    return json.loads(ruta.read_text(encoding="utf-8"))


def firma(objeto):
    return hashlib.sha256(json.dumps(objeto, ensure_ascii=False, separators=(",", ":")).encode()).hexdigest()


def huella(ruta):
    return hashlib.sha256(Path(ruta).read_bytes()).hexdigest()


# El original se guarda como texto. La proyección tipada nunca reemplaza el mensaje.
AVISOS = [
    {"id": 1, "minutos": 14, "puerta": "A12"},
    {"id": 2, "minutos": 0},
    {"id": 3, "motivo": "WX"},
    {"id": 4, "minutos": "0"},
    {"id": "5", "minutos": 6},
    {"id": 1, "minutos": 12, "puerta": "B04"},
]
TIPAR = """CREATE TABLE originales (n INTEGER PRIMARY KEY, aviso VARCHAR);
INSERT INTO originales SELECT ordinality, aviso
FROM unnest(?::VARCHAR[]) WITH ORDINALITY AS t(aviso, ordinality);
CREATE VIEW tipados AS
WITH campos AS (SELECT n, aviso, aviso::JSON::VARIANT AS v FROM originales)
SELECT n, aviso, variant_typeof(v.id) AS tipo_id,
       variant_typeof(v.minutos) AS tipo_min,
       CASE WHEN tipo_id = 'UINT64' THEN try_cast(v.id AS INTEGER) END AS id,
       CASE WHEN tipo_min = 'UINT64' THEN try_cast(v.minutos AS INTEGER) END AS minutos,
       CASE WHEN id IS NULL OR id <= 0 THEN 'id'
            WHEN v.minutos IS NULL THEN 'NULL'
            WHEN minutos IS NULL THEN 'tipo'
            ELSE 'OK' END AS estado
FROM campos;
CREATE VIEW rechazos AS SELECT * FROM tipados WHERE estado <> 'OK';
CREATE VIEW validos AS SELECT * FROM tipados WHERE estado = 'OK';"""
PREPARAR = """CREATE TABLE salidas (id INTEGER PRIMARY KEY, minutos INTEGER);
INSERT INTO salidas VALUES (1, 10);
CREATE TABLE cambios (id INTEGER, antes INTEGER, despues INTEGER);
CREATE TRIGGER registrar AFTER UPDATE ON salidas
REFERENCING OLD TABLE AS o NEW TABLE AS n
FOR EACH STATEMENT INSERT INTO cambios
SELECT n.id, o.minutos, n.minutos FROM o JOIN n USING (id);
CREATE TABLE candidata (id INTEGER PRIMARY KEY, minutos INTEGER);
INSERT INTO candidata FROM salidas;"""
CLAVES = """SELECT id, count(*) FROM lote GROUP BY id HAVING count(*) > 1;"""
CORREGIR = """MERGE INTO candidata c USING lote l ON c.id = l.id
WHEN MATCHED THEN UPDATE SET minutos = l.minutos;
UPDATE salidas AS s SET minutos = c.minutos
FROM candidata c WHERE s.id = c.id AND s.minutos <> c.minutos;"""
ESTADO = """SELECT s.id, s.minutos, a.antes, a.despues
FROM salidas s LEFT JOIN cambios a USING (id) ORDER BY s.id;"""


def auditar(con):
    mensajes = [json.dumps(a, separators=(",", ":")) for a in AVISOS]
    for sentencia in TIPAR.split(";"):
        if sentencia.strip():
            con.execute(sentencia, [mensajes] if "?" in sentencia else [])
    sql = "SELECT * FROM tipados ORDER BY n;"
    filas = con.execute(sql).fetchall()
    assert [f[1] for f in filas] == mensajes
    assert [f[4:] for f in filas] == [(1, 14, "OK"), (2, 0, "OK"), (3, None, "NULL"),
                                     (4, None, "tipo"), (None, 6, "id"), (1, 12, "OK")]
    assert con.execute("SELECT n FROM rechazos ORDER BY n").fetchall() == [(3,), (4,), (5,)]
    con.execute(PREPARAR)
    inicial = [(1, 10, None, None)]
    aplicada = [(1, 14, 10, 14)]
    casos = []
    for orden, fin in [([1, 6], "ROLLBACK"), ([6, 1], "ROLLBACK"),
                       ([1], "ROLLBACK"), ([1], "COMMIT"), ([1], "COMMIT")]:
        lote = """CREATE OR REPLACE TEMP TABLE lote AS
SELECT id, minutos FROM unnest(?::INTEGER[]) WITH ORDINALITY AS t(n, pos)
JOIN validos USING (n) ORDER BY pos;"""
        con.execute(lote, [orden])
        assert con.execute("SELECT minutos FROM lote").fetchall() == [(AVISOS[n-1]["minutos"],) for n in orden]
        con.execute("BEGIN")
        repetidos = con.execute(CLAVES).fetchall()
        assert repetidos == ([(1, 2)] if len(orden) > 1 else [])
        if not repetidos:
            con.execute(CORREGIR)
        durante = con.execute(ESTADO).fetchall()
        con.execute(fin)
        despues = con.execute(ESTADO).fetchall()
        assert durante == (inicial if repetidos else aplicada)
        assert despues == (inicial if fin == "ROLLBACK" else aplicada)
        assert con.execute("FROM candidata").fetchall() == [despues[0][:2]]
        casos.append(dict(orden=orden, fin=fin, duplicados=repetidos, durante=durante, despues=despues))
    return dict(catalogo=":memory:", snapshot=None, sql=TIPAR + "\n" + sql, parametros=[mensajes], filas=filas,
                auditoria=dict(sql=[PREPARAR, lote, CLAVES, CORREGIR, ESTADO], casos=casos))


COPIA = """ATTACH 'ducklake:ensayo.duckdb' AS copia
(DATA_PATH 'datos/', DUCKLAKE_VERSION '1.1', DATA_INLINING_ROW_LIMIT 0);
BEGIN;
CREATE TABLE copia.salidas (id INTEGER, mes VARCHAR, vuelo VARCHAR, minutos INTEGER);
INSERT INTO copia.salidas SELECT * FROM entrada WHERE mes = '2026-08';
COMMIT;
INSERT INTO copia.salidas SELECT * FROM entrada WHERE mes = '2026-09';"""
ALTERAR = "ALTER TABLE copia.salidas ADD COLUMN viento_kt INTEGER;"
OBSERVAR = "UPDATE copia.salidas SET viento_kt = 0 WHERE id = 1;"
COMPACTAR = "CALL ducklake_merge_adjacent_files('copia', 'salidas');"
PREVER = "SELECT snapshot_id FROM ducklake_expire_snapshots('copia', versions => [2], dry_run => true);"
INVENTARIO = """SELECT data_file, delete_file FROM ducklake_list_files(
    'copia', 'salidas', snapshot_version => ?);"""


def mantener(con, base):
    con.execute("INSTALL ducklake; LOAD ducklake")
    extension, = con.execute("SELECT extension_version FROM duckdb_extensions() WHERE extension_name='ducklake'").fetchone()
    entrada = base["versiones"]["5"]["tabla"]["filas"]
    crear = "CREATE TEMP TABLE entrada (id INTEGER PRIMARY KEY, mes VARCHAR, vuelo VARCHAR, minutos INTEGER);"
    insertar = "INSERT INTO entrada VALUES (?, ?, ?, ?);"
    con.execute(crear)
    con.executemany(insertar, entrada)
    con.execute(COPIA)
    nombres, archivos = {}, {}

    def alias(ruta):
        if not ruta:
            return None
        if ruta not in nombres:
            nombre = f"F{len(nombres)+1}"
            nombres[ruta] = nombre
            archivos[nombre] = huella(ruta)
        return nombres[ruta]

    def leer_version(v):
        sql = f"SELECT * FROM copia.salidas AT (VERSION => {v}) ORDER BY id;"
        res = con.execute(sql)
        columnas = [[c[0], str(c[1])] for c in res.description]
        filas = res.fetchall()
        inventario = con.execute(INVENTARIO, [v]).fetchall()
        # Los nombres físicos son UUID. Asignar alias estables según sus claves.
        referencias = []
        for datos, borrados in sorted(inventario, key=lambda par: con.execute(
                "SELECT list(id ORDER BY id) FROM read_parquet(?)", [par[0]]).fetchone()):
            if borrados:
                posiciones = con.execute("SELECT pos FROM read_parquet(?)", [borrados]).fetchall()
                assert posiciones == [(0,)]
                assert con.execute("SELECT id FROM read_parquet(?) LIMIT 1", [datos]).fetchone() == (1,)
            referencias.append([alias(datos), alias(borrados)])
        referencias.sort()
        assert [list(f[:4]) for f in filas] == entrada and len(filas) == 4
        if v >= 3:
            assert [f[4] for f in filas] == ([None]*4 if v == 3 else [0, None, None, None])
        return dict(version=v, sql=sql, columnas=columnas, filas=filas, archivos=referencias)

    versiones = [leer_version(2)]
    for v, sql in enumerate([ALTERAR, OBSERVAR, COMPACTAR], 3):
        con.execute(sql)
        versiones.append(leer_version(v))
    assert versiones[-2]["filas"] == versiones[-1]["filas"]
    assert [len(v["archivos"]) for v in versiones] == [2, 2, 3, 2]
    assert versiones[0]["archivos"] == versiones[1]["archivos"]
    assert [len(v["columnas"]) for v in versiones] == [4, 5, 5, 5]
    antes = con.execute("SELECT snapshot_id FROM copia.snapshots() ORDER BY 1").fetchall()
    prevision = con.execute(PREVER).fetchall()
    assert [f[0] for f in prevision] == [2]
    assert con.execute("SELECT snapshot_id FROM copia.snapshots() ORDER BY 1").fetchall() == antes
    releidas = [leer_version(v) for v in range(2, 6)]
    for a, b in zip(versiones, releidas, strict=True):
        assert a["filas"] == b["filas"] and a["columnas"] == b["columnas"]
    return dict(ducklake="1.1", extension=extension, catalogo="copia", entrada=firma(base),
                sql=[crear, insertar, COPIA, ALTERAR, OBSERVAR, COMPACTAR, INVENTARIO, PREVER],
                parametros=entrada, archivos=archivos, versiones=versiones,
                prevision=[2], relectura=[v["archivos"] for v in releidas])


ELEGIBLES = """CREATE TEMP VIEW elegibles AS
SELECT id_vuelo, day(dof) AS dia, aerolinea || numero AS vuelo,
       tierra_salida_us AS s, aire_us AS a, tierra_llegada_us AS l
FROM read_parquet('vuelos.parquet')
WHERE origen = 'JFK' AND destino = 'LAX'
  AND dof >= DATE '2026-09-01' AND dof < DATE '2026-10-01'
  AND tierra_salida_us IS NOT NULL AND aire_us IS NOT NULL
  AND tierra_llegada_us IS NOT NULL;"""
# El multiplicador deja espacio para un desempate único antes del corte de tres.
VECINOS = """WITH objetivo AS (
  SELECT * FROM elegibles WHERE vuelo = 'DL752' AND dia = ?
), candidatos AS (
  SELECT *, row_number() OVER (ORDER BY id_vuelo) AS orden,
         count(*) OVER () + 1 AS escala
  FROM elegibles WHERE id_vuelo <> (SELECT id_vuelo FROM objetivo)
)
SELECT c.id_vuelo, c.dia, c.vuelo, c.s, c.a, c.l,
       abs(o.s-c.s) AS salida, abs(o.a-c.a) AS aire, abs(o.l-c.l) AS llegada
FROM objetivo o INNER JOIN candidatos c NEAREST 3
BY DISTANCE ((abs(o.s-c.s) + abs(o.a-c.a) + abs(o.l-c.l)) * c.escala + c.orden)
ORDER BY salida + aire + llegada, c.id_vuelo;"""


def similares(con):
    manifiesto = leer(Path("manifest.json"))
    sha = huella("vuelos.parquet")
    assert manifiesto["archivos"]["vuelos.parquet"]["sha256"] == sha
    assert manifiesto["version"] == 3 and manifiesto["snapshots"]["id"] == 7
    assert manifiesto["ruta"] == {"origen": "JFK", "destino": "LAX"}
    assert manifiesto["ventana"]["inicio_inclusivo"] == "2026-09-01"
    assert manifiesto["ventana"]["fin_exclusivo"] == "2026-10-01"
    con.execute(ELEGIBLES)
    vuelos = con.execute("FROM elegibles").fetchall()
    assert len(vuelos) == len({f[0] for f in vuelos}) == 869
    casos = []
    for dia in (18, 25):
        objetivo, = [f for f in vuelos if f[1:3] == (dia, "DL752")]
        vecinos = con.execute(VECINOS, [dia]).fetchall()

        def distancia(f):
            return tuple(abs(a - b) for a, b in zip(objetivo[3:], f[3:], strict=True))

        otros = [f for f in vuelos if f[0] != objetivo[0]]
        orden = sorted(otros, key=lambda f: (sum(distancia(f)), f[0]))
        assert vecinos == [f + distancia(f) for f in orden[:3]]
        casos.append(dict(dia=dia, objetivo=objetivo, vecinos=vecinos))
    # Empate en el corte, orden inverso y exclusiones de ruta, límites y NULL.
    con.execute("CREATE TABLE prueba AS FROM read_parquet('vuelos.parquet') LIMIT 0")
    con.execute("DROP VIEW elegibles")
    con.execute(ELEGIBLES.replace("read_parquet('vuelos.parquet')", "prueba"))
    for sentido in ["ASC", "DESC"]:
        con.execute("DELETE FROM prueba")
        con.execute(f"""INSERT INTO prueba BY NAME
            SELECT id AS id_vuelo, 'DL' AS aerolinea, '752' AS numero,
              IF(id='X','LAX','JFK') AS origen, IF(id='X','JFK','LAX') AS destino,
              CASE id WHEN 'O' THEN DATE '2026-09-18' WHEN 'Y' THEN DATE '2026-10-01'
                      WHEN 'Z' THEN DATE '2026-08-31' ELSE DATE '2026-09-01' END AS dof,
              IF(id = 'N',NULL,1) AS aire_us, 2 AS tierra_llegada_us,
              IF(id IN ('A','B','C','D'),4,3) AS tierra_salida_us
            FROM unnest(['A','B','C','D','O','X','Y','Z','N']) t(id) ORDER BY id {sentido}""")
        assert [f[0] for f in con.execute(VECINOS, [18]).fetchall()] == ["A", "B", "C"]
    return dict(catalogo=manifiesto["id_catalogo"], snapshot=7, sha256=sha, elegibles=len(vuelos),
                sql=ELEGIBLES + "\n" + VECINOS, casos=casos)


def generar():
    with TemporaryDirectory(prefix="ingenieria-") as carpeta, chdir(carpeta), duckdb.connect() as con:
        con.execute("SET threads=1")
        avisos = auditar(con)
        copia = mantener(con, leer(CAPTURAS / "laboratorio-ducklake.json"))
    with chdir(PUBLICO / "datos"), duckdb.connect() as con:
        vuelos = similares(con)
    return dict(escenario="ingenieria/2026-09", fecha=datetime.now(UTC).isoformat(),
                duckdb=duckdb.__version__, avisos=avisos, copia=copia, similares=vuelos)


def comprobar(datos):
    previa = leer(DESTINO)
    assert firma(previa) == leer(FIRMA)["sha256"]
    datetime.fromisoformat(previa["fecha"])
    datos["fecha"] = previa["fecha"]
    # Los Parquet de borrado contienen el UUID efímero del fichero de datos.
    for version in datos["copia"]["versiones"]:
        for _, borrado in version["archivos"]:
            if borrado:
                datos["copia"]["archivos"][borrado] = previa["copia"]["archivos"][borrado]
    assert firma(datos) == firma(previa), "La captura de ingeniería difiere del ensayo nativo"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--comprobar", action="store_true")
    datos = generar()
    if parser.parse_args().comprobar:
        comprobar(datos)
    else:
        for ruta, contenido in [(DESTINO, datos), (FIRMA, {"sha256": firma(datos)})]:
            ruta.write_text(json.dumps(contenido, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"DuckDB {datos['duckdb']} / DuckLake {datos['copia']['ducklake']} · "
          "VARIANT, MERGE, trigger, rollback, esquema, compactación, previsión y NEAREST verificados")
