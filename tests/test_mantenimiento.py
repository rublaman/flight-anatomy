import json
from pathlib import Path
import runpy
import unittest


class CapturaMantenimiento(unittest.TestCase):
    def test_inserciones_y_volcado(self):
        web = Path(__file__).resolve().parents[1] / "web"
        grabar = runpy.run_path(str(web / "scripts" / "capturar-mantenimiento.py"))["grabar"]
        captura = grabar()
        publicada = json.loads((web / "src" / "datos/capturas/mantenimiento.json").read_text(encoding="utf-8"))
        # La compilación de la extensión puede variar entre Windows y Linux.
        for clave in ("duckdb", "ducklake", "casos"):
            self.assertEqual(captura[clave], publicada[clave])

        # (filas en catálogo, filas en Parquet, archivos tras el volcado)
        esperados = {
            "tres": (0, 3, 1),
            "diez": (10, 0, 1),
            "once": (0, 11, 1),
            "partida": (11, 0, 1),
            "mixta": (3, 11, 2),
        }
        self.assertCountEqual([c["id"] for c in captura["casos"]], esperados.keys())
        for caso in captura["casos"]:
            with self.subTest(tabla=caso["id"]):
                catalogo, parquet, archivos = esperados[caso["id"]]
                filas = list(range(1, catalogo + parquet + 1))
                self.assertEqual(caso["confirmado"], dict(
                    catalogo=catalogo, parquet=parquet, archivos=int(parquet > 0), filas=filas,
                ))
                self.assertEqual(caso["volcado"], dict(
                    catalogo=0, parquet=len(filas), archivos=archivos, filas=filas,
                ))
