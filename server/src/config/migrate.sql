-- user table
CREATE TABLE
    IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(150) UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role VARCHAR(20) DEFAULT 'cashier' CHECK (role IN ('admin', 'cashier')),
        created_at TIMESTAMP DEFAULT NOW ()
    );

-- category 
CREATE TABLE
    IF NOT EXISTS categories (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) UNIQUE NOT NULL,
        image_url TEXT DEFAULT NULL,
        created_at TIMESTAMP DEFAULT NOW ()
    );

--munu items
CREATE TABLE IF NOT EXISTS menu_items (
  id          SERIAL PRIMARY KEY,
  category_id INTEGER             NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  name        VARCHAR(150)        NOT NULL,
  description TEXT,
  price       NUMERIC(10, 2)      NOT NULL,
  
  image_url    TEXT,
  is_available BOOLEAN            DEFAULT TRUE,
  created_at  TIMESTAMP           DEFAULT NOW()
);
-- cafe_tbales
CREATE TABLE
    IF NOT EXISTS cafe_tables (
        id SERIAL PRIMARY KEY,
        table_number INTEGER UNIQUE NOT NULL,
        capacity INTEGER NOT NULL DEFAULT 4,
        status VARCHAR(20) NOT NULL DEFAULT 'free' CHECK (status IN ('free', 'pack')),
        created_at TIMESTAMP DEFAULT NOW ()
    );

-- order table
CREATE TABLE IF NOT EXISTS orders (
  id             SERIAL PRIMARY KEY,
  user_id        INTEGER        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  table_id       INTEGER        REFERENCES cafe_tables(id) ON DELETE SET NULL, -- NULL for takeaway
  type           VARCHAR(20)    NOT NULL DEFAULT 'dine-in',  -- 'dine-in' | 'takeaway'
  status         VARCHAR(20)    NOT NULL DEFAULT 'pending',  -- 'pending' | 'ready' | 'paid' | 'cancelled'
  subtotal       NUMERIC(10, 2) NOT NULL DEFAULT 0,
  vat_amount     NUMERIC(10, 2) NOT NULL DEFAULT 0,
  total          NUMERIC(10, 2) NOT NULL DEFAULT 0,
  payment_method VARCHAR(20),   -- 'cash' | 'card' | 'esewa' | 'khalti' -- NULL until paid
  paid_at        TIMESTAMP,     -- NULL until paid
  created_at     TIMESTAMP      DEFAULT NOW()
);
-- order item
CREATE TABLE IF NOT EXISTS order_items (
  id           SERIAL PRIMARY KEY,
  order_id     INTEGER        NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id INTEGER        NOT NULL REFERENCES menu_items(id) ON DELETE RESTRICT,
  quantity     INTEGER        NOT NULL CHECK (quantity > 0),
  unit_price   NUMERIC(10, 2) NOT NULL, -- snapshot of price at time of order
  note         TEXT,                    -- e.g. 'no sugar', 'extra spicy'
  created_at   TIMESTAMP      DEFAULT NOW()
);