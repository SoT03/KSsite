-- AlterTable
ALTER TABLE "WatchedItem" ADD COLUMN "rating" INTEGER;

-- Backfill: give every tiered item (except "best") the score the old position-based
-- system gave it, in tenths. Items were spread evenly across their tier's old range
-- by left-to-right order (leftmost = top, rightmost = bottom, a lone item = middle),
-- so each tier list keeps the same tiers, the same order and (to 0.05) the same scores.
UPDATE "WatchedItem" AS w
SET "rating" = ROUND(10 * (
  CASE WHEN lane.cnt <= 1 THEN (r.top + r.bottom) / 2
       ELSE r.top - (lane.idx::numeric / (lane.cnt - 1)) * (r.top - r.bottom)
  END
))
FROM (
  SELECT "id",
         "tier",
         ROW_NUMBER() OVER (PARTITION BY "userId", "tier" ORDER BY "order", "itemId") - 1 AS idx,
         COUNT(*) OVER (PARTITION BY "userId", "tier") AS cnt
  FROM "WatchedItem"
  WHERE "tier" IS NOT NULL AND "tier" <> 'best'
) AS lane
JOIN (VALUES
  ('10-9',    10.0, 9.0),
  ('8.5-7.5',  8.5, 7.5),
  ('7-6',      7.0, 6.0),
  ('5.5-4',    5.5, 4.0),
  ('3.5-2',    3.5, 2.0),
  ('1',        1.0, 1.0)
) AS r(tier, top, bottom) ON r.tier = lane."tier"
WHERE w."id" = lane."id";
