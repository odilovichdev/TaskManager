import { IsEmail, IsString, IsOptional, IsBoolean } from "class-validator";
import { Transform } from "class-transformer";

export class UpdateUserDto {
  @IsEmail()
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim().toLowerCase() : value,
  )
  email?: string;

  @IsString()
  @IsOptional()
  fullName?: string;

  @IsString()
  @IsOptional()
  roleId?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
