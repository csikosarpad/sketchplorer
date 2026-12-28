export interface GameBridge {
  setFlashlightEnabled(enabled: boolean): void;
  subscribeFlashlight(listener: (enabled: boolean) => void): () => void;
}
