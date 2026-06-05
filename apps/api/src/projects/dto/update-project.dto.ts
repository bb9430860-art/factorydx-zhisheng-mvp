import { Transform } from "class-transformer";
import { IsDateString, IsNotEmpty, IsOptional, IsString } from "class-validator";

const trimString = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim() : value;

export class UpdateProjectDto {
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  customerId?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  name?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  code?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  type?: string;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  location?: string;

  @IsOptional()
  @Transform(trimString)
  @IsDateString()
  deliveryDate?: string | null;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  responsibleUserId?: string | null;
}
