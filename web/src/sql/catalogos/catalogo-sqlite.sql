INSTALL ducklake;
INSTALL sqlite;
LOAD ducklake;
LOAD sqlite;
ATTACH 'ducklake:sqlite:catalogo.sqlite' AS lago (
  DATA_PATH 'parquet_sqlite/',
  DATA_INLINING_ROW_LIMIT 0
);
SELECT snapshot_id FROM lago.snapshots();
