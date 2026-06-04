import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import { ProjectsService } from "./projects.service";

@Controller("projects")
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  findAll(
    @Query()
    query: {
      customerId?: string;
      status?: string;
      keyword?: string;
      page?: string;
      pageSize?: string;
    },
  ) {
    return this.projectsService.findAll(query);
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.projectsService.findOne(id);
  }

  @Post()
  create(
    @Body()
    dto: {
      customerId: string;
      name: string;
      code: string;
      type?: string;
      location?: string;
      deliveryDate?: string;
      responsibleUserId?: string;
    },
  ) {
    return this.projectsService.create(dto);
  }

  @Put(":id")
  update(
    @Param("id") id: string,
    @Body()
    dto: {
      customerId?: string;
      name?: string;
      code?: string;
      type?: string;
      location?: string;
      deliveryDate?: string | null;
      responsibleUserId?: string | null;
    },
  ) {
    return this.projectsService.update(id, dto);
  }

  @Patch(":id/status")
  updateStatus(@Param("id") id: string, @Body() dto: { status: string }) {
    return this.projectsService.updateStatus(id, dto.status);
  }

  @Delete(":id")
  remove(@Param("id") id: string) {
    return this.projectsService.softDelete(id);
  }
}
