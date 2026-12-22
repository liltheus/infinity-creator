// ∞ Infinity Creator ∞ v2.6 — Interface principal (10.050 itens, Operadores, Canvas Infinito & Mobile)
// Created by Mlos
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";
import {
  CATEGORIES,
  CATALOG_SIZE,
  categoryLabel,
  combine,
  computeAchievements,
  computeDailyStreak,
  findSmartHint,
  freshSave,
  getDailyChallenge,
  getDailyMinSteps,
  itemInfo,
  normalize,
  todayDateKey,
  type BoardChip,
  type CameraState,
  type HintMode,
  type ItemId,
  type ItemInfo,
  type SaveData,
} from "./game";
import {
  clearSlot,
  loadActiveSlot,
  loadSlot,
  loadSlotUpdated,
  loadTheme,
  loadV2Prefs,
  saveActiveSlot,
  saveSlot,
  saveTheme,
  saveV2Prefs,
  type DiscoveryMode,
} from "./storage";
import { sound } from "./sound";
import { ParticlesCanvas } from "./components/ParticlesCanvas";
import {
  AchievementsModal,
  HintModal,
  ItemDetailModal,
  SettingsModal,
  THEMES,
} from "./components/Modals";

const MAX_BOARD_CHIPS = 120;
const MERGE_WORLD_RADIUS = 72;

// Repulsão leve anti-sobreposição com suporte a limites visíveis do canvas
function findFreeWorldPos(
  board: BoardChip[],
  targetX: number,
  targetY: number,
  excludeUids?: Set<string>,
  bounds?: { minX: number; maxX: number; minY: number; maxY: number },
): { x: number; y: number } {
  const inBounds = (x: number, y: number) =>
    !bounds || (x >= bounds.minX && x <= bounds.maxX && y >= bounds.minY && y <= bounds.maxY);

  const clampPos = (x: number, y: number) =>
    !bounds
      ? { x, y }
      : {
          x: Math.round(Math.max(bounds.minX, Math.min(bounds.maxX, x))),
          y: Math.round(Math.max(bounds.minY, Math.min(bounds.maxY, y))),
        };

  const overlaps = (x: number, y: number) =>
    board.some((c) => {
      if (excludeUids?.has(c.uid)) return false;
      return Math.abs(c.x - x) < 118 && Math.abs(c.y - y) < 46;
    });

  const start = clampPos(Math.round(targetX), Math.round(targetY));
  if (!overlaps(start.x, start.y)) return start;

  for (let ring = 1; ring <= 10; ring++) {
    const steps = 8 * ring;
    const rx = ring * 68;
    const ry = ring * 44;
    for (let i = 0; i < steps; i++) {
      const ang = (i / steps) * Math.PI * 2;
      const cx = Math.round(start.x + Math.cos(ang) * rx);
      const cy = Math.round(start.y + Math.sin(ang) * ry);
      if (inBounds(cx, cy) && !overlaps(cx, cy)) return { x: cx, y: cy };
    }
  }
  return clampPos(start.x + 36, start.y + 28);
}

let uidCounter = 0;
const nextUid = () => `c${Date.now().toString(36)}-${uidCounter++}`;

const stripEmojiMods = (s: string) =>
  s.replace(/[\uFE0F\u{1F3FB}-\u{1F3FF}]/gu, "");

type SortMode = "recentes" | "nome" | "emoji" | "tamanho" | "aleatorio";
type DrawerState = "closed" | "half" | "full";

interface DragBoardState {
  mode: "chip";
  uids: string[];
  primaryUid: string;
  startClientX: number;
  startClientY: number;
  initialPos: Map<string, { x: number; y: number }>;
  moved: boolean;
  longPressed: boolean;
  timer: ReturnType<typeof setTimeout> | null;
}

interface DrawerDragState {
  item: ItemInfo;
  clientX: number;
  clientY: number;
  startX: number;
  startY: number;
  moved: boolean;
}

interface SelectBoxRect {
  startX: number;
  startY: number;
  curX: number;
  curY: number;
}

export function App() {
  const validThemeIds = useMemo(() => THEMES.map((t) => t.id), []);
  const [theme, setTheme] = useState<string>(() => loadTheme(validThemeIds));
  const [prefs, setPrefs] = useState(() => loadV2Prefs());

  const [slots, setSlots] = useState<(SaveData | null)[]>(() => [
    loadSlot(1),
    loadSlot(2),
    loadSlot(3),
  ]);
  const [slotUpdated, setSlotUpdated] = useState<(string | null)[]>(() => [
    loadSlotUpdated(1),
    loadSlotUpdated(2),
    loadSlotUpdated(3),
  ]);
  const [activeSlot, setActiveSlot] = useState<number>(() => loadActiveSlot());

  // Layout responsivo via ResizeObserver + visualViewport (corrige giro no mobile/WebView)
  const [isLandscape, setIsLandscape] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    return (window.innerWidth > window.innerHeight && window.innerWidth >= 560) || window.innerWidth >= 820;
  });
  const [sidebarWidth, setSidebarWidth] = useState<number>(340);
  const [drawer, setDrawer] = useState<DrawerState>("half");

  // Filtros e ordenação da coleção
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState<string>("todos");
  const [showCats, setShowCats] = useState(false);
  const [onlyUnique, setOnlyUnique] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>("recentes");
  const [sortReverse, setSortReverse] = useState(false);
  const [randomSeed, setRandomSeed] = useState(1);
  const [renderLimit, setRenderLimit] = useState(150);

  // Estado interativo do canvas
  const [selectedUids, setSelectedUids] = useState<string[]>([]);
  const [hoverTargetUid, setHoverTargetUid] = useState<string | null>(null);
  const [overTrash, setOverTrash] = useState(false);
  const [shakingUids, setShakingUids] = useState<string[]>([]);
  const [recentFx, setRecentFx] = useState<Record<string, "new" | "unique">>({});
  const [drawerDrag, setDrawerDrag] = useState<DrawerDragState | null>(null);
  const [selectBox, setSelectBox] = useState<SelectBoxRect | null>(null);
  const [undoStack, setUndoStack] = useState<BoardChip[][]>([]);
  const [clipboard, setClipboard] = useState<ItemId[]>([]);

  // Modais e toasts
  const [toast, setToast] = useState("");
  const [fullscreenDiscovery, setFullscreenDiscovery] = useState<ItemInfo | null>(null);
  const [detailId, setDetailId] = useState<ItemId | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showAchievements, setShowAchievements] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [hintMode, setHintMode] = useState<HintMode>("general");
  const [revealedHintKey, setRevealedHintKey] = useState<string | null>(null);
  const [lastFusion, setLastFusion] = useState<{
    a: ItemId;
    b: ItemId;
    result: ItemId;
    directed: boolean;
    hasMirrorHint: boolean;
  } | null>(null);
  const [showBoardMenu, setShowBoardMenu] = useState(false);

  // Refs
  const shellRef = useRef<HTMLDivElement | null>(null);
  const boardRef = useRef<HTMLElement | null>(null);
  const collectionRef = useRef<HTMLElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const dragRef = useRef<DragBoardState | null>(null);
  const panRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    camStartX: number;
    camStartY: number;
    moved: boolean;
  } | null>(null);
  const pinchPointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; zoom: number; midX: number; midY: number; camX: number; camY: number } | null>(null);
  const lastTapRef = useRef<{ uid: string; at: number }>({ uid: "", at: 0 });
  const lastBgTapRef = useRef<number>(0);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const discTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const discShownAtRef = useRef<number>(0);
  const activeScreenPosRef = useRef<{ x: number; y: number } | null>(null);
  const saveTimersRef = useRef<Record<number, ReturnType<typeof setTimeout>>>({});
  const slotsRef = useRef(slots);
  slotsRef.current = slots;
  const activeSlotRef = useRef(activeSlot);
  activeSlotRef.current = activeSlot;

  // Save ativo e câmera
  const currentSave: SaveData = slots[activeSlot - 1] ?? freshSave();
  const [camera, setCamera] = useState<CameraState>(() => currentSave.camera ?? { x: 0, y: 0, zoom: 1 });
  const cameraRef = useRef(camera);
  cameraRef.current = camera;

  // Sincroniza mute inicial
  useEffect(() => {
    sound.setMuted(prefs.muted);
  }, [prefs.muted]);

  // Atualiza câmera ao trocar de slot
  useEffect(() => {
    const s = slotsRef.current[activeSlot - 1];
    setCamera(s?.camera ?? { x: 0, y: 0, zoom: 1 });
    setSelectedUids([]);
    setUndoStack([]);
    setLastFusion(null);
  }, [activeSlot]);

  // Observa tamanho real da janela/viewport (rotação fluida no celular e WebView)
  useEffect(() => {
    const checkLayout = () => {
      const vv = window.visualViewport;
      const w = vv ? vv.width : window.innerWidth;
      const h = vv ? vv.height : window.innerHeight;
      setIsLandscape((w > h && w >= 560) || w >= 820);
    };
    checkLayout();
    window.addEventListener("resize", checkLayout);
    window.visualViewport?.addEventListener("resize", checkLayout);
    return () => {
      window.removeEventListener("resize", checkLayout);
      window.visualViewport?.removeEventListener("resize", checkLayout);
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(""), 2700);
  }, []);

  const persistSlot = useCallback((slotNum: number, data: SaveData) => {
    if (saveTimersRef.current[slotNum]) {
      clearTimeout(saveTimersRef.current[slotNum]);
    }
    saveTimersRef.current[slotNum] = setTimeout(() => {
      const iso = saveSlot(slotNum, data);
      if (iso) {
        setSlotUpdated((prev) => {
          const next = [...prev];
          next[slotNum - 1] = iso;
          return next;
        });
      }
    }, 220);
  }, []);

  const updateSlot = useCallback(
    (slotNum: number, nextData: SaveData) => {
      // Atualiza slotsRef sincronamente para evitar stale ref em chamadas seguidas
      const nextArr = [...slotsRef.current];
      nextArr[slotNum - 1] = nextData;
      slotsRef.current = nextArr;
      setSlots(nextArr);
      persistSlot(slotNum, nextData);
    },
    [persistSlot],
  );

  const updateActiveSave = useCallback(
    (nextData: SaveData) => {
      const peakBoard = Math.max(nextData.maxBoard ?? 0, nextData.board.length);
      updateSlot(activeSlotRef.current, {
        ...nextData,
        maxBoard: peakBoard,
        camera: cameraRef.current,
      });
    },
    [updateSlot],
  );

  // Salva imediatamente ao sair/ocultar aba
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState !== "hidden") return;
      slotsRef.current.forEach((s, i) => {
        if (s) saveSlot(i + 1, s);
      });
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const pushUndo = useCallback((boardSnapshot: BoardChip[]) => {
    setUndoStack((prev) => [...prev.slice(-29), boardSnapshot.map((c) => ({ ...c }))]);
  }, []);

  // Conversões tela <-> mundo
  const screenToWorld = useCallback((clientX: number, clientY: number) => {
    const rect = boardRef.current?.getBoundingClientRect();
    const cam = cameraRef.current;
    if (!rect) return { x: 0, y: 0 };
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return {
      x: (clientX - cx - cam.x) / cam.zoom,
      y: (clientY - cy - cam.y) / cam.zoom,
    };
  }, []);

  const worldToScreen = useCallback((wx: number, wy: number) => {
    const rect = boardRef.current?.getBoundingClientRect();
    const cam = cameraRef.current;
    if (!rect) return { x: 0, y: 0 };
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return {
      x: cx + cam.x + wx * cam.zoom,
      y: cy + cam.y + wy * cam.zoom,
    };
  }, []);

  const isPointOverCollection = useCallback((clientX: number, clientY: number) => {
    const rect = collectionRef.current?.getBoundingClientRect();
    if (!rect) return false;
    return (
      clientX >= rect.left &&
      clientX <= rect.right &&
      clientY >= rect.top &&
      clientY <= rect.bottom
    );
  }, []);

  // Limites visíveis da área em coordenadas de mundo (evita spawnar fora da tela!)
  const getVisibleWorldBounds = useCallback(() => {
    const rect = boardRef.current?.getBoundingClientRect();
    const cam = cameraRef.current;
    if (!rect || rect.width < 120 || rect.height < 120) return undefined;
    const halfW = rect.width / 2;
    const halfH = rect.height / 2;
    const padX = Math.min(halfW * 0.42, 95) / cam.zoom;
    const padYTop = Math.min(halfH * 0.42, 85) / cam.zoom;
    const padYBottom = Math.min(halfH * 0.42, 90) / cam.zoom;
    const minX = (-halfW - cam.x) / cam.zoom + padX;
    const maxX = (halfW - cam.x) / cam.zoom - padX;
    const minY = (-halfH - cam.y) / cam.zoom + padYTop;
    const maxY = (halfH - cam.y) / cam.zoom - padYBottom;
    if (minX >= maxX || minY >= maxY) return undefined;
    return { minX, maxX, minY, maxY };
  }, []);

  // Desafio diário e conquistas
  const todayKey = useMemo(() => todayDateKey(), []);
  const daily = useMemo(() => getDailyChallenge(todayKey), [todayKey]);
  const dailyCompleted = Boolean(currentSave.dailyDone?.includes(todayKey));
  const showDailyBanner = prefs.dailyDismissedDate !== todayKey;

  const achievements = useMemo(() => computeAchievements(currentSave), [currentSave]);
  const unlockedAchCount = useMemo(
    () => achievements.filter((a) => a.unlocked).length,
    [achievements],
  );

  // Adicionar 1 ou mais itens atomicamente na área com repulsão anti-sobreposição
  const addItemsToBoard = useCallback(
    (
      specs: { id: ItemId; pos?: { x: number; y: number } }[],
      silent = false,
    ): BoardChip[] => {
      const s = slotsRef.current[activeSlotRef.current - 1] ?? freshSave();
      if (s.board.length + specs.length > MAX_BOARD_CHIPS) {
        sound.playError();
        showToast("Área cheia (120 itens) — organize ou limpe alguns chips.");
        return [];
      }
      const cam = cameraRef.current;
      const bounds = getVisibleWorldBounds();
      let workingBoard = [...s.board];
      const created: BoardChip[] = [];

      for (const spec of specs) {
        const baseX = spec.pos ? spec.pos.x : -cam.x / cam.zoom;
        const baseY = spec.pos ? spec.pos.y : -cam.y / cam.zoom;
        const free = findFreeWorldPos(workingBoard, baseX, baseY, undefined, bounds);
        const chip: BoardChip = {
          uid: nextUid(),
          id: spec.id,
          x: free.x,
          y: free.y,
        };
        workingBoard.push(chip);
        created.push(chip);
      }

      pushUndo(s.board);
      updateActiveSave({ ...s, board: workingBoard });
      if (!silent) sound.playInstance(true);
      return created;
    },
    [getVisibleWorldBounds, pushUndo, showToast, updateActiveSave],
  );

  // Adicionar item único na área
  const addItemToBoard = useCallback(
    (id: ItemId, pos?: { x: number; y: number }, silent = false) => {
      const res = addItemsToBoard([{ id, pos }], silent);
      return res[0] ?? null;
    },
    [addItemsToBoard],
  );

  // Remover chips da área
  const removeChips = useCallback(
    (uids: string[]) => {
      if (uids.length === 0) return;
      const s = slotsRef.current[activeSlotRef.current - 1] ?? freshSave();
      const uidSet = new Set(uids);
      pushUndo(s.board);
      updateActiveSave({
        ...s,
        board: s.board.filter((c) => !uidSet.has(c.uid)),
      });
      setSelectedUids((prev) => prev.filter((u) => !uidSet.has(u)));
      sound.playDelete();
    },
    [pushUndo, updateActiveSave],
  );

  // Executar fusão direcional (aId arrastado -> bId alvo)
  const performMerge = useCallback(
    (
      aId: ItemId,
      bId: ItemId,
      pos: { x: number; y: number },
      consumeUids: string[],
      bounceOpts?: {
        draggedUid: string;
        initialPos: { x: number; y: number };
        targetCenter: { x: number; y: number };
      },
    ) => {
      const prevSave = slotsRef.current[activeSlotRef.current - 1] ?? freshSave();
      const prevAchUnlocked = new Set(
        computeAchievements(prevSave)
          .filter((a) => a.unlocked)
          .map((a) => a.id),
      );

      const res = combine(prevSave, aId, bId);

      // Fix #1 v2.3: em noMatch, NUNCA deixar o chip arrastado empilhado sobre o alvo!
      if (res.noMatch || res.resultId === null) {
        sound.playError();
        if (bounceOpts) {
          const dx = bounceOpts.initialPos.x - bounceOpts.targetCenter.x;
          const dy = bounceOpts.initialPos.y - bounceOpts.targetCenter.y;
          const len = Math.hypot(dx, dy);
          const ux = len > 4 ? dx / len : 1;
          const uy = len > 4 ? dy / len : 0;
          const desiredX =
            len > 110
              ? bounceOpts.initialPos.x
              : bounceOpts.targetCenter.x + ux * 142;
          const desiredY =
            len > 110
              ? bounceOpts.initialPos.y
              : bounceOpts.targetCenter.y + uy * 82;
          const free = findFreeWorldPos(
            prevSave.board,
            desiredX,
            desiredY,
            new Set([bounceOpts.draggedUid]),
          );
          const bouncedBoard = prevSave.board.map((c) =>
            c.uid === bounceOpts.draggedUid ? { ...c, x: free.x, y: free.y } : c,
          );
          updateActiveSave({ ...prevSave, board: bouncedBoard });
        }
        setShakingUids(consumeUids);
        setTimeout(() => setShakingUids([]), 380);
        showToast("Não reagiram — tente outra combinação ou inverta a ordem!");
        return;
      }

      const info = itemInfo(res.save, res.resultId);
      const draggedInfo = itemInfo(prevSave, aId);
      const targetInfo = itemInfo(prevSave, bId);
      let nextSave = res.save;

      // Checa Desafio do Dia
      let hitDaily = false;
      if (
        typeof res.resultId === "number" &&
        res.resultId === daily.item.id &&
        !nextSave.dailyDone?.includes(todayKey)
      ) {
        hitDaily = true;
        nextSave = {
          ...nextSave,
          dailyDone: [...(nextSave.dailyDone ?? []), todayKey],
        };
      }

      pushUndo(prevSave.board);
      const consumeSet = new Set(consumeUids);
      const newUid = nextUid();
      let nextBoard = nextSave.board.filter((c) => !consumeSet.has(c.uid));
      const freePos = findFreeWorldPos(nextBoard, pos.x, pos.y);
      nextBoard = [
        ...nextBoard,
        { uid: newUid, id: res.resultId, x: freePos.x, y: freePos.y },
      ];
      if (nextBoard.length > MAX_BOARD_CHIPS) {
        nextBoard = nextBoard.slice(nextBoard.length - MAX_BOARD_CHIPS);
      }

      nextSave = { ...nextSave, board: nextBoard };
      updateActiveSave(nextSave);
      setSelectedUids([newUid]);
      setLastFusion({
        a: aId,
        b: bId,
        result: res.resultId,
        directed: res.isDirected,
        hasMirrorHint: res.hasUndiscoveredMirror,
      });

      // Checa novas conquistas
      const newlyUnlocked = computeAchievements(nextSave).filter(
        (a) => a.unlocked && !prevAchUnlocked.has(a.id),
      );

      // Efeitos sonoros e visuais
      const mirrorTip = res.hasUndiscoveredMirror
        ? " · 🔄 Dica: tente inverter a ordem!"
        : "";
      if (hitDaily) {
        const nextStreak = computeDailyStreak(nextSave.dailyDone, todayKey);
        sound.playDiscovery();
        showToast(
          `🏆 Desafio do Dia concluído: ${info.emoji} ${info.name}!` +
            (nextStreak.current > 0 ? ` 🔥 ${nextStreak.current}d` : ""),
        );
      } else if (res.isMirrorDiscovery) {
        sound.playDiscovery();
        showToast(
          `🔄 Par Espelho! ${draggedInfo.emoji} → ${targetInfo.emoji} = ${info.emoji} ${info.name}`,
        );
      } else if (res.isNew) {
        if (res.fromOrganic) {
          sound.playDiscovery();
        } else {
          sound.playReward();
        }
        const fxType: "new" | "unique" = res.fromOrganic ? "unique" : "new";
        setRecentFx((prev) => ({ ...prev, [newUid]: fxType }));
        setTimeout(() => {
          setRecentFx((prev) => {
            const copy = { ...prev };
            delete copy[newUid];
            return copy;
          });
        }, 2600);

        if (prefs.discoveryMode === "fullscreen") {
          discShownAtRef.current = Date.now();
          setFullscreenDiscovery(info);
          if (discTimerRef.current) clearTimeout(discTimerRef.current);
          discTimerRef.current = setTimeout(() => setFullscreenDiscovery(null), 2300);
        } else {
          showToast(
            res.fromOrganic
              ? `🌟 Criação única: ${info.emoji} ${info.name}!${mirrorTip}`
              : res.isDirected
                ? `➡️ ${draggedInfo.emoji} → ${targetInfo.emoji} = ${info.emoji} ${info.name}!${mirrorTip}`
                : `✨ Nova descoberta: ${info.emoji} ${info.name}!${mirrorTip}`,
          );
        }
      } else {
        sound.playInstance();
        showToast(
          res.isDirected
            ? `➡️ ${draggedInfo.emoji} → ${targetInfo.emoji} = ${info.emoji} ${info.name}${mirrorTip}`
            : `${info.emoji} ${info.name}${mirrorTip}`,
        );
      }

      if (newlyUnlocked.length > 0 && !hitDaily) {
        const first = newlyUnlocked[0]!;
        setTimeout(() => {
          sound.playDiscovery();
          showToast(`🏆 Conquista: ${first.emoji} ${first.title}!`);
        }, 900);
      }
    },
    [daily.item.id, prefs.discoveryMode, pushUndo, showToast, todayKey, updateActiveSave],
  );

  // Encontrar chip alvo mais próximo em coordenadas de mundo
  const findMergeTarget = useCallback(
    (wx: number, wy: number, excludeUids: Set<string>): BoardChip | null => {
      const s = slotsRef.current[activeSlotRef.current - 1] ?? freshSave();
      let best: BoardChip | null = null;
      let bestDist = MERGE_WORLD_RADIUS;
      for (const chip of s.board) {
        if (excludeUids.has(chip.uid)) continue;
        const d = Math.hypot(chip.x - wx, chip.y - wy);
        if (d < bestDist) {
          bestDist = d;
          best = chip;
        }
      }
      return best;
    },
    [],
  );

  // ---------- Pointer handlers dos chips na área ----------

  const onChipPointerDown = (e: ReactPointerEvent<HTMLButtonElement>, chip: BoardChip) => {
    if (e.button === 2) return; // botão direito tratado em onContextMenu
    if (e.button === 1) return; // botão do meio = pan do canvas
    e.stopPropagation();

    // Shift + arrastar: duplica na hora e arrasta a cópia!
    let targetChip = chip;
    let dragUids: string[];
    let currentBoard = (slotsRef.current[activeSlotRef.current - 1] ?? freshSave()).board;

    if (e.shiftKey && e.pointerType === "mouse") {
      const copy: BoardChip = { uid: nextUid(), id: chip.id, x: chip.x, y: chip.y };
      pushUndo(currentBoard);
      currentBoard = [...currentBoard, copy];
      const s = slotsRef.current[activeSlotRef.current - 1] ?? freshSave();
      updateActiveSave({ ...s, board: currentBoard });
      targetChip = copy;
      dragUids = [copy.uid];
      setSelectedUids([copy.uid]);
      sound.playInstance(true);
    } else if (selectedUids.includes(chip.uid) && selectedUids.length > 1) {
      dragUids = [...selectedUids];
    } else {
      dragUids = [chip.uid];
    }

    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);

    const initialPos = new Map<string, { x: number; y: number }>();
    for (const c of currentBoard) {
      if (dragUids.includes(c.uid)) {
        initialPos.set(c.uid, { x: c.x, y: c.y });
      }
    }

    const timer =
      dragUids.length === 1
        ? setTimeout(() => {
            if (dragRef.current && !dragRef.current.moved) {
              dragRef.current.longPressed = true;
              setDetailId(targetChip.id);
            }
          }, 540)
        : null;

    dragRef.current = {
      mode: "chip",
      uids: dragUids,
      primaryUid: targetChip.uid,
      startClientX: e.clientX,
      startClientY: e.clientY,
      initialPos,
      moved: false,
      longPressed: false,
      timer,
    };
    activeScreenPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const onChipPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    if (!d || d.longPressed) return;
    e.stopPropagation();

    const dxScreen = e.clientX - d.startClientX;
    const dyScreen = e.clientY - d.startClientY;
    if (!d.moved && Math.hypot(dxScreen, dyScreen) > 6) {
      d.moved = true;
      if (d.timer) {
        clearTimeout(d.timer);
        d.timer = null;
      }
    }
    if (!d.moved) return;

    activeScreenPosRef.current = { x: e.clientX, y: e.clientY };
    const zoom = cameraRef.current.zoom;
    const dxW = dxScreen / zoom;
    const dyW = dyScreen / zoom;

    // Atualiza posições no estado em tempo real
    setSlots((prev) => {
      const idx = activeSlotRef.current - 1;
      const cur = prev[idx] ?? freshSave();
      const nextBoard = cur.board.map((c) => {
        const init = d.initialPos.get(c.uid);
        if (!init) return c;
        return { ...c, x: Math.round(init.x + dxW), y: Math.round(init.y + dyW) };
      });
      const copy = [...prev];
      copy[idx] = { ...cur, board: nextBoard };
      return copy;
    });

    const trashNow = isPointOverCollection(e.clientX, e.clientY);
    setOverTrash(trashNow);

    if (!trashNow && d.uids.length === 1) {
      const primaryInit = d.initialPos.get(d.primaryUid);
      if (primaryInit) {
        const target = findMergeTarget(
          primaryInit.x + dxW,
          primaryInit.y + dyW,
          new Set(d.uids),
        );
        setHoverTargetUid(target?.uid ?? null);
      }
    } else {
      setHoverTargetUid(null);
    }
  };

  const onChipPointerUp = (e: ReactPointerEvent<HTMLButtonElement>, chip: BoardChip) => {
    const d = dragRef.current;
    dragRef.current = null;
    activeScreenPosRef.current = null;
    setHoverTargetUid(null);
    setOverTrash(false);
    if (!d) return;
    if (d.timer) clearTimeout(d.timer);
    if (d.longPressed) return;
    e.stopPropagation();

    // Clique simples ou duplo clique
    if (!d.moved) {
      const now = Date.now();
      if (lastTapRef.current.uid === chip.uid && now - lastTapRef.current.at < 340) {
        lastTapRef.current = { uid: "", at: 0 };
        addItemToBoard(chip.id, { x: chip.x + 28, y: chip.y + 22 });
        return;
      }
      lastTapRef.current = { uid: chip.uid, at: now };
      setSelectedUids((prev) =>
        prev.length === 1 && prev[0] === chip.uid ? [] : [chip.uid],
      );
      sound.playInstance(true);
      return;
    }

    // Soltou sobre a barra da Coleção -> Lixeira!
    if (isPointOverCollection(e.clientX, e.clientY)) {
      removeChips(d.uids);
      showToast(d.uids.length > 1 ? `${d.uids.length} itens removidos` : "Item removido da área");
      return;
    }

    const curSave = slotsRef.current[activeSlotRef.current - 1] ?? freshSave();
    const primaryNow = curSave.board.find((c) => c.uid === d.primaryUid);

    // Tentativa de fusão quando arrastou 1 chip
    if (d.uids.length === 1 && primaryNow) {
      const target = findMergeTarget(primaryNow.x, primaryNow.y, new Set(d.uids));
      if (target) {
        const midX = (primaryNow.x + target.x) / 2;
        const midY = (primaryNow.y + target.y) / 2;
        const initPos = d.initialPos.get(d.primaryUid) ?? {
          x: target.x - 140,
          y: target.y,
        };
        performMerge(
          primaryNow.id,
          target.id,
          { x: midX, y: midY },
          [primaryNow.uid, target.uid],
          {
            draggedUid: primaryNow.uid,
            initialPos: initPos,
            targetCenter: { x: target.x, y: target.y },
          },
        );
        return;
      }
    }

    // Apenas moveu: registra posição final + undo com posição inicial
    const beforeMove = curSave.board.map((c) => {
      const init = d.initialPos.get(c.uid);
      return init ? { ...c, x: init.x, y: init.y } : c;
    });
    pushUndo(beforeMove);
    updateActiveSave(curSave);
    sound.playInstance(true);
  };

  // ---------- Arrastar direto da Coleção pro Canvas ----------

  const onCollectionItemPointerDown = (e: ReactPointerEvent<HTMLButtonElement>, item: ItemInfo) => {
    if (e.button === 2) return;
    const startX = e.clientX;
    const startY = e.clientY;
    let moved = false;
    let longPressed = false;

    const longTimer = setTimeout(() => {
      if (!moved) {
        longPressed = true;
        setDetailId(item.id);
      }
    }, 540);

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!moved && Math.hypot(dx, dy) > 10) {
        // Se estiver rolando verticalmente na lista em retrato/mobile, não sequestra o scroll
        if (!isLandscape && Math.abs(dy) > Math.abs(dx) * 1.4 && ev.clientY > startY) {
          clearTimeout(longTimer);
          cleanup();
          return;
        }
        moved = true;
        clearTimeout(longTimer);
      }
      if (moved) {
        setDrawerDrag({
          item,
          clientX: ev.clientX,
          clientY: ev.clientY,
          startX,
          startY,
          moved: true,
        });
        activeScreenPosRef.current = { x: ev.clientX, y: ev.clientY };
        if (!isPointOverCollection(ev.clientX, ev.clientY)) {
          const w = screenToWorld(ev.clientX, ev.clientY);
          const target = findMergeTarget(w.x, w.y, new Set());
          setHoverTargetUid(target?.uid ?? null);
        } else {
          setHoverTargetUid(null);
        }
      }
    };

    const onUp = (ev: PointerEvent) => {
      clearTimeout(longTimer);
      cleanup();
      setDrawerDrag(null);
      setHoverTargetUid(null);
      activeScreenPosRef.current = null;
      if (longPressed) return;

      if (!moved) {
        if (showHidden) {
          setDetailId(item.id);
        } else {
          addItemToBoard(item.id);
        }
        return;
      }

      if (isPointOverCollection(ev.clientX, ev.clientY)) {
        // Soltou de volta na coleção -> cancela sem adicionar
        return;
      }

      const w = screenToWorld(ev.clientX, ev.clientY);
      const target = findMergeTarget(w.x, w.y, new Set());
      if (target) {
        performMerge(item.id, target.id, { x: target.x, y: target.y }, [target.uid]);
      } else {
        addItemToBoard(item.id, w);
      }
    };

    const cleanup = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  // ---------- Pointer / Wheel / Pinch no fundo da área (Pan, Zoom, Select-Box) ----------

  const onBoardPointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.target !== e.currentTarget) return;
    setShowBoardMenu(false);

    // Pinça com 2 dedos no touch
    if (e.pointerType === "touch") {
      pinchPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinchPointersRef.current.size === 2) {
        panRef.current = null;
        const pts = [...pinchPointersRef.current.values()];
        const dist = Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y);
        pinchStartRef.current = {
          dist: Math.max(10, dist),
          zoom: cameraRef.current.zoom,
          midX: (pts[0]!.x + pts[1]!.x) / 2,
          midY: (pts[0]!.y + pts[1]!.y) / 2,
          camX: cameraRef.current.x,
          camY: cameraRef.current.y,
        };
        return;
      }
    }

    // Duplo clique/toque no fundo vazio -> reseta câmera suavemente
    if (e.button === 0) {
      const now = Date.now();
      if (now - lastBgTapRef.current < 320) {
        lastBgTapRef.current = 0;
        setCamera({ x: 0, y: 0, zoom: 1 });
        showToast("Zoom resetado (100%)");
        return;
      }
      lastBgTapRef.current = now;
    }

    // Pan: botão do meio no desktop ou 1 dedo no touch
    if (e.button === 1 || e.pointerType === "touch") {
      e.currentTarget.setPointerCapture?.(e.pointerId);
      panRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        camStartX: cameraRef.current.x,
        camStartY: cameraRef.current.y,
        moved: false,
      };
      return;
    }

    // Botão esquerdo no desktop -> Caixa de seleção múltipla
    if (e.button === 0) {
      setSelectedUids([]);
      const rect = boardRef.current?.getBoundingClientRect();
      if (!rect) return;
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      setSelectBox({ startX: sx, startY: sy, curX: sx, curY: sy });

      const onMove = (ev: PointerEvent) => {
        const cx = ev.clientX - rect.left;
        const cy = ev.clientY - rect.top;
        setSelectBox({ startX: sx, startY: sy, curX: cx, curY: cy });
        const minX = Math.min(sx, cx) + rect.left;
        const maxX = Math.max(sx, cx) + rect.left;
        const minY = Math.min(sy, cy) + rect.top;
        const maxY = Math.max(sy, cy) + rect.top;

        const s = slotsRef.current[activeSlotRef.current - 1] ?? freshSave();
        const inside: string[] = [];
        for (const c of s.board) {
          const sp = worldToScreen(c.x, c.y);
          if (sp.x >= minX && sp.x <= maxX && sp.y >= minY && sp.y <= maxY) {
            inside.push(c.uid);
          }
        }
        setSelectedUids(inside);
      };

      const onUp = () => {
        setSelectBox(null);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    }
  };

  const onBoardPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType === "touch" && pinchPointersRef.current.has(e.pointerId)) {
      pinchPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinchPointersRef.current.size === 2 && pinchStartRef.current) {
        const pts = [...pinchPointersRef.current.values()];
        const dist = Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y);
        const midX = (pts[0]!.x + pts[1]!.x) / 2;
        const midY = (pts[0]!.y + pts[1]!.y) / 2;
        const ps = pinchStartRef.current;
        const nextZoom = Math.max(0.6, Math.min(1.7, ps.zoom * (dist / ps.dist)));
        setCamera({
          x: ps.camX + (midX - ps.midX),
          y: ps.camY + (midY - ps.midY),
          zoom: nextZoom,
        });
        return;
      }
    }

    const pan = panRef.current;
    if (!pan || pan.pointerId !== e.pointerId) return;
    const dx = e.clientX - pan.startX;
    const dy = e.clientY - pan.startY;
    if (Math.hypot(dx, dy) > 4) pan.moved = true;
    setCamera((c) => ({ ...c, x: pan.camStartX + dx, y: pan.camStartY + dy }));
  };

  const onBoardPointerUp = (e: ReactPointerEvent<HTMLElement>) => {
    pinchPointersRef.current.delete(e.pointerId);
    if (pinchPointersRef.current.size < 2) pinchStartRef.current = null;
    if (panRef.current && panRef.current.pointerId === e.pointerId) {
      if (!panRef.current.moved) setSelectedUids([]);
      panRef.current = null;
    }
  };

  const onBoardWheel = (e: ReactWheelEvent<HTMLElement>) => {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cam = cameraRef.current;
    const factor = e.deltaY < 0 ? 1.09 : 0.92;
    const nextZoom = Math.max(0.6, Math.min(1.7, cam.zoom * factor));
    if (nextZoom === cam.zoom) return;

    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const mx = e.clientX - cx;
    const my = e.clientY - cy;
    const ratio = nextZoom / cam.zoom;
    setCamera({
      x: mx - (mx - cam.x) * ratio,
      y: my - (my - cam.y) * ratio,
      zoom: nextZoom,
    });
  };

  // ---------- Redimensionar sidebar no desktop ----------

  const onResizeHandleDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = sidebarWidth;
    const onMove = (ev: PointerEvent) => {
      const nextW = Math.max(280, Math.min(540, startW + (startX - ev.clientX)));
      setSidebarWidth(nextW);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  // ---------- Ferramentas da Área: Undo, Organizar, Remover repetidos, Limpar ----------

  const handleUndo = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1]!;
      const cur = slotsRef.current[activeSlotRef.current - 1] ?? freshSave();
      updateActiveSave({ ...cur, board: last });
      setSelectedUids([]);
      sound.playInstance(true);
      showToast("Ação desfeita");
      return prev.slice(0, -1);
    });
  }, [showToast, updateActiveSave]);

  const organizeBoardGrid = useCallback(() => {
    const cur = slotsRef.current[activeSlotRef.current - 1] ?? freshSave();
    if (cur.board.length === 0) return;
    pushUndo(cur.board);

    // Largura dinâmica baseada no nome real de cada chip (zero corte ou sobreposição!)
    const estW = (id: ItemId) =>
      Math.max(122, Math.min(280, 62 + itemInfo(cur, id).name.length * 8.6));
    const maxRowW = Math.max(320, (boardRef.current?.clientWidth ?? 860) - 72);
    const gapX = 16;
    const gapY = 58;

    const rows: { chip: BoardChip; w: number }[][] = [];
    let currentRow: { chip: BoardChip; w: number }[] = [];
    let rowW = 0;

    for (const c of cur.board) {
      const w = estW(c.id);
      const added = currentRow.length === 0 ? w : gapX + w;
      if (currentRow.length > 0 && rowW + added > maxRowW) {
        rows.push(currentRow);
        currentRow = [{ chip: c, w }];
        rowW = w;
      } else {
        currentRow.push({ chip: c, w });
        rowW += added;
      }
    }
    if (currentRow.length > 0) rows.push(currentRow);

    const posMap = new Map<string, { x: number; y: number }>();
    rows.forEach((row, rIdx) => {
      const totalW =
        row.reduce((acc, item) => acc + item.w, 0) + gapX * Math.max(0, row.length - 1);
      let cursorX = -totalW / 2;
      const y = Math.round((rIdx - (rows.length - 1) / 2) * gapY);
      for (const item of row) {
        posMap.set(item.chip.uid, { x: Math.round(cursorX + item.w / 2), y });
        cursorX += item.w + gapX;
      }
    });

    const nextBoard = cur.board.map((c) => {
      const p = posMap.get(c.uid);
      return p ? { ...c, x: p.x, y: p.y } : c;
    });
    setCamera({ x: 0, y: 0, zoom: 1 });
    updateActiveSave({ ...cur, board: nextBoard });
    sound.playInstance();
    showToast("Área organizada em grade!");
  }, [pushUndo, showToast, updateActiveSave]);

  const removeDuplicateChips = useCallback(() => {
    const cur = slotsRef.current[activeSlotRef.current - 1] ?? freshSave();
    const seen = new Set<string>();
    const filtered: BoardChip[] = [];
    for (const c of cur.board) {
      const k = String(c.id);
      if (seen.has(k)) continue;
      seen.add(k);
      filtered.push(c);
    }
    const removed = cur.board.length - filtered.length;
    if (removed === 0) {
      showToast("Nenhum item repetido na área.");
      return;
    }
    pushUndo(cur.board);
    updateActiveSave({ ...cur, board: filtered });
    sound.playDelete();
    showToast(`${removed} repetido${removed > 1 ? "s" : ""} removido${removed > 1 ? "s" : ""}`);
  }, [pushUndo, showToast, updateActiveSave]);

  const clearBoard = useCallback(() => {
    const cur = slotsRef.current[activeSlotRef.current - 1] ?? freshSave();
    if (cur.board.length === 0) return;
    pushUndo(cur.board);
    updateActiveSave({ ...cur, board: [] });
    setSelectedUids([]);
    sound.playDelete();
    showToast("Área limpa (Ctrl+Z para desfazer)");
  }, [pushUndo, showToast, updateActiveSave]);

  // ---------- Atalhos de Teclado Globais ----------

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName ?? "";
      const inInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";

      if (e.key === "Escape") {
        if (fullscreenDiscovery) {
          setFullscreenDiscovery(null);
          return;
        }
        if (detailId !== null) {
          setDetailId(null);
          return;
        }
        if (showSettings) {
          setShowSettings(false);
          return;
        }
        if (showAchievements) {
          setShowAchievements(false);
          return;
        }
        if (showHint) {
          setShowHint(false);
          return;
        }
        if (search) {
          setSearch("");
          return;
        }
        setSelectedUids([]);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
        e.preventDefault();
        if (drawer === "closed") setDrawer("half");
        setTimeout(() => searchInputRef.current?.focus(), 20);
        return;
      }

      if (inInput) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        handleUndo();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c" && selectedUids.length > 0) {
        e.preventDefault();
        const cur = slotsRef.current[activeSlotRef.current - 1] ?? freshSave();
        const copied = cur.board
          .filter((c) => selectedUids.includes(c.uid))
          .map((c) => c.id);
        setClipboard(copied);
        showToast(`${copied.length} item(ns) copiado(s)`);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "v" && clipboard.length > 0) {
        e.preventDefault();
        clipboard.forEach((id, i) => {
          addItemToBoard(id, {
            x: Math.round(-cameraRef.current.x / cameraRef.current.zoom + i * 24),
            y: Math.round(-cameraRef.current.y / cameraRef.current.zoom + i * 18),
          });
        });
        return;
      }

      if ((e.key === "Delete" || e.key === "Backspace") && selectedUids.length > 0) {
        e.preventDefault();
        removeChips(selectedUids);
        return;
      }

      if (e.key === "ArrowUp") {
        setCamera((c) => ({ ...c, y: c.y + 28 }));
        return;
      }
      if (e.key === "ArrowDown") {
        setCamera((c) => ({ ...c, y: c.y - 28 }));
        return;
      }
      if (e.key === "ArrowLeft") {
        setCamera((c) => ({ ...c, x: c.x + 28 }));
        return;
      }
      if (e.key === "ArrowRight") {
        setCamera((c) => ({ ...c, x: c.x - 28 }));
        return;
      }

      // Digitar letra/número direto -> foca busca automaticamente (como no Infinite Craft!)
      if (!e.ctrlKey && !e.metaKey && !e.altKey && /^[a-zA-Z0-9À-ÿ]$/.test(e.key)) {
        if (drawer === "closed") setDrawer("half");
        searchInputRef.current?.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    addItemToBoard,
    clipboard,
    detailId,
    drawer,
    fullscreenDiscovery,
    handleUndo,
    removeChips,
    search,
    selectedUids,
    showAchievements,
    showHint,
    showSettings,
    showToast,
  ]);

  // ---------- Dados derivados da Coleção ----------

  const hiddenSet = useMemo(
    () => new Set((currentSave.hidden ?? []).map(String)),
    [currentSave.hidden],
  );

  const allDiscovered = useMemo(
    () => currentSave.discovered.map((id) => itemInfo(currentSave, id)),
    [currentSave],
  );

  const catalogDiscCount = useMemo(
    () => allDiscovered.filter((x) => !x.generated).length,
    [allDiscovered],
  );
  const uniqueDiscCount = allDiscovered.length - catalogDiscCount;

  const catCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const item of allDiscovered) {
      if (hiddenSet.has(String(item.id))) continue;
      for (const c of item.cats) {
        m.set(c, (m.get(c) ?? 0) + 1);
      }
    }
    return m;
  }, [allDiscovered, hiddenSet]);

  const filteredCollection = useMemo(() => {
    const q = normalize(search.trim());
    let list = allDiscovered.filter((item) => {
      const isHid = hiddenSet.has(String(item.id));
      if (showHidden) {
        if (!isHid) return false;
      } else {
        if (isHid) return false;
      }
      if (onlyUnique && !item.generated) return false;
      if (catFilter !== "todos" && !item.cats.includes(catFilter)) return false;
      if (q && !normalize(item.name).includes(q)) return false;
      return true;
    });

    list = [...list];
    if (sortMode === "nome") {
      list.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    } else if (sortMode === "emoji") {
      list.sort((a, b) => {
        const ea = stripEmojiMods(a.emoji);
        const eb = stripEmojiMods(b.emoji);
        return ea !== eb ? (ea < eb ? -1 : 1) : a.name.localeCompare(b.name, "pt-BR");
      });
    } else if (sortMode === "tamanho") {
      list.sort((a, b) => a.name.length - b.name.length || a.name.localeCompare(b.name, "pt-BR"));
    } else if (sortMode === "aleatorio") {
      list.sort((a, b) => {
        const ha = Math.sin(String(a.id).length * 91 + randomSeed * 37 + a.name.charCodeAt(0) * 13);
        const hb = Math.sin(String(b.id).length * 91 + randomSeed * 37 + b.name.charCodeAt(0) * 13);
        return ha - hb;
      });
    } else {
      // recentes: mais novo primeiro por padrão
      list.reverse();
    }

    if (sortReverse && sortMode !== "aleatorio") {
      list.reverse();
    }
    return list;
  }, [allDiscovered, catFilter, hiddenSet, onlyUnique, randomSeed, search, showHidden, sortReverse, sortMode]);

  useEffect(() => {
    setRenderLimit(150);
  }, [search, catFilter, onlyUnique, showHidden, sortMode, sortReverse, activeSlot]);

  const sortDirectionMeta = useMemo(() => {
    if (sortMode === "aleatorio") {
      return { icon: "🎲", title: "Embaralhar novamente" };
    }
    if (sortMode === "recentes") {
      return !sortReverse
        ? { icon: "↓", title: "Mais recentes primeiro (clique para mais antigos)" }
        : { icon: "↑", title: "Mais antigos primeiro (clique para mais recentes)" };
    }
    if (sortMode === "nome") {
      return !sortReverse
        ? { icon: "↑", title: "Ordem alfabética A → Z (clique para Z → A)" }
        : { icon: "↓", title: "Ordem alfabética Z → A (clique para A → Z)" };
    }
    if (sortMode === "tamanho") {
      return !sortReverse
        ? { icon: "↑", title: "Do nome mais curto ao mais longo" }
        : { icon: "↓", title: "Do nome mais longo ao mais curto" };
    }
    return !sortReverse
      ? { icon: "↑", title: "Emoji crescente (clique para inverter)" }
      : { icon: "↓", title: "Emoji decrescente (clique para inverter)" };
  }, [sortMode, sortReverse]);

  const toggleHideItem = useCallback(
    (id: ItemId) => {
      const s = slotsRef.current[activeSlotRef.current - 1] ?? freshSave();
      const key = String(id);
      const curHidden = s.hidden ?? [];
      const exists = curHidden.some((h) => String(h) === key);
      const nextHidden = exists
        ? curHidden.filter((h) => String(h) !== key)
        : [...curHidden, id];
      updateActiveSave({ ...s, hidden: nextHidden });
      showToast(exists ? "Item restaurado na coleção" : "Item ocultado (veja em 🗑️ Ocultos)");
    },
    [showToast, updateActiveSave],
  );

  // Dica inteligente calculada sob demanda (Geral / Ramo Brasil / Rumo ao Desafio do Dia)
  const currentHint = useMemo(
    () =>
      showHint
        ? findSmartHint(
            currentSave,
            hintMode,
            typeof daily.item.id === "number" ? daily.item.id : undefined,
          )
        : null,
    [currentSave, daily.item.id, hintMode, showHint],
  );
  const currentHintKey = currentHint
    ? `${hintMode}:${currentHint.a}:${currentHint.b}:${currentHint.result}`
    : null;
  const dailyStreak = useMemo(
    () => computeDailyStreak(currentSave.dailyDone, todayKey),
    [currentSave.dailyDone, todayKey],
  );
  const dailyMinSteps = useMemo(
    () =>
      typeof daily.item.id === "number"
        ? getDailyMinSteps(currentSave, daily.item.id)
        : null,
    [currentSave, daily.item.id],
  );

  // Preferências
  const toggleMute = () => {
    setPrefs((p) => {
      const next = { ...p, muted: !p.muted };
      saveV2Prefs(next);
      sound.setMuted(next.muted);
      return next;
    });
  };

  const changeDiscoveryMode = (mode: DiscoveryMode) => {
    if (mode === "quick") setFullscreenDiscovery(null);
    setPrefs((p) => {
      const next = { ...p, discoveryMode: mode };
      saveV2Prefs(next);
      return next;
    });
  };

  const dismissDailyToday = () => {
    setPrefs((p) => {
      const next = { ...p, dailyDismissedDate: todayKey };
      saveV2Prefs(next);
      return next;
    });
  };

  const changeTheme = (t: string) => {
    setTheme(t);
    saveTheme(t);
  };

  const switchSlot = (s: number) => {
    setActiveSlot(s);
    saveActiveSlot(s);
    showToast(`Slot ${s} ativo`);
  };

  const primarySelectedChip =
    selectedUids.length === 1
      ? currentSave.board.find((c) => c.uid === selectedUids[0]) ?? null
      : null;

  const drawerPortraitHeight =
    drawer === "closed" ? "3.4rem" : drawer === "half" ? "43%" : "82%";

  return (
    <div
      ref={shellRef}
      data-theme={theme}
      data-drawer={drawer}
      style={{ ["--sidebar-width" as string]: `${sidebarWidth}px` }}
      className={`game-bg game-shell flex flex-col overflow-hidden ${
        isLandscape ? "is-landscape" : ""
      }`}
    >
      {/* HEADER */}
      <header
        className="game-header z-20 flex items-center gap-1.5 px-3 py-2"
        style={{
          background: "color-mix(in srgb, var(--surface) 78%, transparent)",
          borderBottom: "1px solid var(--border)",
          backdropFilter: "blur(8px)",
        }}
      >
        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px] font-extrabold leading-tight tracking-tight">
            ∞ Infinity Creator ∞
          </div>
          <div className="truncate text-xs" style={{ color: "var(--dim)" }}>
            {catalogDiscCount.toLocaleString("pt-BR")} / {CATALOG_SIZE.toLocaleString("pt-BR")}
            {uniqueDiscCount > 0 && ` · ✨ ${uniqueDiscCount} único${uniqueDiscCount > 1 ? "s" : ""}`}
          </div>
        </div>

        <button
          type="button"
          title="Dica inteligente de combinação"
          aria-label="Abrir dica inteligente"
          onClick={() => setShowHint(true)}
          className="chip flex h-9 items-center gap-1 px-2.5 text-xs font-extrabold"
        >
          <span aria-hidden="true">💡</span>
          <span className="hidden sm:inline">Dica</span>
        </button>

        <button
          type="button"
          title="Conquistas"
          aria-label="Abrir conquistas"
          onClick={() => setShowAchievements(true)}
          className="chip flex h-9 items-center gap-1 px-2.5 text-xs font-extrabold"
        >
          <span aria-hidden="true">🏆</span>
          <span>
            {unlockedAchCount}/{achievements.length}
          </span>
        </button>

        <button
          type="button"
          title={prefs.muted ? "Ativar som" : "Silenciar som"}
          aria-label={prefs.muted ? "Ativar som" : "Silenciar som"}
          onClick={toggleMute}
          className="chip flex h-9 w-9 items-center justify-center text-sm"
        >
          {prefs.muted ? "🔇" : "🔊"}
        </button>

        <button
          type="button"
          aria-label={`Slot ${activeSlot}. Abrir configurações`}
          onClick={() => setShowSettings(true)}
          className="chip hidden h-9 items-center px-3 text-xs font-extrabold sm:flex"
        >
          Slot {activeSlot}
        </button>

        <button
          type="button"
          title="Configurações e saves"
          aria-label="Abrir configurações"
          onClick={() => setShowSettings(true)}
          className="chip flex h-9 w-9 items-center justify-center text-sm"
        >
          ⚙️
        </button>
      </header>

      {/* ÁREA DE COMBINAÇÃO (CANVAS INFINITO) */}
      <main
        ref={boardRef}
        aria-label="Área de combinação"
        className="game-board relative z-10 min-h-0 flex-1 overflow-hidden select-none"
        onPointerDown={onBoardPointerDown}
        onPointerMove={onBoardPointerMove}
        onPointerUp={onBoardPointerUp}
        onPointerCancel={onBoardPointerUp}
        onWheel={onBoardWheel}
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* Fundo de constelação interativo */}
        <ParticlesCanvas
          theme={theme}
          cameraRef={cameraRef}
          activeScreenPosRef={activeScreenPosRef}
        />

        {/* Banner de Desafio Diário (pendente ou concluído!) */}
        {showDailyBanner && (
          <div className="pointer-events-none absolute inset-x-0 top-2.5 z-20 flex justify-center px-3">
            <div
              className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold shadow-lg"
              style={{
                background: "color-mix(in srgb, var(--surface) 92%, transparent)",
                border: dailyCompleted ? "1.5px solid #4ade80" : "1px solid var(--gold)",
                backdropFilter: "blur(8px)",
              }}
            >
              <span aria-hidden="true">{dailyCompleted ? "🏆" : "🎯"}</span>
              <span
                style={{ color: dailyCompleted ? "#4ade80" : "var(--gold)" }}
                className="uppercase tracking-wide"
              >
                {dailyCompleted ? "Desafio concluído:" : "Desafio do Dia:"}
              </span>
              <span>
                {!dailyCompleted && "crie "}
                <strong>
                  {daily.item.emoji} {daily.item.name}
                </strong>
              </span>
              {!dailyCompleted && dailyMinSteps !== null && dailyMinSteps > 0 && (
                <span
                  className="rounded-full px-1.5 py-0.5 text-[10px] font-extrabold"
                  title="Número exato de fusões faltantes na rota sugerida"
                  style={{
                    background: "var(--surface2)",
                    border: "1px solid var(--border)",
                    color: "var(--dim)",
                  }}
                >
                  {dailyMinSteps} {dailyMinSteps === 1 ? "passo" : "passos"}
                </span>
              )}
              {dailyStreak.current > 0 && (
                <span
                  className="rounded-full px-1.5 py-0.5 text-[10px] font-extrabold"
                  title={`Sequência atual: ${dailyStreak.current} dia(s) · Recorde: ${dailyStreak.best} dia(s)`}
                  style={{
                    background: "color-mix(in srgb, var(--accent2) 20%, transparent)",
                    border: "1px solid var(--accent2)",
                    color: "var(--accent2)",
                  }}
                >
                  🔥 {dailyStreak.current}d
                </span>
              )}
              {!dailyCompleted && (
                <button
                  type="button"
                  title="Abrir dica rumo ao Desafio do Dia"
                  aria-label="Dica para o desafio do dia"
                  onClick={() => {
                    setHintMode("daily");
                    setShowHint(true);
                  }}
                  className="ml-0.5 rounded-full px-2 py-0.5 text-[11px] font-extrabold"
                  style={{
                    background: "color-mix(in srgb, var(--gold) 22%, transparent)",
                    border: "1px solid var(--gold)",
                    color: "var(--gold)",
                  }}
                >
                  💡 Dica
                </button>
              )}
              <button
                type="button"
                aria-label="Fechar desafio do dia"
                onClick={dismissDailyToday}
                className="ml-0.5 rounded-full px-1.5 py-0.5 text-[11px]"
                style={{ color: "var(--dim)" }}
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* Toast discreto contido na área de combinação (nunca sobrepõe o Desafio do Dia nem a Coleção!) */}
        {toast && (
          <div
            role="status"
            className={`pop-in pointer-events-none absolute inset-x-3 z-40 flex justify-center ${
              showDailyBanner ? "top-14" : "top-3"
            }`}
          >
            <span
              className="max-w-full rounded-full px-4 py-1.5 text-center text-xs font-extrabold shadow-2xl sm:text-sm"
              style={{
                background: "var(--surface)",
                border: "1px solid var(--gold)",
                color: "var(--text)",
              }}
            >
              {toast}
            </span>
          </div>
        )}

        {/* Estado vazio */}
        {currentSave.board.length === 0 && (
          <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <p className="text-sm" style={{ color: "var(--dim)" }}>
              Área vazia. Arraste itens da coleção ou traga os 4 básicos de volta:
            </p>
            <button
              type="button"
              className="pointer-events-auto chip px-4 py-2 text-sm font-bold"
              onClick={() => {
                pushUndo([]);
                setCamera({ x: 0, y: 0, zoom: 1 });
                updateActiveSave({ ...currentSave, board: freshSave().board });
                sound.playInstance();
              }}
            >
              💧 Água · 🔥 Fogo · 🌬️ Vento · 🌍 Terra
            </button>
          </div>
        )}

        {/* Camada de chips em coordenadas de mundo */}
        <div
          className="pointer-events-none absolute left-1/2 top-1/2"
          style={{
            transform: `translate(${Math.round(camera.x)}px, ${Math.round(camera.y)}px) scale(${camera.zoom})`,
            transformOrigin: "0 0",
          }}
        >
          {currentSave.board.map((chip) => {
            const info = itemInfo(currentSave, chip.id);
            const isSelected = selectedUids.includes(chip.uid);
            const isTarget = hoverTargetUid === chip.uid;
            const isShaking = shakingUids.includes(chip.uid);
            const fx = recentFx[chip.uid];

            return (
              <button
                key={chip.uid}
                type="button"
                aria-label={`${info.emoji} ${info.name}`}
                className={`pointer-events-auto chip no-touch-action absolute flex items-center gap-1.5 whitespace-nowrap px-3.5 py-2 text-[15px] font-bold ${
                  isSelected ? "chip-selected" : ""
                } ${isTarget ? "chip-target" : ""} ${
                  isShaking ? "chip-shake" : ""
                } ${fx ? "chip-pinwheel board-pop" : ""} ${
                  info.generated ? "chip-unique" : ""
                }`}
                style={{
                  left: `${chip.x}px`,
                  top: `${chip.y}px`,
                  transform: "translate(-50%, -50%)",
                  zIndex: isTarget ? 35 : isSelected ? 25 : 15,
                  cursor: "grab",
                }}
                onPointerDown={(e) => onChipPointerDown(e, chip)}
                onPointerMove={onChipPointerMove}
                onPointerUp={(e) => onChipPointerUp(e, chip)}
                onPointerCancel={() => {
                  dragRef.current = null;
                  activeScreenPosRef.current = null;
                  setHoverTargetUid(null);
                  setOverTrash(false);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  removeChips([chip.uid]);
                }}
              >
                <span className="text-xl leading-none" aria-hidden="true">
                  {info.emoji}
                </span>
                <span>{info.name}</span>

                {isTarget && (() => {
                  const activeDragInfo = drawerDrag
                    ? drawerDrag.item
                    : dragRef.current && dragRef.current.uids.length === 1
                      ? (() => {
                          const dc = currentSave.board.find(
                            (c) => c.uid === dragRef.current?.primaryUid,
                          );
                          return dc ? itemInfo(currentSave, dc.id) : null;
                        })()
                      : null;
                  if (!activeDragInfo) return null;
                  return (
                    <span
                      className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-extrabold shadow-lg"
                      style={{
                        background: "var(--gold)",
                        color: "#1b1200",
                      }}
                    >
                      {activeDragInfo.emoji} → {info.emoji}
                    </span>
                  );
                })()}

                {fx && (
                  <span
                    className="pointer-events-none absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider shadow"
                    style={{
                      background: "var(--gold)",
                      color: "#1b1200",
                    }}
                  >
                    {fx === "unique" ? "🌟 Único" : "✨ Novo"}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Caixa de seleção múltipla */}
        {selectBox && (
          <div
            className="select-box"
            style={{
              left: `${Math.min(selectBox.startX, selectBox.curX)}px`,
              top: `${Math.min(selectBox.startY, selectBox.curY)}px`,
              width: `${Math.abs(selectBox.curX - selectBox.startX)}px`,
              height: `${Math.abs(selectBox.curY - selectBox.startY)}px`,
            }}
          />
        )}

        {/* Controles flutuantes inferiores do Canvas em 2 linhas (responsivo mobile 390px!) */}
        <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-20 flex flex-col gap-1.5">
          {/* Linha superior: Barra rápida do item selecionado */}
          {primarySelectedChip && (
            <div className="flex justify-center">
              <div
                className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1 rounded-full px-2 py-1 shadow-xl"
                style={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                }}
              >
                <span className="max-w-[9rem] truncate px-2 text-xs font-extrabold">
                  {itemInfo(currentSave, primarySelectedChip.id).emoji}{" "}
                  {itemInfo(currentSave, primarySelectedChip.id).name}
                </span>
                <button
                  type="button"
                  className="shrink-0 rounded-full px-2 py-1 text-xs font-bold"
                  style={{ color: "var(--accent2)" }}
                  onClick={() => setDetailId(primarySelectedChip.id)}
                >
                  Detalhes
                </button>
                <button
                  type="button"
                  className="shrink-0 rounded-full px-2 py-1 text-xs font-bold"
                  style={{ color: "var(--accent2)" }}
                  onClick={() =>
                    addItemToBoard(primarySelectedChip.id, {
                      x: primarySelectedChip.x + 30,
                      y: primarySelectedChip.y + 24,
                    })
                  }
                >
                  Duplicar
                </button>
                <button
                  type="button"
                  className="shrink-0 rounded-full px-2 py-1 text-xs font-bold"
                  style={{ color: "var(--accent)" }}
                  onClick={() => removeChips([primarySelectedChip.uid])}
                >
                  Remover
                </button>
              </div>
            </div>
          )}

          {selectedUids.length > 1 && (
            <div className="flex justify-center">
              <div
                className="pointer-events-auto flex max-w-full items-center gap-1.5 rounded-full px-3 py-1 shadow-xl"
                style={{
                  background: "var(--surface)",
                  border: "1px solid var(--gold)",
                }}
              >
                <span className="text-xs font-extrabold">{selectedUids.length} selecionados</span>
                <button
                  type="button"
                  className="shrink-0 rounded-full px-2 py-1 text-xs font-bold"
                  style={{ color: "var(--accent)" }}
                  onClick={() => removeChips(selectedUids)}
                >
                  Apagar todos
                </button>
              </div>
            </div>
          )}

          {/* Linha inferior: Desfazer/Zoom/Última à esquerda + Área à direita */}
          <div className="flex items-end justify-between gap-2">
            <div className="pointer-events-auto flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
              {undoStack.length > 0 && (
                <button
                  type="button"
                  title="Desfazer (Ctrl+Z)"
                  onClick={handleUndo}
                  className="chip flex h-9 shrink-0 items-center gap-1 px-2.5 text-xs font-extrabold"
                >
                  ↩️ <span className="hidden sm:inline">Desfazer</span>
                </button>
              )}
              {(Math.abs(camera.zoom - 1) > 0.03 || Math.abs(camera.x) > 40 || Math.abs(camera.y) > 40) && (
                <button
                  type="button"
                  title="Resetar câmera e zoom"
                  onClick={() => setCamera({ x: 0, y: 0, zoom: 1 })}
                  className="chip flex h-9 shrink-0 items-center px-2.5 text-xs font-extrabold"
                >
                  {Math.round(camera.zoom * 100)}%
                </button>
              )}
              {lastFusion && (() => {
                const fa = itemInfo(currentSave, lastFusion.a);
                const fb = itemInfo(currentSave, lastFusion.b);
                const fr = itemInfo(currentSave, lastFusion.result);
                return (
                  <div className="chip flex h-9 min-w-0 max-w-[20rem] items-center gap-1 px-2 text-xs font-bold">
                    <button
                      type="button"
                      title="Ver detalhes da última fusão"
                      aria-label="Última fusão"
                      onClick={() => setDetailId(lastFusion.result)}
                      className="min-w-0 flex-1 truncate px-1 text-left"
                    >
                      <span style={{ color: "var(--dim)" }} className="hidden sm:inline">
                        Última:{" "}
                      </span>
                      {fa.emoji} {lastFusion.directed ? "→" : "+"} {fb.emoji} = {fr.emoji} {fr.name}
                    </button>
                    {lastFusion.hasMirrorHint && (
                      <button
                        type="button"
                        aria-label="Inverter última fusão"
                        title={`Colocar ${fb.name} e ${fa.name} para testar a ordem inversa`}
                        onClick={() => {
                          const cam = cameraRef.current;
                          const cx = Math.round(-cam.x / cam.zoom);
                          const cy = Math.round(-cam.y / cam.zoom);
                          const added = addItemsToBoard([
                            { id: lastFusion.b, pos: { x: cx - 92, y: cy } },
                            { id: lastFusion.a, pos: { x: cx + 92, y: cy } },
                          ]);
                          if (added.length === 2) {
                            setSelectedUids([]);
                            showToast(`🔄 Arraste ${fb.emoji} sobre ${fa.emoji} para o Par Espelho!`);
                          }
                        }}
                        className="shrink-0 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[10px] font-extrabold"
                        style={{ background: "var(--gold)", color: "#1c1200" }}
                      >
                        🔄 Inverter!
                      </button>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Menu compacto da Área (Organizar / Repetidos / Limpar) */}
            <div className="pointer-events-auto relative shrink-0">
              {showBoardMenu && (
                <div
                  className="pop-in absolute bottom-11 right-0 flex w-48 flex-col gap-1 rounded-2xl p-1.5 shadow-2xl"
                  style={{
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setShowBoardMenu(false);
                      organizeBoardGrid();
                    }}
                    className="rounded-xl px-3 py-2 text-left text-xs font-bold hover:opacity-85"
                    style={{ background: "var(--surface2)" }}
                  >
                    📐 Organizar em grade
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowBoardMenu(false);
                      removeDuplicateChips();
                    }}
                    className="rounded-xl px-3 py-2 text-left text-xs font-bold hover:opacity-85"
                    style={{ background: "var(--surface2)" }}
                  >
                    🧹 Remover repetidos
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowBoardMenu(false);
                      clearBoard();
                    }}
                    className="rounded-xl px-3 py-2 text-left text-xs font-bold hover:opacity-85"
                    style={{ background: "var(--surface2)", color: "var(--accent)" }}
                  >
                    🗑️ Limpar toda a área
                  </button>
                </div>
              )}
              <button
                type="button"
                title="Ações da área (organizar / limpar)"
                aria-label="Ações da área"
                onClick={() => setShowBoardMenu((v) => !v)}
                className="chip flex h-9 shrink-0 items-center gap-1 whitespace-nowrap px-3 text-xs font-extrabold"
              >
                🧹 <span className="hidden sm:inline">Área</span>
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* PAINEL DE COLEÇÃO (SIDEBAR NO DESKTOP / GAVETA NO CELULAR RETRATO) */}
      <section
        ref={collectionRef}
        aria-label="Coleção de itens descobertos"
        className={`collection-panel z-20 flex shrink-0 flex-col transition-[height] duration-200 ${
          overTrash ? "trash-zone-active" : ""
        }`}
        style={{
          height: isLandscape ? undefined : drawerPortraitHeight,
          background: "color-mix(in srgb, var(--surface) 94%, transparent)",
          borderTop: "1px solid var(--border)",
          backdropFilter: "blur(10px)",
        }}
      >
        {isLandscape && drawer !== "closed" && (
          <div
            className="resize-handle"
            title="Arraste para redimensionar a coleção"
            onPointerDown={onResizeHandleDown}
          />
        )}

        {/* Aviso visual de lixeira ao arrastar chip sobre a coleção */}
        {overTrash && (
          <div
            className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center rounded-lg"
            style={{ background: "rgba(255, 59, 48, 0.16)", backdropFilter: "blur(2px)" }}
          >
            <span
              className="rounded-full px-4 py-2 text-sm font-extrabold shadow-xl"
              style={{ background: "var(--accent)", color: "var(--on-accent)" }}
            >
              🗑️ Solte para remover da área
            </span>
          </div>
        )}

        {/* Cabeçalho da Coleção */}
        <div className="collection-header-row flex items-center gap-1.5 px-3 pb-1.5 pt-2">
          <button
            type="button"
            className="collection-title-btn flex min-w-0 flex-1 items-center gap-2 text-left"
            onClick={() =>
              setDrawer((d) =>
                d === "closed" ? "half" : d === "half" ? "full" : "half",
              )
            }
          >
            <span className="text-sm font-extrabold">
              {showHidden ? "Ocultos" : onlyUnique ? "Únicos" : "Coleção"}
            </span>
            <span
              className="rounded-full px-2 py-0.5 text-xs font-bold"
              style={{ background: "var(--surface2)", color: "var(--dim)" }}
            >
              {(() => {
                const visibleTotal = allDiscovered.length - hiddenSet.size;
                const isFiltered =
                  !showHidden &&
                  (search.trim() !== "" || catFilter !== "todos" || onlyUnique);
                return isFiltered
                  ? `${filteredCollection.length.toLocaleString("pt-BR")} / ${visibleTotal.toLocaleString("pt-BR")}`
                  : filteredCollection.length.toLocaleString("pt-BR");
              })()}
            </span>
          </button>

          {drawer !== "closed" && (
            <div className="collection-controls-body flex items-center gap-1">
              <select
                aria-label="Ordenar coleção"
                value={sortMode}
                onChange={(e) => {
                  const val = e.target.value as SortMode;
                  setSortMode(val);
                  setSortReverse(false);
                  if (val === "aleatorio") setRandomSeed((s) => s + 1);
                }}
                className="rounded-full px-2 py-1 text-xs font-bold outline-none"
                style={{
                  background: "var(--surface2)",
                  color: "var(--text)",
                  border: "1px solid var(--border)",
                }}
              >
                <option value="recentes">Recentes</option>
                <option value="nome">Nome</option>
                <option value="emoji">Emoji</option>
                <option value="tamanho">Tamanho</option>
                <option value="aleatorio">Aleatório</option>
              </select>

              <button
                type="button"
                title={sortDirectionMeta.title}
                aria-label="Inverter direção da ordenação"
                onClick={() => {
                  if (sortMode === "aleatorio") {
                    setRandomSeed((s) => s + 1);
                  } else {
                    setSortReverse((v) => !v);
                  }
                }}
                className="chip flex h-7 w-7 items-center justify-center text-xs font-extrabold"
              >
                {sortDirectionMeta.icon}
              </button>
            </div>
          )}

          <button
            type="button"
            aria-label={drawer === "closed" ? "Abrir coleção" : "Recolher coleção"}
            onClick={() => setDrawer((d) => (d === "closed" ? "half" : "closed"))}
            className="chip flex h-8 w-8 shrink-0 items-center justify-center text-xs font-extrabold"
          >
            <span className="drawer-chevron">{drawer === "closed" ? "▴" : "▾"}</span>
          </button>
        </div>

        {/* Busca + Filtros rápidos */}
        {drawer !== "closed" && (
          <div className="collection-controls-body flex min-h-0 flex-1 flex-col">
            <div className="px-3 pb-2">
              <div className="flex gap-1.5">
                <div className="relative flex min-w-0 flex-1 items-center">
                  <input
                    ref={searchInputRef}
                    type="text"
                    inputMode="search"
                    aria-label="Buscar na coleção"
                    placeholder="Buscar… (Ctrl+F)"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full rounded-full py-1.5 pl-3 pr-7 text-[13px] outline-none"
                    style={{
                      background: "var(--surface2)",
                      color: "var(--text)",
                      border: "1px solid var(--border)",
                    }}
                  />
                  {search && (
                    <button
                      type="button"
                      aria-label="Limpar busca"
                      onClick={() => setSearch("")}
                      className="absolute right-2 text-xs font-bold"
                      style={{ color: "var(--dim)" }}
                    >
                      ✕
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  title="Filtrar só criações orgânicas únicas"
                  onClick={() => {
                    setOnlyUnique((v) => !v);
                    setShowHidden(false);
                  }}
                  className="chip shrink-0 px-2.5 py-1 text-xs font-extrabold"
                  style={
                    onlyUnique
                      ? { borderColor: "var(--gold)", color: "var(--gold)" }
                      : undefined
                  }
                >
                  ✨
                </button>

                <button
                  type="button"
                  title="Itens ocultos"
                  onClick={() => {
                    setShowHidden((v) => !v);
                    setOnlyUnique(false);
                  }}
                  className="chip shrink-0 px-2.5 py-1 text-xs font-extrabold"
                  style={
                    showHidden
                      ? { borderColor: "var(--accent)", color: "var(--accent)" }
                      : undefined
                  }
                >
                  🗑️
                </button>

                <button
                  type="button"
                  aria-expanded={showCats}
                  onClick={() => setShowCats((v) => !v)}
                  className="chip shrink-0 px-2.5 py-1 text-xs font-extrabold"
                  style={
                    catFilter !== "todos" ? { borderColor: "var(--gold)" } : undefined
                  }
                >
                  {catFilter === "todos" ? "Cat." : categoryLabel(catFilter).slice(0, 6)}{" "}
                  {showCats ? "▴" : "▾"}
                </button>
              </div>

              {/* Faixa rápida de categorias em 1 clique (sem corte lateral) */}
              <div className="mt-1.5 flex flex-wrap items-center gap-1 pb-0.5">
                {(
                  [
                    { id: "todos", label: "Todos", emoji: "♾️" },
                    { id: "brasil", label: "Brasil", emoji: "🇧🇷" },
                    { id: "murim", label: "Murim", emoji: "🥋" },
                    { id: "animais", label: "Animais", emoji: "🐾" },
                    { id: "comida", label: "Comida", emoji: "🍽️" },
                  ] as const
                ).map((q) => {
                  const act = catFilter === q.id;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCatFilter(act && q.id !== "todos" ? "todos" : q.id)}
                      className="shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold"
                      style={{
                        background: act ? "var(--accent)" : "var(--surface2)",
                        color: act ? "var(--on-accent)" : "var(--dim)",
                        border: act ? "1px solid var(--gold)" : "1px solid var(--border)",
                      }}
                    >
                      {q.emoji} {q.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setShowCats((v) => !v)}
                  className="shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold"
                  style={{
                    background: showCats ? "var(--surface2)" : "transparent",
                    color: showCats ? "var(--gold)" : "var(--dim)",
                    border: "1px solid var(--border)",
                  }}
                >
                  {showCats ? "Menos ▴" : "Todas ▾"}
                </button>
              </div>

              {showCats && (
                <div className="mt-2 flex flex-wrap gap-1">
                  <button
                    type="button"
                    onClick={() => setCatFilter("todos")}
                    className="rounded-full px-2 py-0.5 text-[11px] font-bold"
                    style={{
                      background: catFilter === "todos" ? "var(--accent)" : "var(--surface2)",
                      color: catFilter === "todos" ? "var(--on-accent)" : "var(--dim)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    ♾️ Todos · {allDiscovered.length - hiddenSet.size}
                  </button>
                  {CATEGORIES.map((c) => {
                    const cnt = catCounts.get(c.id) ?? 0;
                    const act = catFilter === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setCatFilter(act ? "todos" : c.id)}
                        className="rounded-full px-2 py-0.5 text-[11px] font-bold"
                        style={{
                          background: act ? "var(--accent)" : "var(--surface2)",
                          color: act ? "var(--on-accent)" : "var(--dim)",
                          border: "1px solid var(--border)",
                          opacity: cnt === 0 && !act ? 0.5 : 1,
                        }}
                      >
                        {c.emoji} {c.label} · {cnt}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Lista de itens */}
            <div
              className="drawer-scroll min-h-0 flex-1 overflow-y-auto px-3 pb-3"
              onScroll={(e) => {
                const el = e.currentTarget;
                if (el.scrollTop + el.clientHeight > el.scrollHeight - 280) {
                  setRenderLimit((l) => Math.min(l + 150, filteredCollection.length));
                }
              }}
            >
              {filteredCollection.length === 0 ? (
                <p className="py-6 text-center text-xs" style={{ color: "var(--dim)" }}>
                  {showHidden
                    ? "Nenhum item oculto. Clique com o botão direito ou toque longo num item para ocultar."
                    : onlyUnique
                      ? "Nenhuma criação orgânica única ainda — combine pares fora do catálogo!"
                      : search
                        ? `Nada com “${search}” ainda.`
                        : "Nenhum item nesta categoria ainda."}
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5 pb-3">
                  {filteredCollection.slice(0, renderLimit).map((item) => (
                    <button
                      key={String(item.id)}
                      type="button"
                      className={`chip flex items-center gap-1.5 px-3 py-1.5 text-sm font-bold ${
                        item.generated ? "chip-unique" : ""
                      }`}
                      onPointerDown={(e) => onCollectionItemPointerDown(e, item)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setDetailId(item.id);
                      }}
                    >
                      <span className="text-base leading-none" aria-hidden="true">
                        {item.emoji}
                      </span>
                      <span>{item.name}</span>
                      {item.generated && (
                        <span className="text-[10px]" style={{ color: "var(--gold)" }}>
                          🌟
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}

              {renderLimit < filteredCollection.length && (
                <button
                  type="button"
                  className="chip mx-auto mb-3 block px-4 py-1.5 text-xs font-bold"
                  onClick={() => setRenderLimit((l) => l + 300)}
                >
                  Mostrar mais ({(filteredCollection.length - renderLimit).toLocaleString("pt-BR")} restantes)
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Fantasma ao arrastar direto da Coleção pro Canvas */}
      {drawerDrag && (
        <div
          className="pointer-events-none fixed z-50"
          style={{
            left: `${drawerDrag.clientX}px`,
            top: `${drawerDrag.clientY}px`,
            transform: "translate(-50%, -50%) scale(1.08)",
          }}
        >
          <span className="chip chip-selected flex items-center gap-1.5 px-3.5 py-2 text-[15px] font-bold shadow-2xl">
            <span className="text-xl leading-none">{drawerDrag.item.emoji}</span>
            <span>{drawerDrag.item.name}</span>
          </span>
        </div>
      )}

      {/* Overlay tela cheia de descoberta (opcional nas Configurações) */}
      {fullscreenDiscovery && (
        <button
          type="button"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3"
          style={{ background: "rgba(0,0,0,0.48)" }}
          onClick={() => {
            if (Date.now() - discShownAtRef.current < 350) return;
            setFullscreenDiscovery(null);
          }}
        >
          <span className="relative flex items-center justify-center">
            {Array.from({ length: 14 }).map((_, i) => {
              const ang = (i / 14) * Math.PI * 2;
              const dist = 90 + (i % 3) * 32;
              return (
                <span
                  key={i}
                  aria-hidden="true"
                  className="spark absolute h-2 w-2 rounded-full"
                  style={{
                    background: i % 2 ? "var(--gold)" : "var(--accent2)",
                    ["--dx" as string]: `${Math.cos(ang) * dist}px`,
                    ["--dy" as string]: `${Math.sin(ang) * dist}px`,
                  }}
                />
              );
            })}
            <span className="chip chip-new discovery-in flex items-center gap-2 px-6 py-4 text-2xl font-extrabold">
              <span className="text-4xl">{fullscreenDiscovery.emoji}</span>
              <span>{fullscreenDiscovery.name}</span>
            </span>
          </span>
          <span className="text-sm font-extrabold uppercase tracking-widest" style={{ color: "var(--gold)" }}>
            {fullscreenDiscovery.generated ? "🌟 Criação Orgânica Única 🌟" : "✦ Nova Descoberta ✦"}
          </span>
          <span className="text-xs" style={{ color: "var(--dim)" }}>
            {categoryLabel(fullscreenDiscovery.cat)}
          </span>
        </button>
      )}

      {/* Modais */}
      {detailId !== null && (
        <ItemDetailModal
          save={currentSave}
          id={detailId}
          isHidden={hiddenSet.has(String(detailId))}
          onSelectItem={(newId) => setDetailId(newId)}
          onToggleHide={() => toggleHideItem(detailId)}
          onAddToBoard={() => {
            addItemToBoard(detailId);
            setDetailId(null);
          }}
          onClose={() => setDetailId(null)}
        />
      )}

      {showHint && (
        <HintModal
          hint={currentHint}
          hintMode={hintMode}
          dailyItem={daily.item}
          revealFull={currentHintKey !== null && revealedHintKey === currentHintKey}
          onRevealFull={() => setRevealedHintKey(currentHintKey)}
          onChangeMode={setHintMode}
          onPlacePair={(a, b, directed) => {
            const cam = cameraRef.current;
            const cx = Math.round(-cam.x / cam.zoom);
            const cy = Math.round(-cam.y / cam.zoom);
            const added = addItemsToBoard([
              { id: a, pos: { x: cx - 96, y: cy } },
              { id: b, pos: { x: cx + 96, y: cy } },
            ]);
            if (added.length === 2) {
              setSelectedUids([]);
              showToast(
                directed
                  ? `A ordem importa! Arraste ${itemInfo(currentSave, a).emoji} sobre ${itemInfo(currentSave, b).emoji}!`
                  : "Os dois itens da dica foram colocados lado a lado — arraste um sobre o outro!",
              );
            }
          }}
          onClose={() => setShowHint(false)}
        />
      )}

      {showAchievements && (
        <AchievementsModal
          save={currentSave}
          onClose={() => setShowAchievements(false)}
        />
      )}

      {showSettings && (
        <SettingsModal
          theme={theme}
          onTheme={changeTheme}
          muted={prefs.muted}
          onToggleMute={toggleMute}
          discoveryMode={prefs.discoveryMode}
          onDiscoveryMode={changeDiscoveryMode}
          slots={slots}
          slotUpdated={slotUpdated}
          activeSlot={activeSlot}
          onSwitch={(s) => {
            switchSlot(s);
            setShowSettings(false);
          }}
          onUpdateSlot={updateSlot}
          onReset={(s) => {
            const fresh = freshSave();
            clearSlot(s);
            updateSlot(s, fresh);
            showToast(`Slot ${s} resetado — do zero de novo!`);
          }}
          onClose={() => setShowSettings(false)}
          showToast={showToast}
        />
      )}
    </div>
  );
}
