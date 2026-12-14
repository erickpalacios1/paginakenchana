"use server";

import { revalidatePath } from "next/cache";
import { saveSiteRating } from "./shop-db";
import { customerKey, normalizeCustomerName } from "./shop";

export async function submitSiteRating(id: string, score: unknown, givenName: unknown, familyName: unknown) {
  if (typeof id !== "string" || !/^[0-9a-f]{32}$/.test(id) ||
    typeof score !== "string" || !/^[1-5]$/.test(score)) {
    return { error: "Selecciona una calificación de 1 a 5 estrellas." };
  }
  if (typeof givenName !== "string" || typeof familyName !== "string" || givenName.length > 80 || familyName.length > 80) {
    return { error: "Escribe tu nombre y apellido." };
  }
  const firstName = normalizeCustomerName(givenName);
  const lastName = normalizeCustomerName(familyName);
  if (!firstName || !lastName) return { error: "Escribe tu nombre y apellido." };

  try {
    const saved = await saveSiteRating(id, customerKey(`${firstName} ${lastName}`), firstName, lastName, Number(score));
    if (!saved) return { error: "Ya hay una calificación registrada con ese nombre y apellido." };
  } catch {
    return { error: "No pudimos guardar tu calificación. Inténtalo de nuevo." };
  }
  revalidatePath("/admin");
  return { saved: true };
}
