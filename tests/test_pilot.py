import hashlib
import io
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import duckdb

from flight_anatomy.opdi import VERSION_OPDI, obtener_original
from flight_anatomy.pilot import FUENTES, perfilar


class PilotoTest(unittest.TestCase):
    def setUp(self):
        temporal = TemporaryDirectory()
        self.addCleanup(temporal.cleanup)
        self.directorio = Path(temporal.name)
        self.conexion = duckdb.connect()
        self.addCleanup(self.conexion.close)

    def vuelos(self, filas):
        self.conexion.execute("""
            CREATE OR REPLACE TABLE fixture_vuelos (
                id BIGINT, dof VARCHAR, adep VARCHAR, ades VARCHAR, flt_id VARCHAR,
                icao24 VARCHAR DEFAULT '000001',
                first_seen VARCHAR DEFAULT '2026-09-17 01:00:00',
                last_seen VARCHAR DEFAULT '2026-09-17 02:00:00'
            )
        """)
        self.conexion.executemany(
            "INSERT INTO fixture_vuelos (id, dof, adep, ades, flt_id) VALUES (?, ?, ?, ?, ?)",
            filas,
        )
        salida = self.directorio / "vuelos.parquet"
        self.conexion.execute("COPY fixture_vuelos TO ? (FORMAT PARQUET)", [str(salida)])
        return salida

    def eventos(self, bloque, filas):
        self.conexion.execute("""
            CREATE OR REPLACE TABLE fixture_eventos (
                id BIGINT, flight_id BIGINT, type VARCHAR,
                event_time VARCHAR DEFAULT '2026-09-17 01:01:00',
                latitude DOUBLE, longitude DOUBLE, source VARCHAR, version VARCHAR, info VARCHAR
            )
        """)
        if filas:
            self.conexion.executemany(
                "INSERT INTO fixture_eventos (id, flight_id, type) VALUES (?, ?, ?)", filas
            )
        salida = self.directorio / f"{bloque}.parquet"
        self.conexion.execute("COPY fixture_eventos TO ? (FORMAT PARQUET)", [str(salida)])
        return salida

    def test_ventana_denominador_y_bloques_vecinos(self):
        vuelos = self.vuelos([
            (1, "2026-09-17 00:00:00", "LEMD", "LEBL", "A"),
            (1, "2026-09-17 00:00:00", "LEMD", "LEBL", "A"),
            (2, "2026-09-26 00:00:00", "LEMD", "LEBL", "B"),
            (3, "2026-09-21 00:00:00", "LEMD", "LEBL", "C"),
            (4, "2026-09-27 00:00:00", "LEMD", "LEBL", "D"),
            (5, "2026-09-16 00:00:00", "LEMD", "LEBL", "E"),
            (6, "2026-09-17 00:00:00", "LEBL", "LEMD", "F"),
        ])
        eventos = [
            self.eventos("anterior", [(10, 1, "exit-parking_position")]),
            self.eventos("principal", [
                (10, 1, "exit-parking_position"),
                (11, 1, "take-off"),
                (12, 1, "landing"),
                (14, 2, "entry-runway"),
                (15, 4, "take-off"),
                (16, 5, "take-off"),
                (17, 6, "take-off"),
            ]),
            self.eventos("posterior", [(13, 1, "entry-parking_position")]),
        ]
        perfil = perfilar(self.conexion, vuelos, eventos)
        self.assertEqual(perfil["vuelos_elegibles"], 3)
        self.assertEqual(perfil["vuelos_con_algun_evento"], 2)
        self.assertEqual(perfil["vuelos_con_los_cuatro_tipos"], 1)
        self.assertEqual(perfil["candidatos_por_tipo"], [
            {"tipo": "entry-parking_position", "filas": 1, "ids_evento": 1, "vuelos": 1},
            {"tipo": "exit-parking_position", "filas": 2, "ids_evento": 1, "vuelos": 1},
            {"tipo": "landing", "filas": 1, "ids_evento": 1, "vuelos": 1},
            {"tipo": "take-off", "filas": 1, "ids_evento": 1, "vuelos": 1},
        ])
        self.assertEqual(perfilar(self.conexion, vuelos, eventos), perfil)

    def test_conserva_tipos_sin_candidatos(self):
        vuelos = self.vuelos([(1, "2026-09-17", "LEMD", "LEBL", "A")])
        perfil = perfilar(self.conexion, vuelos, [self.eventos("sin-eventos", [])])
        self.assertEqual(perfil["vuelos_elegibles"], 1)
        self.assertEqual(perfil["vuelos_con_algun_evento"], 0)
        self.assertEqual(perfil["vuelos_con_los_cuatro_tipos"], 0)
        self.assertEqual(len(perfil["candidatos_por_tipo"]), 4)
        self.assertTrue(all(fila["vuelos"] == 0 for fila in perfil["candidatos_por_tipo"]))

    def test_rechaza_id_con_datos_contradictorios_fuera_de_la_ventana(self):
        vuelos = self.vuelos([
            (1, "2026-09-17", "LEMD", "LEBL", "A"),
            (1, "2026-09-27", "LEMD", "LEBL", "A"),
        ])
        with self.assertRaisesRegex(duckdb.Error, "FLIGHT.id con datos contradictorios"):
            perfilar(self.conexion, vuelos, [self.eventos("sin-eventos", [])])

    def test_conserva_bytes_y_reusa_el_original_verificado(self):
        parquet = self.vuelos([(1, "2026-09-17", "LEMD", "LEBL", "A")]).read_bytes()
        respuesta = io.BytesIO(parquet)
        respuesta.status = 200
        respuesta.headers = {"Content-Length": str(len(parquet))}
        fuente = FUENTES[0]
        with patch("flight_anatomy.opdi.urlopen", return_value=respuesta) as abrir:
            entrada = obtener_original(self.conexion, fuente, self.directorio)
            self.assertEqual(obtener_original(self.conexion, fuente, self.directorio), entrada)
        abrir.assert_called_once()
        self.assertEqual(entrada["sha256"], hashlib.sha256(parquet).hexdigest())
        self.assertEqual(entrada["bytes"], len(parquet))
        self.assertEqual(entrada["filas"], 1)
        archivo = self.directorio / entrada["archivo"]
        self.assertEqual(archivo.read_bytes(), parquet)
        archivo.write_bytes(parquet + b"\x00")
        with self.assertRaisesRegex(ValueError, "SHA-256 incorrecto"):
            obtener_original(self.conexion, fuente, self.directorio)

    def test_descarta_la_descarga_truncada_o_de_esquema_incompatible(self):
        parquet_eventos = self.eventos("eventos", []).read_bytes()
        fuente = FUENTES[0]
        directorio = self.directorio / "raw" / VERSION_OPDI / fuente.nombre
        for longitud, error in [
            (len(parquet_eventos) + 1, "recibidos"),
            (len(parquet_eventos), "esquema incompatible"),
        ]:
            with self.subTest(error=error):
                respuesta = io.BytesIO(parquet_eventos)
                respuesta.status = 200
                respuesta.headers = {"Content-Length": str(longitud)}
                with patch("flight_anatomy.opdi.urlopen", return_value=respuesta):
                    with self.assertRaisesRegex(ValueError, error):
                        obtener_original(self.conexion, fuente, self.directorio)
                self.assertEqual(list(directorio.iterdir()), [])
