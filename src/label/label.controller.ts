import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
} from "@nestjs/common";
import { LabelService } from "./label.service";
import { CreateLabelDto } from "./dto/create-label.dto";
import { UpdateLabelDto } from "./dto/update-label.dto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { Permissions } from "../common/decorators/permissions.decorator";
import { CurrentUser } from "../common/decorators/current-user.decorator";

@Controller("labels")
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class LabelController {
  constructor(private readonly labelService: LabelService) {}

  /**
   * GET /api/labels
   * List all labels for the current user's organization.
   * Free for all authenticated users — no permission required.
   */
  @Get()
  findAll(@CurrentUser("organizationId") organizationId: string) {
    return this.labelService.findAll(organizationId);
  }

  /**
   * POST /api/labels
   */
  @Post()
  @Permissions("label:create")
  create(
    @Body() dto: CreateLabelDto,
    @CurrentUser("organizationId") organizationId: string,
  ) {
    return this.labelService.create(dto, organizationId);
  }

  /**
   * PATCH /api/labels/:id
   */
  @Patch(":id")
  @Permissions("label:update")
  update(
    @Param("id") id: string,
    @Body() dto: UpdateLabelDto,
    @CurrentUser("organizationId") organizationId: string,
  ) {
    return this.labelService.update(id, dto, organizationId);
  }

  /**
   * DELETE /api/labels/:id
   */
  @Delete(":id")
  @Permissions("label:delete")
  remove(
    @Param("id") id: string,
    @CurrentUser("organizationId") organizationId: string,
  ) {
    return this.labelService.remove(id, organizationId);
  }
}
