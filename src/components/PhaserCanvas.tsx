import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';

import { ExploreScene } from '../game/scenes/ExploreScene';
import { isWebglAvailable } from '../game/webglSupport';
import { getMessages, resolveLocale } from '../locales';
import { gameBridge } from '../store/gameBridge';

export function PhaserCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [locale, setLocale] = useState(() => resolveLocale(navigator.languages));
  const [webglAvailable] = useState(isWebglAvailable);

  useEffect(() => {
    const updateLocale = () => setLocale(resolveLocale(navigator.languages));
    window.addEventListener('languagechange', updateLocale);
    return () => window.removeEventListener('languagechange', updateLocale);
  }, []);

  useEffect(() => {
    const parent = containerRef.current;

    if (!parent || !webglAvailable) {
      return;
    }

    const game = new Phaser.Game({
      type: Phaser.WEBGL,
      parent,
      width: 1280,
      height: 720,
      backgroundColor: '#020309',
      render: {
        antialias: true,
        maxLights: 1,
      },
      physics: {
        default: 'arcade',
      },
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      scene: [new ExploreScene(gameBridge)],
    });

    return () => {
      game.destroy(true);
    };
  }, [webglAvailable]);

  if (!webglAvailable) {
    return (
      <p className="game-error" role="alert" lang={locale}>
        {getMessages(locale).webglUnavailable}
      </p>
    );
  }

  return <div ref={containerRef} className="phaser-canvas" />;
}
