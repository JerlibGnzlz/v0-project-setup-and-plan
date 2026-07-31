import type { GaleriaImagen } from '@/lib/api/galeria'

export interface GaleriaActivityContext {
  convencionId?: string
  categoria: string
}

export interface GaleriaActivityGroup {
  key: string
  label: string
  convencionId?: string
  imagenes: GaleriaImagen[]
}

export function getGaleriaActivityLabel(
  imagen: GaleriaImagen,
  convencionTitles: Record<string, string>
): string {
  if (imagen.convencionId && convencionTitles[imagen.convencionId]) {
    return convencionTitles[imagen.convencionId]
  }
  if (imagen.categoria?.trim()) {
    return imagen.categoria.trim()
  }
  if (imagen.titulo?.trim()) {
    return imagen.titulo.trim()
  }
  return 'Sin actividad'
}

export function groupGaleriaImagenesByActivity(
  imagenes: GaleriaImagen[],
  convencionTitles: Record<string, string>
): GaleriaActivityGroup[] {
  const groups = new Map<string, GaleriaActivityGroup>()

  for (const imagen of imagenes) {
    const label = getGaleriaActivityLabel(imagen, convencionTitles)
    const key = imagen.convencionId ? `convencion:${imagen.convencionId}` : `categoria:${label}`

    const existing = groups.get(key)
    if (existing) {
      existing.imagenes.push(imagen)
      continue
    }

    groups.set(key, {
      key,
      label,
      convencionId: imagen.convencionId,
      imagenes: [imagen],
    })
  }

  return Array.from(groups.values()).sort((a, b) => a.label.localeCompare(b.label, 'es'))
}

export function buildConvencionTitleMap(
  convenciones: { id: string; titulo: string }[]
): Record<string, string> {
  return Object.fromEntries(convenciones.map(c => [c.id, c.titulo]))
}
