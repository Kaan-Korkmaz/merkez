// Merkez yalnızca sahibine açıktır. Firestore kuralı da aynı uid'i kontrol eder.
export const SAHIP_UID = 'xMp4IAZ1ImcuTqUrEGBKKjc4rn22';

export function sahipMi(uid) {
  return typeof uid === 'string' && uid.length > 0 && uid === SAHIP_UID;
}
