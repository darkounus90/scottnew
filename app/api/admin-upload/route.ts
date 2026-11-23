import { v2 as cloudinary } from "cloudinary";
import { authorize, HttpError, sameOrigin } from "@/lib/server/auth";
import { handle, json } from "@/lib/server/http";
export const runtime = "nodejs";
export function POST(request: Request) {
  return handle(async () => {
    sameOrigin(request);
    await authorize(true);
    const {
      CLOUDINARY_CLOUD_NAME: cloud_name,
      CLOUDINARY_API_KEY: api_key,
      CLOUDINARY_API_SECRET: api_secret,
    } = process.env;
    if (!cloud_name || !api_key || !api_secret)
      throw new HttpError(
        503,
        "Carga de imágenes no configurada. Configura Cloudinary en el servidor o agrega una URL HTTPS existente.",
      );
    if (Number(request.headers.get("content-length") || 0) > 6 * 1024 * 1024)
      throw new HttpError(413, "La imagen debe pesar menos de 5 MB.");
    const reader = request.body?.getReader();
    if (!reader) throw new HttpError(400, "Selecciona una imagen.");
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 6 * 1024 * 1024) {
        await reader.cancel();
        throw new HttpError(413, "La imagen debe pesar menos de 5 MB.");
      }
      chunks.push(value);
    }
    const bounded = new Request(request.url, {
      method: "POST",
      headers: request.headers,
      body: Buffer.concat(chunks),
    });
    const form = await bounded.formData(),
      file = form.get("file");
    if (
      !(file instanceof File) ||
      file.size > 5 * 1024 * 1024 ||
      file.size === 0
    )
      throw new HttpError(400, "Selecciona una imagen de hasta 5 MB.");
    const bytes = Buffer.from(await file.arrayBuffer());
    const valid =
      (file.type === "image/jpeg" &&
        bytes[0] === 0xff &&
        bytes[1] === 0xd8 &&
        bytes[2] === 0xff) ||
      (file.type === "image/png" &&
        bytes
          .subarray(0, 8)
          .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ||
      (file.type === "image/webp" &&
        bytes.toString("ascii", 0, 4) === "RIFF" &&
        bytes.toString("ascii", 8, 12) === "WEBP");
    if (!valid)
      throw new HttpError(
        400,
        "Solo se permiten imágenes JPEG, PNG o WebP válidas.",
      );
    cloudinary.config({ cloud_name, api_key, api_secret, secure: true });
    const result = await cloudinary.uploader.upload(
      `data:${file.type};base64,${bytes.toString("base64")}`,
      {
        folder: "pedalazo/products",
        resource_type: "image",
        allowed_formats: ["jpg", "png", "webp"],
        timeout: 30000,
      },
    );
    return json({ url: result.secure_url }, 201);
  });
}
