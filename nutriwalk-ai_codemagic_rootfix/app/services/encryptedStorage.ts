import AsyncStorage from "@react-native-async-storage/async-storage";
import { encryptString, decryptString } from "./secureKV";

export async function setEncryptedJSON(key: string, value: any): Promise<void> {
  const plain = JSON.stringify(value);
  const cipher = await encryptString(plain);
  await AsyncStorage.setItem(key, cipher);
}

export async function getDecryptedJSON<T>(key: string): Promise<T | null> {
  const cipher = await AsyncStorage.getItem(key);
  if (!cipher) return null;
  const plain = await decryptString(cipher);
  return JSON.parse(plain) as T;
}
