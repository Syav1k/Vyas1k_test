USE shop_db;

SET SESSION cte_max_recursion_depth = 5000;

INSERT INTO products (title, price, stock, category_id)
WITH RECURSIVE seq AS (
  SELECT 1 AS n
  UNION ALL
  SELECT n + 1 FROM seq WHERE n < 5000
)
SELECT CONCAT('Товар ', n), 100 + (n * 37 MOD 90000), 1 + (n MOD 50), 1 + (n MOD 2)
FROM seq;

SELECT COUNT(*) AS products_cnt FROM products;
