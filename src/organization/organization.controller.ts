import { Controller, Get, Patch, Body, UseGuards } from "@nestjs/common";
import { OrganizationService } from "./organization.service";
import { UpdateOrganizationDto } from "./dto/update-organization.dto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { CurrentUser } from "../common/decorators/current-user.decorator";

@Controller("organizations")
@UseGuards(JwtAuthGuard)
export class OrganizationController {
  constructor(private readonly organizationService: OrganizationService) {}

  @Get("me")
  findMy(@CurrentUser("organizationId") organizationId: string) {
    return this.organizationService.findMy(organizationId);
  }

  @Patch("me")
  update(
    @CurrentUser("organizationId") organizationId: string,
    @Body() dto: UpdateOrganizationDto,
  ) {
    return this.organizationService.update(organizationId, dto);
  }

  @Get("me/stats")
  getStats(@CurrentUser("organizationId") organizationId: string) {
    return this.organizationService.getStats(organizationId);
  }
}
