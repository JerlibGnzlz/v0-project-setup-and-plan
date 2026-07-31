import { Injectable, Logger, Optional } from '@nestjs/common'
import { OnEvent } from '@nestjs/event-emitter'
import { InjectQueue } from '@nestjs/bull'
import { Queue } from 'bull'
import {
  BaseNotificationEvent,
  PagoValidadoEvent,
  PagoRechazadoEvent,
  PagoRehabilitadoEvent,
  PagoRecordatorioEvent,
  InscripcionCreadaEvent,
  InscripcionConfirmadaEvent,
  InscripcionCanceladaEvent,
  InscripcionActualizadaEvent,
  CredencialPorVencerEvent,
  NotificationEventType,
} from '../events/notification.events'
import { NotificationType } from '../types/notification.types'

@Injectable()
export class NotificationListener {
  private readonly logger = new Logger(NotificationListener.name)

  constructor(@Optional() @InjectQueue('notifications') private notificationsQueue: Queue | null) {
    if (!this.notificationsQueue) {
      this.logger.warn('⚠️ Cola de notificaciones no disponible (Redis no configurado)')
      this.logger.warn('   Las notificaciones se procesarán directamente sin cola')
    } else {
      this.logger.log('✅ Cola de notificaciones configurada (con Redis)')
    }
  }

  /**
   * Escucha eventos de pago validado
   */
  @OnEvent(NotificationEventType.PAGO_VALIDADO)
  async handlePagoValidado(event: PagoValidadoEvent) {
    this.logger.log(`📬 Evento recibido: PAGO_VALIDADO para ${event.email}`)
    await this.queueNotification(event)
  }

  /**
   * Escucha eventos de pago rechazado
   */
  @OnEvent(NotificationEventType.PAGO_RECHAZADO)
  async handlePagoRechazado(event: PagoRechazadoEvent) {
    this.logger.log(`📬 Evento recibido: PAGO_RECHAZADO para ${event.email}`)
    await this.queueNotification(event)
  }

  /**
   * Escucha eventos de pago rehabilitado
   */
  @OnEvent(NotificationEventType.PAGO_REHABILITADO)
  async handlePagoRehabilitado(event: PagoRehabilitadoEvent) {
    this.logger.log(`📬 Evento recibido: PAGO_REHABILITADO para ${event.email}`)
    await this.queueNotification(event)
  }

  /**
   * Escucha eventos de recordatorio de pago
   */
  @OnEvent(NotificationEventType.PAGO_RECORDATORIO)
  async handlePagoRecordatorio(event: PagoRecordatorioEvent) {
    this.logger.log(
      `📬 Evento recibido: PAGO_RECORDATORIO para ${event.email} (inscripcionId: ${event.data.inscripcionId})`
    )
    try {
      await this.queueNotification(event)
      // El logging de éxito se hace dentro de queueNotification
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido'
      const errorStack = error instanceof Error ? error.stack : undefined
      this.logger.error(`❌ Error procesando recordatorio para ${event.email}:`, {
        message: errorMessage,
        stack: errorStack,
      })
      // Intentar procesar directamente como último recurso
      try {
        this.logger.warn(`⚠️ Intentando procesar recordatorio directamente para ${event.email}...`)
        await this.processDirectly(event)
      } catch (fallbackError: unknown) {
        const fallbackMessage = fallbackError instanceof Error ? fallbackError.message : 'Error desconocido'
        this.logger.error(`❌ Error en fallback directo para ${event.email}:`, fallbackMessage)
      }
    }
  }

  /**
   * Escucha eventos de inscripción creada
   */
  @OnEvent(NotificationEventType.INSCRIPCION_CREADA)
  async handleInscripcionCreada(event: InscripcionCreadaEvent) {
    this.logger.log(`📬 Evento recibido: INSCRIPCION_CREADA para ${event.email}`)
    await this.queueNotification(event)
  }

  /**
   * Escucha eventos de inscripción confirmada
   */
  @OnEvent(NotificationEventType.INSCRIPCION_CONFIRMADA)
  async handleInscripcionConfirmada(event: InscripcionConfirmadaEvent) {
    this.logger.log(`📬 Evento recibido: INSCRIPCION_CONFIRMADA para ${event.email}`)
    await this.queueNotification(event)
  }

  /**
   * Escucha eventos de inscripción cancelada
   */
  @OnEvent(NotificationEventType.INSCRIPCION_CANCELADA)
  async handleInscripcionCancelada(event: InscripcionCanceladaEvent) {
    this.logger.log(`📬 Evento recibido: INSCRIPCION_CANCELADA para ${event.email}`)
    await this.queueNotification(event)
  }

  /**
   * Escucha eventos de inscripción actualizada
   */
  @OnEvent(NotificationEventType.INSCRIPCION_ACTUALIZADA)
  async handleInscripcionActualizada(event: InscripcionActualizadaEvent) {
    this.logger.log(`📬 Evento recibido: INSCRIPCION_ACTUALIZADA para ${event.email}`)
    await this.queueNotification(event)
  }

  /**
   * Escucha eventos de credencial por vencer
   */
  @OnEvent(NotificationEventType.CREDENCIAL_POR_VENCER)
  async handleCredencialPorVencer(event: CredencialPorVencerEvent) {
    this.logger.log(`📬 Evento recibido: CREDENCIAL_POR_VENCER para ${event.email}`)
    await this.queueNotification(event)
  }

  /**
   * Agrega la notificación a la cola de procesamiento
   * Si la cola no está disponible, procesa directamente
   */
  private async queueNotification(event: BaseNotificationEvent) {
    try {
      // Verificar que la cola esté disponible
      if (!this.notificationsQueue) {
        this.logger.warn(`⚠️ Cola de notificaciones no disponible (Redis no configurado), procesando directamente para ${event.email}`)
        // Fallback: procesar directamente sin cola
        const result = await this.processDirectly(event)
        if (result) {
          this.logger.log(`✅ Notificación procesada directamente para ${event.email} (sin cola)`)
        } else {
          this.logger.warn(`⚠️ No se pudo procesar notificación directamente para ${event.email}`)
        }
        return
      }

      // Verificar que Redis esté realmente disponible intentando obtener el estado de la cola
      // Con timeout para evitar que se quede colgado
      try {
        const checkPromise = this.notificationsQueue.getJobCounts()
        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error('Timeout verificando Redis (5s)')), 5000)
        })
        await Promise.race([checkPromise, timeoutPromise])
        this.logger.debug(`✅ Redis disponible - Cola funcionando para ${event.email}`)
      } catch (redisError: unknown) {
        const errorMessage = redisError instanceof Error ? redisError.message : 'Error desconocido'
        this.logger.warn(`⚠️ Redis no disponible (${errorMessage}), procesando notificación directamente para ${event.email}`)
        const result = await this.processDirectly(event)
        if (result) {
          this.logger.log(`✅ Notificación procesada directamente para ${event.email} (Redis no disponible)`)
        } else {
          this.logger.warn(`⚠️ No se pudo procesar notificación directamente para ${event.email}`)
        }
        return
      }

      const jobOptions = {
        attempts: 3, // Reintentar hasta 3 veces
        backoff: {
          type: 'exponential' as const,
          delay: 1000, // Empezar con 1 segundo
        },
        removeOnComplete: {
          age: 24 * 3600, // Mantener trabajos completados por 24 horas
          count: 1000, // Mantener máximo 1000 trabajos completados
        },
        removeOnFail: {
          age: 7 * 24 * 3600, // Mantener trabajos fallidos por 7 días
        },
        priority: this.getPriority(event.priority),
        delay: 0, // Sin delay inicial - procesar inmediatamente
      }

      await this.notificationsQueue.add(
        'send-notification',
        {
          type: this.getEventType(event.type),
          email: event.email,
          userId: event.userId,
          data: event.data,
          priority: event.priority || 'normal',
          // Por defecto solo push: el email directo ya se envió en InscripcionesService.
          // Los eventos que necesitan email deben setear channels explícitamente.
          channels: event.channels || ['push'],
        },
        jobOptions
      )

      this.logger.log(`✅ Notificación encolada para ${event.email} (tipo: ${event.type})`)
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido'
      const errorStack = error instanceof Error ? error.stack : undefined
      this.logger.error(
        `❌ Error encolando notificación para ${event.email}, procesando directamente:`,
        {
          message: errorMessage,
          stack: errorStack,
        }
      )
      // Fallback: procesar directamente si la cola falla
      try {
        this.logger.warn(`⚠️ Intentando procesar notificación directamente para ${event.email}...`)
        const result = await this.processDirectly(event)
        if (result) {
          this.logger.log(`✅ Notificación procesada directamente para ${event.email} (fallback exitoso)`)
        } else {
          this.logger.error(`❌ No se pudo procesar notificación directamente para ${event.email}`)
        }
      } catch (fallbackError: unknown) {
        const fallbackMessage = fallbackError instanceof Error ? fallbackError.message : 'Error desconocido'
        const fallbackStack = fallbackError instanceof Error ? fallbackError.stack : undefined
        this.logger.error(`❌ Error en fallback directo para ${event.email}:`, {
          message: fallbackMessage,
          stack: fallbackStack,
        })
        // No lanzar error para no interrumpir el flujo principal
      }
    }
  }

  /**
   * Procesa la notificación directamente sin cola (fallback)
   */
  private async processDirectly(event: BaseNotificationEvent): Promise<boolean> {
    try {
      const channels = event.channels || ['push']

      if (!channels.includes('email')) {
        this.logger.log(
          `ℹ️ Evento ${event.type} para ${event.email}: email omitido (channels: ${channels.join(', ')})`
        )
        return true
      }

      this.logger.log(`🔄 Procesando notificación directamente para ${event.email} (tipo: ${event.type})`)
      
      // Importar dinámicamente para evitar dependencias circulares
      const emailServiceModule = await import('../email.service')
      const templatesModule = await import('../templates/email.templates')

      const EmailService = emailServiceModule.EmailService
      const getEmailTemplate = templatesModule.getEmailTemplate

      const emailService = new EmailService()
      const template = getEmailTemplate(this.getEventType(event.type), event.data || {})

      this.logger.log(`📧 Preparando email para ${event.email}...`)
      const emailSent = await emailService.sendNotificationEmail(
        event.email,
        template.title,
        template.body,
        { ...(event.data || {}), type: this.getEventType(event.type) }
      )

      if (emailSent) {
        this.logger.log(`✅ Email enviado directamente a ${event.email} (sin cola)`)
        return true
      } else {
        this.logger.warn(`⚠️ No se pudo enviar email directamente a ${event.email}`)
        return false
      }
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido'
      const errorStack = error instanceof Error ? error.stack : undefined
      this.logger.error(`❌ Error en processDirectly para ${event.email}:`, {
        message: errorMessage,
        stack: errorStack,
      })
      return false
    }
  }

  /**
   * Convierte el tipo de evento a NotificationType para el template
   */
  private getEventType(eventType: NotificationEventType): NotificationType {
    const typeMap: Record<NotificationEventType, NotificationType> = {
      [NotificationEventType.PAGO_VALIDADO]: 'pago_validado',
      [NotificationEventType.PAGO_RECHAZADO]: 'pago_rechazado',
      [NotificationEventType.PAGO_REHABILITADO]: 'pago_rehabilitado',
      [NotificationEventType.PAGO_RECORDATORIO]: 'pago_recordatorio',
      [NotificationEventType.INSCRIPCION_CREADA]: 'inscripcion_creada',
      [NotificationEventType.INSCRIPCION_CONFIRMADA]: 'inscripcion_confirmada',
      [NotificationEventType.INSCRIPCION_CANCELADA]: 'otro', // No hay tipo específico para cancelada
      [NotificationEventType.INSCRIPCION_ACTUALIZADA]: 'otro', // No hay tipo específico para actualizada
      [NotificationEventType.CREDENCIAL_POR_VENCER]: 'credencial_por_vencer',
    }
    return typeMap[eventType] || 'general'
  }

  /**
   * Convierte la prioridad a número para Bull
   */
  private getPriority(priority?: 'low' | 'normal' | 'high'): number {
    switch (priority) {
      case 'high':
        return 10
      case 'normal':
        return 5
      case 'low':
        return 1
      default:
        return 5
    }
  }
}
