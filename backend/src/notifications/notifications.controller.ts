import {
  Body,
  Controller,
  Delete,
  Get,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SubscribeDto, UnsubscribeDto } from './dto/subscribe.dto';
import { NotificationsService } from './notifications.service';

interface RequestWithUser {
  user: {
    id: string;
  };
}

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get('status')
  getStatus(@Req() req: RequestWithUser) {
    return this.notificationsService.getStatus(req.user.id);
  }

  @Post('subscribe')
  subscribe(@Req() req: RequestWithUser, @Body() dto: SubscribeDto) {
    return this.notificationsService.subscribe(req.user.id, dto);
  }

  @Delete('unsubscribe')
  unsubscribe(@Req() req: RequestWithUser, @Body() dto: UnsubscribeDto) {
    return this.notificationsService.unsubscribe(req.user.id, dto.endpoint);
  }

  @Post('test')
  sendTest(@Req() req: RequestWithUser) {
    return this.notificationsService.sendToUser(req.user.id, {
      title: '⚔️ TodoQuest',
      body: 'Les notifications push sont bien activées, Aventurier !',
      url: '/fr/tasks',
      tag: 'todoquest-test',
    });
  }
}
