import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService, ChecklistType } from '../email/email.service';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const KNOWN_CHECKLIST_TYPES: ChecklistType[] = [
  'fire_extinguisher',
  'fire_door',
  'emergency_lighting',
  'fire_alarm',
  'fire_risk_assessment',
];

const KNOWN_SOURCES = [
  'homepage',
  'blog-fire-extinguisher-checklist',
  'blog-fire-door-checklist',
  'blog-emergency-lighting-checklist',
  'blog-fire-alarm-test-log',
  'blog-fire-risk-assessment-checklist',
];

@Injectable()
export class LeadsService {
  private readonly logger = new Logger(LeadsService.name);

  constructor(
    private prisma: PrismaService,
    private emailService: EmailService,
  ) {}

  async captureChecklistLead(email: string, source?: string, checklistType?: string) {
    const trimmed = (email || '').trim().toLowerCase();

    if (!EMAIL_RE.test(trimmed)) {
      throw new BadRequestException('Please enter a valid email address.');
    }

    const safeSource = KNOWN_SOURCES.includes(source || '') ? (source as string) : 'homepage';
    const safeChecklistType = KNOWN_CHECKLIST_TYPES.includes(checklistType as ChecklistType)
      ? (checklistType as ChecklistType)
      : 'fire_extinguisher';

    // userId/tenant context doesn't apply — this is an anonymous public lead capture
    // eslint-disable-next-line local/require-tenant-scope
    await this.prisma.checklistLead.upsert({
      where: { email: trimmed },
      create: { email: trimmed, source: safeSource },
      update: {},
    });

    try {
      await this.emailService.sendComplianceChecklistEmail(trimmed, safeChecklistType);
    } catch (error) {
      // Lead is already captured even if the immediate send fails — don't fail the request
      this.logger.error(`Failed to send checklist email to ${trimmed}:`, error);
    }

    return { message: 'Checklist sent! Check your inbox.' };
  }
}
