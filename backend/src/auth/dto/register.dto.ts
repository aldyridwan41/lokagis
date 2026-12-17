import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

type TransformParams = {
  value: unknown;
};

function trimString({ value }: TransformParams): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class RegisterDto {
  @IsString()
  @Transform(trimString)
  @IsNotEmpty()
  @MaxLength(100)
  fullName: string;

  @IsEmail()
  @Transform(trimString)
  @IsNotEmpty()
  @MaxLength(254)
  email: string;
}
