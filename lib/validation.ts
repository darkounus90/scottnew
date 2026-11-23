import { z } from "zod";
export const uuid = z.string().uuid();
export const email = z
  .email()
  .max(254)
  .transform((v) => v.toLowerCase());
export const password = z.string().min(12).max(128);
export const categorySchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    description: z.string().trim().max(3000).default(""),
    status: z.enum(["active", "archived"]).default("active"),
  })
  .strict();
export const productSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    description: z.string().trim().max(10000),
    price: z
      .number()
      .positive()
      .max(999999999)
      .refine(
        (n) => Math.abs(n * 100 - Math.round(n * 100)) < 0.00001,
        "Máximo dos decimales",
      ),
    stock: z.number().int().min(0).max(2147483647),
    category: uuid,
    images: z
      .array(
        z
          .url()
          .max(2048)
          .refine((v) => v.startsWith("https://"), "Usa una URL HTTPS"),
      )
      .max(5),
    status: z.enum(["draft", "published", "archived"]).default("published"),
    expectedStock: z.number().int().min(0).optional(),
  })
  .strict();
export const registrationSchema = z.object({
  name: z.string().trim().min(1).max(120), email, password,
}).strict();
export const userSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    email,
    role: z.enum(["customer", "superadmin", "viewer"]),
    status: z.enum(["active", "disabled"]).default("active"),
    password,
  })
  .strict();
export const userUpdateSchema = userSchema
  .omit({ password: true })
  .extend({ password: password.optional() });
export const stockSchema = z
  .object({
    delta: z.number().int().min(-2147483647).max(2147483647),
    reason: z.string().trim().min(1).max(500),
  })
  .strict();
