import { WebSocketGateway, WebSocketServer, type OnGatewayConnection } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { authenticate } from './access.js';
import { settings } from './config.js';

@WebSocketGateway({ transports: ['websocket'], allowRequest: (request, done) => {
  done(null, request.headers.origin === settings.origin);
}})
export class ArtifactEvents implements OnGatewayConnection {
  @WebSocketServer() private server!: Server;

  async handleConnection(socket: Socket) {
    try {
      const identity = await authenticate(socket.handshake.auth.token);
      if (!socket.connected) return;
      await socket.join(identity.admin ? ['admins', 'members', identity.id] : ['members', identity.id]);
      const timer = setTimeout(() => socket.disconnect(true), Math.max(0, identity.expiresAt - Date.now()));
      socket.once('disconnect', () => clearTimeout(timer));
    } catch {
      socket.disconnect(true);
    }
  }

  /** Tells administrators and the given accounts to reload their lists. */
  changed(memberIds: string[], everyone = false) {
    this.server.to(everyone ? ['admins', 'members'] : ['admins', ...memberIds]).emit('artifacts:changed');
  }
}
