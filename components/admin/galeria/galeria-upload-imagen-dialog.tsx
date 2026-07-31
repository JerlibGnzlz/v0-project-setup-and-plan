'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Loader2, Upload, X } from 'lucide-react'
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
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import type { GaleriaActivityContext } from '@/lib/utils/galeria-activity'

export interface GaleriaBulkImageItem {
  file: File
  titulo: string
}

interface ConvencionOption {
  id: string
  titulo: string
}

interface GaleriaUploadImagenDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  convenciones: ConvencionOption[]
  onBulkSubmit: (
    items: GaleriaBulkImageItem[],
    descripcion: string,
    activity: GaleriaActivityContext
  ) => Promise<void>
  isUploading: boolean
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const MAX_SIZE_MB = 5
const CUSTOM_ACTIVITY_VALUE = '__custom__'

function tituloFromFileName(fileName: string): string {
  const base = fileName.replace(/\.[^.]+$/, '')
  return base.replace(/[-_]+/g, ' ').trim() || 'Imagen'
}

function validateImageFile(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return `${file.name}: solo JPG, PNG, WEBP o GIF`
  }
  if (file.size > MAX_SIZE_MB * 1024 * 1024) {
    return `${file.name}: supera ${MAX_SIZE_MB}MB`
  }
  return null
}

export function GaleriaUploadImagenDialog({
  open,
  onOpenChange,
  convenciones,
  onBulkSubmit,
  isUploading,
}: GaleriaUploadImagenDialogProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [items, setItems] = useState<GaleriaBulkImageItem[]>([])
  const [descripcion, setDescripcion] = useState('')
  const [activityMode, setActivityMode] = useState<'convencion' | 'custom'>('convencion')
  const [selectedConvencionId, setSelectedConvencionId] = useState('')
  const [customActivityName, setCustomActivityName] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open && convenciones.length > 0 && !selectedConvencionId) {
      setSelectedConvencionId(convenciones[0].id)
    }
  }, [open, convenciones, selectedConvencionId])

  const resetForm = useCallback(() => {
    setItems([])
    setDescripcion('')
    setActivityMode(convenciones.length > 0 ? 'convencion' : 'custom')
    setSelectedConvencionId(convenciones[0]?.id ?? '')
    setCustomActivityName('')
    setError(null)
    setIsDragging(false)
    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }, [convenciones])

  const handleClose = () => {
    if (isUploading) return
    onOpenChange(false)
    resetForm()
  }

  const addFiles = (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList)
    if (incoming.length === 0) return

    const errors: string[] = []
    const valid: GaleriaBulkImageItem[] = []

    for (const file of incoming) {
      const validationError = validateImageFile(file)
      if (validationError) {
        errors.push(validationError)
        continue
      }
      valid.push({ file, titulo: tituloFromFileName(file.name) })
    }

    if (errors.length > 0) {
      setError(errors.slice(0, 3).join(' · '))
    } else {
      setError(null)
    }

    if (valid.length > 0) {
      setItems(prev => [...prev, ...valid])
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      addFiles(e.target.files)
    }
    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    if (isUploading) return
    if (e.dataTransfer.files?.length) {
      addFiles(e.dataTransfer.files)
    }
  }

  const updateTitulo = (index: number, titulo: string) => {
    setItems(prev => prev.map((item, i) => (i === index ? { ...item, titulo } : item)))
  }

  const removeItem = (index: number) => {
    setItems(prev => prev.filter((_, i) => i !== index))
  }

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
    if (items.length === 0) return

    const invalid = items.find(item => !item.titulo.trim())
    if (invalid) {
      setError('Cada imagen necesita un título')
      return
    }

    const activity = resolveActivity()
    if (!activity) return

    await onBulkSubmit(items, descripcion.trim(), activity)
    handleClose()
  }

  const selectedActivityLabel =
    activityMode === 'convencion'
      ? convenciones.find(c => c.id === selectedConvencionId)?.titulo
      : customActivityName.trim()

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Agregar Imágenes</DialogTitle>
          <DialogDescription>
            Elige la actividad y sube una o varias imágenes. Quedarán agrupadas por actividad en
            la galería.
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
              disabled={isUploading}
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
                placeholder="Ej: Convención 2026 - Buenos Aires"
                disabled={isUploading}
                required
              />
            )}
            {selectedActivityLabel && (
              <p className="text-xs text-muted-foreground">
                Las imágenes se agruparán en: <strong>{selectedActivityLabel}</strong>
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Imágenes *</Label>
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              multiple
              onChange={handleFileChange}
              disabled={isUploading}
              className="hidden"
              id="galeria-bulk-upload"
            />
            <label
              htmlFor="galeria-bulk-upload"
              onDragOver={e => {
                e.preventDefault()
                if (!isUploading) setIsDragging(true)
              }}
              onDragLeave={e => {
                e.preventDefault()
                setIsDragging(false)
              }}
              onDrop={handleDrop}
              className={cn(
                'flex flex-col items-center justify-center min-h-[120px] border-2 border-dashed rounded-lg cursor-pointer transition-all p-4',
                isDragging
                  ? 'border-primary bg-primary/10'
                  : 'border-muted-foreground/25 hover:border-muted-foreground/50 hover:bg-muted/30',
                isUploading && 'opacity-50 cursor-not-allowed'
              )}
            >
              <Upload className="h-8 w-8 text-muted-foreground mb-2" />
              <span className="text-sm text-muted-foreground text-center">
                Seleccionar imágenes o arrastrar y soltar
              </span>
              <span className="text-xs text-muted-foreground/70 mt-1">
                Puedes elegir varias a la vez (JPG, PNG, WEBP, GIF · máx. {MAX_SIZE_MB}MB c/u)
              </span>
            </label>
          </div>

          {items.length > 0 && (
            <div className="space-y-2">
              <Label>
                {items.length} imagen{items.length !== 1 ? 'es' : ''} seleccionada
                {items.length !== 1 ? 's' : ''}
              </Label>
              <div className="max-h-[240px] overflow-y-auto space-y-2 rounded-lg border p-2">
                {items.map((item, index) => (
                  <div key={`${item.file.name}-${index}`} className="flex items-center gap-2">
                    <Input
                      value={item.titulo}
                      onChange={e => updateTitulo(index, e.target.value)}
                      placeholder="Título de la imagen"
                      disabled={isUploading}
                      className="flex-1"
                      required
                    />
                    <span className="text-xs text-muted-foreground shrink-0 max-w-[120px] truncate">
                      {item.file.name}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="shrink-0 h-8 w-8"
                      onClick={() => removeItem(index)}
                      disabled={isUploading}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="descripcion">Descripción (opcional, aplica a todas)</Label>
            <Textarea
              id="descripcion"
              value={descripcion}
              onChange={e => setDescripcion(e.target.value)}
              placeholder="Descripción compartida para las imágenes..."
              disabled={isUploading}
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose} disabled={isUploading}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isUploading || items.length === 0}
              className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white"
            >
              {isUploading ? (
                <>
                  <Loader2 className="size-4 mr-2 animate-spin" />
                  Subiendo...
                </>
              ) : (
                `Agregar ${items.length || ''} imagen${items.length !== 1 ? 'es' : ''}`
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
