import { defineAction, z, type ActionsModule } from "@hatch/space-sdk";
import { eq } from "drizzle-orm";
import * as schema from "./schema";

// O progresso de cada slot é um JSON opaco para o servidor: o cliente é dono
// do formato (coleção, receitas, cache de gerados, área de combinação) e o
// servidor só persiste, devolve e apaga. Limite generoso: uma coleção de
// milhares de itens com cache cabe folgada em 4 MB de texto.
const MAX_SAVE_CHARS = 4_000_000;
const slotSchema = z.number().int().min(1).max(3);
const saveDataSchema = z.string().max(MAX_SAVE_CHARS);

export const Actions = {
  getState: defineAction({
    description:
      "Devolve os 3 slots de save (JSON de progresso ou null se nunca jogado) e as configurações salvas (tema e slot ativo).",
    request: z.object({}),
    response: z.object({
      slots: z.array(
        z.object({
          slot: z.number(),
          data: z.string().nullable(),
          updatedAt: z.string().nullable(),
        }),
      ),
      theme: z.string().nullable(),
      activeSlot: z.number().nullable(),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.saves);
      const bySlot = new Map(rows.map((r) => [r.slot, r]));
      const settingRows = await db.select().from(schema.settings);
      const setting = new Map(settingRows.map((r) => [r.key, r.value]));
      const active = Number(setting.get("activeSlot"));
      return {
        slots: [1, 2, 3].map((slot) => {
          const row = bySlot.get(slot);
          return {
            slot,
            data: row?.data ?? null,
            updatedAt: row ? row.updatedAt.toISOString() : null,
          };
        }),
        theme: setting.get("theme") ?? null,
        activeSlot: active >= 1 && active <= 3 ? active : null,
      };
    },
  }),

  saveSlot: defineAction({
    description:
      "Salva (sobrescreve) o JSON de progresso de um slot. Usado pelo salvamento automático, duplicar e importar.",
    request: z.object({ slot: slotSchema, data: saveDataSchema }),
    response: z.object({ ok: z.boolean(), updatedAt: z.string() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const now = new Date();
      await db
        .insert(schema.saves)
        .values({ slot: args.slot, data: args.data, updatedAt: now })
        .onConflictDoUpdate({
          target: schema.saves.slot,
          set: { data: args.data, updatedAt: now },
        });
      return { ok: true, updatedAt: now.toISOString() };
    },
  }),

  resetSlot: defineAction({
    description: "Apaga o progresso de um slot, que volta a começar do zero.",
    request: z.object({ slot: slotSchema }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.saves).where(eq(schema.saves.slot, args.slot));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setSetting: defineAction({
    description:
      "Salva uma configuração global do jogo (tema visual ou slot ativo).",
    request: z.object({
      key: z.enum(["theme", "activeSlot"]),
      value: z.string().min(1).max(64),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db
        .insert(schema.settings)
        .values({ key: args.key, value: args.value })
        .onConflictDoUpdate({
          target: schema.settings.key,
          set: { value: args.value },
        });
      return { ok: true };
    },
  }),
} satisfies ActionsModule;
