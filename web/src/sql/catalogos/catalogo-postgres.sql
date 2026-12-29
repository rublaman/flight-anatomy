INSTALL ducklake;
INSTALL postgres;
LOAD ducklake;
LOAD postgres;
ATTACH 'ducklake:postgres:dbname=ducklake_catalog host=localhost port=5432 user=analista' AS lago (
  METADATA_SCHEMA 'aviacion_meta',
  DATA_PATH 'RUTA_ABSOLUTA_COMPARTIDA/',
  DATA_INLINING_ROW_LIMIT 0
);
SELECT snapshot_id FROM lago.snapshots();
