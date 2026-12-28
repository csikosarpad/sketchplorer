import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';

import { ExploreScene } from '@/game/scenes/ExploreScene';
import { BootScene } from '@/game/scenes/BootScene';
import { loadValidatedJson } from '@/game/loadValidatedJson';
import { isWebglAvailable } from '@/game/webglSupport';
import { getMessages, resolveLocale } from '@/locales';
import { gameBridge } from '@/store/gameBridge';
import { gameConfigSchema, type GameConfig } from '@/types/gameConfig';
import { missionSchema, type MissionDefinition, type MissionOutcome } from '@/types/mission';
import { MissionSaveStore } from '@/game/MissionSaveStore';
import type { MissionSnapshot } from '@/types/missionSnapshot';
import { testRoomSchema, type TestRoomDefinition } from '@/types/roomGeometry';

export function PhaserCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [locale, setLocale] = useState(() => resolveLocale(navigator.languages));
  const [webglAvailable] = useState(isWebglAvailable);
  const [config, setConfig] = useState<GameConfig | 'error' | null>(null);
  const [missionMode, setMissionMode] = useState(false);
  const [mission, setMission] = useState<MissionDefinition | 'error' | null>(null);
  const [testRoom, setTestRoom] = useState<TestRoomDefinition | 'error' | null>(null);
  const [missionResult, setMissionResult] = useState<MissionOutcome | null>(null);
  const [resumeRequested, setResumeRequested] = useState(false);
  const [resumeError, setResumeError] = useState<'missing' | 'invalid' | null>(null);
  const [retryFailed, setRetryFailed] = useState(false);
  const sceneRef = useRef<ExploreScene | null>(null);
  const [runVersion, setRunVersion] = useState(0);
  const [artFailed, setArtFailed] = useState(false);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (missionResult) resultHeadingRef.current?.focus();
  }, [missionResult]);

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
    void loadValidatedJson(`${import.meta.env.BASE_URL}game-config.json`, gameConfigSchema, controller.signal)
      .then((loadedConfig) => {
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
    if (!webglAvailable || missionMode) return;
    const controller = new AbortController();
    void loadValidatedJson(`${import.meta.env.BASE_URL}levels/test-room.json`, testRoomSchema, controller.signal)
      .then((definition) => {
        if (!controller.signal.aborted) setTestRoom(definition);
      }).catch((error: unknown) => {
        if (!controller.signal.aborted) {
          console.error('Unable to load test room:', error);
          setTestRoom('error');
        }
      });
    return () => controller.abort();
  }, [webglAvailable, missionMode]);

  useEffect(() => {
    if (!webglAvailable || !missionMode) return;
    const controller = new AbortController();
    void loadValidatedJson(`${import.meta.env.BASE_URL}levels/first-mission.json`, missionSchema, controller.signal)
      .then((definition) => {
        if (!controller.signal.aborted) setMission(definition);
      }).catch((error: unknown) => {
        if (!controller.signal.aborted) {
          console.error('Unable to load mission:', error);
          setMission('error');
        }
      });
    return () => controller.abort();
  }, [webglAvailable, missionMode]);

  useEffect(() => {
    const parent = containerRef.current;

    const definition = missionMode ? mission : testRoom;
    if (!parent || !webglAvailable || !config || config === 'error' || artFailed
      || !definition || definition === 'error') {
      return;
    }

    let disposed = false;
    let snapshot: MissionSnapshot | undefined;
    if (resumeRequested && mission && mission !== 'error') {
      try {
        const saved = new MissionSaveStore().load(mission);
        if (!saved) {
          setResumeError('missing');
          return;
        }
        snapshot = saved;
      } catch (error: unknown) {
        console.error('Unable to continue saved mission:', error);
        setResumeError('invalid');
        return;
      }
    }
    const onArtError = () => { if (!disposed) setArtFailed(true); };
    const scene = new ExploreScene(gameBridge, config, definition,
      (result) => { if (!disposed) setMissionResult(result); },
      onArtError, snapshot);
    sceneRef.current = scene;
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
      scene: [new BootScene(onArtError), scene],
    });

    return () => {
      disposed = true;
      if (sceneRef.current === scene) sceneRef.current = null;
      game.destroy(true);
    };
  }, [webglAvailable, config, missionMode, mission, testRoom, runVersion, artFailed, resumeRequested]);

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

  if (artFailed) {
    return (
      <p className="game-error" role="alert" lang={locale}>
        {getMessages(locale).artUnavailable}
      </p>
    );
  }

  const messages = getMessages(locale);
  const changeMode = () => {
    setResumeRequested(false);
    setResumeError(null);
    setRetryFailed(false);
    setMissionResult(null);
    setMission(null);
    setTestRoom(null);
    setMissionMode(!missionMode);
  };
  return (
    <div ref={containerRef} className="phaser-canvas">
      {config && !missionResult && (
        <div className="game-mode-controls" lang={locale}>
          {!missionMode && (!testRoom || testRoom === 'error') && (
            <p role={testRoom === 'error' ? 'alert' : undefined}>
              {testRoom === 'error' ? messages.testRoomUnavailable : messages.testRoomLoading}
            </p>
          )}
          {missionMode && (!mission || mission === 'error') && (
            <p role={mission === 'error' ? 'alert' : undefined}>
              {mission === 'error' ? messages.missionUnavailable : messages.missionLoading}
            </p>
          )}
          {missionMode && mission && mission !== 'error' && (
            <details>
              <summary>{messages.missionHelp}</summary>
              <p>{messages.missionPrototype}</p>
              <p>{messages.missionInstructions}</p>
            </details>
          )}
          {resumeError && <p role="alert">{resumeError === 'missing' ? messages.noSavedMission : messages.saveInvalid}</p>}
          {!missionMode && <button type="button" onClick={() => {
            setResumeRequested(true);
            setResumeError(null);
            setMissionMode(true);
          }}>{messages.continueMission}</button>}
          {resumeError && <button type="button" onClick={() => {
            setResumeRequested(false);
            setResumeError(null);
          }}>{messages.newMission}</button>}
          <button type="button" onClick={changeMode}>
            {missionMode ? messages.testRoom : messages.startMission}
          </button>
        </div>
      )}
      {missionResult && (
        <section className="mission-result" aria-labelledby="mission-result-title" lang={locale}>
          <h1 id="mission-result-title" ref={resultHeadingRef} tabIndex={-1}>
            {missionResult === 'timeout' ? messages.missionTimeout
              : missionResult === 'full' ? messages.fullCompletion : messages.partialCompletion}
          </h1>
          <p>{missionResult === 'timeout' ? messages.missionTimeoutDetail
            : missionResult === 'full' ? messages.fullCompletionDetail : messages.partialCompletionDetail}</p>
          {retryFailed && <p role="alert">{messages.retryFailed}</p>}
          {missionResult === 'timeout' && <button type="button" onClick={() => {
            try {
              if (!sceneRef.current) throw new Error('No mission scene to retry');
              sceneRef.current.retry();
              setRetryFailed(false);
              setMissionResult(null);
            } catch (error: unknown) {
              console.error('Unable to retry mission:', error);
              setRetryFailed(true);
            }
          }}>{messages.retryMission}</button>}
          <button type="button" onClick={() => {
            setResumeRequested(false);
            setRetryFailed(false);
            setMissionResult(null);
            setRunVersion((version) => version + 1);
          }}>{messages.playAgain}</button>
          <button type="button" onClick={changeMode}>{messages.testRoom}</button>
        </section>
      )}
    </div>
  );
}
