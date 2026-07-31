import { IsEmail, IsNotEmpty } from 'class-validator'

export class TestEmailDto {
  @IsEmail({}, { message: 'El email de destino no es válido' })
  @IsNotEmpty({ message: 'El email de destino es requerido' })
  to!: string
}
