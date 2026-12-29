INSTALL ducklake;
LOAD ducklake;
ATTACH 'ducklake:catalogo.duckdb' AS lago (
  DATA_PATH 'parquet_local/',
  DATA_INLINING_ROW_LIMIT 0
);
SELECT snapshot_id FROM lago.snapshots();
