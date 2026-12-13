import csv
import hashlib
import io
import json
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

import duckdb

from flight_anatomy.adsb import Punto, fase_aire, fase_tierra
from flight_anatomy.exportar import exportar
from flight_anatomy.fuentes import COLUMNAS_BTS, COLUMNAS_METAR, Entrada, huella, metar_importado
from flight_anatomy.lago import conectar, publicar
from flight_anatomy.modelo import preparar, recuentos
from flight_anatomy.pilot import cargar
from flight_anatomy.rutas import Ventana


DL18 = {
    "FlightDate": "2026-09-18", "Origin": "JFK", "Dest": "LAX",
    "Reporting_Airline": "DL", "DOT_ID_Reporting_Airline": "19790",
    "Flight_Number_Reporting_Airline": "752", "Tail_Number": "N833MH",
    "CRSDepTime": "2035", "CRSArrTime": "2343", "CRSElapsedTime": "368.00",
    "DepTime": "2116", "WheelsOff": "2129", "WheelsOn": "2328", "ArrTime": "2338",
    "DepDelay": "41.00", "ArrDelay": "-5.00", "Cancelled": "0.00", "Diverted": "0.00",
    "TaxiOut": "13.00", "AirTime": "299.00", "TaxiIn": "10.00", "ActualElapsedTime": "322.00",
}
DL25 = {
    **DL18, "FlightDate": "2026-09-25", "DepTime": "2033", "WheelsOff": "2218",
    "WheelsOn": "0024", "ArrTime": "0032", "DepDelay": "-2.00", "ArrDelay": "49.00",
    "TaxiOut": "105.00", "AirTime": "306.00", "TaxiIn": "8.00", "ActualElapsedTime": "419.00",
}


def texto_csv(columnas, filas):
    salida = io.StringIO(newline="")
    escritor = csv.DictWriter(salida, fieldnames=sorted(columnas))
    escritor.writeheader()
    escritor.writerows(filas)
    return salida.getvalue()


class PilotoBtsTest(unittest.TestCase):
    def setUp(self):
        temporal = TemporaryDirectory()
        self.addCleanup(temporal.cleanup)
        self.datos = Path(temporal.name)

    def bts(self, filas):
        archivo = self.datos / "bts.csv"
        archivo.write_text(texto_csv(COLUMNAS_BTS, filas), encoding="utf-8", newline="")
        return archivo

    def zip(self, nombre, filas):
        archivo = self.datos / nombre
        with ZipFile(archivo, "w") as zip:
            zip.writestr("bts.csv", texto_csv(COLUMNAS_BTS, filas))
        return archivo

    def metar(self, nombre, filas):
        archivo = self.datos / nombre
        archivo.write_text(texto_csv(COLUMNAS_METAR, filas), encoding="utf-8", newline="")
        return Entrada(metar_importado(archivo), archivo, huella(archivo))

    def test_ventana_y_medianoche_conservan_duraciones_y_cobertura(self):
        parcial = {**DL18, "FlightDate": "2026-09-19", "WheelsOn": ""}
        cancelado = {**DL18, "FlightDate": "2026-09-17", "Cancelled": "1.00"}
        bts = self.bts([DL18, DL18, DL25, parcial, cancelado,
                        {**DL18, "FlightDate": "2026-09-27"},
                        {**DL18, "Origin": "LAX", "Dest": "JFK"}])
        with duckdb.connect() as c:
            preparar(c, bts, [])
            perfil = recuentos(c, "piloto_")
            self.assertEqual((perfil["vuelos"], perfil["operados"], perfil["vuelos_comparables"]), (4, 3, 2))
            self.assertEqual((perfil["hitos"], perfil["duraciones"]), (16, 12))
            self.assertEqual(c.execute("""
                SELECT strftime(to_timestamp(instante_utc_us / 1000000), '%Y-%m-%d %H:%M')
                FROM piloto_hitos h JOIN piloto_vuelos v USING (id_vuelo)
                WHERE v.dof = DATE '2026-09-25' AND tipo_hito = 'llegada_puerta'
            """).fetchone()[0], "2026-09-26 07:32")
            self.assertEqual(c.execute("""
                SELECT fase, estado, duracion_us / 60000000
                FROM piloto_duraciones d JOIN piloto_vuelos v USING (id_vuelo)
                WHERE v.dof = DATE '2026-09-19' ORDER BY fase
            """).fetchall(), [("aire", "ausente", None), ("tierra_llegada", "ausente", None),
                               ("tierra_salida", "ok", 13.0)])

    def test_aborta_ante_un_id_bts_con_dos_versiones(self):
        with duckdb.connect() as c:
            bts = self.bts([DL18, {**DL18, "Tail_Number": "N12345"}])
            with self.assertRaisesRegex(ValueError, "contradictorias"):
                preparar(c, bts, [])

    def test_medianoche_2400_y_orden_temporal_invalido(self):
        medianoche = {
            **DL18, "DepTime": "2400", "WheelsOff": "0000", "DepDelay": "205.00",
            "WheelsOn": "0150", "ArrTime": "0200", "ArrDelay": "137.00",
            "TaxiOut": "0.00", "AirTime": "290.00", "ActualElapsedTime": "300.00",
        }
        anterior_al_despegue = {**medianoche, "FlightDate": "2026-09-19", "WheelsOn": "1850"}
        with duckdb.connect() as c:
            preparar(c, self.bts([medianoche, anterior_al_despegue]), [])
            filas = c.execute("""
                SELECT v.dof::VARCHAR, d.fase, d.estado, d.duracion_us / 60000000
                FROM piloto_duraciones d JOIN piloto_vuelos v USING (id_vuelo)
                WHERE (v.dof = DATE '2026-09-18' AND fase = 'tierra_salida')
                    OR (v.dof = DATE '2026-09-19' AND fase = 'aire')
                ORDER BY v.dof
            """).fetchall()
            self.assertEqual(filas, [
                ("2026-09-18", "tierra_salida", "ok", 0.0),
                ("2026-09-19", "aire", "orden_invalido", None),
            ])

    def test_conflictos_de_duracion_y_observacion_meteorologica(self):
        bts = self.bts([{**DL25, "AirTime": "307.00"}])
        jfk = {"station": "JFK", "valid": "2026-09-26 01:51",
               "metar": "KJFK 260151Z 04026G38KT 9SM -RA BKN110", "gust": "38"}
        futuro = {**jfk, "valid": "2026-09-26 02:19", "metar": "KJFK 260219Z 04012KT 10SM"}
        lax = {"station": "LAX", "valid": "2026-09-26 07:24", "metar": "KLAX 260724Z 20004KT 10SM"}
        metar = [
            self.metar("a.csv", [jfk, futuro, lax]),
            self.metar("b.csv", [jfk, {**lax, "metar": "KLAX 260724Z 22003KT 10SM"}]),
        ]
        with duckdb.connect() as c:
            preparar(c, bts, metar)
            self.assertEqual(c.execute("""
                SELECT estado, duracion_us FROM piloto_duraciones WHERE fase = 'aire'
            """).fetchone(), ("inconsistente", None))
            self.assertEqual(c.execute("""
                SELECT estado_meteo, racha_kt FROM piloto_hitos WHERE tipo_hito = 'despegue'
            """).fetchone(), ("ok", 38.0))
            self.assertEqual(c.execute("""
                SELECT estado_meteo, metar FROM piloto_hitos WHERE tipo_hito = 'aterrizaje'
            """).fetchone(), ("ambiguo", None))

    def test_repite_reemplaza_relee_snapshot_y_revierte_un_fallo(self):
        archivo = self.zip("primero.zip", [DL18, DL25])
        primero = cargar(self.datos, archivo, [], {})
        repetido = cargar(self.datos, archivo, [], {})
        self.assertTrue(repetido["reutilizado"])
        self.assertEqual(repetido["snapshot"], primero["snapshot"])
        segundo = cargar(self.datos, self.zip("segundo.zip", [DL25]), [], {})
        self.assertGreater(segundo["snapshot"], primero["snapshot"])
        self.assertEqual(segundo["vuelos"], 1)

        with duckdb.connect() as c:
            preparar(c, self.bts([DL18, DL25]), [])
            c.execute("DELETE FROM piloto_hitos WHERE tipo_hito = 'despegue'")
            with self.assertRaisesRegex(ValueError, "cuatro hitos"):
                publicar(c, self.datos, "lote-defectuoso", "revision", [])

        for lote in (primero, segundo):
            entrega = exportar(self.datos, lote["snapshot"])
            manifiesto = json.loads((entrega / "manifest.json").read_bytes())
            self.assertEqual(manifiesto["recuentos"]["vuelos"], lote["vuelos"])
            self.assertEqual(manifiesto["snapshots"]["id"], lote["snapshot"])
            self.assertEqual(set(manifiesto["archivos"]), {"vuelos.parquet", "hitos.parquet"})
            for nombre, archivo in manifiesto["archivos"].items():
                self.assertEqual(hashlib.sha256((entrega / nombre).read_bytes()).hexdigest(), archivo["sha256"])
            self.assertEqual(exportar(self.datos, lote["snapshot"]), entrega)

        with duckdb.connect() as c:
            conectar(c, self.datos)
            self.assertEqual(c.execute("SELECT id FROM lago.current_snapshot()").fetchone()[0],
                             segundo["snapshot"])
            self.assertEqual(c.execute("SELECT dof::VARCHAR FROM lago.vuelos").fetchall(),
                             [("2026-09-25",)])

    def test_adsb_separa_datos_insuficientes_de_movimiento(self):
        seg = 1_000_000
        puntos = [Punto(n * seg, "ground", v, True, "") for n, v in ((0, 0), (10, 1), (20, 7), (30, 8), (75, 8))]
        self.assertEqual([x[2] for x in fase_tierra(puntos, 0, 80 * seg)],
                         [10 * seg, 10 * seg, 60 * seg])
        self.assertEqual(fase_aire(puntos, 0, 80 * seg),
                         [("sin_clasificar", "sin_clasificar", 80 * seg, 0, 80 * seg)])

    def test_mes_y_sentido_se_reprocesan_de_forma_independiente(self):
        septiembre = Ventana.mensual("JFK-LAX", "2026-09")
        inversa = Ventana.mensual("LAX-JFK", "2026-09")
        octubre = Ventana.mensual("JFK-LAX", "2026-10")
        regreso = {
            **DL18, "Origin": "LAX", "Dest": "JFK", "CRSArrTime": "0443", "CRSElapsedTime": "308",
            "WheelsOn": "0428", "ArrTime": "0438", "AirTime": "239", "ActualElapsedTime": "262",
        }
        inicial = cargar(self.datos, self.zip("piloto.zip", [DL18, DL25]), [], {})
        cargar(self.datos, self.zip("regreso.zip", [regreso]), [], {}, inversa)
        cargar(self.datos, self.zip("octubre.zip", [{**DL18, "FlightDate": "2026-10-01"}]), [], {}, octubre)
        regreso_puerta = {
            **DL25, "FirstDepTime": "1940", "TotalAddGTime": "25.00", "LongestAddGTime": "15.00",
            "CarrierDelay": "0.00", "LateAircraftDelay": "17.00",
        }
        revision_zip = self.zip("septiembre.zip", [
            regreso_puerta, regreso_puerta,
            {**DL18, "FlightDate": "2026-09-01", "Cancelled": "1"},
            {**DL18, "FlightDate": "2026-09-30", "Diverted": "1"},
            {**DL18, "FlightDate": "2026-09-02", "WheelsOn": ""},
            {**DL18, "FlightDate": "2026-10-01"},
        ])
        revision = cargar(self.datos, revision_zip, [], {}, septiembre)
        repetida = cargar(self.datos, revision_zip, [], {}, septiembre)
        self.assertEqual((revision["vuelos"], revision["operados"], revision["vuelos_comparables"]), (4, 2, 1))
        self.assertEqual((revision["cancelados"], revision["desviados"]), (1, 1))
        self.assertEqual(revision["cobertura_fases"]["tierra_salida"]["validas"], 2)
        self.assertEqual(revision["cobertura_fases"]["aire"]["estados"]["ausente"], 1)
        self.assertEqual(revision["cobertura_fases"]["aire"]["estados"]["no_aplica"], 2)
        self.assertTrue(repetida["reutilizado"])
        self.assertEqual(repetida["snapshot"], revision["snapshot"])

        with duckdb.connect() as c:
            conectar(c, self.datos, revision["snapshot"])
            self.assertEqual(c.execute("""
                SELECT origen, destino, dof::VARCHAR FROM lago.vuelos ORDER BY 1, 2, 3
            """).fetchall(), [
                ("JFK", "LAX", "2026-09-01"), ("JFK", "LAX", "2026-09-02"), ("JFK", "LAX", "2026-09-25"),
                ("JFK", "LAX", "2026-09-30"), ("JFK", "LAX", "2026-10-01"), ("LAX", "JFK", "2026-09-18"),
            ])
        with self.assertRaisesRegex(ValueError, "Indica --ruta y --mes"):
            exportar(self.datos, revision["snapshot"])
        self.assertTrue(exportar(self.datos, inicial["snapshot"]).is_dir())
        entrega = exportar(self.datos, revision["snapshot"], septiembre)
        with duckdb.connect() as c:
            self.assertEqual(c.execute("""
                SELECT retraso_aerolinea_min, retraso_avion_anterior_min, primera_salida_puerta_local,
                       tiempo_adicional_tierra_min, mayor_tramo_adicional_tierra_min, total_reportado_min
                FROM read_parquet(?) WHERE dof = DATE '2026-09-25'
            """, [str(entrega / "vuelos.parquet")]).fetchone(), (0, 17, "1940", 25, 15, 419))

    def test_no_confirma_un_total_bts_que_no_coincide(self):
        ventana = Ventana.mensual("JFK-LAX", "2026-09")
        archivo = self.zip("valido.zip", [DL18])
        inicial = cargar(self.datos, archivo, [], {}, ventana)
        erroneo = self.zip("erroneo.zip", [{**DL18, "ActualElapsedTime": "323"}])
        with self.assertRaisesRegex(ValueError, "total informado"):
            cargar(self.datos, erroneo, [], {}, ventana)
        with duckdb.connect() as c:
            conectar(c, self.datos)
            self.assertEqual(c.execute("SELECT id FROM lago.current_snapshot()").fetchone()[0], inicial["snapshot"])

    def test_reloj_local_ambiguo_o_inexistente_no_fija_un_instante(self):
        with duckdb.connect() as c:
            c.execute("SET TimeZone = 'UTC'")
            preparar(c, self.bts([DL18]), [])
            filas = c.execute("""
                SELECT instante_local_univoco(TIMESTAMP '2026-03-08 02:30', 'America/New_York') IS NULL,
                       instante_local_univoco(TIMESTAMP '2026-11-01 01:30', 'America/New_York') IS NULL,
                       instante_local_univoco(TIMESTAMP '2026-11-01 03:30', 'America/New_York')::VARCHAR
            """).fetchone()
            self.assertEqual(filas, (True, True, "2026-11-01 08:30:00+00"))
