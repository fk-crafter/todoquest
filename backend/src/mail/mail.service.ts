import { Injectable } from '@nestjs/common';
import { Resend } from 'resend';

@Injectable()
export class MailService {
  private resend: Resend;

  constructor() {
    this.resend = new Resend(process.env.RESEND_API_KEY);
  }

  async sendVerificationEmail(
    email: string,
    token: string,
    locale: string = 'fr',
  ) {
    const confirmLink = `${process.env.FRONT_URL}/${locale}/verify?token=${token}`;

    const content = {
      fr: {
        subject: 'Vérifiez votre compte TodoQuest 🛡️',
        badge: 'NOUVELLE QUÊTE',
        title: 'Bienvenue, Aventurier !',
        intro:
          'Votre personnage est presque prêt. Confirmez votre adresse email pour activer votre compte et commencer à transformer vos tâches en récompenses.',
        cta: 'Confirmer mon email',
        expires: 'Ce lien est valable pendant 24 heures.',
        fallback:
          'Si le bouton ne fonctionne pas, copiez et collez ce lien dans votre navigateur :',
        footer:
          "Vous n'avez pas créé de compte sur TodoQuest ? Vous pouvez ignorer cet email.",
      },
      en: {
        subject: 'Verify your TodoQuest account 🛡️',
        badge: 'NEW QUEST',
        title: 'Welcome, Adventurer!',
        intro:
          'Your character is almost ready. Confirm your email address to activate your account and start turning your tasks into rewards.',
        cta: 'Confirm my email',
        expires: 'This link expires in 24 hours.',
        fallback:
          "If the button doesn't work, copy and paste this link into your browser:",
        footer:
          "Didn't create a TodoQuest account? You can safely ignore this email.",
      },
    };

    const safeLocale = (
      locale in content ? locale : 'fr'
    ) as keyof typeof content;
    const copy = content[safeLocale];

    const html = `
      <!DOCTYPE html>
      <html lang="${safeLocale}">
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>${copy.subject}</title>
        </head>
        <body style="margin:0;padding:0;background-color:#0b1120;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#e2e8f0;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0b1120;padding:40px 16px;">
            <tr>
              <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#111827;border:1px solid #1e293b;border-radius:16px;overflow:hidden;">
                  <tr>
                    <td style="height:4px;background:linear-gradient(90deg,#2563eb,#38bdf8,#f59e0b);"></td>
                  </tr>
                  <tr>
                    <td style="padding:32px 32px 12px 32px;text-align:center;">
                      <div style="display:inline-block;padding:6px 14px;border-radius:999px;background-color:#1e293b;border:1px solid #334155;color:#60a5fa;font-size:11px;font-weight:700;letter-spacing:1.4px;">
                        ⚔️ ${copy.badge}
                      </div>
                      <h1 style="margin:20px 0 8px 0;font-size:26px;line-height:1.25;font-weight:800;color:#f8fafc;letter-spacing:-0.3px;">
                        Todo<span style="color:#3b82f6;">Quest</span>
                      </h1>
                      <h2 style="margin:0;font-size:18px;line-height:1.4;font-weight:600;color:#cbd5e1;">
                        ${copy.title}
                      </h2>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:16px 32px 28px 32px;text-align:center;">
                      <p style="margin:0 0 28px 0;font-size:15px;line-height:1.65;color:#94a3b8;">
                        ${copy.intro}
                      </p>
                      <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 auto;">
                        <tr>
                          <td align="center" style="border-radius:10px;background-color:#2563eb;">
                            <a href="${confirmLink}" target="_blank" style="display:inline-block;padding:14px 28px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:10px;">
                              ${copy.cta} →
                            </a>
                          </td>
                        </tr>
                      </table>
                      <p style="margin:22px 0 0 0;font-size:12px;color:#64748b;">
                        ⏳ ${copy.expires}
                      </p>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:20px 32px;background-color:#0f172a;border-top:1px solid #1e293b;">
                      <p style="margin:0 0 8px 0;font-size:12px;line-height:1.5;color:#64748b;">
                        ${copy.fallback}
                      </p>
                      <p style="margin:0;font-size:12px;line-height:1.5;word-break:break-all;">
                        <a href="${confirmLink}" style="color:#60a5fa;text-decoration:underline;">${confirmLink}</a>
                      </p>
                    </td>
                  </tr>
                </table>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;">
                  <tr>
                    <td style="padding:20px 16px 0 16px;text-align:center;font-size:12px;line-height:1.5;color:#475569;">
                      ${copy.footer}
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `;

    await this.resend.emails.send({
      from: 'TodoQuest <no-reply@soultype.app>',
      to: email,
      subject: copy.subject,
      html,
    });
  }
}
