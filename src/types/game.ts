export interface Point2D {
  readonly x: number;
  readonly y: number;
}

export interface GameViewport {
  readonly width: number;
  readonly height: number;
}

export interface FlashlightConfiguration {
  readonly origin: Point2D;
  readonly radius: number;
  readonly color: number;
  readonly intensity: number;
  readonly innerAngle: number;
  readonly outerAngle: number;
}

export interface ExploreSceneState {
  readonly flashlightEnabled: boolean;
}
