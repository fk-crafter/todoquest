import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import * as webpush from 'web-push';
import { PrismaService } from '../prisma/prisma.service';
import { SubscribeDto } from './dto/subscribe.dto';

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

@Injectable()
export class NotificationsService implements OnModuleInit, OnModuleDestroy {
  private isConfigured = false;
  private invasionInterval?: ReturnType<typeof setInterval>;

  constructor(private readonly prisma: PrismaService) {
    const publicKey = process.env.VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT || 'mailto:no-reply@soultype.app';

    if (publicKey && privateKey) {
      webpush.setVapidDetails(subject, publicKey, privateKey);
      this.isConfigured = true;
    }
  }

  onModuleInit() {
    this.invasionInterval = setInterval(
      () => {
        void this.triggerDueAutoInvasions();
      },
      5 * 60 * 1000,
    );
  }

  onModuleDestroy() {
    if (this.invasionInterval) {
      clearInterval(this.invasionInterval);
    }
  }

  private async triggerDueAutoInvasions() {
    if (!this.isConfigured) return;

    const now = new Date();
    const dueUsers = await this.prisma.user.findMany({
      where: {
        monsterHp: null,
        nextInvasionTime: { lte: now },
        pushSubscriptions: { some: {} },
      },
      select: { id: true },
    });

    const newEndTime = new Date(now.getTime() + 12 * 60 * 60 * 1000);

    for (const user of dueUsers) {
      const updated = await this.prisma.user.updateMany({
        where: {
          id: user.id,
          monsterHp: null,
          nextInvasionTime: { lte: now },
        },
        data: {
          monsterHp: 100,
          monsterMaxHp: 100,
          monsterEndTime: newEndTime,
          nextInvasionTime: null,
          monsterSenderName: null,
        },
      });

      if (updated.count > 0) {
        await this.sendToUser(user.id, {
          title: '👹 Alerte Invasion !',
          body: 'Un monstre attaque ton camp ! Complète tes tâches avant qu’il ne vole ton or.',
          url: '/fr/tasks',
          tag: 'todoquest-invasion',
        });
      }
    }
  }

  async subscribe(userId: string, dto: SubscribeDto) {
    await this.prisma.pushSubscription.upsert({
      where: { endpoint: dto.endpoint },
      update: {
        userId,
        p256dh: dto.keys.p256dh,
        auth: dto.keys.auth,
      },
      create: {
        userId,
        endpoint: dto.endpoint,
        p256dh: dto.keys.p256dh,
        auth: dto.keys.auth,
      },
    });

    return { subscribed: true };
  }

  async unsubscribe(userId: string, endpoint: string) {
    await this.prisma.pushSubscription.deleteMany({
      where: { userId, endpoint },
    });

    return { subscribed: false };
  }

  async getStatus(userId: string) {
    const count = await this.prisma.pushSubscription.count({
      where: { userId },
    });

    return {
      enabled: count > 0,
      vapidPublicKey: process.env.VAPID_PUBLIC_KEY || null,
    };
  }

  async sendToUser(userId: string, payload: PushPayload) {
    if (!this.isConfigured) return { sent: 0 };

    const subscriptions = await this.prisma.pushSubscription.findMany({
      where: { userId },
    });

    if (subscriptions.length === 0) return { sent: 0 };

    const serialized = JSON.stringify({
      title: payload.title,
      body: payload.body,
      url: payload.url || '/fr/tasks',
      tag: payload.tag || 'todoquest',
    });

    let sent = 0;

    await Promise.all(
      subscriptions.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: {
                p256dh: sub.p256dh,
                auth: sub.auth,
              },
            },
            serialized,
          );
          sent += 1;
        } catch (error: unknown) {
          const statusCode =
            typeof error === 'object' && error !== null && 'statusCode' in error
              ? (error as { statusCode?: number }).statusCode
              : undefined;
          if (statusCode === 404 || statusCode === 410) {
            await this.prisma.pushSubscription.delete({
              where: { id: sub.id },
            });
          }
        }
      }),
    );

    return { sent };
  }
}
