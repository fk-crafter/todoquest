import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class FriendsService {
  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
  ) {}

  async sendFriendRequest(requesterId: string, targetId: string) {
    if (requesterId === targetId) {
      throw new BadRequestException("Tu ne peux pas t'ajouter toi-même !");
    }

    const targetUser = await this.prisma.user.findUnique({
      where: { id: targetId },
    });
    if (!targetUser) throw new NotFoundException('Joueur introuvable.');

    const existingFriendship = await this.prisma.friendship.findFirst({
      where: {
        OR: [
          { requesterId: requesterId, addresseeId: targetId },
          { requesterId: targetId, addresseeId: requesterId },
        ],
      },
    });

    if (existingFriendship) {
      throw new BadRequestException(
        'Une demande ou une relation existe déjà avec ce joueur.',
      );
    }

    const friendship = await this.prisma.friendship.create({
      data: {
        requesterId,
        addresseeId: targetId,
        status: 'PENDING',
      },
    });

    const requester = await this.prisma.user.findUnique({
      where: { id: requesterId },
      select: { name: true },
    });

    void this.notifications.sendToUser(targetId, {
      title: '👥 Nouvelle demande d’ami',
      body: `${requester?.name || 'Un aventurier'} t’a envoyé une demande d’ami !`,
      url: '/fr/friends',
      tag: 'todoquest-friend-request',
    });

    return friendship;
  }

  async acceptFriendRequest(userId: string, friendshipId: string) {
    const friendship = await this.prisma.friendship.findUnique({
      where: { id: friendshipId },
    });

    if (!friendship || friendship.addresseeId !== userId) {
      throw new BadRequestException('Demande invalide ou introuvable.');
    }

    const updated = await this.prisma.friendship.update({
      where: { id: friendshipId },
      data: { status: 'ACCEPTED' },
    });

    const accepter = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { name: true },
    });

    void this.notifications.sendToUser(friendship.requesterId, {
      title: '🎉 Demande d’ami acceptée',
      body: `${accepter?.name || 'Un aventurier'} a accepté ta demande d’ami !`,
      url: '/fr/friends',
      tag: 'todoquest-friend-accepted',
    });

    return updated;
  }

  async removeFriend(userId: string, friendshipId: string) {
    const friendship = await this.prisma.friendship.findUnique({
      where: { id: friendshipId },
    });

    if (
      !friendship ||
      (friendship.addresseeId !== userId && friendship.requesterId !== userId)
    ) {
      throw new BadRequestException('Action non autorisée.');
    }

    return this.prisma.friendship.delete({
      where: { id: friendshipId },
    });
  }

  async getPendingRequests(userId: string) {
    return this.prisma.friendship.findMany({
      where: {
        addresseeId: userId,
        status: 'PENDING',
      },
      include: {
        requester: {
          select: {
            id: true,
            name: true,
            userTag: true,
            level: true,
            class: true,
            image: true,
          },
        },
      },
    });
  }

  async getSentRequests(userId: string) {
    return this.prisma.friendship.findMany({
      where: {
        requesterId: userId,
        status: 'PENDING',
      },
      include: {
        addressee: {
          select: {
            id: true,
            name: true,
            userTag: true,
            level: true,
            class: true,
            image: true,
          },
        },
      },
    });
  }

  async getFriendsList(userId: string) {
    const friendships = await this.prisma.friendship.findMany({
      where: {
        status: 'ACCEPTED',
        OR: [{ requesterId: userId }, { addresseeId: userId }],
      },
      include: {
        requester: {
          select: {
            id: true,
            name: true,
            userTag: true,
            level: true,
            class: true,
            image: true,
            xp: true,
          },
        },
        addressee: {
          select: {
            id: true,
            name: true,
            userTag: true,
            level: true,
            class: true,
            image: true,
            xp: true,
          },
        },
      },
    });

    return friendships.map((f) => {
      const isRequester = f.requesterId === userId;
      const friend = isRequester ? f.addressee : f.requester;
      return {
        friendshipId: f.id,
        friend,
      };
    });
  }
}
