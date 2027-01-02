import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createDuckDB, NODE_RUNTIME, PACKAGE_VERSION, VoidLogger } from "@duckdb/duckdb-wasm/blocking";

const raiz = fileURLToPath(new URL("../../", import.meta.url));

function comprobarLote(manifiesto, vuelos, hitos) {
    const ids = new Set(vuelos.map(({ id_vuelo }) => id_vuelo));
    assert(!ids.has(null) && ids.size === vuelos.length, "IDs de vuelo nulos o repetidos");
    const { ruta, ventana } = manifiesto;
    assert(vuelos.every(({ origen, destino, dof }) => origen === ruta.origen && destino === ruta.destino
        && dof >= ventana.inicio_inclusivo && dof < ventana.fin_exclusivo), "Vuelos fuera de la ruta o ventana");
    const tipos = new Set(manifiesto.fases.flatMap(({ inicio, fin }) => [inicio, fin]));
    assert.equal(manifiesto.fases.length, 3);
    assert.equal(tipos.size, 4);
    const claveHito = (id, tipo) => JSON.stringify([id, tipo]);
    const porHito = new Map();
    for (const hito of hitos) {
        const { id_vuelo, tipo_hito } = hito;
        const clave = claveHito(id_vuelo, tipo_hito);
        assert(ids.has(id_vuelo) && tipos.has(tipo_hito) && !porHito.has(clave), "Hito huérfano, inválido o repetido");
        porHito.set(clave, hito);
    }
    assert.equal(hitos.length, 4 * vuelos.length, "Cuatro hitos por vuelo");
    const recuentos = manifiesto.recuentos;
    assert.equal(vuelos.length, recuentos.vuelos);
    for (const [estado, campo] of [["completado", "operados"], ["cancelado", "cancelados"], ["desviado", "desviados"]]) {
        assert.equal(vuelos.filter(({ estado_operacion }) => estado_operacion === estado).length, recuentos[campo]);
    }
    assert.equal(vuelos.length, recuentos.operados + recuentos.cancelados + recuentos.desviados);
    let comparables = 0;
    for (const vuelo of vuelos) {
        let validas = 0;
        let suma = 0n;
        for (const { fase, inicio, fin } of manifiesto.fases) {
            const estado = vuelo[`estado_${fase}`];
            const tiempo = vuelo[`${fase}_us`];
            assert.equal(estado === "no_aplica", vuelo.estado_operacion !== "completado");
            if (estado !== "ok") {
                assert.equal(tiempo, null);
                continue;
            }
            const desde = porHito.get(claveHito(vuelo.id_vuelo, inicio));
            const hasta = porHito.get(claveHito(vuelo.id_vuelo, fin));
            assert(desde?.estado === "ok" && hasta?.estado === "ok", vuelo.id_vuelo);
            const duracion = BigInt(tiempo);
            assert(duracion >= 0n && duracion === BigInt(hasta.instante_utc_us) - BigInt(desde.instante_utc_us), vuelo.id_vuelo);
            validas++;
            suma += duracion;
        }
        if (validas === 3) {
            comparables++;
            if (vuelo.total_reportado_min !== null) {
                assert.equal(
                    suma, BigInt(vuelo.total_reportado_min) * 60_000_000n,
                    `Total BTS incoherente en ${vuelo.id_vuelo}`,
                );
            }
        }
    }
    assert.equal(comparables, recuentos.vuelos_comparables);
    for (const { fase } of manifiesto.fases) {
        const cobertura = recuentos.cobertura_fases[fase];
        assert.equal(cobertura.elegibles, recuentos.operados);
        for (const [estado, cantidad] of Object.entries(cobertura.estados)) {
            assert.equal(vuelos.filter((vuelo) => vuelo[`estado_${fase}`] === estado).length, cantidad);
        }
        assert.equal(cobertura.validas, cobertura.estados.ok);
        assert.equal(Object.values(cobertura.estados).reduce((a, b) => a + b, 0), vuelos.length);
    }
}

async function comprobarLaboratorio(db, conexion, porArchivo, consultas, wasm, temporal, parInicial) {
    const fuente = new URL("../src/datos/piloto/dl752.csv", import.meta.url);
    db.registerFileText("dl752.csv", await readFile(fuente, "utf8"));
    const sql = (nombre) => readFile(new URL(`../src/sql/laboratorio/lab-${nombre}.sql`, import.meta.url), "utf8");
    const [ingesta, validar, fases, cambio] = await Promise.all(["ingesta", "validar", "fases", "corregir"].map(sql));
    const rutaCsv = fileURLToPath(fuente).replaceAll("'", "''");
    const exportacion = new URL("../public/capturas/salidas-v3.parquet", import.meta.url);
    const rutaV3 = fileURLToPath(exportacion).replaceAll("'", "''");
    function comparar(sentencia) {
        const resultado = conexion.query(sentencia);
        const filas = resultado.toArray().map((fila) => resultado.schema.fields.map(({ name }) =>
            typeof fila[name] === "bigint" ? Number(fila[name]) : fila[name]));
        consultas.push([sentencia.replace("'dl752.csv'", `'${rutaCsv}'`).replace("'salidas-v3.parquet'", `'${rutaV3}'`), []]);
        wasm.push(filas);
        return filas;
    }
    const guia = (nombre) => readFile(new URL(`../src/sql/guia/guia-${nombre}.sql`, import.meta.url), "utf8");
    const inicio = (nombre) => readFile(new URL(`../src/sql/inicio/inicio-${nombre}.sql`, import.meta.url), "utf8");
    assert.deepEqual(comparar(await inicio("contar")), [[874, 869]]);
    // Los motores pueden tener versiones distintas. Cada uno debe identificarse y contar la misma entrega.
    const version = (await guia("version")).trim().replace(/;$/, "");
    assert.deepEqual(comparar(`SELECT motor = version(), salidas FROM (${version})`), [[true, 874]]);
    assert.equal(comparar(await inicio("muestra")).length, 5);
    assert.deepEqual(comparar(await guia("par")), [["2026-09-18", 13], ["2026-09-25", 105]]);
    const referenciaAthena = JSON.parse(await readFile(new URL("../src/datos/practicas/athena.json", import.meta.url), "utf8"));
    const septiembre = JSON.parse(await readFile(new URL("../public/datos/manifest.json", import.meta.url), "utf8"));
    assert.equal(septiembre.id_catalogo, referenciaAthena.catalogo);
    assert.equal(septiembre.snapshots.id, referenciaAthena.snapshot);
    assert.equal(septiembre.archivos["vuelos.parquet"].sha256, referenciaAthena.sha256);
    assert.equal((await readFile(new URL("../public/datos/vuelos.parquet", import.meta.url))).length, referenciaAthena.bytes);
    assert.deepEqual(comparar(await guia("athena-mes")), [referenciaAthena.mes]);
    assert.deepEqual(comparar(await guia("athena")), referenciaAthena.dl752);
    assert.deepEqual(referenciaAthena.anteriores, ["2026-09-17", "2026-09-24"]);
    assert.deepEqual(comparar(await guia("athena-asof")),
        referenciaAthena.dl752.map(([fecha, salida], i) => [fecha, salida, referenciaAthena.anteriores[i]]));
    const par = await guia("fases");
    const mes = await guia("fases-mes");
    assert.equal(par.replace(/^  AND dof IN .*\r?\n/m, ""), mes);
    const pareja = [[18, 13, 299, 10, 322, -5], [25, 105, 306, 8, 419, 49]];
    assert.deepEqual(comparar(par), pareja);
    const viajes = comparar(mes);
    assert.deepEqual(viajes.map(f => f[0]), Array.from({ length: 30 }, (_, i) => i + 1));
    assert.deepEqual([viajes[17], viajes[24]], pareja);
    assert.deepEqual(comparar(par), pareja);
    assert.deepEqual(comparar(await guia("cobertura")),
        [["cancelado", 4, 0], ["completado", 869, 869], ["desviado", 1, 0]]);
    assert.deepEqual(comparar(await guia("metar")), [[18, "2129", 7, null], [25, "2218", 26, 38]]);
    const origen = await guia("uniones");
    const contraste = await guia("contraste");
    const todos = await guia("hitos");
    const solucion = await guia("despegues");
    const repeticiones = await guia("repeticiones");
    const base = comparar(origen + "SELECT id_vuelo, dia, minutos FROM vuelos ORDER BY dia");
    const hitos = comparar(origen + todos);
    const despegues = comparar(origen + todos.replace("ORDER BY", "AND h.tipo_hito = 'despegue' ORDER BY"));
    const resumen = filas => [filas.length, new Set(filas.map(f => f[0])).size, filas.reduce((s, f) => s + f[2], 0)];
    assert.deepEqual([base, hitos, despegues].map(resumen), [[2, 2, 118], [8, 2, 472], [2, 2, 118]]);
    assert.equal(base[1][2] - base[0][2], 92);
    assert.deepEqual(hitos.map(f => [f[4], f[5]]),
        ["2116", "2129", "2328", "2338", "2033", "2218", "0024", "0032"].map(h => [h, "ok"]));
    assert.deepEqual(comparar(origen + solucion),
        [[base[0][0], 13, "despegue", 7], [base[1][0], 105, "despegue", 26]]);
    assert.equal(comparar(origen + repeticiones).length, 8);
    assert.deepEqual(comparar(contraste + repeticiones), [["X", 13, "despegue", 9], ["Y", 13, "aterrizaje", 6]]);
    assert.deepEqual(comparar(contraste + solucion), [["X", 13, "despegue", 9], ["Y", 13, null, null]]);
    assert.deepEqual(comparar(contraste + "SELECT sum(minutos)::INTEGER, sum(DISTINCT minutos)::INTEGER FROM vuelos"), [[26, 13]]);
    assert.deepEqual(comparar(await guia("vector")),
        [[4, 38], [11, 31], [18, 13], [25, 105]].map(([dia, min]) => [dia, min * 60_000_000]));
    const columnas = comparar(await guia("columnas"));
    assert.equal(columnas.length, 25);
    assert(columnas.every(([, grupos, bytes]) => grupos === 1 && bytes > 0));
    const ventas = JSON.parse(await readFile(new URL("../src/datos/capturas/ventas.json", import.meta.url), "utf8"));
    // En Node, COPY escribe en disco. Ambos motores leen los mismos archivos temporales.
    const enTemporal = sql => sql.replaceAll("'ventas-", "'" + temporal.replaceAll("\\", "/").replaceAll("'", "''") + "/ventas-");
    conexion.query(ventas.ventas);
    for (const archivo of ventas.archivos) {
        conexion.query(enTemporal(archivo.escritura));
        assert.deepEqual(comparar(enTemporal(archivo.limites)), archivo.grupos);
        const sql = enTemporal(archivo.sql);
        const total = Number(conexion.query(sql).get(0).total);
        assert.equal(total, 40960);
        assert.equal(total, archivo.total);
        consultas.push([sql, []]);
        wasm.push([[total]]);
    }
    assert.deepEqual(ventas.versiones.map(v => [v.total, v.importe, v.datos, v.bajas, v.columnas.length]),
        [[40960, 10, 1, 0, 4], [40965, 15, 2, 1, 4], [40965, 15, 2, 1, 5]]);
    const taller = await readFile(new URL("../src/sql/laboratorio/taller.sql", import.meta.url), "utf8");
    const retos = JSON.parse(await readFile(new URL("../src/datos/practicas/retos-dl752.json", import.meta.url), "utf8"));
    for (const reto of retos) {
        comparar(taller + "\n" + reto.inicio);
        assert.deepEqual(comparar(taller + "\n" + reto.solucion), reto.esperado, reto.titulo);
    }
    const varianteLargo = await readFile(new URL("../src/sql/laboratorio/variante-largo.sql", import.meta.url), "utf8");
    const comprobarMayor = (sql) => comparar(taller + "\n" + varianteLargo + " SELECT * FROM (\n" + sql.replace(/;\s*$/, "") + "\n) AS respuesta;");
    assert.deepEqual(comprobarMayor(retos[4].solucion), [[18, 442]]);
    assert.notDeepEqual(comprobarMayor("SELECT dia, date_diff('minute', salida, llegada) FROM vuelos WHERE dia=25"), [[18, 442]]);
    const filtros = JSON.parse(await readFile(new URL("../src/datos/practicas/casos-filtro.json", import.meta.url), "utf8"));
    for (const [i, caso] of filtros.entries()) {
        const preparar = taller + "\n" + caso.cambio + "\n";
        const consulta = (sql) => comparar(preparar + "SELECT * FROM (" + sql + ") AS respuesta ORDER BY 1, 2;");
        const ordenar = (filas) => [...filas].sort((a, b) => a[0].localeCompare(b[0]));
        const referencia = ordenar(caso.esperado);
        assert.deepEqual(comparar(preparar + "SELECT vuelo, dia FROM vuelos;"), caso.filas, caso.nombre);
        assert.deepEqual(ordenar(consulta("SELECT vuelo, dia FROM vuelos WHERE dia = 18")), referencia);
        assert.deepEqual(ordenar(consulta("FROM vuelos SELECT vuelo, dia WHERE 18 = dia")), referencia);
        if (i === 1) assert.notDeepEqual(consulta("SELECT vuelo, dia FROM vuelos LIMIT 1"), referencia);
        if (i === 2) assert.notDeepEqual(consulta("SELECT 'DL752' AS vuelo, 18 AS dia"), referencia);
        if (i === 3) assert.notDeepEqual(consulta("SELECT vuelo, dia FROM vuelos WHERE dia <> 25"), referencia);
    }
    const practica = JSON.parse(await readFile(new URL("../src/datos/capturas/laboratorio-ducklake.json", import.meta.url), "utf8"));
    const anterior = practica.versiones[2].tabla.filas;
    const posterior = practica.versiones[3].tabla.filas;
    assert.deepEqual(anterior.filter((f, i) => f[3] !== posterior[i][3]), [[1, "2026-09", "DL752", 10]]);
    assert.equal(posterior[0][3], 14);
    db.registerFileBuffer("salidas-v3.parquet", new Uint8Array(await readFile(exportacion)));
    assert.deepEqual(comparar("FROM read_parquet('salidas-v3.parquet') ORDER BY id"), posterior);
    assert.deepEqual(comparar(`SELECT sum(minutos)::BIGINT,
        (sum(minutos) FILTER (WHERE mes = '2026-09' AND vuelo = 'DL752'))::BIGINT
        FROM read_parquet('salidas-v3.parquet')`), [[44, 20]]);
    // Las capturas nativas son independientes de las consultas en Wasm.
    const meta = JSON.parse(await readFile(new URL("../src/datos/capturas/metadatos.json", import.meta.url), "utf8"));
    assert.deepEqual(meta.cambios.map(c => [c.tipo, c.id, c.minutos]),
        [["update_preimage", 1, 10], ["update_postimage", 1, 14]]);
    assert.equal(meta.cambios[0].row_id, meta.cambios[1].row_id);
    const estados = meta.versiones.map(({ version, columnas }) => {
        const { tabla, archivos } = practica.versiones[version];
        assert.deepEqual(columnas.map(c => c.nombre), tabla.columnas);
        const visibles = archivos.flatMap(({ contenido, posiciones }) =>
            contenido.filas.filter((_, pos) => !posiciones.includes(pos)).map(f => f.slice(0, 4)));
        assert.deepEqual(visibles.sort((a, b) => a[0] - b[0]), tabla.filas.map(f => f.slice(0, 4)));
        return [visibles.length, visibles.reduce((s, f) => s + f[3], 0), columnas.length, archivos.length];
    });
    assert.deepEqual(estados.slice(1), [
        [5, 40, 4, 2], [5, 44, 4, 3], [4, 40, 4, 3], [4, 37, 4, 2], [4, 37, 5, 2], [4, 37, 5, 1],
    ]);
    const orden = JSON.parse(await readFile(new URL("../src/datos/capturas/orden.json", import.meta.url), "utf8"));
    assert.deepEqual(orden.casos.map(({ antes, despues }) => [antes, despues].map(m => {
        assert.equal(m.limites.reduce((s, g) => s + g.filas, 0), orden.filas);
        assert.equal(m.coincidencias, 32768);
        assert.equal(m.grupos, 8);
        assert.equal(m.candidatos, m.limites.filter(g => g.diaMin <= 18 && g.diaMax >= 18).length);
        assert.equal(m.candidatosId, m.limites.filter(g => g.idMin <= 18 && g.idMax >= 18).length);
        return m.candidatos;
    })), [[8, 8], [2, 1], [5, 1]]);
    db.registerFileText("salidas.csv", practica.csv);
    const contarSalidas = await sql("contar");
    assert.deepEqual(comparar(contarSalidas), [[3, 2]]);
    assert.deepEqual(comparar(contarSalidas.replace("'salidas.csv'",
        "(SELECT CASE WHEN id = 3 THEN 'DL900' ELSE vuelo END AS vuelo FROM 'salidas.csv')")), [[3, 3]]);
    // Prácticas de sesión y entrada. La inferencia del CSV puede variar entre motores.
    for (const [orden, limite, ids] of [["ASC", "", [1, 2, 3]], ["ASC", " LIMIT 1", [1]], ["DESC", " LIMIT 1", [3]]]) {
        const pedido = "SELECT id, vuelo, minutos FROM 'salidas.csv' ORDER BY id " + orden + limite;
        assert.deepEqual(comparar(`WITH pedido AS (${pedido}) SELECT id, count(*) OVER () AS total FROM pedido ORDER BY id ${orden}`),
            ids.map(id => [id, ids.length]));
    }
    const crear = await sql("vista");
    const sumar = await sql("sumandos");
    const vistaInicial = [[1, 10, 10], [3, 6, 6]];
    assert.deepEqual(comparar(crear + sumar), vistaInicial);
    assert.deepEqual(comparar("UPDATE origen SET minutos = 14 WHERE id = 2;" + sumar), vistaInicial);
    assert.deepEqual(comparar("UPDATE origen SET minutos = 14 WHERE id = 1;" + sumar), [[1, 14, 10], [3, 6, 6]]);
    assert.deepEqual(comparar("CREATE OR REPLACE TEMP TABLE copia AS SELECT * FROM vista;" + sumar), [[1, 14, 14], [3, 6, 6]]);
    for (const nombre of ["equipajes.csv", "equipajes-extra.csv"]) {
        const archivo = new URL("../src/datos/practicas/" + nombre, import.meta.url);
        db.registerFileText(nombre, await readFile(archivo, "utf8"));
        const tipo = conexion.query(`DESCRIBE SELECT * FROM read_csv('${nombre}', header = true)`).get(0);
        assert.equal(tipo.column_name, "lote");
        const esperado = [["003", 3, 3], ["03", 3, 3], ["3", 3, 3]];
        if (nombre.includes("extra")) esperado.push(["A03", null, 0]);
        assert.deepEqual(comparar((await sql("codigos")).replace("equipajes.csv", nombre)), esperado);
        consultas.at(-1)[0] = consultas.at(-1)[0].replace(nombre, fileURLToPath(archivo).replaceAll("'", "''"));
    }
    const lotes = await sql("lotes");
    const verificar = [[1, 10, 14, 2, 2], [2, 4, null, 1, 1], [3, 6, 6, 2, 1]];
    assert.deepEqual(comparar(lotes), verificar);
    assert.deepEqual(comparar(lotes.replace(/FROM (primero|segundo)/g, (_, nombre) =>
        nombre === "primero" ? "FROM segundo" : "FROM primero")), verificar);
    const meses = "SELECT mes, count(*), sum(minutos)::INT FROM activa GROUP BY mes ORDER BY mes";
    assert.deepEqual(comparar("CREATE TEMP TABLE activa AS SELECT * FROM 'salidas.csv';"
        + "INSERT INTO activa VALUES (4,'2026-08','DL810',8), (5,'2026-08','DL752',12);" + meses),
        [["2026-08", 2, 20], ["2026-09", 3, 20]]);
    for (let intento = 0; intento < 2; intento++) {
        assert.deepEqual(comparar((await sql("revision")) + meses), [["2026-08", 2, 20], ["2026-09", 3, 24]]);
    }
    for (const [vuelo, total, media, cantidad] of [["DL752", 16, 8, 2], ["DL810", 4, 4, 1], ["", 20, 6.67, 3]]) {
        for (const [operacion, esperado] of [["sum(minutos)", total], ["round(avg(minutos), 2)", media], ["count(*)", cantidad]]) {
            const sql = "SELECT " + operacion + " AS total FROM 'salidas.csv'" + (vuelo ? " WHERE vuelo = '" + vuelo + "'" : "");
            const valor = Number(conexion.query(sql).get(0).total);
            assert.equal(valor, esperado);
            consultas.push([sql, []]);
            wasm.push([[valor]]);
        }
    }
    const grupos = await guia("grupos");
    assert.deepEqual(comparar(grupos), [["DL752", 2, 2, 16, 8], ["DL810", 1, 1, 4, 4]]);
    assert.deepEqual(comparar(grupos.replace("FROM 'salidas.csv'",
        "FROM (SELECT vuelo, CASE WHEN id = 3 THEN NULL ELSE minutos END AS minutos FROM 'salidas.csv') AS muestra")),
        [["DL752", 2, 1, 10, 10], ["DL810", 1, 1, 4, 4]]);
    const agrupar = "SELECT vuelo, sum(minutos) AS total FROM 'salidas.csv' GROUP BY vuelo ORDER BY vuelo";
    // Arrow representa SUM de enteros como DecimalBigNum. Los totales del ejercicio caben en Number.
    const porVuelo = conexion.query(agrupar).toArray().map(f => [f.vuelo, Number(f.total)]);
    assert.deepEqual(porVuelo, [["DL752", 16], ["DL810", 4]]);
    consultas.push([agrupar, []]);
    wasm.push(porVuelo);
    const vistaViajes = await readFile(new URL("../src/sql/vuelos/viajes.sql", import.meta.url), "utf8");
    const variante = await readFile(new URL("../src/sql/vuelos/variante-viajes.sql", import.meta.url), "utf8");
    assert.deepEqual(comparar(vistaViajes + "\nSELECT count(*), count(DISTINCT (vuelo, dia)) FROM viajes"), [[869, 869]]);
    const fechas = comparar("SELECT vuelo, dia FROM viajes WHERE vuelo = 'AA171' ORDER BY dia");
    assert.deepEqual(fechas.filter(([, d]) => [8, 15].includes(d)), [["AA171", 8], ["AA171", 15]]);
    const compararPar = `SELECT vuelo, dia, date_diff('minute', salida, despegue),
        date_diff('minute', despegue, aterrizaje), date_diff('minute', aterrizaje, llegada)
        FROM viajes WHERE vuelo = 'AA171' AND dia IN (8, 15) ORDER BY dia`;
    assert.deepEqual(comparar(compararPar), [["AA171", 8, 21, 302, 10], ["AA171", 15, 19, 310, 33]]);
    assert.deepEqual(comparar(variante + "SELECT * FROM (" + compararPar + ") AS resultado ORDER BY dia"),
        [["AA171", 8, 22, 304, 13], ["AA171", 15, 20, 312, 36]]);
    const relojes = comparar(ingesta + "\nSELECT dia::VARCHAR, salida_us, despegue_us, aterrizaje_us, llegada_us FROM vuelos ORDER BY dia");
    const reales = porArchivo["vuelos.parquet"].filter((v) => v.aerolinea === "DL" && v.numero === "752"
        && ["2026-09-18", "2026-09-25"].includes(v.dof)).sort((a, b) => a.dof.localeCompare(b.dof));
    assert.equal(reales.length, 2);
    assert.deepEqual(parInicial, reales.map(v => v.id_vuelo), "Orden inicial del DL752");
    assert.deepEqual(reales.map(v => v.matricula), ["N833MH", "N833MH"]);
    // La guía muestra la evidencia del día 25 redondeada al minuto.
    const salida25 = porArchivo["adsb.parquet"]?.filter(r =>
        r.id_vuelo === reales[1].id_vuelo && r.fase === "tierra_salida") ?? [];
    if (salida25.length) {
        assert.deepEqual(Object.fromEntries(salida25.map(r => [r.subfase, Math.round(Number(r.duracion_us) / 60_000_000)])),
            { detenido_o_muy_lento: 40, en_movimiento: 10, sin_clasificar: 55 });
        assert.equal(salida25.reduce((t, r) => t + BigInt(r.duracion_us), 0n), BigInt(reales[1].tierra_salida_us));
    }
    const prueba = porArchivo["vuelos.parquet"].filter((v) => v.aerolinea === "DL" && v.numero === "752"
        && ["2026-09-04", "2026-09-11"].includes(v.dof)).sort((a, b) => a.dof.localeCompare(b.dof));
    assert.deepEqual(prueba.map((v) => [v.tierra_salida_us, v.aire_us, v.tierra_llegada_us]
        .map((us) => Number(us) / 60_000_000)), [[38, 317, 7], [31, 313, 10]]);
    // Vincular cada columna del extracto al campo BTS correspondiente, incluso al cambiar de día.
    const campos = ["DepTime", "WheelsOff", "WheelsOn", "ArrTime"];
    const locales = [["2116", "2129", "2328", "2338"], ["2033", "2218", "0024", "0032"]];
    const diasUtc = ["2026-09-19", "2026-09-26"];
    const salidas = reales.map((v, i) => {
        const hitos = porArchivo["hitos.parquet"].filter((h) => h.id_vuelo === v.id_vuelo)
            .sort((a, b) => Number(a.instante_utc_us) - Number(b.instante_utc_us));
        assert.deepEqual(hitos.map(h => h.campo_bts), campos);
        assert.equal(Number(hitos[1].instante_utc_us) - Number(hitos[1].metar_utc_us), [38, 27][i] * 60_000_000);
        if (porArchivo["adsb.parquet"]) {
            for (const fase of ["tierra_salida", "aire", "tierra_llegada"]) {
                const piezas = porArchivo["adsb.parquet"].filter(r => r.id_vuelo === v.id_vuelo && r.fase === fase);
                assert.equal(piezas.reduce((s, r) => s + BigInt(r.duracion_us), 0n), BigInt(v[fase + "_us"]));
            }
        }
        assert.deepEqual(hitos.map(h => h.aeropuerto), ["JFK", "JFK", "LAX", "LAX"]);
        assert.deepEqual(hitos.map(h => h.reloj_local), locales[i]);
        const instantes = hitos.map(h => Number(h.instante_utc_us));
        assert.deepEqual(relojes[i], [v.dof, ...instantes]);
        assert(instantes.every(us => new Date(us / 1000).toISOString().startsWith(diasUtc[i])), v.id_vuelo);
        return instantes[1] - instantes[0];
    });
    assert.equal(relojes.length, reales.length);
    assert.equal(salidas[1] - salidas[0], 92 * 60_000_000);
    assert.deepEqual(comparar(validar), [[true]]);
    const inicial = comparar(fases);
    assert.deepEqual(inicial, [["2026-09-18", "01:29", 13, 299, 10], ["2026-09-25", "02:18", 105, 306, 8]]);
    const corregir = (minutos) => "BEGIN;\n" + cambio.replace("$minutos", String(minutos)) + "\n" + validar;
    assert.deepEqual(comparar(corregir(-5)), [[false]]);
    assert.deepEqual(comparar("ROLLBACK;\n" + fases), inicial);
    assert.deepEqual(comparar(corregir(90)), [[true]]);
    assert.deepEqual(comparar("COMMIT;\n" + fases), [inicial[0], ["2026-09-25", "02:03", 90, 321, 8]]);
    assert.deepEqual(comparar(corregir(85)), [[true]]);
    assert.deepEqual(comparar("COMMIT;\n" + fases), [inicial[0], ["2026-09-25", "01:58", 85, 326, 8]]);
}

async function comprobar(ruta, mes, variante) {
    const manifiesto = JSON.parse(await readFile(join(ruta, "manifest.json"), "utf8"));
    assert.equal(manifiesto.version, 3);
    assert.equal(manifiesto.unidad_temporal, "microsegundos UTC");
    assert.match(manifiesto.id_catalogo, /\S/);
    const snapshot = manifiesto.snapshots?.id;
    assert(Number.isSafeInteger(snapshot) && snapshot > 0, "Snapshot inválido");
    if (mes) {
        const inicio = mes + "-01";
        const fin = new Date(inicio + "T00:00:00Z");
        fin.setUTCMonth(fin.getUTCMonth() + 1);
        assert.deepEqual(manifiesto.ruta, { origen: "JFK", destino: "LAX" });
        assert.equal(manifiesto.ventana.inicio_inclusivo, inicio);
        assert.equal(manifiesto.ventana.fin_exclusivo, fin.toISOString().slice(0, 10));
        console.log("JFK–LAX", mes);
    }
    const orden = {
        "vuelos.parquet": "id_vuelo",
        "hitos.parquet": "id_vuelo, tipo_hito",
        "adsb.parquet": "id_vuelo, fase, subfase",
    };
    const archivos = Object.keys(manifiesto.archivos);
    assert(archivos.includes("vuelos.parquet") && archivos.includes("hitos.parquet"));
    const paquete = nombre => ({
        mainModule: fileURLToPath(import.meta.resolve(`@duckdb/duckdb-wasm/dist/duckdb-${nombre}.wasm`)),
        mainWorker: null,
    });
    const modulos = { mvp: paquete("mvp") };
    if (variante === "eh") modulos.eh = paquete("eh");
    const db = await createDuckDB(modulos, new VoidLogger(), NODE_RUNTIME);
    await db.instantiate();
    const conexion = db.connect();
    const temporal = await mkdtemp(join(tmpdir(), "paridad-vuelos-"));
    try {
        if (variante === "eh") {
            assert.throws(() => conexion.query("SELECT columna_ausente"), /Binder Error.*columna_ausente/);
        }
        const consultas = [];
        const wasm = [];
        const porArchivo = {};
        for (const nombre of archivos) {
            assert(Object.hasOwn(orden, nombre), nombre);
            const bytes = await readFile(join(ruta, nombre));
            const esperado = manifiesto.archivos[nombre];
            assert.equal(createHash("sha256").update(bytes).digest("hex"), esperado.sha256, nombre);
            db.registerFileBuffer(nombre, new Uint8Array(bytes));
            const describir = `DESCRIBE FROM read_parquet('${nombre}')`;
            const esquema = conexion.query(describir).toArray();
            const nombres = esquema.map((columna) => columna.column_name);
            const seleccion = nombres.map((n) => `CAST("${n}" AS VARCHAR) AS "${n}"`).join(", ");
            const leer = `SELECT ${seleccion} FROM read_parquet('${nombre}') ORDER BY ${orden[nombre]}`;
            const filas = conexion.query(leer).toArray();
            assert.equal(filas.length, esperado.filas, nombre);
            consultas.push([describir, []], [leer, []]);
            wasm.push(esquema.map((r) => [r.column_name, r.column_type]),
                      filas.map((r) => nombres.map((n) => r[n])));
            porArchivo[nombre] = filas;
        }
        const vuelos = porArchivo["vuelos.parquet"];
        comprobarLote(manifiesto, vuelos, porArchivo["hitos.parquet"]);
        for (const tipo of ["operaciones", "hitos"]) {
            const sql = await readFile(new URL(`../src/sql/vuelos/cobertura-${tipo}.sql`, import.meta.url), "utf8");
            const grupos = conexion.query(sql).toArray().map(r => [r.grupo, r.filas]);
            consultas.push([sql, []]);
            wasm.push(grupos);
            const r = manifiesto.recuentos;
            const operaciones = tipo === "operaciones";
            assert.equal(grupos.reduce((s, [, n]) => s + n, 0), operaciones ? r.vuelos : r.hitos);
            assert.equal(new Map(grupos).get(operaciones ? "comparable" : "con_informe") ?? 0,
                operaciones ? r.vuelos_comparables : r.hitos_con_meteo);
        }
        const [idA, idB] = manifiesto.par_inicial;
        if (idA && idB) {
            const a = vuelos.find((v) => v.id_vuelo === idA);
            const b = vuelos.find((v) => v.id_vuelo === idB);
            assert(a && b, "El par inicial debe estar en vuelos.parquet");
            const fases = manifiesto.fases.map(({ fase }) => fase);
            const diferencias = fases.map((fase) => BigInt(b[`${fase}_us`]) - BigInt(a[`${fase}_us`]));
            console.log("B − A por fase, en microsegundos:", diferencias.map(String).join(", "));
        }
        for (const nombre of ["vuelos", "hitos", "adsb"]) {
            if (!archivos.includes(nombre + ".parquet")) continue;
            const sql = await readFile(new URL(`../src/sql/vuelos/${nombre}.sql`, import.meta.url), "utf8");
            const parametros = nombre === "vuelos" ? [] : [
                idA ?? vuelos[0]?.id_vuelo ?? null,
                idB ?? vuelos[1]?.id_vuelo ?? null,
            ];
            const consulta = conexion.prepare(sql);
            try {
                const tabla = consulta.query(...parametros);
                const columnas = tabla.schema.fields.map(({ name }) => name);
                consultas.push([sql, parametros]);
                wasm.push(tabla.toArray().map((fila) => columnas.map((columna) => fila[columna])));
            } finally {
                consulta.close();
            }
        }
        if (mes === "2026-09") {
            await comprobarLaboratorio(db, conexion, porArchivo, consultas, wasm, temporal, manifiesto.par_inicial);
        }
        const nativo = leerNativo(ruta, consultas);
        assert.equal(wasm.length, nativo.resultados.length);
        wasm.forEach((filas, i) => assert.deepEqual(filas, nativo.resultados[i], consultas[i][0]));
        const [motorWasm] = conexion.query("SELECT version() AS version").toArray();
        console.log(`Paridad de ${archivos.length} Parquet y del SQL web. DuckDB ${nativo.version} y DuckDB-Wasm ${PACKAGE_VERSION} (motor ${motorWasm.version}, ${variante}).`);
    } finally {
        conexion.close();
        await rm(temporal, { recursive: true, force: true });
    }
}

function leerNativo(ruta, consultas) {
    const codigo = [
        "import json, os, sys, duckdb",
        "from pathlib import Path",
        "from tempfile import TemporaryDirectory",
        "csv = json.loads(Path('web/src/datos/capturas/laboratorio-ducklake.json').read_text(encoding='utf-8'))['csv']",
        "os.chdir(sys.argv[1])",
        "with TemporaryDirectory() as carpeta, duckdb.connect() as c:",
        "    salidas = Path(carpeta) / 'salidas.csv'",
        "    salidas.write_text(csv, encoding='utf-8', newline='')",
        "    version = c.execute('SELECT version()').fetchone()[0]",
        "    resultados = []",
        "    for consulta, parametros in json.load(sys.stdin):",
        `        consulta = consulta.replace("salidas.csv", salidas.as_posix().replace("'", "''"))`,
        "        filas = c.execute(consulta, parametros).fetchall()",
        "        resultados.append([fila[:2] for fila in filas] if consulta.startswith('DESCRIBE ') else filas)",
        "print(json.dumps({'version': version, 'resultados': resultados}))",
    ].join("\n");
    const nativo = spawnSync(
        "uv", ["run", "--locked", "--no-python-downloads", "python", "-X", "utf8", "-c", codigo, ruta],
        { cwd: raiz, input: JSON.stringify(consultas), encoding: "utf8", maxBuffer: 8 * 1024 * 1024 },
    );
    if (nativo.error || nativo.status !== 0) {
        throw new Error(nativo.stderr || String(nativo.error));
    }
    return JSON.parse(nativo.stdout);
}

async function comprobarModulos(ruta, mes) {
    for (const variante of ["mvp", "eh"]) await comprobar(ruta, mes, variante);
}

// Sin ejecutar servidores ni instalar dbt en el entorno de Pages.
async function comprobarExperimentos() {
    const leer = async ruta => (await readFile(join(raiz, ruta), "utf8")).replaceAll("\r\n", "\n");
    const sellos = JSON.parse(await leer("web/src/datos/capturas/arquitecturas.json"));
    for (const id of ["frozen", "quack", "dbt"]) {
        const texto = await leer(`web/public/capturas/${id}.json`);
        assert.equal(createHash("sha256").update(texto).digest("hex"), sellos[id], id);
        const d = JSON.parse(texto);
        assert.equal(d.escenario, id);
        assert.deepEqual(d.entradas.map(e => e.mes), id === "dbt" ? ["2026-08", "2026-09"] : ["2026-09"]);
        for (const e of d.entradas) {
            assert.equal(e.carpeta, e.mes === "2026-08" ? "2026-08/" : "");
            const m = JSON.parse(await leer(`web/public/datos/${e.carpeta}manifest.json`));
            assert.equal(m.id_catalogo, e.catalogo);
            assert.equal(m.snapshots.id, e.snapshot);
            const archivos = id === "dbt" ? ["hitos.parquet", "vuelos.parquet"] : ["vuelos.parquet"];
            assert.deepEqual(Object.keys(e.archivos).sort(), archivos);
            for (const nombre of archivos) assert.equal(m.archivos[nombre].sha256, e.archivos[nombre]);
        }
        if (id === "frozen") {
            assert.equal(d.wasm, PACKAGE_VERSION);
            assert.match(d.error, /version number 999.*between 64 and 67/);
            assert(d.rangos.some(([a, b]) => a >= 0 && b >= a && b - a + 1 < d.bytes));
            assert.deepEqual([d.paridad, d.medianaFriaMs, d.medianaCalienteMs], [null, null, null]);
        } else if (id === "quack") {
            assert.equal(d.cerrado, true);
            assert.deepEqual(d.casos.map(c => c.local), [[[2, 118, 105]], [[30, 1086, 105]]]);
            for (const [i, caso] of d.casos.entries()) {
                const sql = await leer(`web/src/sql/guia/guia-fases${i ? "-mes" : ""}.sql`);
                assert(caso.sql.includes(sql.trim().replace(/;$/, "").replace("read_parquet('vuelos.parquet')", "vuelos")));
                assert.equal(caso.clientes.length, 2);
                for (const c of caso.clientes) {
                    assert.deepEqual(c.filas, caso.local);
                    assert(c.solicitudes >= 2 && c.envio > 0 && c.recibido > 0);
                }
            }
        } else {
            assert.deepEqual(d.errores, { clave_repetida: 1, hito_huerfano: 1 });
            assert.deepEqual(d.inicial, d.repeticion);
            for (const [tipo, nombres] of [["models", ["preparacion", "hitos", "duraciones"]],
                ["tests", ["clave_repetida", "hito_huerfano", "paridad"]]]) {
                for (const nombre of nombres) {
                    const sql = await leer(`experimentos/dbt/${tipo}/${nombre}.sql`);
                    assert.equal(d.sql[nombre].trim(), sql.trim(), nombre);
                }
            }
        }
    }
    console.log("Frozen, Quack y dbt · huellas, entradas y controles de las capturas verificados");
}

const ruta = process.argv[2];
if (ruta) {
    await comprobarModulos(resolve(ruta));
} else {
    await comprobarExperimentos();
    for (const script of ["capturar-motor", "generar-laboratorio", "capturar-ingenieria"]) {
        const captura = spawnSync("uv", ["run", "--locked", "--no-python-downloads", "python",
            "-X", "utf8", `web/scripts/${script}.py`, "--comprobar"], { cwd: raiz, stdio: "inherit" });
        assert.equal(captura.status, 0, `Capturas nativas de ${script}`);
    }
    const { predeterminado, entregas } = JSON.parse(await readFile(new URL("../src/datos/periodos.json", import.meta.url), "utf8"));
    const meses = new Set(entregas.map(({ mes }) => mes));
    assert.equal(predeterminado, "2026-09");
    assert(meses.has("2026-08"), "Falta la entrega de agosto");
    assert(meses.has(predeterminado) && meses.size === entregas.length, "Periodo por defecto ausente o meses duplicados");
    const base = fileURLToPath(new URL("../public/datos/", import.meta.url));
    for (const { mes, carpeta } of entregas) {
        assert.match(mes, /^\d{4}-(0[1-9]|1[0-2])$/);
        assert.equal(carpeta, mes === predeterminado ? "" : mes);
        await comprobarModulos(join(base, carpeta), mes);
    }
}
