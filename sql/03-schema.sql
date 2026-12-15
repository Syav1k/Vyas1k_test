CREATE DATABASE IF NOT EXISTS shop_db CHARACTER SET utf8mb4;
USE shop_db;

CREATE TABLE categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL
);

CREATE TABLE products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(100) NOT NULL,
  price DECIMAL(10,2) NOT NULL CHECK (price >= 0),
  stock INT NOT NULL DEFAULT 0,
  category_id INT NOT NULL,
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

INSERT INTO categories (name) VALUES ('Компьютеры'), ('Аксессуары');

INSERT INTO products (title, price, stock, category_id) VALUES
('Ноутбук 15"', 85000, 10, 1),
('Монитор 27"', 28000, 5, 1),
('Клавиатура', 6500, 20, 2),
('Мышь беспроводная', 2500, 30, 2);
