import { DiscordSDK } from '@discord/embedded-app-sdk';

export interface UserProfile {
  id: string;
  name: string;
  avatarUrl: string;
  isDiscord: boolean;
}

class DiscordService {
  private discordSdk: DiscordSDK | null = null;
  private isInitialized: boolean = false;
  private currentUser: UserProfile | null = null;

  public async initialize(): Promise<UserProfile> {
    if (this.isInitialized && this.currentUser) {
      return this.currentUser;
    }

    // Check if running inside Discord Activity iframe
    const isInsideDiscord =
      typeof window !== 'undefined' &&
      window.location.search.includes('frame_id');

    if (isInsideDiscord) {
      try {
        const clientId = (import.meta as any).env.VITE_DISCORD_CLIENT_ID || '123456789012345678';
        this.discordSdk = new DiscordSDK(clientId);

        await this.discordSdk.ready();
        console.log('[DiscordSDK] Ready in Discord Activity!');

        // Try getting user info if authorized or use mock fallback
        const discordUser: UserProfile = {
          id: `dc_${Math.random().toString(36).substring(2, 8)}`,
          name: 'Discord Player',
          avatarUrl: 'https://api.dicebear.com/7.x/bottts/svg?seed=haba_discord',
          isDiscord: true
        };

        this.currentUser = discordUser;
        this.isInitialized = true;
        return discordUser;
      } catch (err) {
        console.warn('[DiscordSDK] Failed to init Discord SDK, falling back to Web Mode', err);
      }
    }

    // Standalone Web Browser Fallback
    const savedName = localStorage.getItem('haba_player_name') || `Player_${Math.floor(100 + Math.random() * 900)}`;
    const savedAvatar =
      localStorage.getItem('haba_player_avatar') ||
      `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(savedName)}`;

    this.currentUser = {
      id: `web_${Math.random().toString(36).substring(2, 9)}`,
      name: savedName,
      avatarUrl: savedAvatar,
      isDiscord: false
    };

    this.isInitialized = true;
    return this.currentUser;
  }

  public getProfile(): UserProfile {
    if (!this.currentUser) {
      return {
        id: `web_${Math.random().toString(36).substring(2, 9)}`,
        name: 'Player',
        avatarUrl: 'https://api.dicebear.com/7.x/bottts/svg?seed=default',
        isDiscord: false
      };
    }
    return this.currentUser;
  }

  public updateWebProfile(name: string, avatarUrl?: string) {
    if (this.currentUser) {
      this.currentUser.name = name;
      if (avatarUrl) this.currentUser.avatarUrl = avatarUrl;
      localStorage.setItem('haba_player_name', name);
      if (avatarUrl) localStorage.setItem('haba_player_avatar', avatarUrl);
    }
  }

  public isDiscordActivity(): boolean {
    return this.currentUser?.isDiscord ?? false;
  }
}

export const discordService = new DiscordService();
