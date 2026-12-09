import { type Data, validateData } from "./data";
const KEY = "pickloop:data";
export function readData(): Data | null {
  const raw = localStorage.getItem(KEY);
  return raw === null ? null : validateData(JSON.parse(raw));
}
export function writeData(data: Data) { localStorage.setItem(KEY, JSON.stringify(data)); }
