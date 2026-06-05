import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class UpdateCustomerDto {
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  name?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  contactPerson?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  contactPhone?: string;

  @IsOptional()
  @Transform(trimString)
  @IsEmail()
  contactEmail?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  source?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  type?: string;
}
