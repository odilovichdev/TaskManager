import { IsString, IsOptional, IsEnum, IsDateString } from "class-validator";
import { TaskStatus, Priority } from "@prisma/client";

export class CreateSubtaskDto {
  @IsString()
  title: string;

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
