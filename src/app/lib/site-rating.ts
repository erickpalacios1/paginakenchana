"use server";

import { revalidatePath } from "next/cache";
import { saveSiteRating } from "./shop-db";

export async function submitSiteRating(id: string, score: FormDataEntryValue | null) {
  if (typeof id !== "string" || !/^[0-9a-f]{32}$/.test(id) ||
    typeof score !== "string" || !/^[1-5]$/.test(score)) {
    return { error: "Selecciona una calificación de 1 a 5 estrellas." };
  }

  try {
    await saveSiteRating(id, Number(score));
  } catch {
    return { error: "No pudimos guardar tu calificación. Inténtalo de nuevo." };
  }
  revalidatePath("/admin");
  return { saved: true };
}
