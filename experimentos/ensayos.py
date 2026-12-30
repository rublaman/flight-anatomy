"""Ejecutar desde la raíz con uv run --project experimentos --locked python experimentos/ensayos.py."""

import argparse
import hashlib
import json
import os
import platform
import secrets
import shutil
import subprocess
import sys
from contextlib import chdir
from datetime import UTC, datetime
from importlib.metadata import version
from pathlib import Path
from tempfile import TemporaryDirectory

import duckdb

AQUI = Path(__file__).resolve().parent
WEB = AQUI.parent / "web"
PUBLICO = WEB / "public"
GUIA = WEB / "src/sql/guia"
SELLOS = WEB / "src/datos/capturas/arquitecturas.json"


def leer(ruta):
    return json.loads(ruta.read_text(encoding="utf-8"))


def huella(ruta):
    return hashlib.sha256(ruta.read_bytes()).hexdigest()


def copiar(destino, meses, nombres):
    entradas = []
    for mes in meses:
        carpeta = "" if mes == "2026-09" else mes + "/"
        origen = PUBLICO / "datos" / carpeta
        m = leer(origen / "manifest.json")
        assert m["version"] == 3 and m["ruta"] == {"origen": "JFK", "destino": "LAX"}
        assert m["ventana"]["inicio_inclusivo"] == mes + "-01"
        assert m["ventana"]["fin_exclusivo"] == {"2026-08": "2026-09-01", "2026-09": "2026-10-01"}[mes]
        assert m["snapshots"]["id"] == {"2026-08": 13, "2026-09": 7}[mes] and m["id_catalogo"]
        archivos = {}
        for nombre in nombres:
            archivo = nombre + ".parquet"
            copia = destino / (mes + "-" + archivo)
            shutil.copyfile(origen / archivo, copia)
            archivos[archivo] = huella(copia)
            assert archivos[archivo] == m["archivos"][archivo]["sha256"]
        entradas.append(dict(mes=mes, carpeta=carpeta, catalogo=m["id_catalogo"],
                             snapshot=m["snapshots"]["id"], archivos=archivos))
    return entradas


def extension(con, nombre):
    con.execute(f"INSTALL {nombre}; LOAD {nombre}")
    return con.execute("select extension_version from duckdb_extensions() where extension_name=?", [nombre]).fetchone()[0]


def quack(tmp):
    entradas = copiar(tmp, ["2026-09"], ["vuelos"])
    casos = []
    with duckdb.connect() as servidor:
        revision = extension(servidor, "quack")
        servidor.execute("create table vuelos as from read_parquet(?)", [str(tmp / "2026-09-vuelos.parquet")])
        # El token es efímero. Solo se conserva la longitud de los cuerpos HTTP.
        uri, _, token = servidor.execute("call quack_serve('quack:127.0.0.1:0', token=?)", [secrets.token_hex(32)]).fetchone()
        try:
            assert uri.startswith("quack:127.0.0.1:")
            for archivo, esperado in [("fases", (2, 118, 105)), ("fases-mes", (30, 1086, 105))]:
                base = (GUIA / f"guia-{archivo}.sql").read_text(encoding="utf-8").strip().rstrip(";")
                base = base.replace("read_parquet('vuelos.parquet')", "vuelos")
                sql = f"SELECT count(*) AS vuelos, sum(salida)::BIGINT AS minutos, max(salida)::BIGINT AS mayor\nFROM (\n{base}\n) par"
                local = servidor.execute(sql).fetchall()
                assert local == [esperado]
                clientes = []
                for _ in range(2):
                    clientes.append(consultar(uri, token, sql, local))
                casos.append(dict(sql=sql, local=local, clientes=clientes))
        finally:
            servidor.execute("call quack_stop(?)", [uri])
            assert not servidor.execute("from quack_server_list()").fetchall()
    return dict(entradas=entradas, extension=revision, casos=casos, cerrado=True)


def consultar(uri, token, sql, local):
    with duckdb.connect() as cliente:
        cliente.execute("load quack; call enable_logging(['HTTP', 'Quack'], level='debug')")
        assert not cliente.execute("show tables").fetchall()
        filas = cliente.execute("from quack_query(?, ?, token=?)", [uri, sql, token]).fetchall()
        assert filas == local
        enviadas = cliente.execute("""select query from duckdb_logs_parsed('Quack')
            where message_type='PREPARE_REQUEST'""").fetchall()
        assert enviadas == [(sql,)]
        cuerpos = cliente.execute("""select request.request_body_length,
            response.headers['Content-Length']::bigint
            from duckdb_logs_parsed('HTTP') where response.status='OK_200'""").fetchall()
        assert len(cuerpos) >= 2 and all(subida and bajada for subida, bajada in cuerpos)
        return dict(filas=filas, solicitudes=len(cuerpos),
                    envio=sum(x for x, _ in cuerpos), recibido=sum(y for _, y in cuerpos))


def dbt(tmp):
    entradas = copiar(tmp, ["2026-08", "2026-09"], ["vuelos", "hitos"])
    proyecto = tmp / "dbt"
    shutil.copytree(AQUI / "dbt", proyecto)
    bd = proyecto / "piloto.duckdb"
    with duckdb.connect(str(bd)) as con:
        for nombre in ["vuelos", "hitos"]:
            con.execute(f"create table origen_{nombre} as from read_parquet(?)", [str(tmp / f"*-{nombre}.parquet")])

    def ejecutar(accion, fallos=False):
        dbt_cli = Path(sys.executable).parent / ("dbt.exe" if os.name == "nt" else "dbt")
        resultado = subprocess.run([dbt_cli, accion, "--profiles-dir", ".", "--no-use-colors"],
            cwd=proyecto, env={**os.environ, "DBT_SEND_ANONYMOUS_USAGE_STATS": "false"},
            capture_output=True, timeout=120)
        if resultado.returncode != int(fallos):
            raise RuntimeError((resultado.stdout + resultado.stderr).decode(errors="replace")[-2000:])
        return leer(proyecto / "target/run_results.json")["results"]

    def construir():
        resultados = ejecutar("build")
        assert len(resultados) == 6 and all(r["status"] in ["success", "pass"] for r in resultados)
        with duckdb.connect(str(bd), read_only=True) as con:
            real = con.execute("select * from duraciones order by id_vuelo").fetchall()
            esperado = con.execute("""select id_vuelo, dof, tierra_salida_us, aire_us, tierra_llegada_us
                from origen_vuelos order by id_vuelo""").fetchall()
            assert real == esperado
            resumen = con.execute("""select strftime(dof, '%Y-%m'), count(*), count(tierra_salida_us),
                count(aire_us), count(tierra_llegada_us) from duraciones group by 1 order by 1""").fetchall()
            assert resumen == [("2026-08", 916, 876, 876, 876), ("2026-09", 874, 869, 869, 869)]
            # El total puede coincidir si un hito repetido compensa otro ausente.
            hitos = con.execute("select id_vuelo, tipo_hito from hitos").fetchall()
            tipos = ("salida_puerta", "despegue", "aterrizaje", "llegada_puerta")
            assert len(hitos) == 4 * len(real)
            assert set(hitos) == {(fila[0], tipo) for fila in real for tipo in tipos}
        return resumen

    inicial = construir()
    nodos = leer(proyecto / "target/manifest.json")["nodes"]
    grafo = {n["name"]: sorted(dep.split(".")[-1] for dep in n["depends_on"]["nodes"])
             for n in nodos.values() if n["resource_type"] == "model"}
    assert grafo == {"preparacion": [], "hitos": ["preparacion"], "duraciones": ["hitos", "preparacion"]}
    # Solo se alteran las tablas materializadas del ensayo. La segunda construcción las reemplaza.
    with duckdb.connect(str(bd)) as con:
        con.execute("insert into preparacion from preparacion order by id_vuelo limit 1")
        con.execute("insert into hitos (id_vuelo, tipo_hito) values ('sin_vuelo', 'despegue')")
    pruebas = ejecutar("test", True)
    assert sorted(r["status"] for r in pruebas) == ["fail", "fail", "pass"]
    errores = {r["unique_id"].split(".")[2]: r["failures"] for r in pruebas if r["status"] == "fail"}
    assert errores == {"clave_repetida": 1, "hito_huerfano": 1}
    repeticion = construir()
    assert repeticion == inicial
    sql = {n["name"]: n["raw_code"] for n in nodos.values()}
    return dict(entradas=entradas, adaptador=version("dbt-duckdb"), core=version("dbt-core"), grafo=grafo,
                inicial=inicial, errores=errores, repeticion=repeticion, sql=sql)


def frozen(tmp):
    entradas = copiar(tmp, ["2026-09"], ["vuelos"])
    sql = """ATTACH 'ducklake:copia.duckdb' AS copia
(DATA_PATH 'datos/', DUCKLAKE_VERSION '1.1', DATA_INLINING_ROW_LIMIT 0);
CREATE TABLE copia.vuelos AS FROM read_parquet('2026-09-vuelos.parquet');
DETACH copia;"""
    with chdir(tmp), duckdb.connect() as con:
        revision = extension(con, "ducklake")
        con.execute(sql)
        con.execute("attach 'ducklake:copia.duckdb' as copia (read_only)")
        assert con.execute("select count(*) from copia.vuelos").fetchone() == (874,)
        snapshot = con.execute("select max(snapshot_id) from copia.snapshots()").fetchone()[0]
    archivos = {p.relative_to(tmp).as_posix(): huella(p) for p in [tmp / "copia.duckdb", *tmp.glob("datos/**/*.parquet")]}
    assert len(archivos) == 2
    subprocess.run(["node", "scripts/probar-frozen.mjs", tmp], cwd=WEB, check=True, timeout=150)
    resultado = leer(tmp / "wasm.json")
    return dict(entradas=entradas, sql=sql, extension=revision, formato="1.1", snapshot=snapshot,
                archivos=archivos, **resultado)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    ensayos = {"frozen": frozen, "quack": quack, "dbt": dbt}
    parser.add_argument("--solo", choices=ensayos)
    parser.add_argument("--guardar", action="store_true", help="Actualizar las capturas públicas tras verificar el ensayo")
    args = parser.parse_args()
    assert duckdb.__version__ == "2.0.1"
    for nombre, ensayo in ensayos.items():
        if args.solo and args.solo != nombre:
            continue
        with TemporaryDirectory(prefix="piloto-" + nombre) as temp:
            datos = dict(escenario=nombre, fecha=datetime.now(UTC).isoformat(), python=platform.python_version(),
                         duckdb=duckdb.__version__, **ensayo(Path(temp)))
        print(nombre, {k: v for k, v in datos.items() if k not in ("sql", "entradas", "archivos")})
        if args.guardar:
            ruta = PUBLICO / "capturas" / (nombre + ".json")
            ruta.write_text(json.dumps(datos, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
            sellos = leer(SELLOS) if SELLOS.exists() else {}
            sellos[nombre] = huella(ruta)
            SELLOS.write_text(json.dumps(sellos, indent=2, sort_keys=True) + "\n", encoding="utf-8")
