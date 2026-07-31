'use client'

import { ExternalLink, ImageIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

interface ComprobanteViewerDialogProps {
  comprobanteUrl: string
  title?: string
  description?: string
  triggerLabel?: string
  triggerClassName?: string
  triggerSize?: 'sm' | 'default'
}

export function ComprobanteViewerDialog({
  comprobanteUrl,
  title = 'Comprobante de Pago',
  description,
  triggerLabel = 'Ver',
  triggerClassName,
  triggerSize = 'sm',
}: ComprobanteViewerDialogProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size={triggerSize}
          className={
            triggerClassName ??
            'h-6 text-xs hover:bg-amber-50 dark:hover:bg-amber-950/30'
          }
        >
          <ImageIcon className="size-3 mr-1" />
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <div className="space-y-3">
          <div className="rounded-lg border bg-muted/30 p-2 overflow-auto max-h-[70vh]">
            {/* img nativo para respetar proporción vertical de comprobantes largos */}
            <img
              src={comprobanteUrl}
              alt="Comprobante de pago"
              className="max-w-full h-auto mx-auto block"
            />
          </div>
          <div className="flex justify-end">
            <Button variant="outline" size="sm" asChild>
              <a href={comprobanteUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="size-3 mr-1.5" />
                Abrir en nueva pestaña
              </a>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
