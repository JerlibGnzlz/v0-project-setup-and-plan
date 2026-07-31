'use client'

import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { GaleriaActivityContext, GaleriaActivityGroup } from '@/lib/utils/galeria-activity'

interface ConvencionOption {
  id: string
  titulo: string
}

interface GaleriaEditActivityDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  group: GaleriaActivityGroup | null
  convenciones: ConvencionOption[]
  onSubmit: (ids: string[], activity: GaleriaActivityContext, previousLabel: string) => Promise<void>
  isSaving: boolean
}

const CUSTOM_ACTIVITY_VALUE = '__custom__'

export function GaleriaEditActivityDialog({
  open,
  onOpenChange,
  group,
  convenciones,
  onSubmit,
  isSaving,
}: GaleriaEditActivityDialogProps) {
  const [activityMode, setActivityMode] = useState<'convencion' | 'custom'>('convencion')
  const [selectedConvencionId, setSelectedConvencionId] = useState('')
  const [customActivityName, setCustomActivityName] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open || !group) return

    if (group.convencionId && convenciones.some(c => c.id === group.convencionId)) {
      setActivityMode('convencion')
      setSelectedConvencionId(group.convencionId)
      setCustomActivityName('')
    } else {
      setActivityMode(convenciones.length > 0 ? 'custom' : 'custom')
      setSelectedConvencionId(convenciones[0]?.id ?? '')
      setCustomActivityName(group.label)
    }
    setError(null)
  }, [open, group, convenciones])

  const resolveActivity = (): GaleriaActivityContext | null => {
    if (activityMode === 'convencion') {
      const convencion = convenciones.find(c => c.id === selectedConvencionId)
      if (!convencion) {
        setError('Selecciona una actividad / convención')
        return null
      }
      return {
        convencionId: convencion.id,
        categoria: convencion.titulo,
      }
    }

    const categoria = customActivityName.trim()
    if (!categoria) {
      setError('Ingresa el nombre de la actividad')
      return null
    }
    return { categoria }
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!group) return

    const activity = resolveActivity()
    if (!activity) return

    await onSubmit(group.imagenes.map(img => img.id), activity, group.label)
    onOpenChange(false)
  }

  const selectedActivityLabel =
    activityMode === 'convencion'
      ? convenciones.find(c => c.id === selectedConvencionId)?.titulo
      : customActivityName.trim()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Renombrar carpeta de actividad</DialogTitle>
          <DialogDescription>
            Cambia el nombre del grupo para las {group?.imagenes.length ?? 0} foto
            {group && group.imagenes.length !== 1 ? 's' : ''} de{' '}
            <strong>{group?.label}</strong>.
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label>Actividad / Convención *</Label>
            <Select
              value={activityMode === 'convencion' ? selectedConvencionId : CUSTOM_ACTIVITY_VALUE}
              onValueChange={value => {
                if (value === CUSTOM_ACTIVITY_VALUE) {
                  setActivityMode('custom')
                  return
                }
                setActivityMode('convencion')
                setSelectedConvencionId(value)
              }}
              disabled={isSaving}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecciona actividad" />
              </SelectTrigger>
              <SelectContent>
                {convenciones.map(conv => (
                  <SelectItem key={conv.id} value={conv.id}>
                    {conv.titulo}
                  </SelectItem>
                ))}
                <SelectItem value={CUSTOM_ACTIVITY_VALUE}>Otra actividad...</SelectItem>
              </SelectContent>
            </Select>
            {activityMode === 'custom' && (
              <Input
                value={customActivityName}
                onChange={e => setCustomActivityName(e.target.value)}
                placeholder="Ej: Convención Nacional Argentina"
                disabled={isSaving}
              />
            )}
            {selectedActivityLabel && (
              <p className="text-xs text-muted-foreground">
                Las fotos se agruparán en: <strong>{selectedActivityLabel}</strong>
              </p>
            )}
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving || !group}>
              {isSaving ? (
                <>
                  <Loader2 className="size-4 mr-2 animate-spin" />
                  Guardando...
                </>
              ) : (
                'Guardar nombre'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
