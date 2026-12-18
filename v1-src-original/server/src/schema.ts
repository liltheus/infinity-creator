import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

// Um registro por slot de save (1..3). `data` é o JSON do progresso:
// coleção descoberta, receitas tentadas, cache de combinações geradas,
// itens gerados e estado da área de combinação.
export const saves = sqliteTable("saves", {
  slot: integer("slot").primaryKey(),
  data: text("data").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Configurações globais do jogo (tema escolhido, slot ativo).
export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
