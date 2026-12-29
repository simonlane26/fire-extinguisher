// src/assistant/assistant.controller.ts
import { Body, Controller, NotFoundException, Post, UseGuards } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AssistantService } from './assistant.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser, CurrentUserData } from '../auth/decorators/current-user.decorator';

@Controller('assistant')
@UseGuards(JwtAuthGuard)
export class AssistantController {
  constructor(private prisma: PrismaService, private assistant: AssistantService) {}

  @Post('parse')
  async parseToJob(
    @CurrentUser() user: CurrentUserData,
    @Body() body: { text: string; extinguisherId?: string },
  ) {
    // extinguisherId, if given, must belong to the caller's own tenant —
    // never trust an id supplied in the body without checking ownership
    if (body.extinguisherId) {
      const extinguisher = await this.prisma.extinguisher.findFirst({
        where: { id: body.extinguisherId, tenantId: user.tenantId },
      });
      if (!extinguisher) {
        throw new NotFoundException('Extinguisher not found');
      }
    }

    // Call LLM to get structured JSON
    const structured = await this.assistant.parseText(body.text);

    const job = await this.prisma.serviceJob.create({
      data: {
        tenantId: user.tenantId,
        extinguisherId: body.extinguisherId ?? null,
        location: structured?.location || 'Unknown',
        building: structured?.building || 'Unknown',
        type: structured?.type || 'Unknown',
        serviceType: structured?.serviceType || 'Unknown',
        rawInput: body.text,
        structured,
        createdByUserId: user.id,
      },
    });

    return { job };
  }
}
