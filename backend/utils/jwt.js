import { SignJWT, jwtVerify } from "jose";
import { config } from "./config.js";

const key = new TextEncoder().encode(config.jwtSecret);

/** `version` must match User.tokenVersion, which lets logout revoke issued tokens. */
export function signToken(userId, version) {
  return new SignJWT({ v: version })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime(config.jwtExpiresIn)
    .sign(key);
}

export async function verifyToken(token) {
  const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
  return { userId: payload.sub, version: payload.v };
}
