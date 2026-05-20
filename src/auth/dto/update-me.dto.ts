import { IsEmail, IsOptional, IsString } from "class-validator";
import { Transform } from "class-transformer";

export class UpdateMeDto {
  @IsEmail()
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim().toLowerCase() : value,
  )
  email?: string;

  @IsString()
  @IsOptional()
  fullName?: string;
}
