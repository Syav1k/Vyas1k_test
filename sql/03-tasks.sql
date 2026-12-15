USE shop_db;
SELECT id,title,price FROM products WHERE price > 5000 ORDER BY price DESC;
SELECT c.name, COUNT(p.id) AS products FROM categories c LEFT JOIN products p ON p.category_id=c.id GROUP BY c.id,c.name;
UPDATE products SET price=90000 WHERE id=1;
SELECT id,title,price FROM products WHERE id=1;
INSERT INTO products(title,price,stock,category_id) VALUES ('Веб-камера',4200,12,2);
SELECT p.id,p.title,p.price,p.stock,c.name FROM products p JOIN categories c ON c.id=p.category_id ORDER BY p.id;
