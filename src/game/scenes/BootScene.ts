import Phaser from 'phaser';

import { STARTER_ART, preloadStarterArt } from '@/game/StarterArt';

export class BootScene extends Phaser.Scene {
  private artFailed = false;

  public constructor(private readonly onArtError: () => void) {
    super('BootScene');
  }

  public preload(): void {
    this.artFailed = false;
    this.load.once(Phaser.Loader.Events.FILE_LOAD_ERROR, this.handleArtError, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.handleShutdown, this);
    preloadStarterArt(this);
  }

  public create(): void {
    this.handleShutdown();
    if (this.artFailed) return;
    if (!this.textures.exists(STARTER_ART)) {
      this.handleArtError();
      return;
    }
    this.scene.start('ExploreScene');
  }

  private handleArtError(file?: Phaser.Loader.File): void {
    if (this.artFailed) return;
    this.artFailed = true;
    console.error('Unable to load starter artwork:', file?.key ?? STARTER_ART,
      file?.src ?? 'Atlas image decoding failed');
    this.onArtError();
  }

  private handleShutdown(): void {
    this.load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, this.handleArtError, this);
    this.events.off(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);
    this.events.off(Phaser.Scenes.Events.DESTROY, this.handleShutdown, this);
  }
}
