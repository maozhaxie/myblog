import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const keyLength = 64;
const hashFormat = /^([a-f0-9]{32}):([a-f0-9]{128})$/;
const dummySalt = Buffer.alloc(16);
const dummyHash = Buffer.alloc(keyLength);

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keyLength, { N: 32_768, maxmem: 64 * 1024 * 1024 }, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export function validPasswordInput(password: string) {
  return password.length > 0 && Buffer.byteLength(password, "utf8") <= 1_024;
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return `${salt.toString("hex")}:${key.toString("hex")}`;
}

export async function verifyPassword(password: string, saved?: string) {
  const parsed = saved?.match(hashFormat);
  const validInput = validPasswordInput(password);
  const salt = parsed ? Buffer.from(parsed[1], "hex") : dummySalt;
  const expected = parsed ? Buffer.from(parsed[2], "hex") : dummyHash;
  const actual = await derive(validInput ? password : "", salt);
  return timingSafeEqual(actual, expected) && Boolean(parsed) && validInput;
}
