BEGIN;
CREATE TABLE lago.main.salidas (
  id INTEGER, vuelo VARCHAR, minutos INTEGER
);
INSERT INTO lago.main.salidas VALUES
  (1, 'DL752', 10), (2, 'DL810', 4), (3, 'DL752', 6);
COMMIT;

SELECT snapshot_id FROM lago.snapshots() ORDER BY snapshot_id;

BEGIN;
UPDATE lago.main.salidas SET minutos = 14 WHERE id = 1;
COMMIT;

SELECT snapshot_id FROM lago.snapshots() ORDER BY snapshot_id;
