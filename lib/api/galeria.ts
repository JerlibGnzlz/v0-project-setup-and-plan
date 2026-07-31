import axios from 'axios'
import { apiClient } from './client'

export type TipoGaleria = 'IMAGEN' | 'VIDEO'

export interface GaleriaImagen {
  id: string
  titulo: string
  descripcion?: string
  imagenUrl: string
  tipo: TipoGaleria
  categoria?: string
  convencionId?: string
  orden: number
  activa: boolean
  createdAt: string
  updatedAt: string
  // Campos para videos
  videoOriginalUrl?: string // URL sin transformaciones de Cloudinary
  videoStartTime?: number // Segundo de inicio del recorte
  videoEndTime?: number // Segundo de fin del recorte
  thumbnailTime?: number // Segundo para el thumbnail personalizado
}

export interface UpdateGaleriaPayload {
  titulo?: string
  descripcion?: string
  imagenUrl?: string
  tipo?: TipoGaleria
  categoria?: string
  convencionId?: string | null
  orden?: number
  activa?: boolean
  videoOriginalUrl?: string
  videoStartTime?: number
  videoEndTime?: number
  thumbnailTime?: number
}

async function updateActivityOneByOne(data: {
  ids: string[]
  categoria: string
  convencionId?: string | null
  syncTituloFromLabel?: string
}): Promise<{ updated: number }> {
  const fromLabel = data.syncTituloFromLabel?.trim().toLowerCase()
  const allItems = fromLabel ? await galeriaApi.getAll() : []
  let updated = 0

  for (const id of data.ids) {
    const payload: UpdateGaleriaPayload = {
      categoria: data.categoria,
      convencionId: data.convencionId ?? null,
    }

    if (fromLabel) {
      const item = allItems.find(img => img.id === id)
      if (item && item.titulo.trim().toLowerCase() === fromLabel) {
        payload.titulo = data.categoria
      }
    }

    await galeriaApi.update(id, payload)
    updated++
  }

  return { updated }
}

export const galeriaApi = {
  getAll: async (): Promise<GaleriaImagen[]> => {
    const response = await apiClient.get<GaleriaImagen[]>('/galeria')
    return response.data
  },

  getById: async (id: string): Promise<GaleriaImagen> => {
    const response = await apiClient.get<GaleriaImagen>(`/galeria/${id}`)
    return response.data
  },

  create: async (
    data: Omit<GaleriaImagen, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<GaleriaImagen> => {
    const response = await apiClient.post<GaleriaImagen>('/galeria', data)
    return response.data
  },

  update: async (id: string, data: UpdateGaleriaPayload): Promise<GaleriaImagen> => {
    const response = await apiClient.patch<GaleriaImagen>(`/galeria/${id}`, data)
    return response.data
  },

  updateActivityBulk: async (data: {
    ids: string[]
    categoria: string
    convencionId?: string | null
    syncTituloFromLabel?: string
  }): Promise<{ updated: number }> => {
    try {
      const response = await apiClient.patch<{ updated: number }>('/galeria/bulk/activity', data)
      return response.data
    } catch (error: unknown) {
      const isMissingBulkEndpoint =
        axios.isAxiosError(error) &&
        (error.response?.status === 404 || error.response?.status === 405)

      if (!isMissingBulkEndpoint) {
        throw error
      }

      return updateActivityOneByOne(data)
    }
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/galeria/${id}`)
  },
}
