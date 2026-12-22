// Modais do ∞ Infinity Creator ∞ v2.6: Detalhes (ingredientes clicáveis + multi-categorias + direcional),
// Dica Inteligente (Geral / Brasil / Desafio do Dia), 50 Conquistas e Configurações.
// Created by Mlos
import { useRef, useState } from "react";
import {
  ACHIEVEMENT_GROUPS,
  BASICS,
  CATALOG_SIZE,
  RECIPE_COUNT,
  catalogItem,
  catalogUsage,
  categoryLabel,
  computeAchievements,
  freshSave,
  isValidSave,
  itemInfo,
  knownParents,
  migrateSave,
  type AchievementGroup,
  type HintMode,
  type ItemId,
  type ItemInfo,
  type SaveData,
  type SmartHint,
} from "../game";
import type { DiscoveryMode } from "../storage";

export const THEMES = [
  { id: "vermelho", label: "Dark cósmico vermelho", swatch: "linear-gradient(135deg,#2a0a0e,#ff3b30)" },
  { id: "roxo", label: "Dark cósmico roxo e azul", swatch: "linear-gradient(135deg,#150b33,#38bdf8)" },
  { id: "alquimia", label: "Dark alquimia verde e dourado", swatch: "linear-gradient(135deg,#0c2412,#d4af37)" },
  { id: "claro", label: "Claro minimalista", swatch: "linear-gradient(135deg,#ffffff,#dfe3ea)" },
] as const;

// ---------- Modal: Detalhes do Item ----------

export function ItemDetailModal({
  save,
  id,
  isHidden,
  onSelectItem,
  onToggleHide,
  onAddToBoard,
  onClose,
}: {
  save: SaveData;
  id: ItemId;
  isHidden: boolean;
  onSelectItem?: (id: ItemId) => void;
  onToggleHide: () => void;
  onAddToBoard: () => void;
  onClose: () => void;
}) {
  const info = itemInfo(save, id);
  const parents = knownParents(save, id);
  const usage = catalogUsage(id);
  const isBasic = typeof id === "number" && BASICS.includes(id);

  return (
    <div
      className="modal-wrap fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      style={{ background: "rgba(0,0,0,0.58)" }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-label={`Detalhes de ${info.name}`}
        className="item-detail pop-in max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl p-5 sm:rounded-3xl"
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          color: "var(--text)",
        }}
      >
        <div className="flex items-start gap-3">
          <span className="text-5xl leading-none" aria-hidden="true">
            {info.emoji}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-extrabold leading-tight">{info.name}</h2>
            <p className="mt-0.5 text-sm" style={{ color: "var(--dim)" }}>
              {info.cats.map(categoryLabel).join(" · ")}
              {isBasic && " · elemento básico"}
              {info.generated && " · 🌟 criação orgânica única"}
              {!info.generated && !isBasic && ` · profundidade ${info.cost}`}
            </p>
          </div>
          <button
            type="button"
            aria-label="Fechar detalhes"
            onClick={onClose}
            className="chip flex h-9 w-9 items-center justify-center font-bold"
          >
            ✕
          </button>
        </div>

        <h3
          className="mt-4 text-xs font-extrabold uppercase tracking-wider"
          style={{ color: "var(--dim)" }}
        >
          Como você criou
        </h3>
        {isBasic ? (
          <p className="mt-1 text-sm">
            Um dos 4 elementos iniciais. Todo o universo nasce a partir dele.
          </p>
        ) : parents.length === 0 ? (
          <p className="mt-1 text-sm" style={{ color: "var(--dim)" }}>
            Nenhuma receita registrada neste slot ainda.
          </p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {parents.slice(0, 10).map((p, idx) => {
              const pa = itemInfo(save, p.a);
              const pb = itemInfo(save, p.b);
              return (
                <li
                  key={idx}
                  className="flex flex-wrap items-center gap-1.5 text-sm font-semibold"
                >
                  <button
                    type="button"
                    title={`Ver detalhes de ${pa.name}`}
                    onClick={() => onSelectItem?.(p.a)}
                    className="chip px-2.5 py-1 hover:opacity-90"
                  >
                    {pa.emoji} {pa.name}
                  </button>
                  <span
                    aria-hidden="true"
                    title={p.directed ? "Fusão direcional (a ordem importa!)" : "Fusão simétrica"}
                    style={p.directed ? { color: "var(--gold)", fontWeight: 800 } : undefined}
                  >
                    {p.directed ? "→" : "+"}
                  </span>
                  <button
                    type="button"
                    title={`Ver detalhes de ${pb.name}`}
                    onClick={() => onSelectItem?.(p.b)}
                    className="chip px-2.5 py-1 hover:opacity-90"
                  >
                    {pb.emoji} {pb.name}
                  </button>
                  <span aria-hidden="true">=</span>
                  <span className="chip chip-new px-2.5 py-1">
                    {info.emoji} {info.name}
                  </span>
                </li>
              );
            })}
          </ul>
        )}

        {usage > 0 && (
          <p className="mt-3 text-sm" style={{ color: "var(--dim)" }}>
            💡 Este item participa de{" "}
            <strong style={{ color: "var(--text)" }}>
              {usage.toLocaleString("pt-BR")}
            </strong>{" "}
            combinações do catálogo.
          </p>
        )}

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onAddToBoard}
            className="flex-1 rounded-full py-2.5 font-extrabold"
            style={{ background: "var(--accent)", color: "var(--on-accent)" }}
          >
            Colocar na área
          </button>
          {!isBasic && (
            <button
              type="button"
              onClick={onToggleHide}
              className="chip px-4 py-2.5 text-sm font-bold"
            >
              {isHidden ? "Restaurar na coleção" : "Ocultar"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------- Modal: Dica Inteligente ----------

export function HintModal({
  hint,
  hintMode,
  dailyItem,
  revealFull,
  onRevealFull,
  onChangeMode,
  onPlacePair,
  onClose,
}: {
  hint: SmartHint | null;
  hintMode: HintMode;
  dailyItem: ItemInfo;
  revealFull: boolean;
  onRevealFull: () => void;
  onChangeMode: (m: HintMode) => void;
  onPlacePair: (a: number, b: number, directed: boolean) => void;
  onClose: () => void;
}) {
  const itemA = hint ? catalogItem(hint.a) : null;
  const itemB = hint ? catalogItem(hint.b) : null;

  const modes: { id: HintMode; label: string }[] = [
    { id: "general", label: "✨ Geral" },
    { id: "brasil", label: "🇧🇷 Brasil" },
    { id: "daily", label: "🎯 Desafio" },
  ];

  return (
    <div
      className="modal-wrap fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      style={{ background: "rgba(0,0,0,0.58)" }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-label="Dica inteligente"
        className="item-detail pop-in w-full max-w-md rounded-t-3xl p-5 sm:rounded-3xl"
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          color: "var(--text)",
        }}
      >
        <div className="flex items-center gap-2">
          <span className="text-2xl" aria-hidden="true">
            💡
          </span>
          <h2 className="flex-1 text-lg font-extrabold">Dica Inteligente</h2>
          <button
            type="button"
            aria-label="Fechar dica"
            onClick={onClose}
            className="chip flex h-9 w-9 items-center justify-center font-bold"
          >
            ✕
          </button>
        </div>

        <div
          className="mt-3 grid grid-cols-3 gap-1 rounded-2xl p-1"
          style={{ background: "var(--surface2)" }}
          role="tablist"
          aria-label="Modo da dica"
        >
          {modes.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={hintMode === m.id}
              onClick={() => onChangeMode(m.id)}
              className="rounded-xl px-2 py-1.5 text-xs font-extrabold transition-colors"
              style={{
                background: hintMode === m.id ? "var(--accent)" : "transparent",
                color: hintMode === m.id ? "var(--on-accent)" : "var(--dim)",
              }}
            >
              {m.label}
            </button>
          ))}
        </div>

        {!hint || !itemA || !itemB ? (
          <p className="mt-4 text-sm" style={{ color: "var(--dim)" }}>
            Incrível! Você já descobriu todas as combinações disponíveis com sua coleção atual!
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {hint.hintMode === "daily" && hint.stepsToTarget !== undefined && (
              <div
                className="rounded-xl px-3 py-2 text-xs font-bold"
                style={{
                  background: "color-mix(in srgb, var(--gold) 15%, var(--surface2))",
                  border: "1px solid var(--gold)",
                  color: "var(--gold)",
                }}
              >
                🎯 Rumo ao Desafio do Dia ({dailyItem.emoji} {dailyItem.name}): faltam{" "}
                <strong style={{ color: "var(--text)" }}>
                  {hint.stepsToTarget} {hint.stepsToTarget === 1 ? "passo" : "passos"}
                </strong>
                ! Faça esta fusão agora para avançar.
              </div>
            )}
            {hint.brasilMode === "two-step" && hint.brasilTarget !== undefined && (
              <div
                className="rounded-xl px-3 py-2 text-xs font-bold"
                style={{
                  background: "color-mix(in srgb, var(--gold) 15%, var(--surface2))",
                  border: "1px solid var(--gold)",
                  color: "var(--gold)",
                }}
              >
                🇧🇷 Rumo ao Ramo Brasil (1 passo antes): esta fusão libera o ingrediente para criar{" "}
                <strong style={{ color: "var(--text)" }}>
                  {catalogItem(hint.brasilTarget).emoji} ???
                </strong>{" "}
                em seguida!
              </div>
            )}
            {hint.brasilMode === "fallback" && (
              <div
                className="rounded-xl px-3 py-2 text-xs font-semibold"
                style={{
                  background: "var(--surface2)",
                  border: "1px solid var(--border)",
                  color: "var(--dim)",
                }}
              >
                Sem receita Brasil em 1–2 passos com seus itens atuais — sugestão geral:
              </div>
            )}
            <p className="text-sm" style={{ color: "var(--dim)" }}>
              Existe uma receita inédita pronta para você fazer na categoria{" "}
              <strong style={{ color: "var(--gold)" }}>
                {categoryLabel(hint.resultCat)}
              </strong>
              :
            </p>

            {hint.directed && (
              <p className="text-xs font-bold" style={{ color: "var(--gold)" }}>
                ➡️ Fusão direcional: a ordem importa! Arraste o 1º item sobre o 2º.
              </p>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl p-4" style={{ background: "var(--surface2)", border: "1px solid var(--border)" }}>
              <span className="chip px-3 py-1.5 text-sm font-bold">
                {itemA.emoji} {itemA.name}
              </span>
              <span className="font-extrabold" style={hint.directed ? { color: "var(--gold)" } : undefined}>
                {hint.directed ? "→" : "+"}
              </span>
              {revealFull ? (
                <span className="chip px-3 py-1.5 text-sm font-bold">
                  {itemB.emoji} {itemB.name}
                </span>
              ) : (
                <span
                  className="chip px-3 py-1.5 text-sm font-bold"
                  style={{ borderStyle: "dashed", color: "var(--dim)" }}
                >
                  ❓ Outro item seu
                </span>
              )}
              <span className="font-extrabold">=</span>
              <span className="chip chip-new px-3 py-1.5 text-sm font-bold">
                ✨ ???
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {!revealFull ? (
                <button
                  type="button"
                  onClick={onRevealFull}
                  className="chip flex-1 py-2.5 text-sm font-extrabold"
                >
                  Revelar 2º item
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onPlacePair(hint.a, hint.b, hint.directed);
                    onClose();
                  }}
                  className="flex-1 rounded-full py-2.5 text-sm font-extrabold"
                  style={{ background: "var(--accent)", color: "var(--on-accent)" }}
                >
                  Colocar os dois na área
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- Modal: Conquistas (50 com abas por grupo) ----------

export function AchievementsModal({
  save,
  onClose,
}: {
  save: SaveData;
  onClose: () => void;
}) {
  const [groupFilter, setGroupFilter] = useState<AchievementGroup | "todas">("todas");
  const [statusFilter, setStatusFilter] = useState<"todas" | "pendentes" | "feitas">("todas");
  const allList = computeAchievements(save);
  const unlocked = allList.filter((a) => a.unlocked).length;
  const groupList =
    groupFilter === "todas"
      ? allList
      : allList.filter((a) => a.group === groupFilter);

  const pendingList = groupList
    .filter((a) => !a.unlocked)
    .sort((a, b) => b.progress / b.target - a.progress / a.target);
  const doneList = groupList.filter((a) => a.unlocked);

  const renderAchCard = (ach: (typeof allList)[number]) => {
    const pct = Math.round((ach.progress / ach.target) * 100);
    return (
      <div
        key={ach.id}
        className="flex items-center gap-3 rounded-2xl p-3"
        style={{
          background: "var(--surface2)",
          border: ach.unlocked
            ? "1.5px solid var(--gold)"
            : "1px solid var(--border)",
          opacity: ach.unlocked ? 1 : 0.85,
        }}
      >
        <span className="text-3xl leading-none" aria-hidden="true">
          {ach.emoji}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-sm">{ach.title}</span>
            {ach.unlocked && (
              <span
                className="rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase"
                style={{ background: "var(--gold)", color: "#1c1200" }}
              >
                Desbloqueada
              </span>
            )}
          </div>
          <p className="text-xs mt-0.5" style={{ color: "var(--dim)" }}>
            {ach.desc}
          </p>
          <div
            className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full"
            style={{ background: "var(--surface)" }}
          >
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${pct}%`,
                background: ach.unlocked ? "var(--gold)" : "var(--accent)",
              }}
            />
          </div>
        </div>
        <span className="text-xs font-bold" style={{ color: "var(--dim)" }}>
          {ach.progress}/{ach.target}
        </span>
      </div>
    );
  };

  return (
    <div
      className="modal-wrap fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      style={{ background: "rgba(0,0,0,0.58)" }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-label="Conquistas"
        className="settings-dialog pop-in max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl p-5 sm:rounded-3xl"
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          color: "var(--text)",
        }}
      >
        <div className="flex items-center gap-2">
          <span className="text-2xl" aria-hidden="true">
            🏆
          </span>
          <h2 className="flex-1 text-lg font-extrabold">
            Conquistas ({unlocked}/{allList.length})
          </h2>
          <button
            type="button"
            aria-label="Fechar conquistas"
            onClick={onClose}
            className="chip flex h-9 w-9 items-center justify-center font-bold"
          >
            ✕
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setGroupFilter("todas")}
            className="rounded-full px-2.5 py-1 text-xs font-extrabold"
            style={{
              background: groupFilter === "todas" ? "var(--accent)" : "var(--surface2)",
              color: groupFilter === "todas" ? "var(--on-accent)" : "var(--dim)",
              border: "1px solid var(--border)",
            }}
          >
            Todas · {unlocked}/{allList.length}
          </button>
          {ACHIEVEMENT_GROUPS.map((g) => {
            const gItems = allList.filter((a) => a.group === g.id);
            const gDone = gItems.filter((a) => a.unlocked).length;
            const active = groupFilter === g.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setGroupFilter(g.id)}
                className="rounded-full px-2.5 py-1 text-xs font-extrabold"
                style={{
                  background: active ? "var(--accent)" : "var(--surface2)",
                  color: active ? "var(--on-accent)" : "var(--dim)",
                  border: "1px solid var(--border)",
                }}
              >
                {g.emoji} {g.label} · {gDone}/{gItems.length}
              </button>
            );
          })}
        </div>

        {/* Filtro rápido de status: separa Em andamento vs Desbloqueadas */}
        <div className="mt-2.5 flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por status">
          {(
            [
              { id: "todas", label: `Todas (${groupList.length})` },
              { id: "pendentes", label: `Em andamento (${pendingList.length})` },
              { id: "feitas", label: `Desbloqueadas (${doneList.length})` },
            ] as const
          ).map((st) => {
            const act = statusFilter === st.id;
            return (
              <button
                key={st.id}
                type="button"
                aria-pressed={act}
                onClick={() => setStatusFilter(st.id)}
                className="rounded-full px-2.5 py-1 text-[11px] font-extrabold"
                style={{
                  background: act ? "var(--surface2)" : "transparent",
                  color: act ? "var(--gold)" : "var(--dim)",
                  border: act ? "1.5px solid var(--gold)" : "1px solid var(--border)",
                }}
              >
                {act ? `✓ ${st.label}` : st.label}
              </button>
            );
          })}
        </div>

        <div className="mt-4 space-y-2.5">
          {(statusFilter === "todas" || statusFilter === "pendentes") && (
            <>
              {statusFilter === "todas" && pendingList.length > 0 && (
                <div className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: "var(--dim)" }}>
                  Em andamento ({pendingList.length})
                </div>
              )}
              {pendingList.map(renderAchCard)}
            </>
          )}

          {(statusFilter === "todas" || statusFilter === "feitas") && doneList.length > 0 && (
            <>
              {statusFilter === "todas" && (
                <div className="pt-2 text-[11px] font-extrabold uppercase tracking-wider" style={{ color: "var(--gold)" }}>
                  🏆 Desbloqueadas ({doneList.length})
                </div>
              )}
              {doneList.map(renderAchCard)}
            </>
          )}

          {statusFilter === "pendentes" && pendingList.length === 0 && (
            <p className="py-6 text-center text-sm" style={{ color: "var(--dim)" }}>
              🎉 Todas as conquistas deste grupo foram desbloqueadas!
            </p>
          )}
          {statusFilter === "feitas" && doneList.length === 0 && (
            <p className="py-6 text-center text-sm" style={{ color: "var(--dim)" }}>
              Nenhuma conquista desbloqueada neste grupo ainda.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------- Modal: Configurações e Saves ----------

export function SettingsModal({
  theme,
  onTheme,
  muted,
  onToggleMute,
  discoveryMode,
  onDiscoveryMode,
  slots,
  slotUpdated,
  activeSlot,
  onSwitch,
  onUpdateSlot,
  onReset,
  onClose,
  showToast,
}: {
  theme: string;
  onTheme: (t: string) => void;
  muted: boolean;
  onToggleMute: () => void;
  discoveryMode: DiscoveryMode;
  onDiscoveryMode: (m: DiscoveryMode) => void;
  slots: (SaveData | null)[];
  slotUpdated: (string | null)[];
  activeSlot: number;
  onSwitch: (slot: number) => void;
  onUpdateSlot: (slot: number, data: SaveData) => void;
  onReset: (slot: number) => void;
  onClose: () => void;
  showToast: (msg: string) => void;
}) {
  const [confirmReset, setConfirmReset] = useState<number | null>(null);
  const [dupFrom, setDupFrom] = useState<number | null>(null);
  const [pendingImport, setPendingImport] = useState<{ slot: number; data: SaveData } | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const importSlotRef = useRef(1);

  const exportSlot = (slot: number) => {
    const data = slots[slot - 1] ?? freshSave();
    const json = JSON.stringify(
      {
        jogo: "∞ Infinity Creator ∞",
        versao: "2.6",
        slot,
        exportadoEm: new Date().toISOString(),
        data,
      },
      null,
      2,
    );
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `infinity-creator-slot${slot}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Save do slot ${slot} exportado!`);
  };

  const handleImportFile = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text());
      const payload =
        typeof parsed === "object" && parsed !== null && "data" in parsed
          ? parsed.data
          : parsed;
      if (!isValidSave(payload)) {
        showToast("Arquivo inválido — não parece um save do Infinity Creator.");
        return;
      }
      setPendingImport({ slot: importSlotRef.current, data: migrateSave(payload) });
    } catch {
      showToast("Não consegui ler esse arquivo JSON.");
    }
  };

  return (
    <div
      className="modal-wrap fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      style={{ background: "rgba(0,0,0,0.58)" }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-label="Configurações e saves"
        className="settings-dialog pop-in max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl p-5 sm:rounded-3xl"
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          color: "var(--text)",
        }}
      >
        <div className="flex items-center gap-2">
          <h2 className="flex-1 text-lg font-extrabold">Configurações</h2>
          <button
            type="button"
            aria-label="Fechar configurações"
            onClick={onClose}
            className="chip flex h-9 w-9 items-center justify-center font-bold"
          >
            ✕
          </button>
        </div>

        {/* Preferências v2 */}
        <h3 className="mt-4 text-xs font-extrabold uppercase tracking-wider" style={{ color: "var(--dim)" }}>
          Experiência v2.6
        </h3>
        <div className="mt-2 space-y-2">
          <div className="flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5" style={{ background: "var(--surface2)", border: "1px solid var(--border)" }}>
            <div>
              <div className="text-sm font-bold">Efeitos sonoros (Web Audio)</div>
              <div className="text-xs" style={{ color: "var(--dim)" }}>
                Pop progressivo, descoberta, exclusão e sem reação
              </div>
            </div>
            <button
              type="button"
              aria-pressed={!muted}
              onClick={onToggleMute}
              className="rounded-full px-3.5 py-1.5 text-xs font-extrabold"
              style={{
                background: !muted ? "var(--accent)" : "var(--surface)",
                color: !muted ? "var(--on-accent)" : "var(--dim)",
                border: !muted ? "2px solid var(--gold)" : "1px solid var(--border)",
                boxShadow: !muted
                  ? "0 0 0 2px color-mix(in srgb, var(--gold) 28%, transparent)"
                  : "none",
              }}
            >
              {muted ? "🔇 Mudo" : "✓ 🔊 Ligado"}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5" style={{ background: "var(--surface2)", border: "1px solid var(--border)" }}>
            <div>
              <div className="text-sm font-bold">Alerta de nova descoberta</div>
              <div className="text-xs" style={{ color: "var(--dim)" }}>
                Rápido mantém o ritmo sem travar a tela
              </div>
            </div>
            <div className="flex shrink-0 gap-1.5">
              {(["quick", "fullscreen"] as const).map((mode) => {
                const act = discoveryMode === mode;
                const modeLabel = mode === "quick" ? "Rápido" : "Tela cheia";
                return (
                  <button
                    key={mode}
                    type="button"
                    data-discovery-mode={mode}
                    aria-label={`Modo descoberta ${modeLabel}`}
                    aria-pressed={act}
                    onClick={() => onDiscoveryMode(mode)}
                    className="shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-extrabold"
                    style={{
                      background: act ? "var(--accent)" : "var(--surface)",
                      color: act ? "var(--on-accent)" : "var(--dim)",
                      border: act ? "2px solid var(--gold)" : "1px solid var(--border)",
                      boxShadow: act
                        ? "0 0 0 2px color-mix(in srgb, var(--gold) 28%, transparent)"
                        : "none",
                    }}
                  >
                    {act ? "✓ " : ""}
                    {modeLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Temas */}
        <h3 className="mt-5 text-xs font-extrabold uppercase tracking-wider" style={{ color: "var(--dim)" }}>
          Tema visual
        </h3>
        <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tema visual">
          {THEMES.map((t) => {
            const act = theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={act}
                onClick={() => onTheme(t.id)}
                className="flex items-center gap-2 rounded-2xl px-3 py-2.5 text-left text-sm font-bold"
                style={{
                  background: "var(--surface2)",
                  border: act ? "2px solid var(--gold)" : "1px solid var(--border)",
                  boxShadow: act
                    ? "0 0 0 2px color-mix(in srgb, var(--gold) 24%, transparent)"
                    : "none",
                  color: "var(--text)",
                }}
              >
                <span
                  aria-hidden="true"
                  className="h-7 w-7 shrink-0 rounded-full"
                  style={{ background: t.swatch, border: "1px solid var(--border)" }}
                />
                <span className="flex-1 text-xs leading-tight sm:text-sm">{t.label}</span>
                {act && (
                  <span className="text-xs font-extrabold" style={{ color: "var(--gold)" }}>
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Saves */}
        <h3 className="mt-5 text-xs font-extrabold uppercase tracking-wider" style={{ color: "var(--dim)" }}>
          Slots de Save (compatíveis com v1)
        </h3>
        <p className="mt-1 text-xs" style={{ color: "var(--dim)" }}>
          Salvamento automático neste navegador. Exporte o JSON para levar seu progresso para outro aparelho.
        </p>
        <div className="mt-2 space-y-2">
          {[1, 2, 3].map((slot) => {
            const s = slots[slot - 1];
            const count = s?.discovered.length ?? 4;
            const upd = slotUpdated[slot - 1];
            return (
              <div
                key={slot}
                className="rounded-2xl p-3"
                style={{
                  background: "var(--surface2)",
                  border: slot === activeSlot ? "2px solid var(--accent)" : "1px solid var(--border)",
                }}
              >
                <div className="flex items-baseline gap-2">
                  <span className="font-extrabold">Slot {slot}</span>
                  {slot === activeSlot && (
                    <span
                      className="rounded-full px-2 py-0.5 text-[11px] font-extrabold"
                      style={{ background: "var(--accent)", color: "var(--on-accent)" }}
                    >
                      jogando
                    </span>
                  )}
                  <span className="flex-1 text-right text-xs" style={{ color: "var(--dim)" }}>
                    {count.toLocaleString("pt-BR")} itens
                    {upd &&
                      ` · ${new Date(upd).toLocaleString("pt-BR", {
                        day: "2-digit",
                        month: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}`}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {slot !== activeSlot && (
                    <button
                      type="button"
                      onClick={() => onSwitch(slot)}
                      className="rounded-full px-3 py-1.5 text-sm font-extrabold"
                      style={{ background: "var(--accent)", color: "var(--on-accent)" }}
                    >
                      Jogar
                    </button>
                  )}
                  <button type="button" onClick={() => exportSlot(slot)} className="chip px-3 py-1.5 text-xs font-bold">
                    Exportar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      importSlotRef.current = slot;
                      fileRef.current?.click();
                    }}
                    className="chip px-3 py-1.5 text-xs font-bold"
                  >
                    Importar
                  </button>
                  <button
                    type="button"
                    onClick={() => setDupFrom(dupFrom === slot ? null : slot)}
                    className="chip px-3 py-1.5 text-xs font-bold"
                  >
                    Duplicar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(confirmReset === slot ? null : slot)}
                    className="chip px-3 py-1.5 text-xs font-bold"
                    style={{ color: "var(--accent)" }}
                  >
                    Resetar
                  </button>
                </div>

                {dupFrom === slot && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="font-semibold">Copiar por cima de:</span>
                    {[1, 2, 3]
                      .filter((x) => x !== slot)
                      .map((target) => (
                        <button
                          key={target}
                          type="button"
                          className="chip px-3 py-1 font-bold"
                          onClick={() => {
                            onUpdateSlot(target, JSON.parse(JSON.stringify(s ?? freshSave())));
                            setDupFrom(null);
                            showToast(`Slot ${slot} duplicado para o slot ${target}!`);
                          }}
                        >
                          Slot {target}
                        </button>
                      ))}
                    <button type="button" onClick={() => setDupFrom(null)} style={{ color: "var(--dim)" }} className="px-2 font-bold">
                      Cancelar
                    </button>
                  </div>
                )}

                {confirmReset === slot && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs" role="alert">
                    <span className="font-semibold">Apagar tudo do slot {slot}?</span>
                    <button
                      type="button"
                      className="rounded-full px-3 py-1 font-extrabold"
                      style={{ background: "var(--accent)", color: "var(--on-accent)" }}
                      onClick={() => {
                        onReset(slot);
                        setConfirmReset(null);
                      }}
                    >
                      Sim, resetar
                    </button>
                    <button type="button" onClick={() => setConfirmReset(null)} style={{ color: "var(--dim)" }} className="px-2 font-bold">
                      Cancelar
                    </button>
                  </div>
                )}

                {pendingImport?.slot === slot && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs" role="alert">
                    <span className="font-semibold">
                      Importar ({pendingImport.data.discovered.length.toLocaleString("pt-BR")} itens) por cima do slot {slot}?
                    </span>
                    <button
                      type="button"
                      className="rounded-full px-3 py-1 font-extrabold"
                      style={{ background: "var(--accent)", color: "var(--on-accent)" }}
                      onClick={() => {
                        onUpdateSlot(slot, pendingImport.data);
                        setPendingImport(null);
                        showToast(`Save importado no slot ${slot}!`);
                      }}
                    >
                      Sim, importar
                    </button>
                    <button type="button" onClick={() => setPendingImport(null)} style={{ color: "var(--dim)" }} className="px-2 font-bold">
                      Cancelar
                    </button>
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
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleImportFile(f);
            e.target.value = "";
          }}
        />

        {/* Controles */}
        <h3 className="mt-5 text-xs font-extrabold uppercase tracking-wider" style={{ color: "var(--dim)" }}>
          Controles & Atalhos (PC e Celular)
        </h3>
        <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs leading-relaxed" style={{ color: "var(--dim)" }}>
          <li><strong style={{ color: "var(--text)" }}>Arrastar da Coleção:</strong> puxe direto pra área (ou solte em cima de outro item pra fundir em 1 movimento) — toque rápido joga no centro.</li>
          <li><strong style={{ color: "var(--text)" }}>Apagar rápido:</strong> botão direito no chip (PC), tecla Delete, ou arraste o chip de volta para a barra da Coleção.</li>
          <li><strong style={{ color: "var(--text)" }}>Duplicar:</strong> duplo clique/toque no chip ou <kbd>Shift</kbd> + arrastar.</li>
          <li><strong style={{ color: "var(--text)" }}>Zoom & Câmera:</strong> roda do mouse ou pinça com 2 dedos para zoom; botão do meio, setas ou arrastar o fundo (mobile) para mover; duplo clique no fundo reseta o zoom.</li>
          <li><strong style={{ color: "var(--text)" }}>Seleção múltipla & Undo:</strong> arraste no vazio no PC para selecionar vários chips (<kbd>Ctrl+C</kbd>/<kbd>Ctrl+V</kbd>, <kbd>Delete</kbd>) e <kbd>Ctrl+Z</kbd> para desfazer.</li>
          <li><strong style={{ color: "var(--text)" }}>Busca instantânea:</strong> comece a digitar qualquer letra ou <kbd>Ctrl+F</kbd>; <kbd>Esc</kbd> limpa/fecha.</li>
          <li><strong style={{ color: "var(--text)" }}>Fusão Direcional (A → B):</strong> a ordem importa! Em pares especiais, arrastar A sobre B dá um resultado diferente de B sobre A (procure pelo aviso <em>🔄 Par Espelho!</em>).</li>
          <li><strong style={{ color: "var(--text)" }}>Fusões Orgânicas:</strong> fora do catálogo, o motor cruza os temas reais dos itens (sem empilhar nomes sem sentido).</li>
        </ul>

        {/* Sobre */}
        <h3 className="mt-5 text-xs font-extrabold uppercase tracking-wider" style={{ color: "var(--dim)" }}>
          Sobre
        </h3>
        <p className="mt-1 text-xs leading-relaxed" style={{ color: "var(--dim)" }}>
          Catálogo curado em português com {CATALOG_SIZE.toLocaleString("pt-BR")} itens e{" "}
          {RECIPE_COUNT.toLocaleString("pt-BR")} receitas, adaptado do dataset comunitário{" "}
          <a
            href="https://github.com/expitau/InfiniteCraftWiki"
            target="_blank"
            rel="noreferrer"
            className="font-semibold underline"
            style={{ color: "var(--accent2)" }}
          >
            InfiniteCraftWiki
          </a>{" "}
          (MIT), inspirado no Infinite Craft de Neal Agarwal. Ramo Brasil, Ramo Murim &amp; Cultivo, fusão direcional, motor orgânico e curadoria v2.4 são criação própria deste projeto.
        </p>
        <p className="mt-2 text-xs font-extrabold italic" style={{ color: "var(--gold)" }}>
          *Created by Mlos*
        </p>
      </div>
    </div>
  );
}
