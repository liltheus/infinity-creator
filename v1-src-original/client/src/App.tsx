import {
useCallback,
useEffect,
useMemo,
useRef,
useState,
type CSSProperties,
type PointerEvent as ReactPointerEvent,
} from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { api } from "./api";
import {
BASICS,
CATALOG_SIZE,
CATEGORIES,
RECIPE_COUNT,
catalogUsage,
categoryLabel,
combine,
freshSave,
isValidSave,
itemInfo,
knownParents,
normalize,
repairGeneratedEmojis,
type BoardChip,
type ItemId,
type ItemInfo,
type SaveData,
} from "./game";

const THEMES = [
  { id: "vermelho", label: "Dark cósmico vermelho", swatch: "linear-gradient(135deg,#2a0a0e,#ff3b30)" },
  { id: "roxo", label: "Dark cósmico roxo e azul", swatch: "linear-gradient(135deg,#150b33,#38bdf8)" },
  { id: "alquimia", label: "Dark alquimia verde e dourado", swatch: "linear-gradient(135deg,#0c2412,#d4af37)" },
  { id: "claro", label: "Claro minimalista", swatch: "linear-gradient(135deg,#ffffff,#dfe3ea)" },
] as const;
type ThemeId = (typeof THEMES)[number]["id"];

type SortMode = "recentes" | "nome" | "emoji";

// Chave de ordenação por tipo de emoji: ignora seletor de variação (️) e
// tom de pele, pra variantes do mesmo emoji ficarem juntas no mesmo grupo.
const emojiSortKey = (emoji: string) =>
  emoji.replace(/[\uFE0F\u{1F3FB}-\u{1F3FF}]/gu, "");

const LS_THEME = "infinity-creator-theme";
const LS_ROTATE_DIR = "infinity-creator-rotate-dir";
const LS_SLOT = (n: number) => `infinity-creator-slot-${n}`;
const MAX_BOARD = 60;

function loadLocalSlot(n: number): SaveData | null {
  try {
    const raw = localStorage.getItem(LS_SLOT(n));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidSave(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

let uidCounter = 0;
const newUid = () => `c${Date.now().toString(36)}-${uidCounter++}`;

export function App() {
  const [theme, setTheme] = useState<ThemeId>(() => {
    try {
      const t = localStorage.getItem(LS_THEME);
      return THEMES.some((x) => x.id === t) ? (t as ThemeId) : "vermelho";
    } catch {
      return "vermelho";
    }
  });
  const [slots, setSlots] = useState<(SaveData | null)[]>([null, null, null]);
  const [slotUpdated, setSlotUpdated] = useState<(string | null)[]>([null, null, null]);
  const [activeSlot, setActiveSlot] = useState(1);
  const [ready, setReady] = useState(false);
  const [drawer, setDrawer] = useState<"closed" | "half" | "full">("half");
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState<string>("todos");
  const [showCats, setShowCats] = useState(false);
  const [sort, setSort] = useState<SortMode>("recentes");
  const [visibleCount, setVisibleCount] = useState(150);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [discovery, setDiscovery] = useState<ItemInfo | null>(null);
  const [toast, setToast] = useState("");
  const [infoId, setInfoId] = useState<ItemId | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [dragPos, setDragPos] = useState<{ uid: string; x: number; y: number } | null>(null);
  // Orientação: a janela pode estar deitada de verdade (viewportLandscape)
  // ou o contêiner pode segurar o retrato — aí o giro manual de 90° gira a
  // interface aqui dentro. 0 = sem giro manual.
  const [viewportLandscape, setViewportLandscape] = useState(
    () => window.innerWidth > window.innerHeight,
  );
  // Tamanho medido da janela: o shell girado usa esses px (largura/altura
  // trocadas) em vez de depender de 100dvh/100dvw do WebView.
  const [viewportSize, setViewportSize] = useState(() => ({
    w: window.innerWidth,
    h: window.innerHeight,
  }));
  const [manualRotate, setManualRotate] = useState<0 | 90 | -90>(0);
  const [rotateDir, setRotateDir] = useState<90 | -90>(() => {
    try {
      return localStorage.getItem(LS_ROTATE_DIR) === "-90" ? -90 : 90;
    } catch {
      return 90;
    }
  });

  const boardRef = useRef<HTMLDivElement | null>(null);
  const saveTimers = useRef<Record<number, ReturnType<typeof setTimeout>>>({});
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const discoveryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const discoveryAtRef = useRef(0);
  const slotsRef = useRef(slots);
  slotsRef.current = slots;
  const activeRef = useRef(activeSlot);
  activeRef.current = activeSlot;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2600);
  }, []);

  // Mede a janela pra layout paisagem e pro tamanho do shell girado.
  // Nada aqui desfaz o giro manual: quem liga/desliga é só o botão Girar.
  // (Antes, um resize podia desfazer o giro e o botão parecia não funcionar.)
  useEffect(() => {
    const measure = () => {
      setViewportLandscape(window.innerWidth > window.innerHeight);
      setViewportSize({ w: window.innerWidth, h: window.innerHeight });
    };
    const onResize = () => {
      measure();
      // orientationchange/fullscreenchange podem disparar antes das
      // dimensões novas valerem no Android: remede logo depois.
      setTimeout(measure, 300);
    };
    measure();
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);
    document.addEventListener("fullscreenchange", onResize);
    window.visualViewport?.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
      document.removeEventListener("fullscreenchange", onResize);
      window.visualViewport?.removeEventListener("resize", onResize);
    };
  }, []);

  const stateQuery = useQuery({ queryKey: ["game-state"], queryFn: () => api.getState({}) });
  const saveMutation = useMutation({
    mutationFn: (args: { slot: number; data: string }) => api.saveSlot(args),
    onError: () => showToast("Não consegui salvar no servidor — progresso guardado neste aparelho."),
  });
  const resetMutation = useMutation({
    mutationFn: (slot: number) => api.resetSlot({ slot }),
    onError: () => showToast("Não consegui apagar o slot no servidor."),
  });
  const settingMutation = useMutation({
    mutationFn: (args: { key: "theme" | "activeSlot"; value: string }) => api.setSetting(args),
    onError: () => {},
  });
  const saveMutateRef = useRef(saveMutation.mutate);
  saveMutateRef.current = saveMutation.mutate;

  // Carga inicial: servidor manda; espelho local cobre slot vazio no servidor.
  const initialized = useRef(false);
  useEffect(() => {
    if (initialized.current) return;
    if (stateQuery.data) {
      initialized.current = true;
      const loaded: (SaveData | null)[] = [null, null, null];
      const updated: (string | null)[] = [null, null, null];
      for (const s of stateQuery.data.slots) {
        updated[s.slot - 1] = s.updatedAt;
        if (s.data) {
          try {
            const parsed: unknown = JSON.parse(s.data);
            if (isValidSave(parsed)) loaded[s.slot - 1] = parsed;
          } catch { /* mantém null */ }
        }
        if (!loaded[s.slot - 1]) loaded[s.slot - 1] = loadLocalSlot(s.slot);
        // Gerados antigos podem ter emoji fora do tema: corrige pelo nome
        // e grava de volta (só o emoji muda, progresso intacto).
        const slotSave = loaded[s.slot - 1];
        if (slotSave) {
          const repaired = repairGeneratedEmojis(slotSave);
          if (repaired !== slotSave) {
            loaded[s.slot - 1] = repaired;
            try {
              localStorage.setItem(LS_SLOT(s.slot), JSON.stringify(repaired));
            } catch { /* espelho é opcional */ }
            saveMutateRef.current({ slot: s.slot, data: JSON.stringify(repaired) });
          }
        }
      }
      setSlots(loaded);
      setSlotUpdated(updated);
      if (stateQuery.data.activeSlot) setActiveSlot(stateQuery.data.activeSlot);
      const t = stateQuery.data.theme;
      if (t && THEMES.some((x) => x.id === t)) setTheme(t as ThemeId);
      setReady(true);
    } else if (stateQuery.isError) {
      initialized.current = true;
      setSlots(
        [loadLocalSlot(1), loadLocalSlot(2), loadLocalSlot(3)].map((s) =>
          s ? repairGeneratedEmojis(s) : s,
        ),
      );
      setReady(true);
      showToast("Sem conexão com o servidor — jogando com o progresso deste aparelho.");
    }
  }, [stateQuery.data, stateQuery.isError, showToast]);

  const save: SaveData = slots[activeSlot - 1] ?? freshSave();

  const persist = useCallback((slot: number, data: SaveData) => {
    try {
      localStorage.setItem(LS_SLOT(slot), JSON.stringify(data));
    } catch { /* espelho é opcional */ }
    const timers = saveTimers.current;
    if (timers[slot]) clearTimeout(timers[slot]);
    timers[slot] = setTimeout(() => {
      saveMutateRef.current({ slot, data: JSON.stringify(data) });
      setSlotUpdated((prev) => {
        const next = [...prev];
        next[slot - 1] = new Date().toISOString();
        return next;
      });
    }, 500);
  }, []);

  const updateSlot = useCallback(
    (slot: number, data: SaveData) => {
      setSlots((prev) => {
        const next = [...prev];
        next[slot - 1] = data;
        return next;
      });
      persist(slot, data);
    },
    [persist],
  );

  const updateSave = useCallback(
    (data: SaveData) => updateSlot(activeRef.current, data),
    [updateSlot],
  );

  // Salva na hora ao esconder a aba.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState !== "hidden") return;
      slotsRef.current.forEach((data, i) => {
        if (data) saveMutateRef.current({ slot: i + 1, data: JSON.stringify(data) });
      });
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, []);

  const changeTheme = (t: ThemeId) => {
    setTheme(t);
    try { localStorage.setItem(LS_THEME, t); } catch { /* ok */ }
    settingMutation.mutate({ key: "theme", value: t });
  };

  const switchSlot = (n: number) => {
    setActiveSlot(n);
    setSelectedUid(null);
    settingMutation.mutate({ key: "activeSlot", value: String(n) });
    showToast(`Slot ${n} ativo`);
  };

  // ---------- Girar a tela (giro manual direto) ----------
  // Quem segura o retrato é o contêiner/app, então o caminho que funciona
  // é girar a interface 90° aqui dentro. O botão faz isso PRIMEIRO, na
  // hora e sem esperar nada: antes ele aguardava tela cheia +
  // orientation.lock responderem, e no Android o app aceitava o pedido
  // sem girar de verdade — o código achava que tinha girado e nunca
  // ligava o giro manual ("tá girando não"). Tela cheia continua só como
  // tentativa secundária, disparada depois e sem tocar no giro manual:
  // se falhar, travar ou nem responder, o giro já está valendo.
  const attemptFullscreen = () => {
    try {
      if (document.fullscreenElement) return;
      const el = document.documentElement as HTMLElement & {
        requestFullscreen?: () => Promise<void>;
      };
      const promise = el.requestFullscreen?.();
      if (promise) void promise.catch(() => { /* tela cheia é bônus */ });
    } catch { /* contêiner sem tela cheia: o giro manual já resolveu */ }
  };

  const exitFullscreen = () => {
    try {
      (screen.orientation as { unlock?: () => void } | undefined)?.unlock?.();
    } catch { /* ok */ }
    try {
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => { /* ok */ });
      }
    } catch { /* ok */ }
  };

  const toggleLandscape = () => {
    if (manualRotate !== 0) {
      setManualRotate(0);
      showToast("De volta ao retrato.");
      exitFullscreen();
      return;
    }
    setManualRotate(rotateDir);
    showToast("Girei o jogo 90° aqui dentro — vire o celular de lado. Toque em Retrato pra voltar.");
    attemptFullscreen();
  };

  const changeRotateDir = (dir: 90 | -90) => {
    setRotateDir(dir);
    try {
      localStorage.setItem(LS_ROTATE_DIR, String(dir));
    } catch { /* ok */ }
    if (manualRotate !== 0) setManualRotate(dir);
  };

  // ---------- Combinar ----------
  const doCombine = useCallback(
    (aId: ItemId, bId: ItemId, spawn?: { x: number; y: number }, consumeUids: string[] = []) => {
      const current = slotsRef.current[activeRef.current - 1] ?? freshSave();
      const result = combine(current, aId, bId);
      const info = itemInfo(result.save, result.resultId);
      const pos = spawn ?? { x: 0.5, y: 0.42 };
      let board = result.save.board.filter((c) => !consumeUids.includes(c.uid));
      board = [...board, { uid: newUid(), id: result.resultId, x: pos.x, y: pos.y }];
      if (board.length > MAX_BOARD) board = board.slice(board.length - MAX_BOARD);
      updateSave({ ...result.save, board });
      setSelectedUid(null);
      if (result.isNew) {
        discoveryAtRef.current = Date.now();
        setDiscovery(info);
        if (discoveryTimer.current) clearTimeout(discoveryTimer.current);
        discoveryTimer.current = setTimeout(() => setDiscovery(null), 2400);
      } else {
        showToast(`${info.emoji} ${info.name}`);
      }
      return info;
    },
    [showToast, updateSave],
  );

  const addToBoard = useCallback(
    (id: ItemId, pos?: { x: number; y: number }) => {
      const current = slotsRef.current[activeRef.current - 1] ?? freshSave();
      if (current.board.length >= MAX_BOARD) {
        showToast("Área cheia — limpe alguns itens antes.");
        return;
      }
      const n = current.board.length;
      const chip: BoardChip = {
        uid: newUid(),
        id,
        x: pos?.x ?? 0.3 + ((n * 37) % 40) / 100,
        y: pos?.y ?? 0.3 + ((n * 53) % 40) / 100,
      };
      updateSave({ ...current, board: [...current.board, chip] });
    },
    [showToast, updateSave],
  );

  // ---------- Arrastar na área ----------
  const dragRef = useRef<{
    uid: string;
    id: ItemId;
    startX: number;
    startY: number;
    moved: boolean;
    longPressed: boolean;
    timer: ReturnType<typeof setTimeout>;
  } | null>(null);
  const lastTapRef = useRef<{ uid: string; at: number }>({ uid: "", at: 0 });
  const longPressAtRef = useRef(0);

  const boardPoint = (clientX: number, clientY: number) => {
    const el = boardRef.current;
    const rect = el?.getBoundingClientRect();
    if (!el || !rect) return { x: 0.5, y: 0.5, px: 0, py: 0, w: 1, h: 1 };
    // offsetWidth/Height são o tamanho de layout (sem o giro); o rect é a
    // caixa já girada na tela. Com giro manual, desfaz a rotação do ponto
    // em volta do centro pra voltar às coordenadas da área.
    const w = el.offsetWidth || rect.width;
    const h = el.offsetHeight || rect.height;
    let px = clientX - rect.left;
    let py = clientY - rect.top;
    if (manualRotate !== 0) {
      const dx = clientX - (rect.left + rect.width / 2);
      const dy = clientY - (rect.top + rect.height / 2);
      const localX = manualRotate === 90 ? dy : -dy;
      const localY = manualRotate === 90 ? -dx : dx;
      px = localX + w / 2;
      py = localY + h / 2;
    }
    return {
      x: Math.min(0.96, Math.max(0.04, px / w)),
      y: Math.min(0.94, Math.max(0.06, py / h)),
      px,
      py,
      w,
      h,
    };
  };

  const onChipPointerDown = (e: ReactPointerEvent, chip: BoardChip) => {
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    const timer = setTimeout(() => {
      if (dragRef.current && !dragRef.current.moved) {
        dragRef.current.longPressed = true;
        setInfoId(chip.id);
      }
    }, 560);
    dragRef.current = {
      uid: chip.uid, id: chip.id, startX: e.clientX, startY: e.clientY,
      moved: false, longPressed: false, timer,
    };
  };

  const onChipPointerMove = (e: ReactPointerEvent) => {
    const drag = dragRef.current;
    if (!drag || drag.longPressed) return;
    if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 8) {
      drag.moved = true;
      clearTimeout(drag.timer);
    }
    if (drag.moved) {
      const p = boardPoint(e.clientX, e.clientY);
      setDragPos({ uid: drag.uid, x: p.x, y: p.y });
    }
  };

  const onChipPointerUp = (e: ReactPointerEvent, chip: BoardChip) => {
    const drag = dragRef.current;
    dragRef.current = null;
    setDragPos(null);
    if (!drag) return;
    clearTimeout(drag.timer);
    if (drag.longPressed) return;
    const current = slotsRef.current[activeRef.current - 1] ?? freshSave();

    if (!drag.moved) {
      // Toque: selecionar; toque duplo duplica. Combinar é só arrastando.
      const now = Date.now();
      if (lastTapRef.current.uid === chip.uid && now - lastTapRef.current.at < 320) {
        lastTapRef.current = { uid: "", at: 0 };
        addToBoard(chip.id, { x: Math.min(0.9, chip.x + 0.09), y: Math.min(0.9, chip.y + 0.09) });
        return;
      }
      lastTapRef.current = { uid: chip.uid, at: now };
      setSelectedUid(selectedUid === chip.uid ? null : chip.uid);
      return;
    }

    // Soltou arrastando: combina se caiu sobre outro chip, senão move.
    const p = boardPoint(e.clientX, e.clientY);
    const target = current.board.find((c) => {
      if (c.uid === chip.uid) return false;
      const dx = (c.x - p.x) * p.w;
      const dy = (c.y - p.y) * p.h;
      return Math.hypot(dx, dy) < 72;
    });
    if (target) {
      doCombine(chip.id, target.id, { x: target.x, y: target.y }, [chip.uid, target.uid]);
    } else {
      updateSave({
        ...current,
        board: current.board.map((c) => (c.uid === chip.uid ? { ...c, x: p.x, y: p.y } : c)),
      });
    }
  };

  // ---------- Coleção ----------
  const discoveredInfos = useMemo(
    () => save.discovered.map((id) => itemInfo(save, id)),
    [save],
  );
  const catalogFound = discoveredInfos.filter((i) => !i.generated).length;
  const generatedFound = discoveredInfos.length - catalogFound;

  const catCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const info of discoveredInfos) counts.set(info.cat, (counts.get(info.cat) ?? 0) + 1);
    return counts;
  }, [discoveredInfos]);

  const filtered = useMemo(() => {
    const q = normalize(search.trim());
    let list = discoveredInfos.filter(
      (i) =>
        (catFilter === "todos" || i.cat === catFilter) &&
        (!q || normalize(i.name).includes(q)),
    );
    if (sort === "nome") list = [...list].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    else if (sort === "emoji")
      list = [...list].sort((a, b) => {
        const ka = emojiSortKey(a.emoji);
        const kb = emojiSortKey(b.emoji);
        if (ka !== kb) return ka < kb ? -1 : 1;
        return a.name.localeCompare(b.name, "pt-BR");
      });
    else list = [...list].reverse();
    return list;
  }, [discoveredInfos, search, catFilter, sort]);

  useEffect(() => setVisibleCount(150), [search, catFilter, sort, activeSlot]);

  const onCollectionTap = (info: ItemInfo) => {
    // Toque na coleção só coloca o item na área; combinar é arrastando.
    if (save.board.length >= MAX_BOARD) {
      addToBoard(info.id); // mostra o aviso de área cheia
      return;
    }
    addToBoard(info.id);
    showToast(`${info.emoji} ${info.name} foi pra área — arraste sobre outro pra combinar`);
  };

  const selectedChip = save.board.find((c) => c.uid === selectedUid) ?? null;
  const drawerHeight = drawer === "closed" ? "3.4rem" : drawer === "half" ? "42dvh" : "88dvh";
  const isLandscape = viewportLandscape || manualRotate !== 0;

  if (!ready) {
    return (
      <div data-theme={theme} className="game-bg flex h-dvh-safe items-center justify-center">
        <SafeAreaTopScrim backgroundColor="var(--bg)" />
        <div className="text-center">
          <div className="floaty text-5xl" aria-hidden>♾️</div>
          <p className="mt-3 text-sm" style={{ color: "var(--dim)" }}>Carregando seu universo…</p>
        </div>
      </div>
    );
  }

  return (
    <div data-theme={theme} className="rotate-viewport h-dvh-safe">
    <div
      data-theme={theme}
      data-drawer={drawer}
      data-rotated={manualRotate}
      className={`game-bg game-shell flex h-dvh-safe flex-col overflow-hidden${isLandscape ? " is-landscape" : ""}${manualRotate !== 0 ? " is-rotated" : ""}`}
      style={{
        ["--rotate-deg" as string]: `${manualRotate}deg`,
        // Girado: largura/altura trocadas a partir da janela medida, pra
        // caber exato no contêiner em retrato sem depender de dvh/dvw.
        ...(manualRotate !== 0
          ? { width: viewportSize.h, height: viewportSize.w }
          : null),
      } as CSSProperties}
    >

      {/* Barra superior */}
      <header className="game-header z-20 flex items-center gap-1.5 px-2.5 pb-1 pt-safe">
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-extrabold leading-tight tracking-tight sm:text-[15px]">
            ∞ Infinity Creator ∞
          </div>
          <div className="text-xs" style={{ color: "var(--dim)" }}>
            {catalogFound.toLocaleString("pt-BR")} de {CATALOG_SIZE.toLocaleString("pt-BR")} descobertos
            {generatedFound > 0 && <> · +{generatedFound} criados por você</>}
          </div>
        </div>
        <button
          type="button"
          aria-label={`Slot atual ${activeSlot}. Abrir saves e configurações`}
          onClick={() => setSettingsOpen(true)}
          className="chip shrink-0 px-2.5 py-1.5 text-sm font-bold"
        >
          Slot {activeSlot}
        </button>
        <button
          type="button"
          aria-label="Limpar área de combinação"
          onClick={() => {
            updateSave({ ...save, board: [] });
            setSelectedUid(null);
            showToast("Área limpa — sua coleção continua intacta.");
          }}
          className="chip flex h-10 w-10 shrink-0 items-center justify-center"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14" />
          </svg>
        </button>
        <button
          type="button"
          aria-label={
            manualRotate !== 0
              ? "Voltar para retrato (desfazer o giro da tela)"
              : "Girar a tela 90 graus para jogar deitado"
          }
          aria-pressed={manualRotate !== 0}
          onClick={toggleLandscape}
          className="chip flex h-11 shrink-0 items-center gap-1 px-2.5 text-sm font-extrabold"
          style={
            manualRotate !== 0
              ? {
                  background: "var(--accent)",
                  borderColor: "var(--gold)",
                  color: "var(--on-accent)",
                }
              : undefined
          }
        >
          <span aria-hidden>🔄</span>
          {manualRotate !== 0 ? "Retrato" : "Girar"}
        </button>
        <button
          type="button"
          aria-label="Abrir configurações"
          onClick={() => setSettingsOpen(true)}
          className="chip flex h-10 w-10 shrink-0 items-center justify-center"
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1" />
            <circle cx="15" cy="7" r="2.2" /><circle cx="9" cy="12" r="2.2" /><circle cx="17" cy="17" r="2.2" />
          </svg>
        </button>
      </header>

      {/* Área de combinação */}
      <main
        ref={boardRef}
        aria-label="Área de combinação"
        className="game-board stars relative z-10 min-h-0 flex-1"
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) setSelectedUid(null);
        }}
      >
        {save.board.length === 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-8 text-center">
            <p className="text-sm" style={{ color: "var(--dim)" }}>
              Área vazia. Toque num item da coleção, ou traga os básicos de volta:
            </p>
            <button
              type="button"
              className="chip px-4 py-2 font-bold"
              onClick={() => updateSave({ ...save, board: freshSave().board })}
            >
              💧 Água · 🔥 Fogo · 🌬️ Vento · 🌍 Terra
            </button>
          </div>
        )}
        {save.board.map((chip) => {
          const info = itemInfo(save, chip.id);
          const dragging = dragPos?.uid === chip.uid;
          const x = dragging ? dragPos.x : chip.x;
          const y = dragging ? dragPos.y : chip.y;
          return (
            <button
              key={chip.uid}
              type="button"
              aria-label={`${info.emoji} ${info.name}. Arraste sobre outro item para combinar, toque para selecionar, toque longo para detalhes`}
              className={`board-chip chip no-touch-action absolute flex items-center gap-1.5 px-3.5 py-2.5 text-[15px] font-bold ${selectedUid === chip.uid ? "chip-selected" : ""}`}
              style={{
                // Clamp mantém o chip visível ao girar o aparelho, mesmo se
                // a posição salva estava encostada na borda da outra orientação.
                left: `clamp(5rem, ${x * 100}%, calc(100% - 5rem))`,
                top: `clamp(1.6rem, ${y * 100}%, calc(100% - 1.6rem))`,
                transform: `translate(-50%,-50%) scale(${dragging ? 1.12 : 1})`,
                zIndex: dragging ? 30 : selectedUid === chip.uid ? 20 : 10,
                cursor: "grab",
              }}
              onPointerDown={(e) => onChipPointerDown(e, chip)}
              onPointerMove={onChipPointerMove}
              onPointerUp={(e) => onChipPointerUp(e, chip)}
              onPointerCancel={() => { dragRef.current = null; setDragPos(null); }}
              onContextMenu={(e) => e.preventDefault()}
              onClick={(e) => {
                if (e.detail !== 0) return; // só teclado; toque já foi tratado no pointerup
                setSelectedUid(selectedUid === chip.uid ? null : chip.uid);
              }}
            >
              <span className="text-xl leading-none" aria-hidden>{info.emoji}</span>
              <span className="board-chip-name max-w-[62vw] truncate">{info.name}</span>
            </button>
          );
        })}

        {selectedChip && (
          <div className="absolute inset-x-0 bottom-2 z-20 flex justify-center px-3">
            <div
              className="selected-bar flex items-center gap-1 rounded-full px-2 py-1.5 shadow-lg"
              style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
            >
              <span className="max-w-[9rem] truncate px-2 text-sm font-bold">
                {itemInfo(save, selectedChip.id).emoji} {itemInfo(save, selectedChip.id).name}
              </span>
              <button type="button" className="rounded-full px-2.5 py-1 text-sm font-semibold" style={{ color: "var(--accent2)" }}
                onClick={() => setInfoId(selectedChip.id)}>
                Detalhes
              </button>
              <button type="button" className="rounded-full px-2.5 py-1 text-sm font-semibold" style={{ color: "var(--accent2)" }}
                onClick={() => addToBoard(selectedChip.id, { x: Math.min(0.9, selectedChip.x + 0.1), y: Math.min(0.9, selectedChip.y + 0.1) })}>
                Duplicar
              </button>
              <button type="button" className="rounded-full px-2.5 py-1 text-sm font-semibold" style={{ color: "var(--accent)" }}
                onClick={() => {
                  updateSave({ ...save, board: save.board.filter((c) => c.uid !== selectedChip.uid) });
                  setSelectedUid(null);
                }}>
                Remover
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Gaveta da coleção */}
      <section
        aria-label="Coleção de itens descobertos"
        className="collection-panel z-20 flex shrink-0 flex-col pb-safe transition-[height] duration-300"
        style={{
          height: drawerHeight,
          background: "color-mix(in srgb, var(--surface) 92%, transparent)",
          borderTop: "1px solid var(--border)",
          backdropFilter: "blur(10px)",
        }}
      >
        <div className="collection-head flex items-center gap-2 px-3 pb-1 pt-2">
          <button
            type="button"
            aria-label={drawer === "closed" ? "Abrir coleção" : drawer === "half" ? "Expandir coleção" : "Recolher coleção"}
            className="collection-title-btn flex min-w-0 flex-1 items-center gap-2 text-left"
            onClick={() => setDrawer(drawer === "closed" ? "half" : drawer === "half" ? "full" : "half")}
          >
            <span className="text-base font-extrabold">Coleção</span>
            <span className="rounded-full px-2 py-0.5 text-xs font-bold" style={{ background: "var(--surface2)", color: "var(--dim)" }}>
              {discoveredInfos.length.toLocaleString("pt-BR")}
            </span>
            <span aria-hidden className="drawer-chevron" style={{ color: "var(--dim)" }}>{drawer === "full" ? "▾" : "▴"}</span>
          </button>
          {drawer !== "closed" && (
            <label className="flex items-center gap-1 text-xs" style={{ color: "var(--dim)" }}>
              <span className="sort-label">Ordenar</span>
              <select
                aria-label="Ordenação da coleção"
                value={sort}
                onChange={(e) => setSort(e.target.value as SortMode)}
                className="rounded-full px-2 py-1 text-xs font-semibold"
                style={{ background: "var(--surface2)", color: "var(--text)", border: "1px solid var(--border)" }}
              >
                <option value="recentes">Recentes</option>
                <option value="nome">Nome</option>
                <option value="emoji">Tipo de emoji</option>
              </select>
            </label>
          )}
          <button
            type="button"
            aria-label={drawer === "closed" ? "Abrir coleção" : "Fechar coleção"}
            className="drawer-toggle chip flex h-9 w-9 shrink-0 items-center justify-center text-sm font-bold"
            onClick={() => setDrawer(drawer === "closed" ? "half" : "closed")}
          >
            <span aria-hidden className="drawer-chevron">{drawer === "closed" ? "▴" : "▾"}</span>
          </button>
        </div>

        {drawer !== "closed" && (
          <>
            <div className="px-3 pb-2">
              <div className="flex gap-2">
                <input
                  type="search"
                  aria-label="Buscar na coleção"
                  placeholder="Buscar na coleção…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="min-w-0 flex-1 rounded-full px-4 py-2 text-[15px] outline-none"
                  style={{ background: "var(--surface2)", color: "var(--text)", border: "1px solid var(--border)" }}
                />
                <button
                  type="button"
                  aria-label={showCats ? "Esconder categorias" : "Mostrar categorias"}
                  aria-expanded={showCats}
                  onClick={() => setShowCats(!showCats)}
                  className="chip shrink-0 px-3 py-2 text-sm font-bold"
                  style={catFilter !== "todos" ? { borderColor: "var(--gold)" } : undefined}
                >
                  {catFilter === "todos" ? "Categorias" : categoryLabel(catFilter)} {showCats ? "▴" : "▾"}
                </button>
              </div>
              {showCats && (
              <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por categoria">
                <CategoryChip
                  label="Todos" emoji="♾️" count={discoveredInfos.length}
                  active={catFilter === "todos"} onClick={() => setCatFilter("todos")}
                />
                {CATEGORIES.map((c) => (
                  <CategoryChip
                    key={c.id} label={c.label} emoji={c.emoji}
                    count={catCounts.get(c.id) ?? 0}
                    active={catFilter === c.id}
                    onClick={() => setCatFilter(catFilter === c.id ? "todos" : c.id)}
                  />
                ))}
              </div>
              )}
            </div>

            <div
              className="drawer-scroll min-h-0 flex-1 overflow-y-auto px-3 pb-safe"
              onScroll={(e) => {
                const el = e.currentTarget;
                if (el.scrollTop + el.clientHeight > el.scrollHeight - 320) {
                  setVisibleCount((v) => Math.min(v + 150, filtered.length));
                }
              }}
            >
              {filtered.length === 0 ? (
                <p className="py-8 text-center text-sm" style={{ color: "var(--dim)" }}>
                  {search
                    ? `Nada com “${search}” por aqui ainda. Combine mais coisas pra descobrir!`
                    : "Nenhum item nesta categoria ainda. Combine mais coisas pra descobrir!"}
                </p>
              ) : (
                <div className="flex flex-wrap gap-2 pb-4">
                  {filtered.slice(0, visibleCount).map((info) => (
                      <button
                        key={String(info.id)}
                        type="button"
                        aria-label={`${info.emoji} ${info.name}. Toque para colocar na área de combinação, toque longo para detalhes`}
                        className="chip flex items-center gap-1.5 px-3 py-2 text-sm font-bold"
                        onClick={() => {
                          if (Date.now() - longPressAtRef.current < 400) return;
                          onCollectionTap(info);
                        }}
                        onContextMenu={(e) => { e.preventDefault(); setInfoId(info.id); }}
                        onPointerDown={(e) => {
                          const t = setTimeout(() => { longPressAtRef.current = Date.now(); setInfoId(info.id); }, 560);
                          const clear = () => clearTimeout(t);
                          e.currentTarget.addEventListener("pointerup", clear, { once: true });
                          e.currentTarget.addEventListener("pointerleave", clear, { once: true });
                        }}
                      >
                        <span className="text-lg leading-none" aria-hidden>{info.emoji}</span>
                        {info.name}
                      </button>
                  ))}
                </div>
              )}
              {visibleCount < filtered.length && (
                <button
                  type="button"
                  className="chip mx-auto mb-4 block px-4 py-2 text-sm font-bold"
                  onClick={() => setVisibleCount((v) => v + 300)}
                >
                  Mostrar mais ({(filtered.length - visibleCount).toLocaleString("pt-BR")} restantes)
                </button>
              )}
            </div>
          </>
        )}
      </section>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className="game-toast pop-in fixed inset-x-0 top-24 z-40 flex justify-center px-4"
          style={{ pointerEvents: "none" }}
        >
          <span
            className="max-w-full rounded-3xl px-4 py-2 text-center text-sm font-bold shadow-xl"
            style={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text)" }}
          >
            {toast}
          </span>
        </div>
      )}

      {/* Nova descoberta */}
      {discovery && (
        <button
          type="button"
          aria-label={`Nova descoberta: ${discovery.name}. Toque para fechar`}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3"
          style={{ background: "rgba(0,0,0,0.45)" }}
          onClick={() => {
            // Ignora o clique fantasma do mesmo toque que gerou a descoberta.
            if (Date.now() - discoveryAtRef.current < 500) return;
            setDiscovery(null);
          }}
        >
          <span className="relative flex items-center justify-center">
            {Array.from({ length: 14 }).map((_, i) => {
              const angle = (i / 14) * Math.PI * 2;
              const dist = 90 + (i % 3) * 34;
              return (
                <span
                  key={i}
                  aria-hidden
                  className="spark absolute h-2 w-2 rounded-full"
                  style={{
                    background: i % 2 ? "var(--gold)" : "var(--accent2)",
                    ["--dx" as string]: `${Math.cos(angle) * dist}px`,
                    ["--dy" as string]: `${Math.sin(angle) * dist}px`,
                  } as CSSProperties}
                />
              );
            })}
            <span className="discovery-chip chip chip-new discovery-in flex items-center gap-2 px-6 py-4 text-2xl font-extrabold">
              <span className="text-4xl" aria-hidden>{discovery.emoji}</span>
              {discovery.name}
            </span>
          </span>
          <span className="text-sm font-extrabold uppercase tracking-widest" style={{ color: "var(--gold)" }}>
            ✦ Nova descoberta ✦
          </span>
          <span className="text-xs" style={{ color: "var(--dim)" }}>
            {categoryLabel(discovery.cat)}
            {discovery.generated ? " · criado por você, fora do catálogo" : ""}
          </span>
        </button>
      )}

      {/* Detalhe do item */}
      {infoId !== null && (
        <ItemDetail
          save={save}
          id={infoId}
          onClose={() => setInfoId(null)}
          onAddToBoard={() => { addToBoard(infoId); setInfoId(null); showToast("Item colocado na área"); }}
        />
      )}

      {/* Configurações e saves */}
      {settingsOpen && (
        <Settings
          theme={theme}
          onTheme={changeTheme}
          slots={slots}
          slotUpdated={slotUpdated}
          activeSlot={activeSlot}
          onSwitch={(n) => { switchSlot(n); setSettingsOpen(false); }}
          onUpdateSlot={updateSlot}
          onReset={(n) => {
            updateSlot(n, freshSave());
            try { localStorage.removeItem(LS_SLOT(n)); } catch { /* ok */ }
            resetMutation.mutate(n);
            showToast(`Slot ${n} resetado — do zero de novo`);
          }}
          onClose={() => setSettingsOpen(false)}
          showToast={showToast}
          manualRotate={manualRotate}
          rotateDir={rotateDir}
          onToggleLandscape={toggleLandscape}
          onRotateDir={changeRotateDir}
        />
      )}
    </div>
    </div>
  );
}

function CategoryChip(props: {
  label: string; emoji: string; count: number; active: boolean; onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={`Categoria ${props.label}, ${props.count} itens`}
      aria-pressed={props.active}
      onClick={props.onClick}
      className="whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold"
      style={{
        background: props.active ? "var(--accent)" : "var(--surface2)",
        color: props.active ? "var(--on-accent)" : "var(--dim)",
        border: "1px solid var(--border)",
        opacity: props.count === 0 && !props.active ? 0.55 : 1,
      }}
    >
      {props.emoji} {props.label} · {props.count}
    </button>
  );
}

function ItemDetail(props: {
  save: SaveData;
  id: ItemId;
  onClose: () => void;
  onAddToBoard: () => void;
}) {
  const info = itemInfo(props.save, props.id);
  const parents = knownParents(props.save, props.id);
  const usage = catalogUsage(props.id);
  const isBasic = typeof props.id === "number" && BASICS.includes(props.id);
  return (
    <div className="modal-wrap fixed inset-0 z-50 flex items-end justify-center sm:items-center" style={{ background: "rgba(0,0,0,0.55)" }}>
      <div
        role="dialog"
        aria-label={`Detalhes de ${info.name}`}
        className="item-detail pop-in max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl p-5 pb-safe sm:rounded-3xl"
        style={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text)" }}
      >
        <div className="flex items-start gap-3">
          <span className="text-5xl" aria-hidden>{info.emoji}</span>
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-extrabold leading-tight">{info.name}</h2>
            <p className="text-sm" style={{ color: "var(--dim)" }}>
              {categoryLabel(info.cat)}
              {isBasic && " · elemento básico"}
              {info.generated && " · criado por você"}
              {!info.generated && !isBasic && ` · profundidade ${info.cost}`}
            </p>
          </div>
          <button type="button" aria-label="Fechar detalhes" onClick={props.onClose}
            className="chip flex h-9 w-9 items-center justify-center font-bold">✕</button>
        </div>

        <h3 className="mt-4 text-sm font-extrabold uppercase tracking-wide" style={{ color: "var(--dim)" }}>
          Como você criou
        </h3>
        {isBasic ? (
          <p className="mt-1 text-sm">Um dos 4 elementos iniciais. Todo o resto nasce dele e dos irmãos.</p>
        ) : parents.length === 0 ? (
          <p className="mt-1 text-sm" style={{ color: "var(--dim)" }}>
            Nenhuma receita registrada neste slot ainda.
          </p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {parents.slice(0, 8).map((p, i) => {
              const a = itemInfo(props.save, p.a);
              const b = itemInfo(props.save, p.b);
              return (
                <li key={i} className="flex flex-wrap items-center gap-1.5 text-sm font-semibold">
                  <span className="chip px-2.5 py-1">{a.emoji} {a.name}</span>
                  <span aria-hidden>+</span>
                  <span className="chip px-2.5 py-1">{b.emoji} {b.name}</span>
                  <span aria-hidden>=</span>
                  <span className="chip chip-new px-2.5 py-1">{info.emoji} {info.name}</span>
                </li>
              );
            })}
          </ul>
        )}
        {usage > 0 && (
          <p className="mt-3 text-sm" style={{ color: "var(--dim)" }}>
            Dica: este item participa de {usage.toLocaleString("pt-BR")} combinações do catálogo.
          </p>
        )}

        <div className="mt-5 flex gap-2">
          <button type="button" onClick={props.onAddToBoard}
            className="flex-1 rounded-full py-2.5 font-extrabold"
            style={{ background: "var(--accent)", color: "var(--on-accent)" }}>
            Colocar na área
          </button>
        </div>
      </div>
    </div>
  );
}

function Settings(props: {
  theme: ThemeId;
  onTheme: (t: ThemeId) => void;
  slots: (SaveData | null)[];
  slotUpdated: (string | null)[];
  activeSlot: number;
  onSwitch: (n: number) => void;
  onUpdateSlot: (slot: number, data: SaveData) => void;
  onReset: (n: number) => void;
  onClose: () => void;
  showToast: (msg: string) => void;
  manualRotate: number;
  rotateDir: number;
  onToggleLandscape: () => void;
  onRotateDir: (dir: 90 | -90) => void;
}) {
  const [confirmReset, setConfirmReset] = useState<number | null>(null);
  const [duplicateFrom, setDuplicateFrom] = useState<number | null>(null);
  const [confirmImport, setConfirmImport] = useState<{ slot: number; data: SaveData } | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const importTarget = useRef(1);

  const exportSlot = (n: number) => {
    const data = props.slots[n - 1] ?? freshSave();
    const payload = JSON.stringify(
      { jogo: "∞ Infinity Creator ∞", versao: 1, slot: n, exportadoEm: new Date().toISOString(), data },
      null, 2,
    );
    const url = URL.createObjectURL(new Blob([payload], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `infinity-creator-slot${n}.json`;
    a.click();
    URL.revokeObjectURL(url);
    props.showToast(`Save do slot ${n} exportado`);
  };

  const onImportFile = async (file: File) => {
    try {
      const parsed: unknown = JSON.parse(await file.text());
      const data =
        typeof parsed === "object" && parsed !== null && "data" in parsed
          ? (parsed as { data: unknown }).data
          : parsed;
      if (!isValidSave(data)) {
        props.showToast("Arquivo inválido — não parece um save do Infinity Creator.");
        return;
      }
      setConfirmImport({ slot: importTarget.current, data: repairGeneratedEmojis(data) });
    } catch {
      props.showToast("Não consegui ler esse arquivo.");
    }
  };

  return (
    <div className="modal-wrap fixed inset-0 z-50 flex items-end justify-center sm:items-center" style={{ background: "rgba(0,0,0,0.55)" }}>
      <div
        role="dialog"
        aria-label="Configurações e saves"
        className="settings-dialog max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl p-5 pb-safe sm:rounded-3xl"
        style={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text)" }}
      >
        <div className="flex items-center gap-2">
          <h2 className="flex-1 text-lg font-extrabold">Configurações</h2>
          <button type="button" aria-label="Fechar configurações" onClick={props.onClose}
            className="chip flex h-9 w-9 items-center justify-center font-bold">✕</button>
        </div>

        <h3 className="mt-4 text-sm font-extrabold uppercase tracking-wide" style={{ color: "var(--dim)" }}>Tema</h3>
        <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tema visual">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={props.theme === t.id}
              aria-label={`Tema ${t.label}`}
              onClick={() => props.onTheme(t.id)}
              className="flex items-center gap-2 rounded-2xl px-3 py-2.5 text-left text-sm font-bold"
              style={{
                background: "var(--surface2)",
                border: props.theme === t.id ? "2px solid var(--gold)" : "1px solid var(--border)",
                color: "var(--text)",
              }}
            >
              <span aria-hidden className="h-7 w-7 shrink-0 rounded-full" style={{ background: t.swatch, border: "1px solid var(--border)" }} />
              {t.label}
            </button>
          ))}
        </div>

        <h3 className="mt-6 text-sm font-extrabold uppercase tracking-wide" style={{ color: "var(--dim)" }}>
          Tela e orientação
        </h3>
        <p className="mt-1 text-xs" style={{ color: "var(--dim)" }}>
          Toque em Girar (aqui ou na barra superior) e o jogo gira 90° na
          hora, aqui dentro — aí é só virar o celular de lado. Toque de novo
          pra voltar ao retrato. A tela cheia é só uma tentativa extra pra
          ganhar espaço; o giro não depende dela.
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <button type="button"
            aria-label={props.manualRotate !== 0 ? "Voltar para retrato (desfazer o giro da tela)" : "Girar a tela 90 graus para jogar deitado"}
            aria-pressed={props.manualRotate !== 0}
            onClick={props.onToggleLandscape}
            className="chip px-3 py-2 text-sm font-extrabold"
            style={props.manualRotate !== 0
              ? { background: "var(--accent)", borderColor: "var(--gold)", color: "var(--on-accent)" }
              : undefined}>
            🔄 {props.manualRotate !== 0 ? "Voltar ao retrato" : "Girar agora (90°)"}
          </button>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="Sentido do giro manual">
          <span className="text-xs font-semibold" style={{ color: "var(--dim)" }}>Sentido do giro:</span>
          {([
            { dir: 90 as const, label: "Horário" },
            { dir: -90 as const, label: "Anti-horário" },
          ]).map((o) => (
            <button key={o.dir} type="button" role="radio"
              aria-checked={props.rotateDir === o.dir}
              aria-label={`Giro manual ${o.label.toLowerCase()}`}
              onClick={() => props.onRotateDir(o.dir)}
              className="rounded-full px-2.5 py-1 text-xs font-bold"
              style={{
                background: props.rotateDir === o.dir ? "var(--accent)" : "var(--surface2)",
                color: props.rotateDir === o.dir ? "var(--on-accent)" : "var(--dim)",
                border: "1px solid var(--border)",
              }}>
              {o.label}
            </button>
          ))}
          <span className="text-xs" style={{ color: "var(--dim)" }}>
            (troque se ficar de cabeça pra baixo ao deitar o celular)
          </span>
        </div>

        <h3 className="mt-6 text-sm font-extrabold uppercase tracking-wide" style={{ color: "var(--dim)" }}>
          Saves
        </h3>
        <p className="mt-1 text-xs" style={{ color: "var(--dim)" }}>
          Salvamento automático a cada descoberta. Cada slot é um universo separado.
        </p>
        <div className="mt-2 space-y-2">
          {[1, 2, 3].map((n) => {
            const data = props.slots[n - 1];
            const count = data?.discovered.length ?? 4;
            const updated = props.slotUpdated[n - 1];
            return (
              <div key={n} className="rounded-2xl p-3"
                style={{ background: "var(--surface2)", border: n === props.activeSlot ? "2px solid var(--accent)" : "1px solid var(--border)" }}>
                <div className="flex items-baseline gap-2">
                  <span className="font-extrabold">Slot {n}</span>
                  {n === props.activeSlot && (
                    <span className="rounded-full px-2 py-0.5 text-[11px] font-extrabold"
                      style={{ background: "var(--accent)", color: "var(--on-accent)" }}>jogando</span>
                  )}
                  <span className="flex-1 text-right text-xs" style={{ color: "var(--dim)" }}>
                    {count.toLocaleString("pt-BR")} itens
                    {updated && <> · salvo {new Date(updated).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</>}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {n !== props.activeSlot && (
                    <button type="button" aria-label={`Jogar no slot ${n}`} onClick={() => props.onSwitch(n)}
                      className="rounded-full px-3 py-1.5 text-sm font-extrabold"
                      style={{ background: "var(--accent)", color: "var(--on-accent)" }}>
                      Jogar
                    </button>
                  )}
                  <button type="button" aria-label={`Exportar save do slot ${n}`} onClick={() => exportSlot(n)}
                    className="chip px-3 py-1.5 text-sm font-bold">Exportar</button>
                  <button type="button" aria-label={`Importar save para o slot ${n}`}
                    onClick={() => { importTarget.current = n; fileRef.current?.click(); }}
                    className="chip px-3 py-1.5 text-sm font-bold">Importar</button>
                  <button type="button" aria-label={`Duplicar slot ${n} para outro slot`}
                    onClick={() => setDuplicateFrom(duplicateFrom === n ? null : n)}
                    className="chip px-3 py-1.5 text-sm font-bold">Duplicar</button>
                  <button type="button" aria-label={`Resetar slot ${n}`}
                    onClick={() => setConfirmReset(confirmReset === n ? null : n)}
                    className="chip px-3 py-1.5 text-sm font-bold" style={{ color: "var(--accent)" }}>Resetar</button>
                </div>
                {duplicateFrom === n && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-sm" role="status">
                    <span className="font-semibold">Copiar por cima de:</span>
                    {[1, 2, 3].filter((t) => t !== n).map((t) => (
                      <button key={t} type="button" aria-label={`Duplicar slot ${n} por cima do slot ${t}`}
                        className="chip px-3 py-1.5 font-bold"
                        onClick={() => {
                          props.onUpdateSlot(t, JSON.parse(JSON.stringify(data ?? freshSave())) as SaveData);
                          setDuplicateFrom(null);
                          props.showToast(`Slot ${n} duplicado para o slot ${t}`);
                        }}>
                        Slot {t}
                      </button>
                    ))}
                    <button type="button" className="px-2 font-bold" style={{ color: "var(--dim)" }}
                      onClick={() => setDuplicateFrom(null)}>Cancelar</button>
                  </div>
                )}
                {confirmReset === n && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-sm" role="alert">
                    <span className="font-semibold">Apagar tudo do slot {n} e recomeçar do zero?</span>
                    <button type="button" aria-label={`Confirmar reset do slot ${n}`}
                      className="rounded-full px-3 py-1.5 font-extrabold"
                      style={{ background: "var(--accent)", color: "var(--on-accent)" }}
                      onClick={() => { props.onReset(n); setConfirmReset(null); }}>
                      Sim, resetar
                    </button>
                    <button type="button" className="px-2 font-bold" style={{ color: "var(--dim)" }}
                      onClick={() => setConfirmReset(null)}>Cancelar</button>
                  </div>
                )}
                {confirmImport?.slot === n && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-sm" role="alert">
                    <span className="font-semibold">
                      Importar por cima do slot {n}? O arquivo tem {confirmImport.data.discovered.length.toLocaleString("pt-BR")} itens.
                    </span>
                    <button type="button" aria-label={`Confirmar importação para o slot ${n}`}
                      className="rounded-full px-3 py-1.5 font-extrabold"
                      style={{ background: "var(--accent)", color: "var(--on-accent)" }}
                      onClick={() => {
                        props.onUpdateSlot(n, confirmImport.data);
                        setConfirmImport(null);
                        props.showToast(`Save importado para o slot ${n}`);
                      }}>
                      Sim, importar
                    </button>
                    <button type="button" className="px-2 font-bold" style={{ color: "var(--dim)" }}
                      onClick={() => setConfirmImport(null)}>Cancelar</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          aria-label="Arquivo de save para importar"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void onImportFile(file);
            e.target.value = "";
          }}
        />

        <h3 className="mt-6 text-sm font-extrabold uppercase tracking-wide" style={{ color: "var(--dim)" }}>
          Como jogar
        </h3>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
          <li>Arraste um item sobre outro na área pra combinar — é o único jeito de fundir.</li>
          <li>Toque num item da coleção pra colocar ele na área.</li>
          <li>Toque num item da área pra selecionar (detalhes, duplicar, remover). Toque duplo duplica.</li>
          <li>Toque longo mostra como você criou o item.</li>
          <li>Par que não existe no catálogo gera um item novo, só seu — e fica guardado no save.</li>
          <li>Pra jogar deitado, toque no botão 🔄 Girar da barra superior: o jogo gira 90° na hora, aqui dentro, e aí você vira o celular de lado. Toque em Retrato pra voltar. Girado, a coleção vai pra lateral e nada se perde.</li>
        </ul>

        <h3 className="mt-6 text-sm font-extrabold uppercase tracking-wide" style={{ color: "var(--dim)" }}>
          Sobre
        </h3>
        <p className="mt-1 text-sm" style={{ color: "var(--dim)" }}>
          Catálogo curado em português com {CATALOG_SIZE.toLocaleString("pt-BR")} itens e{" "}
          {RECIPE_COUNT.toLocaleString("pt-BR")} receitas, adaptado do dataset comunitário aberto{" "}
          <a href="https://github.com/expitau/InfiniteCraftWiki" target="_blank" rel="noreferrer"
            className="font-semibold underline" style={{ color: "var(--accent2)" }}>
            InfiniteCraftWiki
          </a>{" "}
          (licença MIT, © 2025 Nathan DSilva), inspirado no Infinite Craft de Neal Agarwal.
          O ramo Brasil e as combinações geradas são criação própria deste jogo.
        </p>
      </div>
    </div>
  );
}
