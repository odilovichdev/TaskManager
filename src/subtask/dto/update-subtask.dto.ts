import { IsString, IsOptional, IsEnum, IsDateString } from "class-validator";
import { TaskStatus, Priority } from "@prisma/client";

export class UpdateSubtaskDto {
  @IsString()
  @IsOptional()
  title?: string;

  @IsEnum(TaskStatus)
  @IsOptional()
  status?: TaskStatus;

  @IsEnum(Priority)
  @IsOptional()
  priority?: Priority;

  @IsDateString()
  @IsOptional()
  deadline?: string;

  @IsString()
  @IsOptional()
  assigneeId?: string;
}
