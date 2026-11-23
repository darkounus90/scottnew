import "server-only";
import { db, transaction } from "./db";
import { authorize, HttpError, sameOrigin } from "./auth";
import { body, json } from "./http";
import {
  categorySchema,
  productSchema,
  stockSchema,
  userSchema,
  userUpdateSchema,
  uuid,
} from "../validation";
import { randomUUID } from "node:crypto";
import { hashPassword } from "../password";
const productSelect = `SELECT p.id,p.title,p.description,p.price::float8 AS price,p.stock,p.category_id AS "categoryId",c.name AS category,p.images,p.status,p.created_at AS "createdAt",p.updated_at AS "updatedAt" FROM products p JOIN categories c ON c.id=p.category_id`;
const categorySelect = `SELECT id,name,description,status,created_at AS "createdAt",updated_at AS "updatedAt" FROM categories`;
const adminSelect = `SELECT id,name,email,role,status,created_at AS "createdAt",updated_at AS "updatedAt" FROM admins`;
export async function catalog(resource: string) {
  if (resource === "products")
    return json(
      (
        await db().query(
          `${productSelect.replace('p.stock,', '(p.stock-p.reserved_stock) AS stock,')} WHERE p.status='published' AND c.status='active' ORDER BY p.created_at DESC`,
        )
      ).rows,
    );
  if (resource === "categories")
    return json(
      (
        await db().query(
          `${categorySelect} WHERE status='active' ORDER BY name`,
        )
      ).rows,
    );
  throw new HttpError(404, "Ruta no encontrada.");
}
export async function adminApi(request: Request, path: string[]) {
  const [resource, id, action] = path;
  if (resource === "inventory" && path.length === 1 && request.method === "GET") {
    await authorize();
    const url = new URL(request.url);
    const productId = url.searchParams.get("product");
    if (productId) uuid.parse(productId);
    const page = Math.max(1, Math.min(100000, Number(url.searchParams.get("page")) || 1));
    if (!Number.isInteger(page)) throw new HttpError(400, "Página inválida.");
    const where = productId ? " WHERE m.product_id=$1" : "";
    const values = productId ? [productId] : [];
    const total = (await db().query(`SELECT count(*)::int AS count FROM inventory_movements m${where}`, values)).rows[0].count;
    const movements = (await db().query(`SELECT m.id,m.product_id AS "productId",p.title AS product,m.previous_stock AS "previousStock",m.resulting_stock AS "resultingStock",m.reason,a.name AS actor,m.created_at AS "createdAt" FROM inventory_movements m JOIN products p ON p.id=m.product_id JOIN admins a ON a.id=m.created_by${where} ORDER BY m.created_at DESC,m.id DESC LIMIT 25 OFFSET $${values.length + 1}`, [...values, (page - 1) * 25])).rows;
    return json({ movements, total, page, pageSize: 25 });
  }
  if (
    !["products", "categories", "users"].includes(resource) ||
    path.length > 3 ||
    (action && (resource !== "products" || action !== "stock"))
  )
    throw new HttpError(404, "Ruta no encontrada.");
  const write = request.method !== "GET";
  if (write) sameOrigin(request);
  const actor = await authorize(write || resource === "users");
  if (id) uuid.parse(id);
  if (request.method === "GET") {
    if (action) throw new HttpError(405, "Método no permitido.");
    const query =
      resource === "products"
        ? productSelect
        : resource === "categories"
          ? categorySelect
          : adminSelect;
    const condition = id
      ? ` WHERE ${resource === "products" ? "p." : ""}id=$1`
      : "";
    const rows = (
      await db().query(
        query +
          condition +
          (resource === "products"
            ? " ORDER BY p.created_at DESC"
            : resource === "categories"
              ? " ORDER BY name"
              : " ORDER BY created_at DESC"),
        id ? [id] : [],
      )
    ).rows;
    if (id && !rows.length) throw new HttpError(404, "Registro no encontrado.");
    return json(id ? rows[0] : rows);
  }
  if (
    !["POST", "PATCH", "DELETE"].includes(request.method) ||
    (request.method === "POST" && id && !action) ||
    (request.method !== "POST" && !id)
  )
    throw new HttpError(405, "Método no permitido.");
  if (resource === "users") {
    const input =
      request.method === "DELETE"
        ? null
        : (request.method === "POST" ? userSchema : userUpdateSchema).parse(
            await body(request),
          );
    const hashed = input?.password ? await hashPassword(input.password) : null;
    const result = await transaction(async (client) => {
      // Serialize every user mutation, including bootstrap, to protect the last active superadmin.
      await client.query("SELECT pg_advisory_xact_lock(731102)");
      if (request.method === "POST" && input) {
        const uid = randomUUID();
        await client.query(
          "INSERT INTO admins(id,name,email,role,status,password_hash) VALUES($1,$2,$3,$4,$5,$6)",
          [uid, input.name, input.email, input.role, input.status, hashed],
        );
        return { id: uid };
      }
      const old = (
        await client.query("SELECT * FROM admins WHERE id=$1 FOR UPDATE", [id])
      ).rows[0];
      if (!old) throw new HttpError(404, "Usuario no encontrado.");
      const nextRole = input?.role ?? old.role,
        nextStatus = input?.status ?? "disabled";
      if (
        old.role === "superadmin" &&
        old.status === "active" &&
        (nextRole !== "superadmin" || nextStatus !== "active")
      ) {
        const count = await client.query(
          "SELECT count(*)::int AS count FROM admins WHERE role='superadmin' AND status='active'",
        );
        if (count.rows[0].count <= 1)
          throw new HttpError(
            409,
            "Debe permanecer al menos un superadmin activo.",
          );
      }
      if (input)
        await client.query(
          "UPDATE admins SET name=$2,email=$3,role=$4,status=$5,password_hash=coalesce($6,password_hash),updated_at=now() WHERE id=$1",
          [id, input.name, input.email, input.role, input.status, hashed],
        );
      else
        await client.query(
          "UPDATE admins SET status='disabled',updated_at=now() WHERE id=$1",
          [id],
        );
      await client.query("DELETE FROM sessions WHERE user_id=$1", [id]);
      return { id };
    });
    return json(
      { success: true, ...result },
      request.method === "POST" ? 201 : 200,
    );
  }
  if (resource === "categories") {
    const input =
      request.method === "DELETE"
        ? null
        : categorySchema.parse(await body(request));
    const cid = id ?? randomUUID();
    await transaction(async (client) => {
      if (request.method === "POST" && input)
        await client.query(
          "INSERT INTO categories(id,name,description,status,created_by,updated_by) VALUES($1,$2,$3,$4,$5,$5)",
          [cid, input.name, input.description, input.status, actor.id],
        );
      else {
        const existing = await client.query(
          "SELECT id FROM categories WHERE id=$1 FOR UPDATE",
          [cid],
        );
        if (!existing.rowCount)
          throw new HttpError(404, "Categoría no encontrada.");
        // Products retain a stable category foreign key when a category is renamed or archived.
        await client.query(
          "UPDATE categories SET name=coalesce($2,name),description=coalesce($3,description),status=$4,updated_by=$5,updated_at=now() WHERE id=$1",
          [
            cid,
            input?.name ?? null,
            input?.description ?? null,
            input?.status ?? "archived",
            actor.id,
          ],
        );
      }
    });
    return json(
      { success: true, id: cid },
      request.method === "POST" ? 201 : 200,
    );
  }
  const pid = id ?? randomUUID();
  if (action === "stock") {
    if (request.method !== "POST")
      throw new HttpError(405, "Método no permitido.");
    const input = stockSchema.parse(await body(request));
    const stock = await transaction(async (client) => {
      const old = (
        await client.query(
          "SELECT stock,reserved_stock FROM products WHERE id=$1 AND status<>'archived' FOR UPDATE",
          [pid],
        )
      ).rows[0];
      if (!old) throw new HttpError(404, "Producto no encontrado.");
      const next = old.stock + input.delta;
      if (next < old.reserved_stock || next > 2147483647)
        throw new HttpError(409, "Stock fuera de rango.");
      await client.query(
        "UPDATE products SET stock=$2,updated_at=now(),updated_by=$3 WHERE id=$1",
        [pid, next, actor.id],
      );
      await client.query(
        "INSERT INTO inventory_movements(id,product_id,previous_stock,resulting_stock,reason,created_by) VALUES($1,$2,$3,$4,$5,$6)",
        [randomUUID(), pid, old.stock, next, input.reason, actor.id],
      );
      return next;
    });
    return json({ success: true, stock });
  }
  if (request.method === "DELETE") {
    const result = await db().query(
      "UPDATE products SET status='archived',updated_at=now(),updated_by=$2 WHERE id=$1",
      [pid, actor.id],
    );
    if (!result.rowCount) throw new HttpError(404, "Producto no encontrado.");
    return json({ success: true, id: pid });
  }
  const input = productSchema.parse(await body(request));
  await transaction(async (client) => {
    const cat = await client.query(
      "SELECT id FROM categories WHERE id=$1 AND status='active' FOR SHARE",
      [input.category],
    );
    if (!cat.rowCount)
      throw new HttpError(400, "Selecciona una categoría activa.");
    const values = [
      pid,
      input.title,
      input.description,
      input.price,
      input.stock,
      input.category,
      JSON.stringify(input.images),
      input.status,
      actor.id,
    ];
    if (request.method === "POST")
      await client.query(
        "INSERT INTO products(id,title,description,price,stock,category_id,images,status,created_by,updated_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$9)",
        values,
      );
    else {
      const old = (
        await client.query(
          "SELECT stock,reserved_stock FROM products WHERE id=$1 FOR UPDATE",
          [pid],
        )
      ).rows[0];
      if (!old) throw new HttpError(404, "Producto no encontrado.");
      if (input.expectedStock === undefined)
        throw new HttpError(
          400,
          "Incluye expectedStock para evitar sobrescribir ajustes simultáneos.",
        );
      if (input.stock < old.reserved_stock) throw new HttpError(409, "El stock no puede ser menor que las unidades reservadas.");
      if (old.stock !== input.expectedStock)
        throw new HttpError(
          409,
          "El stock cambió. Recarga el producto antes de guardar.",
        );
      await client.query(
        "UPDATE products SET title=$2,description=$3,price=$4,stock=$5,category_id=$6,images=$7,status=$8,updated_by=$9,updated_at=now() WHERE id=$1",
        values,
      );
      if (old.stock !== input.stock)
        await client.query(
          "INSERT INTO inventory_movements(id,product_id,previous_stock,resulting_stock,reason,created_by) VALUES($1,$2,$3,$4,$5,$6)",
          [
            randomUUID(),
            pid,
            old.stock,
            input.stock,
            "Ajuste desde edición del producto",
            actor.id,
          ],
        );
    }
  });
  return json(
    { success: true, id: pid },
    request.method === "POST" ? 201 : 200,
  );
}
