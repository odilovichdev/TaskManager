import { IsString, Matches } from "class-validator";

export class CreateLabelDto {
  @IsString()
  name: string;

  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, {
    message: "color must be a valid hex color",
  })
  color: string;
}
