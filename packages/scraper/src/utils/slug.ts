export function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Remueve tildes y diacríticos
    .replace(/[^a-z0-9\s-]/g, "")   // Remueve caracteres especiales
    .trim()
    .replace(/\s+/g, "-")            // Reemplaza espacios con guiones
    .replace(/-+/g, "-");            // Remueve guiones duplicados
}
