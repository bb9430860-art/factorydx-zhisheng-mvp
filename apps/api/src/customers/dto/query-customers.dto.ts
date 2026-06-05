import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

const trimOptionalString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class QueryCustomersDto {
  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  keyword?: string;

  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  source?: string;

  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  type?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;
}
