import "server-only";
import { db } from "./db";
import { HttpError } from "./auth";
import { tokenHash } from "../password";

export async function throttleAuth(email: string, prefix = "") {
  for (const key of [`${prefix}global`, `${prefix}${tokenHash(email)}`]) {
    const limit = key === `${prefix}global` ? 100 : 10;
    const attempt = await db().query(
      `INSERT INTO login_attempts(key,attempts,reset_at) VALUES($1,1,now()+interval '15 minutes')
       ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN login_attempts.reset_at<now() THEN 1 ELSE login_attempts.attempts+1 END,
       reset_at=CASE WHEN login_attempts.reset_at<now() THEN now()+interval '15 minutes' ELSE login_attempts.reset_at END RETURNING attempts`,
      [key],
    );
    if (attempt.rows[0].attempts > limit)
      throw new HttpError(429, "Demasiados intentos. Intenta en 15 minutos.");
  }
}
