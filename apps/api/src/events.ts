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

  changed(shared: boolean, viewerId?: string | null, failed = false) {
    const rooms = ['admins'];
    if (!failed && shared) rooms.push('members');
    if (!failed && viewerId) rooms.push(viewerId);
    this.server.to(rooms).emit('artifacts:changed');
  }
}
