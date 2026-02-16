import { db } from "./index.js";

export type TicketMode = "thread" | "channel";
export type TicketPanelType = "button" | "select";
export type TicketButtonStyle = "primary" | "secondary" | "success" | "danger";

export interface TicketConfigRow {
  guildId: string;
  mode: TicketMode;
  staffRoleIds: string[];
  openCategoryId: string | null;
  closedCategoryId: string | null;
  threadChannelId: string | null;
  logChannelId: string | null;
  nameTemplate: string;
  ticketCounter: number;
}

export interface TicketPanelItem {
  label: string;
  emoji: string | null;
  category: string;
  buttonStyle: TicketButtonStyle;
}

export interface TicketPanelRow {
  guildId: string;
  type: TicketPanelType;
  description: string;
  thumbnailUrl: string | null;
  imageUrl: string | null;
  accentColor: string | null;
  buttonStyle: TicketButtonStyle;
  items: TicketPanelItem[];
}

export interface TicketInstanceRow {
  guildId: string;
  channelId: string;
  openerId: string;
  categoryLabel: string | null;
  claimedById: string | null;
  panelMessageId: string | null;
  originalName: string | null;
  renamedTo: string | null;
  closedAt: Date | null;
  buttonStyle: TicketButtonStyle;
}

function parseJsonArray<T>(input: string | null | undefined, fallback: T): T {
  if (!input) return fallback;
  try {
    return JSON.parse(input) as T;
  } catch {
    return fallback;
  }
}

function mapTicketConfig(row: any): TicketConfigRow {
  return {
    guildId: row.guildId,
    mode: row.mode === "thread" ? "thread" : "channel",
    staffRoleIds: parseJsonArray<string[]>(row.staffRoleIds, []),
    openCategoryId: row.openCategoryId ?? null,
    closedCategoryId: row.closedCategoryId ?? null,
    threadChannelId: row.threadChannelId ?? null,
    logChannelId: row.logChannelId ?? null,
    nameTemplate: row.nameTemplate || "ticket-{counter}",
    ticketCounter: Number(row.ticketCounter || 0),
  };
}

function mapTicketPanel(row: any): TicketPanelRow {
  return {
    guildId: row.guildId,
    type: row.type === "select" ? "select" : "button",
    description: row.description || "",
    thumbnailUrl: row.thumbnailUrl ?? null,
    imageUrl: row.imageUrl ?? null,
    accentColor: row.accentColor ?? null,
    buttonStyle:
      row.buttonStyle === "secondary" ||
      row.buttonStyle === "success" ||
      row.buttonStyle === "danger"
        ? row.buttonStyle
        : "primary",
    items: parseJsonArray<TicketPanelItem[]>(row.items, []),
  };
}

function mapTicketInstance(row: any): TicketInstanceRow {
  return {
    guildId: row.guildId,
    channelId: row.channelId,
    openerId: row.openerId,
    categoryLabel: row.categoryLabel ?? null,
    claimedById: row.claimedById ?? null,
    panelMessageId: row.panelMessageId ?? null,
    originalName: row.originalName ?? null,
    renamedTo: row.renamedTo ?? null,
    closedAt: row.closedAt ? new Date(row.closedAt) : null,
    buttonStyle:
      row.buttonStyle === "secondary" ||
      row.buttonStyle === "success" ||
      row.buttonStyle === "danger"
        ? row.buttonStyle
        : "primary",
  };
}

export async function ensureTicketConfig(guildId: string) {
  const existing = db
    .prepare("SELECT * FROM ticket_config WHERE guildId = ?")
    .get(guildId);

  if (existing) return mapTicketConfig(existing);

  db.prepare(
    `INSERT INTO ticket_config (guildId) VALUES (?)`,
  ).run(guildId);

  const row = db
    .prepare("SELECT * FROM ticket_config WHERE guildId = ?")
    .get(guildId);

  return mapTicketConfig(row);
}

export async function saveTicketConfig(config: TicketConfigRow) {
  db.prepare(
    `UPDATE ticket_config SET
      mode = ?,
      staffRoleIds = ?,
      openCategoryId = ?,
      closedCategoryId = ?,
      threadChannelId = ?,
      logChannelId = ?,
      nameTemplate = ?,
      ticketCounter = ?,
      updatedAt = datetime('now')
     WHERE guildId = ?`,
  ).run(
    config.mode,
    JSON.stringify(config.staffRoleIds || []),
    config.openCategoryId,
    config.closedCategoryId,
    config.threadChannelId,
    config.logChannelId,
    config.nameTemplate,
    config.ticketCounter,
    config.guildId,
  );
}

export async function ensureTicketPanel(guildId: string) {
  const existing = db
    .prepare("SELECT * FROM ticket_panel WHERE guildId = ?")
    .get(guildId);

  if (existing) return mapTicketPanel(existing);

  db.prepare(
    `INSERT INTO ticket_panel (guildId) VALUES (?)`,
  ).run(guildId);

  const row = db
    .prepare("SELECT * FROM ticket_panel WHERE guildId = ?")
    .get(guildId);

  return mapTicketPanel(row);
}

export async function getTicketPanel(guildId: string) {
  const row = db
    .prepare("SELECT * FROM ticket_panel WHERE guildId = ?")
    .get(guildId);

  return row ? mapTicketPanel(row) : null;
}

export async function saveTicketPanel(panel: TicketPanelRow) {
  db.prepare(
    `UPDATE ticket_panel SET
      type = ?,
      description = ?,
      thumbnailUrl = ?,
      imageUrl = ?,
      accentColor = ?,
      buttonStyle = ?,
      items = ?,
      updatedAt = datetime('now')
     WHERE guildId = ?`,
  ).run(
    panel.type,
    panel.description,
    panel.thumbnailUrl,
    panel.imageUrl,
    panel.accentColor,
    panel.buttonStyle,
    JSON.stringify(panel.items || []),
    panel.guildId,
  );
}

export async function getTicketInstanceByChannelId(channelId: string) {
  const row = db
    .prepare("SELECT * FROM ticket_instance WHERE channelId = ?")
    .get(channelId);

  return row ? mapTicketInstance(row) : null;
}

export async function saveTicketInstance(instance: TicketInstanceRow) {
  db.prepare(
    `UPDATE ticket_instance SET
      guildId = ?,
      openerId = ?,
      categoryLabel = ?,
      claimedById = ?,
      panelMessageId = ?,
      originalName = ?,
      renamedTo = ?,
      closedAt = ?,
      buttonStyle = ?,
      updatedAt = datetime('now')
     WHERE channelId = ?`,
  ).run(
    instance.guildId,
    instance.openerId,
    instance.categoryLabel,
    instance.claimedById,
    instance.panelMessageId,
    instance.originalName,
    instance.renamedTo,
    instance.closedAt ? instance.closedAt.toISOString() : null,
    instance.buttonStyle,
    instance.channelId,
  );
}

export async function createTicketInstance(data: TicketInstanceRow) {
  db.prepare(
    `INSERT INTO ticket_instance (
      guildId,
      channelId,
      openerId,
      categoryLabel,
      claimedById,
      panelMessageId,
      originalName,
      renamedTo,
      closedAt,
      buttonStyle
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    data.guildId,
    data.channelId,
    data.openerId,
    data.categoryLabel,
    data.claimedById,
    data.panelMessageId,
    data.originalName,
    data.renamedTo,
    data.closedAt ? data.closedAt.toISOString() : null,
    data.buttonStyle,
  );
}
