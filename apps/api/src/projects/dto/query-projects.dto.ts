import { Transform, Type } from "class-transformer";
import { IsInt, IsOptional, IsString, Max, Min } from "class-validator";

const trimOptionalString = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim() : value;

export class QueryProjectsDto {
  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  customerId?: string;

  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  status?: string;

  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  keyword?: string;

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
