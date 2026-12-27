import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';

import { ExploreScene } from '@/game/scenes/ExploreScene';
import { isWebglAvailable } from '@/game/webglSupport';
import { getMessages, resolveLocale } from '@/locales';
import { gameBridge } from '@/store/gameBridge';
import { gameConfigSchema, type GameConfig } from '@/types/gameConfig';

export function PhaserCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [locale, setLocale] = useState(() => resolveLocale(navigator.languages));
  const [webglAvailable] = useState(isWebglAvailable);
  const [config, setConfig] = useState<GameConfig | 'error' | null>(null);

  useEffect(() => {
    const updateLocale = () => setLocale(resolveLocale(navigator.languages));
    window.addEventListener('languagechange', updateLocale);
    return () => window.removeEventListener('languagechange', updateLocale);
  }, []);

  useEffect(() => {
    if (!webglAvailable) {
      return;
    }

    const controller = new AbortController();
    void fetch(`${import.meta.env.BASE_URL}game-config.json`, {
      signal: controller.signal,
      cache: 'no-store',
    }).then(async (response) => {
      if (!response.ok) {
        throw new Error(`Game configuration request failed: ${response.status}`);
      }
      const data: unknown = await response.json();
      return gameConfigSchema.parse(data);
    }).then((loadedConfig) => {
      if (!controller.signal.aborted) {
        setConfig(loadedConfig);
      }
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) {
        console.error('Unable to load game configuration:', error);
        setConfig('error');
      }
    });

    return () => controller.abort();
  }, [webglAvailable]);

  useEffect(() => {
    const parent = containerRef.current;

    if (!parent || !webglAvailable || !config || config === 'error') {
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
      scene: [new ExploreScene(gameBridge, config)],
    });

    return () => {
      game.destroy(true);
    };
  }, [webglAvailable, config]);

  if (!webglAvailable) {
    return (
      <p className="game-error" role="alert" lang={locale}>
        {getMessages(locale).webglUnavailable}
      </p>
    );
  }

  if (config === 'error') {
    return (
      <p className="game-error" role="alert" lang={locale}>
        {getMessages(locale).gameConfigUnavailable}
      </p>
    );
  }

  return <div ref={containerRef} className="phaser-canvas" />;
}
