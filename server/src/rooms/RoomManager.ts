import { RoomConfig } from '@haba/shared';
import { Room } from './Room';

export class RoomManager {
  private rooms: Map<string, Room> = new Map();

  generateRoomCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'HABA-';
    for (let i = 0; i < 4; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  createRoom(config?: Partial<RoomConfig>, customCode?: string): Room {
    let roomId = customCode ? customCode.toUpperCase() : this.generateRoomCode();

    // Ensure uniqueness
    while (this.rooms.has(roomId)) {
      roomId = this.generateRoomCode();
    }

    const room = new Room(roomId, config);
    this.rooms.set(roomId, room);
    console.log(`[RoomManager] Room created: ${roomId}`);
    return room;
  }

  getRoom(roomId: string): Room | undefined {
    return this.rooms.get(roomId.toUpperCase());
  }

  getOrCreateRoom(roomId: string, config?: Partial<RoomConfig>): Room {
    const existing = this.getRoom(roomId);
    if (existing) return existing;
    return this.createRoom(config, roomId);
  }

  removeRoom(roomId: string) {
    const room = this.rooms.get(roomId.toUpperCase());
    if (room) {
      room.destroy();
      this.rooms.delete(roomId.toUpperCase());
      console.log(`[RoomManager] Room destroyed: ${roomId}`);
    }
  }

  cleanupEmptyRooms() {
    for (const [id, room] of this.rooms.entries()) {
      if (room.getClientCount() === 0) {
        this.removeRoom(id);
      }
    }
  }
}
