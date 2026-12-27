export interface GameBridge {
  subscribeFlashlight(listener: (enabled: boolean) => void): () => void;
}
