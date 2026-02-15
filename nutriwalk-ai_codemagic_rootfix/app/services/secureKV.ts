import * as SecureStore from "expo-secure-store";
import CryptoJS from "crypto-js";

/**
 * App-level encryption for local persistence.
 * - Stores an AES key in SecureStore
 * - Encrypts JSON payloads before writing to AsyncStorage-like storage
 *
 * This is a pragmatic approach for Expo managed workflow.
 * If you move to bare workflow, replace with SQLCipher (best).
 */

const KEY_NAME = "nutriwalk_aes_key_v1";

async function getOrCreateKey(): Promise<string> {
  const existing = await SecureStore.getItemAsync(KEY_NAME);
  if (existing) return existing;
  // 32 bytes entropy encoded as hex
  const random = CryptoJS.lib.WordArray.random(32).toString();
  await SecureStore.setItemAsync(KEY_NAME, random);
  return random;
}

export async function encryptString(plain: string): Promise<string> {
  const key = await getOrCreateKey();
  return CryptoJS.AES.encrypt(plain, key).toString();
}

export async function decryptString(cipher: string): Promise<string> {
  const key = await getOrCreateKey();
  const bytes = CryptoJS.AES.decrypt(cipher, key);
  const out = bytes.toString(CryptoJS.enc.Utf8);
  if (!out) throw new Error("Decrypt failed");
  return out;
}
