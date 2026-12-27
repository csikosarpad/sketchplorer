import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';

import { ExploreScene } from '@/game/scenes/ExploreScene';
import { isWebglAvailable } from '@/game/webglSupport';
import { getMessages, resolveLocale } from '@/locales';
import { gameBridge } from '@/store/gameBridge';
import { gameConfigSchema, type GameConfig } from '@/types/gameConfig';
import { missionSchema, type MissionDefinition } from '@/types/mission';

export function PhaserCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [locale, setLocale] = useState(() => resolveLocale(navigator.languages));
  const [webglAvailable] = useState(isWebglAvailable);
  const [config, setConfig] = useState<GameConfig | 'error' | null>(null);
  const [missionMode, setMissionMode] = useState(false);
  const [mission, setMission] = useState<MissionDefinition | 'error' | null>(null);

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
    if (!missionMode) return;
    const controller = new AbortController();
    void fetch(`${import.meta.env.BASE_URL}levels/first-mission.json`, {
      signal: controller.signal,
      cache: 'no-store',
    }).then(async (response) => {
      if (!response.ok) throw new Error(`Mission request failed: ${response.status}`);
      const data: unknown = await response.json();
      return missionSchema.parse(data);
    }).then((definition) => {
      if (!controller.signal.aborted) setMission(definition);
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) {
        console.error('Unable to load mission:', error);
        setMission('error');
      }
    });
    return () => controller.abort();
  }, [missionMode]);

  useEffect(() => {
    const parent = containerRef.current;

    if (!parent || !webglAvailable || !config || config === 'error'
      || (missionMode && (!mission || mission === 'error'))) {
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
      scene: [new ExploreScene(gameBridge, config, missionMode && mission !== 'error' ? mission : null)],
    });

    return () => {
      game.destroy(true);
    };
  }, [webglAvailable, config, missionMode, mission]);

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

  const messages = getMessages(locale);
  return (
    <div ref={containerRef} className="phaser-canvas">
      {config && (
        <div className="game-mode-controls" lang={locale}>
          {missionMode && (
            <p role={mission === 'error' ? 'alert' : undefined}>
              {mission === 'error' ? messages.missionUnavailable
                : mission ? messages.missionPrototype : messages.missionLoading}
            </p>
          )}
          <button type="button" onClick={() => {
            setMission(null);
            setMissionMode(!missionMode);
          }}>
            {missionMode ? messages.testRoom : messages.startMission}
          </button>
        </div>
      )}
    </div>
  );
}
