-- ============================================================================
-- 0011_slide_indexes.sql — 幻燈片與分組高頻查詢索引優化
-- ============================================================================
-- 目的：
--   1. ay_slide 補上複合索引 (gid, status, sorting, id)，消除按分組查詢時的全表掃描與臨時排序
--   2. ay_slide_group 補上 LOWER(pathname) 表達式索引，配合查詢條件 WHERE LOWER(pathname) = ?
-- 安全性：全冪等語法（CREATE INDEX IF NOT EXISTS），可安全重複執行
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_slide_gid_status_sort ON ay_slide (gid, status, sorting, id);
CREATE INDEX IF NOT EXISTS idx_slide_group_pathname_lower ON ay_slide_group (LOWER(pathname), sorting);
