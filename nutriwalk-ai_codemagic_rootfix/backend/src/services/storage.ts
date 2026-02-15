import { supabase, MEAL_BUCKET } from "./supabase.js";

function makePhotoId() {
  return `ph_${Date.now()}_${Math.random().toString(16).slice(2, 10)}`;
}

function objectPath(userId: string, photoId: string) {
  return `${userId}/${photoId}.jpg`;
}

export async function createSignedUploadUrl(params: { userId: string; contentType: string }) {
  const photoId = makePhotoId();
  const path = objectPath(params.userId, photoId);

  const { data, error } = await supabase.storage.from(MEAL_BUCKET).createSignedUploadUrl(path);
  if (error) throw error;

  return { photoId, uploadUrl: data.signedUrl, token: (data as any).token, path: (data as any).path, expiresInSeconds: 300 };
}

export async function downloadPhotoBytes(params: { userId: string; photoId: string }) {
  const path = objectPath(params.userId, params.photoId);
  const { data, error } = await supabase.storage.from(MEAL_BUCKET).download(path);
  if (error) throw error;

  const ab = await data.arrayBuffer();
  return { bytes: Buffer.from(ab), contentType: "image/jpeg" as const };
}
