// src/email/email.service.ts
import { Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { Resend } from 'resend';
import { PrismaService } from '../prisma/prisma.service';

export interface EmailAttachment {
  filename: string;
  content: Buffer;
  contentType: string;
  cid: string;
}

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  attachments?: EmailAttachment[];
}

type EmailProvider = 'resend' | 'smtp' | 'none';

export type ChecklistType =
  | 'fire_extinguisher'
  | 'fire_door'
  | 'emergency_lighting'
  | 'fire_alarm'
  | 'fire_risk_assessment';

interface ChecklistConfig {
  subject: string;
  heroTitle: string;
  intro: string;
  sections: { title: string; items: string[] }[];
  ctaPrompt: string;
}

const CHECKLISTS: Record<ChecklistType, ChecklistConfig> = {
  fire_extinguisher: {
    subject: 'Your fire extinguisher compliance checklist',
    heroTitle: 'Fire Extinguisher Compliance Checklist',
    intro: `Here's a practical, BS 5306-based checklist you can use on-site today — no software required.
      Print it, laminate it, or just work through it on your phone.`,
    sections: [
      {
        title: 'Monthly visual check — anyone on site can do this',
        items: [
          'Extinguisher is in its designated location, visible and unobstructed',
          'Pressure gauge needle sits in the green zone (or correct weight for CO2 units)',
          'Safety pin and tamper seal are intact and unbroken',
          'Hose/horn is free from cracks, blockages or damage',
          'Body is free from corrosion, dents or damage',
          'Operating instructions label is legible and facing outward',
          'Inspection tag/record is present and up to date',
          'Nothing is stored in front of or on top of the extinguisher',
        ],
      },
      {
        title: 'Annual service (BS 5306-3) — competent person required',
        items: [
          'Basic service carried out by a qualified engineer',
          'Extended service (5-yearly, or 10-yearly for CO2) discharge test completed where due',
          'Extinguisher re-commissioned or refilled if discharged or out of specification',
          'New service tag attached with date and engineer details',
          'Any defects logged with remedial action scheduled',
          'Fire action notices and extinguisher signage checked for visibility',
        ],
      },
      {
        title: 'Record-keeping',
        items: [
          'Every inspection logged against the specific extinguisher, not just the site',
          'Records retained and ready to produce for an AHJ or insurer audit at any time',
          'Reminders set for the next due date on every unit',
        ],
      },
    ],
    ctaPrompt: 'Want this tracked automatically instead of on paper — QR-tagged, scheduled, and audit-ready?',
  },
  fire_door: {
    subject: 'Your fire door inspection checklist',
    heroTitle: 'Fire Door Inspection Checklist',
    intro: `Here's a practical fire door checklist covering the core checks every fire door needs, plus the
      more frequent checks that apply to communal doors.`,
    sections: [
      {
        title: 'Every fire door — core checks',
        items: [
          'Door closes completely into the frame without being forced',
          'Door closes properly from any angle, not just from fully open',
          'Door opens freely in the direction of escape travel',
          'Gaps between door and frame are 4mm or less',
          'Hinges are secure, undamaged and not missing screws',
          'Self-closing device closes the door fully every time, unassisted',
          'Intumescent strip and smoke seal are intact and undamaged (where fitted)',
          'Glazing, vents and letterbox are intact and unobstructed (where fitted)',
          'Fire door signage is present and visible',
          'No unauthorised holes, damage or modifications to the door leaf',
        ],
      },
      {
        title: 'Communal doors — check every 3 months',
        items: [
          'Stairway, corridor and lobby doors inspected on the shorter 3-month cycle',
          'Door is never wedged, propped or held open',
          'Access to the door is never obstructed',
        ],
      },
      {
        title: 'Record-keeping',
        items: [
          'Every inspection logged against the specific door, not just the building',
          'Defects logged with remedial action and a priority assigned',
          'Records retained and ready to produce for an audit at any time',
        ],
      },
    ],
    ctaPrompt: 'Want this tracked automatically instead of on paper — logged per door, scheduled, and audit-ready?',
  },
  emergency_lighting: {
    subject: 'Your emergency lighting test checklist',
    heroTitle: 'Emergency Lighting Test Checklist',
    intro: `Covers the two tests BS 5266-1 requires — the monthly 30-second functional check, and the
      annual full-duration discharge test.`,
    sections: [
      {
        title: 'Monthly test (30 seconds) — anyone can do this',
        items: [
          'Simulate a mains failure and confirm every luminaire illuminates',
          'Each luminaire switches back to charge mode once mains power is restored',
          'Charge indicator LED is lit on each luminaire after the test',
          'No luminaires are damaged, missing, or obstructed from view',
          'Every escape route and exit sign luminaire is included in the test',
        ],
      },
      {
        title: 'Annual test — full rated duration',
        items: [
          'Full discharge test run for the luminaire’s rated duration (typically 3 hours)',
          'Every luminaire still provides adequate illumination at the end of the full duration',
          'Any luminaire that failed early is flagged for replacement',
          'System allowed to recharge fully (usually 24 hours) before being left back in service',
        ],
      },
      {
        title: 'Record-keeping',
        items: [
          'Every test logged against the specific luminaire, not just the site',
          'Failures logged with remedial action and a priority assigned',
          'Records retained and ready to produce for an audit at any time',
        ],
      },
    ],
    ctaPrompt: 'Want this tracked automatically instead of on paper — logged per luminaire, scheduled, and audit-ready?',
  },
  fire_alarm: {
    subject: 'Your fire alarm weekly test log template',
    heroTitle: 'Fire Alarm Weekly Test Log Template',
    intro: `The rolling log BS 5839-1 expects you to keep — a different call point tested each week, so
      every call point gets tested at least once a year.`,
    sections: [
      {
        title: 'Weekly test',
        items: [
          'A different manual call point tested each week on a rotating basis',
          'Alarm activates correctly and sounders are audible throughout the building',
          'Panel indicates the correct zone for the call point tested',
          'System resets cleanly back to normal after the test',
          'Any faults shown on the panel are recorded and reported immediately',
        ],
      },
      {
        title: 'Also worth checking weekly',
        items: [
          'Panel is in normal mode with no outstanding faults showing',
          'Battery/charger indicator on the panel reads correctly',
          'Log entry made with the date, call point tested, and result',
        ],
      },
      {
        title: 'Record-keeping',
        items: [
          'Every weekly test logged with the zone and call point reference',
          'A clear record of which call point is due next week',
          'Records retained and ready to produce for an audit at any time',
        ],
      },
    ],
    ctaPrompt: 'Want this logged automatically instead of on paper — with the next call point tracked for you?',
  },
  fire_risk_assessment: {
    subject: 'Your fire risk assessment checklist',
    heroTitle: 'Fire Risk Assessment Checklist',
    intro: `The areas a fire risk assessment under the Regulatory Reform (Fire Safety) Order 2005 needs to
      cover — a starting point, not a substitute for a competent assessor.`,
    sections: [
      {
        title: 'Means of escape',
        items: [
          'Escape routes are unobstructed and lead to a place of safety',
          'Fire doors along escape routes close properly and aren’t wedged open',
          'Escape route and exit signage is visible and illuminated',
          'Travel distances to the nearest exit are within recommended limits',
        ],
      },
      {
        title: 'Detection, warning and fire fighting equipment',
        items: [
          'Fire alarm system is adequate for the size and use of the premises',
          'Detection covers all relevant areas and is tested and maintained on schedule',
          'Extinguishers are suitable for the risks present and correctly located',
          'Extinguishers are inspected monthly and serviced annually',
        ],
      },
      {
        title: 'People at risk',
        items: [
          'Vulnerable people have a personal emergency evacuation plan (PEEP) where needed',
          'Staff are trained in fire procedures and evacuation roles',
        ],
      },
      {
        title: 'Management and records',
        items: [
          'A written record of the assessment is kept (mandatory for 5+ employees)',
          'Action plan dates and owners assigned for any significant findings',
          'Assessment reviewed regularly and after any material change to the premises',
        ],
      },
    ],
    ctaPrompt: 'Want the follow-up actions from your assessment tracked automatically instead of on paper?',
  },
};

@Injectable()
export class EmailService {
  private transporter: nodemailer.Transporter | null = null;
  private resend: Resend | null = null;
  private isConfigured = false;
  private provider: EmailProvider = 'none';
  private fromEmail: string = '';

  constructor(private prisma: PrismaService) {
    this.initializeEmailProvider();
  }

  private initializeEmailProvider() {
    // Try Resend first (preferred for production)
    const resendApiKey = process.env.RESEND_API_KEY;
    const resendFrom = process.env.RESEND_FROM || process.env.SMTP_FROM;

    if (resendApiKey && resendFrom) {
      try {
        this.resend = new Resend(resendApiKey);
        this.fromEmail = resendFrom;
        this.provider = 'resend';
        this.isConfigured = true;
        console.log('✅ Email service configured (Resend)');
        return;
      } catch (error) {
        console.warn(`⚠️  Failed to configure Resend: ${error.message}`);
      }
    }

    // Fall back to SMTP
    this.initializeSmtpTransporter();
  }

  private initializeSmtpTransporter() {
    const host = process.env.SMTP_HOST;
    const port = process.env.SMTP_PORT;
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    const from = process.env.SMTP_FROM;

    if (!host || !port || !user || !pass || !from) {
      console.warn('⚠️  Email not configured. Set RESEND_API_KEY or SMTP_* environment variables to enable email notifications.');
      return;
    }

    // Validate hostname format to prevent DNS lookup errors
    if (host.includes('*') || host.includes('placeholder') || host.includes('example')) {
      console.warn(`⚠️  Invalid SMTP_HOST: ${host}. Email not configured.`);
      return;
    }

    try {
      this.transporter = nodemailer.createTransport({
        host,
        port: parseInt(port, 10),
        secure: parseInt(port, 10) === 465, // true for 465, false for other ports
        auth: {
          user,
          pass,
        },
      });

      this.fromEmail = from;
      this.provider = 'smtp';
      this.isConfigured = true;
      console.log('✅ Email service configured (SMTP)');
    } catch (error) {
      console.warn(`⚠️  Failed to configure email service: ${error.message}`);
      this.isConfigured = false;
    }
  }

  async sendEmail(options: EmailOptions): Promise<boolean> {
    if (!this.isConfigured) {
      console.warn('Email not sent - service not configured');
      return false;
    }

    try {
      if (this.provider === 'resend' && this.resend) {
        const { error } = await this.resend.emails.send({
          from: this.fromEmail,
          to: options.to,
          subject: options.subject,
          html: options.html,
          text: options.text || this.stripHtml(options.html),
        });

        if (error) {
          console.error('❌ Failed to send email via Resend:', error);
          return false;
        }

        console.log(`✅ Email sent via Resend: ${options.subject}`);
        return true;
      } else if (this.provider === 'smtp' && this.transporter) {
        await this.transporter.sendMail({
          from: this.fromEmail,
          to: options.to,
          subject: options.subject,
          html: options.html,
          text: options.text || this.stripHtml(options.html),
          attachments: options.attachments,
        });
        console.log(`✅ Email sent via SMTP: ${options.subject}`);
        return true;
      }

      return false;
    } catch (error) {
      console.error('❌ Failed to send email:', error);
      return false;
    }
  }

  async sendInspectionReminder(params: {
    extinguisherId: string;
    extinguisherLocation: string;
    building: string;
    nextInspection: Date;
    daysUntilDue: number;
    recipientEmail: string;
    recipientName: string;
    companyName: string;
  }): Promise<boolean> {
    const { extinguisherId, extinguisherLocation, building, nextInspection, daysUntilDue, recipientEmail, recipientName, companyName } = params;

    const urgencyColor = daysUntilDue <= 7 ? '#ef4444' : daysUntilDue <= 14 ? '#f59e0b' : '#3b82f6';
    const urgencyText = daysUntilDue <= 7 ? 'URGENT' : daysUntilDue <= 14 ? 'Important' : 'Upcoming';

    const subject = `${urgencyText}: Fire Extinguisher Inspection Due in ${daysUntilDue} Days`;

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Inspection Reminder</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f3f4f6;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <!-- Header -->
    <div style="background: linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%); color: white; padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
      <h1 style="margin: 0; font-size: 24px;">🔥 Fire Safety Reminder</h1>
      <p style="margin: 10px 0 0 0; opacity: 0.9;">${companyName}</p>
    </div>

    <!-- Alert Badge -->
    <div style="background: white; padding: 20px; border-left: 4px solid ${urgencyColor};">
      <div style="display: inline-block; background: ${urgencyColor}; color: white; padding: 6px 12px; border-radius: 6px; font-size: 12px; font-weight: bold; text-transform: uppercase;">
        ${urgencyText}: ${daysUntilDue} Days Remaining
      </div>
    </div>

    <!-- Content -->
    <div style="background: white; padding: 30px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
      <p style="margin: 0 0 20px 0; font-size: 16px;">Hi ${recipientName},</p>

      <p style="margin: 0 0 20px 0;">This is a reminder that a fire extinguisher inspection is due soon:</p>

      <!-- Extinguisher Details Card -->
      <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin: 20px 0;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Extinguisher ID:</td>
            <td style="padding: 8px 0; font-weight: 600; text-align: right;">${extinguisherId}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Location:</td>
            <td style="padding: 8px 0; font-weight: 600; text-align: right;">${extinguisherLocation}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Building:</td>
            <td style="padding: 8px 0; font-weight: 600; text-align: right;">${building}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Due Date:</td>
            <td style="padding: 8px 0; font-weight: 600; text-align: right; color: ${urgencyColor};">${this.formatDate(nextInspection)}</td>
          </tr>
        </table>
      </div>

      <p style="margin: 20px 0;">Please ensure this inspection is completed before the due date to maintain compliance with fire safety regulations.</p>

      <!-- CTA Button -->
      <div style="text-align: center; margin: 30px 0;">
        <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}" style="display: inline-block; background: #7c3aed; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; box-shadow: 0 4px 6px rgba(124, 58, 237, 0.3);">
          View Dashboard
        </a>
      </div>
    </div>

    <!-- Footer -->
    <div style="background: #f9fafb; padding: 20px; border-radius: 0 0 12px 12px; text-align: center; color: #6b7280; font-size: 14px;">
      <p style="margin: 0 0 10px 0;">This is an automated reminder from your Fire Safety Management System.</p>
      <p style="margin: 0; font-size: 12px;">
        © ${new Date().getFullYear()} ${companyName}. All rights reserved.
      </p>
    </div>
  </div>
</body>
</html>
    `;

    return this.sendEmail({
      to: recipientEmail,
      subject,
      html,
    });
  }

  async sendMaintenanceReminder(params: {
    extinguisherId: string;
    extinguisherLocation: string;
    building: string;
    nextMaintenance: Date;
    daysUntilDue: number;
    recipientEmail: string;
    recipientName: string;
    companyName: string;
  }): Promise<boolean> {
    const { extinguisherId, extinguisherLocation, building, nextMaintenance, daysUntilDue, recipientEmail, recipientName, companyName } = params;

    const urgencyColor = daysUntilDue <= 7 ? '#ef4444' : daysUntilDue <= 14 ? '#f59e0b' : '#3b82f6';
    const urgencyText = daysUntilDue <= 7 ? 'URGENT' : daysUntilDue <= 14 ? 'Important' : 'Upcoming';

    const subject = `${urgencyText}: Fire Extinguisher Maintenance Due in ${daysUntilDue} Days`;

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Maintenance Reminder</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f3f4f6;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <!-- Header -->
    <div style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: white; padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
      <h1 style="margin: 0; font-size: 24px;">🔧 Maintenance Reminder</h1>
      <p style="margin: 10px 0 0 0; opacity: 0.9;">${companyName}</p>
    </div>

    <!-- Alert Badge -->
    <div style="background: white; padding: 20px; border-left: 4px solid ${urgencyColor};">
      <div style="display: inline-block; background: ${urgencyColor}; color: white; padding: 6px 12px; border-radius: 6px; font-size: 12px; font-weight: bold; text-transform: uppercase;">
        ${urgencyText}: ${daysUntilDue} Days Remaining
      </div>
    </div>

    <!-- Content -->
    <div style="background: white; padding: 30px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
      <p style="margin: 0 0 20px 0; font-size: 16px;">Hi ${recipientName},</p>

      <p style="margin: 0 0 20px 0;">This is a reminder that scheduled maintenance is due soon for a fire extinguisher:</p>

      <!-- Extinguisher Details Card -->
      <div style="background: #fef3c7; border: 1px solid #fde68a; border-radius: 8px; padding: 20px; margin: 20px 0;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 8px 0; color: #92400e; font-size: 14px;">Extinguisher ID:</td>
            <td style="padding: 8px 0; font-weight: 600; text-align: right;">${extinguisherId}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #92400e; font-size: 14px;">Location:</td>
            <td style="padding: 8px 0; font-weight: 600; text-align: right;">${extinguisherLocation}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #92400e; font-size: 14px;">Building:</td>
            <td style="padding: 8px 0; font-weight: 600; text-align: right;">${building}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #92400e; font-size: 14px;">Due Date:</td>
            <td style="padding: 8px 0; font-weight: 600; text-align: right; color: ${urgencyColor};">${this.formatDate(nextMaintenance)}</td>
          </tr>
        </table>
      </div>

      <p style="margin: 20px 0;">Please schedule maintenance before the due date to ensure continued compliance and safety.</p>

      <!-- CTA Button -->
      <div style="text-align: center; margin: 30px 0;">
        <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}" style="display: inline-block; background: #f59e0b; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; box-shadow: 0 4px 6px rgba(245, 158, 11, 0.3);">
          View Dashboard
        </a>
      </div>
    </div>

    <!-- Footer -->
    <div style="background: #f9fafb; padding: 20px; border-radius: 0 0 12px 12px; text-align: center; color: #6b7280; font-size: 14px;">
      <p style="margin: 0 0 10px 0;">This is an automated reminder from your Fire Safety Management System.</p>
      <p style="margin: 0; font-size: 12px;">
        © ${new Date().getFullYear()} ${companyName}. All rights reserved.
      </p>
    </div>
  </div>
</body>
</html>
    `;

    return this.sendEmail({
      to: recipientEmail,
      subject,
      html,
    });
  }

  async sendFireAlarmOverdueAlert(params: {
    siteName: string;
    systemRef: string;
    systemName?: string;
    panelMake?: string;
    panelModel?: string;
    testType: string;
    overdueSince: Date;
    daysOverdue: number;
    recipientEmail: string;
    recipientName: string;
    companyName: string;
  }): Promise<boolean> {
    const { siteName, systemRef, systemName, panelMake, panelModel, testType, overdueSince, daysOverdue, recipientEmail, recipientName, companyName } = params;

    const panelLabel = [panelMake, panelModel].filter(Boolean).join(' ') || 'N/A';
    const systemLabel = systemName ? `${systemRef} – ${systemName}` : systemRef;
    const typeLabel = testType.replace(/_/g, '-').replace(/\b\w/g, c => c.toUpperCase());
    const subject = `OVERDUE: Fire Alarm ${typeLabel} Test — ${siteName}`;

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Fire Alarm Test Overdue</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f3f4f6;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); color: white; padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
      <div style="font-size: 48px; margin-bottom: 10px;">🔔</div>
      <h1 style="margin: 0; font-size: 24px; font-weight: 700;">Fire Alarm Test Overdue</h1>
      <p style="margin: 8px 0 0; opacity: 0.9; font-size: 14px;">${companyName}</p>
    </div>
    <div style="background: white; padding: 30px; border-radius: 0 0 12px 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
      <p style="font-size: 16px; margin: 0 0 20px;">Hi ${recipientName},</p>
      <p style="margin: 0 0 20px;">A <strong>${typeLabel} fire alarm test</strong> is overdue and requires immediate attention.</p>
      <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 20px; margin: 20px 0;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 8px 0; color: #991b1b; font-size: 14px;">Site:</td>
            <td style="padding: 8px 0; font-weight: 600; text-align: right;">${siteName}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #991b1b; font-size: 14px;">Panel:</td>
            <td style="padding: 8px 0; font-weight: 600; text-align: right;">${panelLabel}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #991b1b; font-size: 14px;">System:</td>
            <td style="padding: 8px 0; font-weight: 600; text-align: right;">${systemLabel}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #991b1b; font-size: 14px;">Test Type:</td>
            <td style="padding: 8px 0; font-weight: 600; text-align: right;">${typeLabel}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #991b1b; font-size: 14px;">Was Due:</td>
            <td style="padding: 8px 0; font-weight: 600; text-align: right; color: #dc2626;">${this.formatDate(overdueSince)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #991b1b; font-size: 14px;">Days Overdue:</td>
            <td style="padding: 8px 0; font-weight: 700; text-align: right; color: #dc2626;">${daysOverdue} day${daysOverdue !== 1 ? 's' : ''}</td>
          </tr>
        </table>
      </div>
      <p style="margin: 20px 0;">Please arrange for the test to be carried out as soon as possible to maintain compliance with BS 5839-1.</p>
      <p style="margin: 20px 0; color: #6b7280; font-size: 13px;">This is an automated alert from your fire safety management system.</p>
    </div>
  </div>
</body>
</html>`;

    return this.sendEmail({ to: recipientEmail, subject, html });
  }

  async sendPATTestOverdueAlert(params: {
    siteName: string;
    applianceRef: string;
    description: string;
    location: string;
    daysOverdue: number;
    nextTestDue: Date;
    recipientEmail: string;
    recipientName: string;
    companyName: string;
  }): Promise<boolean> {
    const { siteName, applianceRef, description, location, daysOverdue, nextTestDue, recipientEmail, recipientName, companyName } = params;
    const subject = `OVERDUE: PAT Test Due — ${siteName}`;

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f3f4f6;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); color: white; padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
      <div style="font-size: 48px; margin-bottom: 10px;">🔌</div>
      <h1 style="margin: 0; font-size: 24px; font-weight: 700;">PAT Test Overdue</h1>
      <p style="margin: 8px 0 0; opacity: 0.9; font-size: 14px;">${companyName}</p>
    </div>
    <div style="background: white; padding: 30px; border-radius: 0 0 12px 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
      <p style="font-size: 16px; margin: 0 0 20px;">Hi ${recipientName},</p>
      <p style="margin: 0 0 20px;">A <strong>PAT test</strong> is overdue and requires immediate attention.</p>
      <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 20px; margin: 20px 0;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr><td style="padding:8px 0;color:#991b1b;font-size:14px;">Site:</td><td style="padding:8px 0;font-weight:600;text-align:right;">${siteName}</td></tr>
          <tr><td style="padding:8px 0;color:#991b1b;font-size:14px;">Appliance ID:</td><td style="padding:8px 0;font-weight:600;text-align:right;">${applianceRef}</td></tr>
          <tr><td style="padding:8px 0;color:#991b1b;font-size:14px;">Description:</td><td style="padding:8px 0;font-weight:600;text-align:right;">${description}</td></tr>
          <tr><td style="padding:8px 0;color:#991b1b;font-size:14px;">Location:</td><td style="padding:8px 0;font-weight:600;text-align:right;">${location}</td></tr>
          <tr><td style="padding:8px 0;color:#991b1b;font-size:14px;">Was Due:</td><td style="padding:8px 0;font-weight:600;text-align:right;color:#dc2626;">${this.formatDate(nextTestDue)}</td></tr>
          <tr><td style="padding:8px 0;color:#991b1b;font-size:14px;">Days Overdue:</td><td style="padding:8px 0;font-weight:700;text-align:right;color:#dc2626;">${daysOverdue} day${daysOverdue !== 1 ? 's' : ''}</td></tr>
        </table>
      </div>
      <p style="margin:20px 0;">Please arrange for PAT testing to be carried out as soon as possible to maintain compliance.</p>
      <p style="margin:20px 0;color:#6b7280;font-size:13px;">This is an automated alert from your fire safety management system.</p>
    </div>
  </div>
</body>
</html>`;

    return this.sendEmail({ to: recipientEmail, subject, html });
  }

  async sendEmergencyLightingOverdueAlert(params: {
    siteName: string;
    luminaireRef: string;
    description: string;
    location: string;
    testType: string;
    daysOverdue: number;
    overdueSince: Date;
    recipientEmail: string;
    recipientName: string;
    companyName: string;
  }): Promise<boolean> {
    const { siteName, luminaireRef, description, location, testType, daysOverdue, overdueSince, recipientEmail, recipientName, companyName } = params;
    const testLabel = testType === 'three_yearly' ? '3-Yearly' : testType.charAt(0).toUpperCase() + testType.slice(1);
    const subject = `OVERDUE: Emergency Lighting ${testLabel} Test — ${siteName}`;

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f3f4f6;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #d97706 0%, #92400e 100%); color: white; padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
      <div style="font-size: 48px; margin-bottom: 10px;">💡</div>
      <h1 style="margin: 0; font-size: 24px; font-weight: 700;">Emergency Lighting Test Overdue</h1>
      <p style="margin: 8px 0 0; opacity: 0.9; font-size: 14px;">${companyName}</p>
    </div>
    <div style="background: white; padding: 30px; border-radius: 0 0 12px 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
      <p style="font-size: 16px; margin: 0 0 20px;">Hi ${recipientName},</p>
      <p style="margin: 0 0 20px;">An <strong>emergency lighting ${testLabel.toLowerCase()} test</strong> is overdue and requires attention.</p>
      <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 20px; margin: 20px 0;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr><td style="padding:8px 0;color:#92400e;font-size:14px;">Site:</td><td style="padding:8px 0;font-weight:600;text-align:right;">${siteName}</td></tr>
          <tr><td style="padding:8px 0;color:#92400e;font-size:14px;">Luminaire Ref:</td><td style="padding:8px 0;font-weight:600;text-align:right;">${luminaireRef}</td></tr>
          <tr><td style="padding:8px 0;color:#92400e;font-size:14px;">Description:</td><td style="padding:8px 0;font-weight:600;text-align:right;">${description}</td></tr>
          <tr><td style="padding:8px 0;color:#92400e;font-size:14px;">Location:</td><td style="padding:8px 0;font-weight:600;text-align:right;">${location}</td></tr>
          <tr><td style="padding:8px 0;color:#92400e;font-size:14px;">Test Type:</td><td style="padding:8px 0;font-weight:600;text-align:right;">${testLabel}</td></tr>
          <tr><td style="padding:8px 0;color:#92400e;font-size:14px;">Was Due:</td><td style="padding:8px 0;font-weight:600;text-align:right;color:#d97706;">${this.formatDate(overdueSince)}</td></tr>
          <tr><td style="padding:8px 0;color:#92400e;font-size:14px;">Days Overdue:</td><td style="padding:8px 0;font-weight:700;text-align:right;color:#d97706;">${daysOverdue} day${daysOverdue !== 1 ? 's' : ''}</td></tr>
        </table>
      </div>
      <p style="margin:20px 0;">Please arrange for the emergency lighting test to be carried out as soon as possible to maintain compliance with BS 5266-1:2016.</p>
      <p style="margin:20px 0;color:#6b7280;font-size:13px;">This is an automated alert from your fire safety management system.</p>
    </div>
  </div>
</body>
</html>`;

    return this.sendEmail({ to: recipientEmail, subject, html });
  }

  async sendFireDoorOverdueAlert(params: {
    siteName: string;
    doorRef: string;
    location: string;
    doorType: string;
    daysOverdue: number;
    overdueSince: Date;
    recipientEmail: string;
    recipientName: string;
    companyName: string;
  }): Promise<boolean> {
    const { siteName, doorRef, location, doorType, daysOverdue, overdueSince, recipientEmail, recipientName, companyName } = params;
    const typeLabel = doorType.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    const subject = `OVERDUE: Fire Door Inspection — ${siteName}`;

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f3f4f6;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #d97706 0%, #92400e 100%); color: white; padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
      <div style="font-size: 48px; margin-bottom: 10px;">🚪</div>
      <h1 style="margin: 0; font-size: 24px; font-weight: 700;">Fire Door Inspection Overdue</h1>
      <p style="margin: 8px 0 0; opacity: 0.9; font-size: 14px;">${companyName}</p>
    </div>
    <div style="background: white; padding: 30px; border-radius: 0 0 12px 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
      <p style="font-size: 16px; margin: 0 0 20px;">Hi ${recipientName},</p>
      <p style="margin: 0 0 20px;">A <strong>fire door inspection</strong> is overdue and requires attention.</p>
      <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 20px; margin: 20px 0;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr><td style="padding:8px 0;color:#92400e;font-size:14px;">Site:</td><td style="padding:8px 0;font-weight:600;text-align:right;">${siteName}</td></tr>
          <tr><td style="padding:8px 0;color:#92400e;font-size:14px;">Door Ref:</td><td style="padding:8px 0;font-weight:600;text-align:right;">${doorRef}</td></tr>
          <tr><td style="padding:8px 0;color:#92400e;font-size:14px;">Location:</td><td style="padding:8px 0;font-weight:600;text-align:right;">${location}</td></tr>
          <tr><td style="padding:8px 0;color:#92400e;font-size:14px;">Door Type:</td><td style="padding:8px 0;font-weight:600;text-align:right;">${typeLabel}</td></tr>
          <tr><td style="padding:8px 0;color:#92400e;font-size:14px;">Was Due:</td><td style="padding:8px 0;font-weight:600;text-align:right;color:#d97706;">${this.formatDate(overdueSince)}</td></tr>
          <tr><td style="padding:8px 0;color:#92400e;font-size:14px;">Days Overdue:</td><td style="padding:8px 0;font-weight:700;text-align:right;color:#d97706;">${daysOverdue} day${daysOverdue !== 1 ? 's' : ''}</td></tr>
        </table>
      </div>
      <p style="margin:20px 0;">Please arrange for the fire door inspection to be carried out as soon as possible to maintain compliance with the Fire Safety (England) Regulations 2022.</p>
      <p style="margin:20px 0;color:#6b7280;font-size:13px;">This is an automated alert from your fire safety management system.</p>
    </div>
  </div>
</body>
</html>`;

    return this.sendEmail({ to: recipientEmail, subject, html });
  }

  private formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('en-GB', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }

  private stripHtml(html: string): string {
    return html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  }

  // ==================== VERIFICATION & PASSWORD RESET EMAILS ====================

  async sendVerificationEmail(email: string, name: string, token: string): Promise<boolean> {
    const verificationUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/verify-email?token=${token}`;

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f3f4f6;">
  <div style="max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">

    <!-- Header -->
    <div style="background: linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%); padding: 40px 30px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: bold;">Verify Your Email</h1>
    </div>

    <!-- Content -->
    <div style="padding: 40px 30px;">
      <p style="color: #374151; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
        Hi ${name},
      </p>

      <p style="color: #374151; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
        Thank you for signing up for our Fire Safety Management System! Please verify your email address by clicking the button below.
      </p>

      <p style="color: #374151; font-size: 16px; line-height: 1.6; margin: 0 0 30px 0;">
        This link will expire in 24 hours.
      </p>

      <!-- CTA Button -->
      <div style="text-align: center; margin: 30px 0;">
        <a href="${verificationUrl}"
           style="display: inline-block; background: linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%); color: #ffffff;
                  text-decoration: none; padding: 14px 32px; border-radius: 8px; font-size: 16px; font-weight: 600;">
          Verify Email Address
        </a>
      </div>

      <p style="color: #6b7280; font-size: 14px; line-height: 1.6; margin: 30px 0 0 0;">
        If you didn't create an account, you can safely ignore this email.
      </p>

      <p style="color: #6b7280; font-size: 12px; line-height: 1.6; margin: 20px 0 0 0;">
        Or copy and paste this link: <br/>
        <a href="${verificationUrl}" style="color: #7c3aed; word-break: break-all;">${verificationUrl}</a>
      </p>
    </div>

    <!-- Footer -->
    <div style="background: #f9fafb; padding: 20px; border-radius: 0 0 12px 12px; text-align: center; color: #6b7280; font-size: 14px;">
      <p style="margin: 0 0 10px 0;">Fire Safety Management System</p>
      <p style="margin: 0; font-size: 12px;">
        © ${new Date().getFullYear()} All rights reserved.
      </p>
    </div>
  </div>
</body>
</html>
    `;

    return this.sendEmail({
      to: email,
      subject: 'Verify Your Email Address',
      html,
    });
  }

  async sendPasswordResetEmail(email: string, name: string, token: string): Promise<boolean> {
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${token}`;

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f3f4f6;">
  <div style="max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">

    <!-- Header -->
    <div style="background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); padding: 40px 30px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: bold;">Reset Your Password</h1>
    </div>

    <!-- Content -->
    <div style="padding: 40px 30px;">
      <p style="color: #374151; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
        Hi ${name},
      </p>

      <p style="color: #374151; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
        We received a request to reset your password for your Fire Safety Management account.
      </p>

      <p style="color: #374151; font-size: 16px; line-height: 1.6; margin: 0 0 30px 0;">
        Click the button below to reset your password. This link will expire in 1 hour.
      </p>

      <!-- CTA Button -->
      <div style="text-align: center; margin: 30px 0;">
        <a href="${resetUrl}"
           style="display: inline-block; background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); color: #ffffff;
                  text-decoration: none; padding: 14px 32px; border-radius: 8px; font-size: 16px; font-weight: 600;">
          Reset Password
        </a>
      </div>

      <p style="color: #6b7280; font-size: 14px; line-height: 1.6; margin: 30px 0 0 0;">
        If you didn't request a password reset, you can safely ignore this email. Your password will not be changed.
      </p>

      <p style="color: #6b7280; font-size: 12px; line-height: 1.6; margin: 20px 0 0 0;">
        Or copy and paste this link: <br/>
        <a href="${resetUrl}" style="color: #dc2626; word-break: break-all;">${resetUrl}</a>
      </p>
    </div>

    <!-- Footer -->
    <div style="background: #f9fafb; padding: 20px; border-radius: 0 0 12px 12px; text-align: center; color: #6b7280; font-size: 14px;">
      <p style="margin: 0 0 10px 0;">Fire Safety Management System</p>
      <p style="margin: 0; font-size: 12px;">
        © ${new Date().getFullYear()} All rights reserved.
      </p>
    </div>
  </div>
</body>
</html>
    `;

    return this.sendEmail({
      to: email,
      subject: 'Reset Your Password',
      html,
    });
  }

  // ==================== LEAD MAGNET: COMPLIANCE CHECKLISTS ====================

  async sendComplianceChecklistEmail(email: string, checklistType?: ChecklistType): Promise<boolean> {
    const appUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const config = CHECKLISTS[checklistType ?? 'fire_extinguisher'] ?? CHECKLISTS.fire_extinguisher;

    const section = (title: string, items: string[]) => `
      <div style="margin: 0 0 28px 0;">
        <p style="margin: 0 0 12px 0; font-family: Georgia, 'Times New Roman', serif; font-size: 13px; letter-spacing: 0.06em; text-transform: uppercase; color: #B8121F; font-weight: 700;">${title}</p>
        <table style="width: 100%; border-collapse: collapse;">
          ${items.map(item => `
            <tr>
              <td style="padding: 8px 0; vertical-align: top; width: 22px;">
                <span style="display: inline-block; width: 16px; height: 16px; border: 1.5px solid #1E7A4C; border-radius: 50%;"></span>
              </td>
              <td style="padding: 8px 0; color: #1C1B18; font-size: 14.5px; line-height: 1.5;">${item}</td>
            </tr>
          `).join('')}
        </table>
      </div>
    `;

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${config.heroTitle}</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; background-color: #F7F4EE;">
  <div style="max-width: 600px; margin: 0 auto; padding: 32px 20px;">
    <div style="background: #ffffff; border: 1px solid #E3DDD1; border-radius: 8px; overflow: hidden;">

      <div style="background: #B8121F; color: #ffffff; padding: 28px 32px;">
        <p style="margin: 0; font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; opacity: 0.85;">FirexCheck</p>
        <h1 style="margin: 8px 0 0 0; font-size: 22px; font-weight: 700;">${config.heroTitle}</h1>
      </div>

      <div style="padding: 32px;">
        <p style="margin: 0 0 20px 0; font-size: 15px; color: #1C1B18; line-height: 1.6;">
          ${config.intro}
        </p>

        ${config.sections.map(s => section(s.title, s.items)).join('')}

        <div style="background: #FBF9F4; border: 1px solid #E3DDD1; border-radius: 6px; padding: 20px 24px; margin: 28px 0 8px 0; text-align: center;">
          <p style="margin: 0 0 14px 0; font-size: 14px; color: #6E675E;">
            ${config.ctaPrompt}
          </p>
          <a href="${appUrl}/signup" style="display: inline-block; background: #B8121F; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 4px; font-size: 14.5px; font-weight: 600;">
            Start Free Trial
          </a>
        </div>
      </div>

      <div style="background: #FBF9F4; padding: 18px 32px; border-top: 1px solid #E3DDD1; text-align: center;">
        <p style="margin: 0; font-size: 12px; color: #A79E90;">© ${new Date().getFullYear()} FirexCheck — a product of IgnisTech Ltd. · Cheshire, UK</p>
      </div>
    </div>
  </div>
</body>
</html>
    `;

    return this.sendEmail({ to: email, subject: config.subject, html });
  }

  getConfigurationStatus(): { configured: boolean; message: string; provider: string } {
    if (this.isConfigured) {
      return { configured: true, message: `Email service is configured and ready (${this.provider})`, provider: this.provider };
    }
    return {
      configured: false,
      message: 'Email service not configured. Set RESEND_API_KEY or SMTP_* environment variables to enable email notifications.',
      provider: 'none',
    };
  }

  // ==================== QUOTE EMAILS ====================

  async sendQuoteEmail(params: {
    recipientEmail: string;
    recipientName: string;
    quoteNumber: string;
    validUntil: Date;
    subtotal: number;
    vatRate: number;
    vatAmount: number;
    totalAmount: number;
    companyName: string;
    companyLogoUrl?: string;
    notes?: string;
    termsConditions?: string;
    lines: {
      description: string;
      quantity: number;
      unitPrice: number;
      lineTotal: number;
      isLabour: boolean;
      extinguisherInfo?: {
        building: string;
        location: string;
        type: string;
        capacity?: string;
      };
    }[];
    isBulkQuote: boolean;
  }): Promise<boolean> {
    const {
      recipientEmail,
      recipientName,
      quoteNumber,
      validUntil,
      subtotal,
      vatRate,
      vatAmount,
      totalAmount,
      companyName,
      companyLogoUrl,
      notes,
      termsConditions,
      lines,
      isBulkQuote,
    } = params;

    const subject = `Quote ${quoteNumber} from ${companyName}`;

    // Resolve logo: data URLs must become CID attachments; plain HTTPS URLs work inline
    let logoImgTag = '';
    const attachments: EmailAttachment[] = [];
    if (companyLogoUrl) {
      const dataMatch = companyLogoUrl.match(/^data:([^;]+);base64,(.+)$/s);
      if (dataMatch) {
        const [, mimeType, b64] = dataMatch;
        const ext = mimeType.split('/')[1] || 'png';
        attachments.push({
          filename: `logo.${ext}`,
          content: Buffer.from(b64, 'base64'),
          contentType: mimeType,
          cid: 'company-logo',
        });
        logoImgTag = `<img src="cid:company-logo" alt="${companyName}" style="height: 56px; width: auto; max-width: 180px; object-fit: contain; background: white; border-radius: 8px; padding: 6px; display: block; margin: 0 0 8px auto;">`;
      } else {
        // Regular HTTPS URL (S3 public bucket) — use directly
        logoImgTag = `<img src="${companyLogoUrl}" alt="${companyName}" style="height: 56px; width: auto; max-width: 180px; object-fit: contain; background: white; border-radius: 8px; padding: 6px; display: block; margin: 0 0 8px auto;">`;
      }
    }

    // Group lines by extinguisher for bulk quotes
    const groupedLines = isBulkQuote
      ? this.groupLinesByExtinguisher(lines)
      : [{ extinguisherInfo: null, lines }];

    const linesHtml = groupedLines.map(group => {
      let html = '';

      if (group.extinguisherInfo) {
        html += `
          <tr style="background-color: #f3f4f6;">
            <td colspan="4" style="padding: 12px; font-weight: 600; color: #374151; border-bottom: 1px solid #e5e7eb;">
              ${group.extinguisherInfo.building} - ${group.extinguisherInfo.location}
              <span style="font-weight: normal; color: #6b7280; margin-left: 8px;">
                (${group.extinguisherInfo.type}${group.extinguisherInfo.capacity ? ` ${group.extinguisherInfo.capacity}` : ''})
              </span>
            </td>
          </tr>
        `;
      }

      html += group.lines.map(line => `
        <tr>
          <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">
            ${line.description}
            ${line.isLabour ? '<span style="background: #dbeafe; color: #1e40af; font-size: 10px; padding: 2px 6px; border-radius: 4px; margin-left: 8px;">LABOUR</span>' : ''}
          </td>
          <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: center;">${line.quantity}</td>
          <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right;">£${line.unitPrice.toFixed(2)}</td>
          <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right; font-weight: 500;">£${line.lineTotal.toFixed(2)}</td>
        </tr>
      `).join('');

      return html;
    }).join('');

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Quote ${quoteNumber}</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f3f4f6;">
  <div style="max-width: 700px; margin: 0 auto; padding: 20px;">
    <!-- Header -->
    <div style="background: linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%); color: white; padding: 30px; border-radius: 12px 12px 0 0;">
      <table style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="vertical-align: middle;">
            <h1 style="margin: 0; font-size: 28px; font-weight: bold; color: white;">QUOTE</h1>
            <p style="margin: 8px 0 0 0; opacity: 0.9; font-size: 18px; color: white;">${quoteNumber}</p>
          </td>
          <td style="text-align: right; vertical-align: middle;">
            ${logoImgTag}
            <p style="margin: 0; font-size: 16px; font-weight: 600; color: white;">${companyName}</p>
            <p style="margin: 4px 0 0 0; opacity: 0.9; font-size: 14px; color: white;">Fire Safety Services</p>
          </td>
        </tr>
      </table>
    </div>

    <!-- Quote Details -->
    <div style="background: white; padding: 30px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
      <p style="margin: 0 0 20px 0; font-size: 16px;">Dear ${recipientName},</p>

      <p style="margin: 0 0 20px 0;">
        Thank you for your enquiry. Please find below our quote for the requested fire extinguisher ${isBulkQuote ? 'services' : 'service'}.
      </p>

      <!-- Quote Info -->
      <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; margin: 20px 0;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 4px 0; color: #6b7280;">Quote Number:</td>
            <td style="padding: 4px 0; font-weight: 600; text-align: right;">${quoteNumber}</td>
          </tr>
          <tr>
            <td style="padding: 4px 0; color: #6b7280;">Date:</td>
            <td style="padding: 4px 0; font-weight: 600; text-align: right;">${this.formatDate(new Date())}</td>
          </tr>
          <tr>
            <td style="padding: 4px 0; color: #6b7280;">Valid Until:</td>
            <td style="padding: 4px 0; font-weight: 600; text-align: right; color: #dc2626;">${this.formatDate(validUntil)}</td>
          </tr>
        </table>
      </div>

      <!-- Line Items Table -->
      <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
        <thead>
          <tr style="background: #7c3aed; color: white;">
            <th style="padding: 12px; text-align: left; border-radius: 8px 0 0 0;">Description</th>
            <th style="padding: 12px; text-align: center; width: 60px;">Qty</th>
            <th style="padding: 12px; text-align: right; width: 80px;">Unit Price</th>
            <th style="padding: 12px; text-align: right; border-radius: 0 8px 0 0; width: 80px;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${linesHtml}
        </tbody>
      </table>

      <!-- Totals -->
      <div style="margin: 20px 0; padding: 20px; background: #f9fafb; border-radius: 8px;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 8px 0; color: #6b7280;">Subtotal:</td>
            <td style="padding: 8px 0; text-align: right; font-weight: 500;">£${subtotal.toFixed(2)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #6b7280;">VAT (${vatRate}%):</td>
            <td style="padding: 8px 0; text-align: right; font-weight: 500;">£${vatAmount.toFixed(2)}</td>
          </tr>
          <tr style="border-top: 2px solid #7c3aed;">
            <td style="padding: 12px 0 0 0; font-size: 18px; font-weight: 700;">Total:</td>
            <td style="padding: 12px 0 0 0; text-align: right; font-size: 24px; font-weight: 700; color: #7c3aed;">£${totalAmount.toFixed(2)}</td>
          </tr>
        </table>
      </div>

      ${notes ? `
      <!-- Notes -->
      <div style="margin: 20px 0; padding: 16px; background: #fef3c7; border: 1px solid #fde68a; border-radius: 8px;">
        <p style="margin: 0 0 8px 0; font-weight: 600; color: #92400e;">Notes:</p>
        <p style="margin: 0; color: #78350f; white-space: pre-line;">${notes}</p>
      </div>
      ` : ''}

      ${termsConditions ? `
      <!-- Terms -->
      <div style="margin: 20px 0; padding: 16px; background: #f3f4f6; border-radius: 8px;">
        <p style="margin: 0 0 8px 0; font-weight: 600; color: #374151;">Terms & Conditions:</p>
        <p style="margin: 0; color: #6b7280; font-size: 14px; white-space: pre-line;">${termsConditions}</p>
      </div>
      ` : ''}

      <p style="margin: 30px 0 20px 0;">
        To accept this quote, please contact us directly. We look forward to being of service.
      </p>

      <p style="margin: 0;">
        Kind regards,<br/>
        <strong>${companyName}</strong>
      </p>
    </div>

    <!-- Footer -->
    <div style="background: #f9fafb; padding: 20px; border-radius: 0 0 12px 12px; text-align: center; color: #6b7280; font-size: 14px;">
      <p style="margin: 0 0 10px 0;">This quote was generated by the Fire Safety Management System.</p>
      <p style="margin: 0; font-size: 12px;">
        © ${new Date().getFullYear()} ${companyName}. All rights reserved.
      </p>
    </div>
  </div>
</body>
</html>
    `;

    return this.sendEmail({
      to: recipientEmail,
      subject,
      html,
      attachments: attachments.length > 0 ? attachments : undefined,
    });
  }

  private groupLinesByExtinguisher(lines: any[]): { extinguisherInfo: any; lines: any[] }[] {
    const groups = new Map<string, { extinguisherInfo: any; lines: any[] }>();

    for (const line of lines) {
      const key = line.extinguisherInfo
        ? `${line.extinguisherInfo.building}-${line.extinguisherInfo.location}`
        : 'no-extinguisher';

      if (!groups.has(key)) {
        groups.set(key, {
          extinguisherInfo: line.extinguisherInfo || null,
          lines: [],
        });
      }
      groups.get(key)!.lines.push(line);
    }

    return Array.from(groups.values());
  }
}
