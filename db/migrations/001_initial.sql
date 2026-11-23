CREATE TABLE admins (
 id uuid PRIMARY KEY, email text NOT NULL UNIQUE, name text NOT NULL,
 password_hash text NOT NULL, role text NOT NULL CHECK(role IN ('superadmin','viewer')),
 status text NOT NULL DEFAULT 'active' CHECK(status IN ('active','disabled')),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE sessions (token_hash text PRIMARY KEY, user_id uuid NOT NULL REFERENCES admins(id), expires_at timestamptz NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX ON sessions(user_id);
CREATE INDEX ON sessions(expires_at);
CREATE TABLE login_attempts (key text PRIMARY KEY, attempts integer NOT NULL, reset_at timestamptz NOT NULL);
CREATE TABLE categories (
 id uuid PRIMARY KEY, name text NOT NULL, description text NOT NULL DEFAULT '',
 status text NOT NULL CHECK(status IN ('active','archived')),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 created_by uuid NOT NULL REFERENCES admins(id), updated_by uuid NOT NULL REFERENCES admins(id)
);
CREATE UNIQUE INDEX categories_active_name ON categories(lower(name)) WHERE status='active';
CREATE TABLE products (
 id uuid PRIMARY KEY, title text NOT NULL, description text NOT NULL, price numeric(11,2) NOT NULL CHECK(price>0),
 stock integer NOT NULL CHECK(stock>=0), category_id uuid NOT NULL REFERENCES categories(id), images jsonb NOT NULL DEFAULT '[]',
 status text NOT NULL CHECK(status IN ('draft','published','archived')),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 created_by uuid NOT NULL REFERENCES admins(id), updated_by uuid NOT NULL REFERENCES admins(id)
);
CREATE INDEX ON products(category_id);
CREATE TABLE inventory_movements (id uuid PRIMARY KEY, product_id uuid NOT NULL REFERENCES products(id), previous_stock integer NOT NULL, resulting_stock integer NOT NULL CHECK(resulting_stock>=0), reason text NOT NULL, created_by uuid NOT NULL REFERENCES admins(id), created_at timestamptz NOT NULL DEFAULT now());
