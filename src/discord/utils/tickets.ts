import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  parseEmoji,
  PermissionFlagsBits,
  StringSelectMenuBuilder,
  ThumbnailBuilder,
} from "discord.js";
import { createContainer, createMediaGallery, createSection } from "@magicyan/discord";
import {
  createTicketInstance,
  ensureTicketConfig as dbEnsureTicketConfig,
  ensureTicketPanel as dbEnsureTicketPanel,
  getTicketPanel,
  saveTicketConfig,
  type TicketConfigRow,
  type TicketPanelRow,
} from "../../database/tickets.js";

const CHANNEL_ID_REGEX = /\d{17,20}/g;

export async function ensureTicketConfig(guildId: string) {
  return dbEnsureTicketConfig(guildId);
}

export async function ensureTicketPanel(guildId: string) {
  return dbEnsureTicketPanel(guildId);
}

export function parseSingleId(input?: string | null) {
  if (!input) return null;
  const match = input.match(CHANNEL_ID_REGEX);
  return match?.[0] ?? null;
}

export function parseMultipleIds(input?: string | null) {
  if (!input) return [] as string[];
  const matches = input.match(CHANNEL_ID_REGEX);
  return matches ? Array.from(new Set(matches)) : [];
}

export function formatChannelMention(id?: string | null) {
  if (!id) return "Não definido";
  return `<#${id}>`;
}

export function formatRoleMentions(ids?: string[] | null) {
  if (!ids || ids.length === 0) return "Nenhum";
  return ids.map((id) => `<@&${id}>`).join(", ");
}

export function buildSectionWithThumbnail(
  content: string,
  thumbnailUrl?: string | null,
) {
  const safeContent = content?.trim?.() ? content : "•";

  if (thumbnailUrl) {
    return createSection({
      content: safeContent,
      thumbnail: new ThumbnailBuilder().setURL(thumbnailUrl),
    } as any);
  }

  return safeContent;
}

export function isStaffMember(member: any, config: TicketConfigRow) {
  if (!member || !config?.staffRoleIds?.length) return false;
  return config.staffRoleIds.some((roleId: string) =>
    member.roles?.cache?.has(roleId),
  );
}

export function buildTicketConfigContainer(config: TicketConfigRow) {
  const lines = [
    "## ⚙️ Configuração de Tickets",
    "Use os botões abaixo para configurar o sistema.",
    "",
    `**Modo:** ${config.mode === "thread" ? "Tópico privado" : "Chat normal"}`,
    `**Nome do ticket:** ${config.nameTemplate || "ticket-{counter}"}`,
    `**Cargos staff:** ${formatRoleMentions(config.staffRoleIds)}`,
    `**Categoria de abertura:** ${formatChannelMention(config.openCategoryId)}`,
    `**Categoria de fechamento:** ${formatChannelMention(config.closedCategoryId)}`,
    `**Canal para tópicos:** ${formatChannelMention(config.threadChannelId)}`,
    `**Canal de logs:** ${formatChannelMention(config.logChannelId)}`,
  ];

  return createContainer(
    constants.colors.primary as `#${string}`,
    buildSectionWithThumbnail(lines.join("\n")),
  );
}

export function buildTicketConfigComponentsOnly() {
  const row1 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId("/ticket_config_action/set_mode")
      .setLabel("Modo")
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId("/ticket_config_action/set_name_template")
      .setLabel("Nome do ticket")
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId("/ticket_config_action/set_staff")
      .setLabel("Cargos staff")
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId("/ticket_config_action/set_open_category")
      .setLabel("Categoria abrir")
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId("/ticket_config_action/set_closed_category")
      .setLabel("Categoria fechar")
      .setStyle(ButtonStyle.Secondary),
  );

  const row2 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId("/ticket_config_action/set_thread_channel")
      .setLabel("Canal de tópico")
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId("/ticket_config_action/set_log_channel")
      .setLabel("Canal de logs")
      .setStyle(ButtonStyle.Secondary),
  );

  return [row1, row2];
}

export function buildTicketConfigComponents() {
  const row1 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId("/ticket_config_action/set_mode")
      .setLabel("Modo")
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId("/ticket_config_action/set_name_template")
      .setLabel("Nome do ticket")
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId("/ticket_config_action/set_staff")
      .setLabel("Cargos staff")
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId("/ticket_config_action/set_open_category")
      .setLabel("Categoria abrir")
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId("/ticket_config_action/set_closed_category")
      .setLabel("Categoria fechar")
      .setStyle(ButtonStyle.Secondary),
  );

  const row2 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId("/ticket_config_action/set_thread_channel")
      .setLabel("Canal de tópico")
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId("/ticket_config_action/set_log_channel")
      .setLabel("Canal de logs")
      .setStyle(ButtonStyle.Secondary),
  );

  return [row1, row2];
}

export function buildTicketPanelContainer(panel: TicketPanelRow) {
  const content = panel.description?.trim() || [
    "# 🎫 Abra seu Ticket",
    "Selecione a opção abaixo para falar com nossa equipe.",
    "",
    "**Exemplos:**",
    "• Suporte técnico",
    "• Dúvidas gerais",
    "• Financeiro",
  ].join("\n");
  const section = buildSectionWithThumbnail(
    content,
    panel.thumbnailUrl || null,
  );
  const components: any[] = [section];

  if (panel.imageUrl) {
    components.push(createMediaGallery(panel.imageUrl) as any);
  }

  // Use accent color from panel, or resolve from button style
  const accentColor = panel.accentColor || resolvePanelAccentFromStyle(panel.buttonStyle);

  return createContainer(
    accentColor as `#${string}`,
    components,
  );
}

function resolvePanelButtonStyle(style?: string | null) {
  switch ((style || "").toLowerCase()) {
    case "secondary":
      return ButtonStyle.Secondary;
    case "success":
      return ButtonStyle.Success;
    case "danger":
      return ButtonStyle.Danger;
    case "primary":
    default:
      return ButtonStyle.Primary;
  }
}

function resolvePanelAccentFromStyle(style?: string | null) {
  switch ((style || "").toLowerCase()) {
    case "success":
      return constants.colors.success;
    case "danger":
      return constants.colors.danger;
    case "secondary":
      return constants.colors.primary;
    case "primary":
    default:
      return constants.colors.primary;
  }
}

function normalizeEmoji(raw?: string | null) {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const parsed = parseEmoji(trimmed);
  if (!parsed) return null;

  if (parsed.id) {
    return {
      id: parsed.id,
      name: parsed.name ?? undefined,
      animated: Boolean(parsed.animated),
    } as const;
  }

  const hasUnicode = /[^\x00-\x7F]/.test(trimmed);
  if (!hasUnicode) return null;

  return trimmed;
}

export function buildTicketPanelComponentsOnly(panel: TicketPanelRow) {
  const typeSelect = new StringSelectMenuBuilder()
    .setCustomId("/ticket_panel_type")
    .setPlaceholder("Selecione o tipo do painel")
    .addOptions(
      {
        label: "Botões",
        value: "button",
        description: "O membro abre o ticket por botões",
      },
      {
        label: "Menu de seleção",
        value: "select",
        description: "O membro abre o ticket por menu",
      },
    );

  const row1 = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
    typeSelect,
  );

  const row2 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId("/ticket_panel_action/set_description")
      .setLabel("Descrição")
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId("/ticket_panel_action/set_images")
      .setLabel("Imagens")
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId("/ticket_panel_action/set_colors")
      .setLabel("Cores")
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId("/ticket_panel_action/add_item")
      .setLabel(
        panel.type === "select" ? "Adicionar opção" : "Adicionar botão",
      )
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId("/ticket_panel_action/clear_items")
      .setLabel("Limpar opções")
      .setStyle(ButtonStyle.Danger),
  );

  return [row1, row2];
}

export function buildTicketPanelComponents(panel: TicketPanelRow) {
  const typeSelect = new StringSelectMenuBuilder()
    .setCustomId("/ticket_panel_type")
    .setPlaceholder("Selecione o tipo do painel")
    .addOptions(
      {
        label: "Botões",
        value: "button",
        description: "O membro abre o ticket por botões",
      },
      {
        label: "Menu de seleção",
        value: "select",
        description: "O membro abre o ticket por menu",
      },
    );

  const row1 = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
    typeSelect,
  );

  const row2 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId("/ticket_panel_action/set_description")
      .setLabel("Descrição")
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId("/ticket_panel_action/set_images")
      .setLabel("Imagens")
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId("/ticket_panel_action/set_colors")
      .setLabel("Cores")
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId("/ticket_panel_action/add_item")
      .setLabel(
        panel.type === "select" ? "Adicionar opção" : "Adicionar botão",
      )
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId("/ticket_panel_action/clear_items")
      .setLabel("Limpar opções")
      .setStyle(ButtonStyle.Danger),
  );

  return [row1, row2];
}

export function buildTicketOpenComponents(panel: TicketPanelRow) {
  if (panel.type === "select") {
    const menu = new StringSelectMenuBuilder()
      .setCustomId("/ticket_open_select")
      .setPlaceholder("Selecione a categoria do ticket");

    panel.items?.slice(0, 25).forEach((item: any, index: number) => {
      const emoji = normalizeEmoji(item.emoji);
      menu.addOptions({
        label: item.label,
        value: String(index),
        emoji: emoji || undefined,
        description: item.category
          ? `Categoria: ${item.category}`
          : undefined,
      });
    });

    return [
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu),
    ];
  }

  const rows: ActionRowBuilder<ButtonBuilder>[] = [];

  panel.items?.slice(0, 25).forEach((item: any, index: number) => {
    const rowIndex = Math.floor(index / 5);
    if (!rows[rowIndex]) {
      rows[rowIndex] = new ActionRowBuilder<ButtonBuilder>();
    }

    const button = new ButtonBuilder()
      .setCustomId(`/ticket_open/${index}`)
      .setLabel(item.label)
      .setStyle(
        resolvePanelButtonStyle(
          item.buttonStyle || panel.buttonStyle || "primary",
        ),
      );

    const emoji = normalizeEmoji(item.emoji);
    if (emoji) button.setEmoji(emoji);

    rows[rowIndex].addComponents(button);
  });

  return rows;
}

export function buildTicketMainContainer(
  openerId: string,
  category: string,
  claimedById?: string | null,
  buttonStyle?: string | null,
) {
  const categoryUpper = category.toUpperCase();
  const lines = [
    `## ${categoryUpper}`,
    `Olá, <@${openerId}>`,
    "",
    `Você abriu um ticket na categoria ${categoryUpper}.`,
    "**Aguarde, um membro da equipe já irá lhe atender!**",
    `• Responsável: ${claimedById ? `<@${claimedById}>` : "Ninguém"}`,
  ];

  return createContainer(
    resolvePanelAccentFromStyle(buttonStyle) as `#${string}`,
    buildSectionWithThumbnail(lines.join("\n")),
  );
}

export function buildTicketMainComponents(isClaimed: boolean) {
  const row = new ActionRowBuilder<ButtonBuilder>();

  if (!isClaimed) {
    row.addComponents(
      new ButtonBuilder()
        .setCustomId("/ticket_claim")
        .setLabel("Claim")
        .setStyle(ButtonStyle.Primary),
    );
  } else {
    row.addComponents(
      new ButtonBuilder()
        .setCustomId("/ticket_staff_panel")
        .setLabel("Painel Staff")
        .setStyle(ButtonStyle.Secondary),
    );
  }

  row.addComponents(
    new ButtonBuilder()
      .setCustomId("/ticket_close")
      .setLabel("Fechar")
      .setStyle(ButtonStyle.Danger),
  );

  return [row];
}

function sanitizeChannelName(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 90);
}

function buildTicketNameFromTemplate(
  template: string | null | undefined,
  data: {
    user: string;
    userId: string;
    counter: number;
    category: string;
  },
) {
  const counterStr = String(data.counter).padStart(4, "0");
  const today = new Date();
  const dateStr = `${today.getFullYear()}${String(
    today.getMonth() + 1,
  ).padStart(2, "0")}${String(today.getDate()).padStart(2, "0")}`;
  const base = (template || "ticket-{counter}")
    .replaceAll("{user}", data.user)
    .replaceAll("{id}", data.userId)
    .replaceAll("{counter}", counterStr)
    .replaceAll("{category}", data.category)
    .replaceAll("{date}", dateStr);
  const sanitized = sanitizeChannelName(base);
  return sanitized || `ticket-${data.user}`;
}

export async function openTicket(
  interaction: any,
  itemIndex: number,
  categoryLabel?: string,
) {
  const guild = interaction.guild;
  if (!guild || !interaction.guildId) {
    return {
      ok: false,
      message: "❌ Este recurso só funciona em servidores.",
    } as const;
  }

  const guildId = interaction.guildId;
  const panel = await getTicketPanel(guildId);
  if (!panel || !panel.items?.length) {
    return {
      ok: false,
      message: "❌ Nenhum painel configurado para este servidor.",
    } as const;
  }

  const item = panel.items[itemIndex];
  if (!item) {
    return {
      ok: false,
      message: "❌ Opção inválida ou removida.",
    } as const;
  }

  const config = await ensureTicketConfig(guildId);
  config.ticketCounter = (config.ticketCounter || 0) + 1;
  await saveTicketConfig(config);
  const label = categoryLabel || item.category;
  const ticketName = buildTicketNameFromTemplate(config.nameTemplate, {
    user: interaction.user.username,
    userId: interaction.user.id,
    counter: config.ticketCounter,
    category: label,
  });

  if (config.mode === "thread") {
    if (!config.threadChannelId) {
      return {
        ok: false,
        message:
          "❌ Configure o canal de tópicos em /ticket config antes de usar.",
      } as const;
    }

    const parent = await guild.channels
      .fetch(config.threadChannelId)
      .catch(() => null);

    if (!parent || !("threads" in parent)) {
      return {
        ok: false,
        message:
          "❌ Canal de tópicos inválido. Selecione um canal de texto válido.",
      } as const;
    }

    const thread = await parent.threads.create({
      name: ticketName || `ticket-${interaction.user.id}`,
      autoArchiveDuration: 10080,
      type: ChannelType.PrivateThread,
      reason: `Ticket aberto por ${interaction.user.tag}`,
    });

    await thread.members.add(interaction.user.id).catch(() => {});

    const staffMemberIds = new Set<string>();
    for (const roleId of config.staffRoleIds || []) {
      const role = guild.roles.cache.get(roleId);
      if (!role) continue;
      for (const member of role.members.values()) {
        staffMemberIds.add(member.id);
      }
    }

    const membersToAdd = Array.from(staffMemberIds)
      .filter((id) => id !== interaction.user.id)
      .slice(0, 25);

    await Promise.allSettled(
      membersToAdd.map((id) => thread.members.add(id)),
    );

    const staffMentions = formatRoleMentions(config.staffRoleIds);
    await thread.send({
      content: [
        staffMentions !== "Nenhum"
          ? `${staffMentions} — equipe de suporte, favor entrar no ticket.`
          : "",
        `✅ Você criou um ticket na categoria **${label}**. Aguarde até que um membro da equipe o atenda.`,
        staffMentions !== "Nenhum"
          ? "Se você faz parte da equipe, clique na menção para entrar."
          : "",
      ]
        .filter(Boolean)
        .join("\n"),
    });

    const main = buildTicketMainContainer(
      interaction.user.id,
      label,
      null,
      item.buttonStyle || panel.buttonStyle || "primary",
    );

    const panelMessage = await thread.send({
      flags: ["IsComponentsV2"],
      components: [main, ...buildTicketMainComponents(false)],
    });

    await createTicketInstance({
      guildId,
      channelId: thread.id,
      openerId: interaction.user.id,
      categoryLabel: label,
      buttonStyle: item.buttonStyle || panel.buttonStyle || "primary",
      panelMessageId: panelMessage.id,
      originalName: thread.name,
      claimedById: null,
      renamedTo: null,
      closedAt: null,
    });

    await sendTicketLog(interaction, config, label);

    return { ok: true, channelId: thread.id } as const;
  }

  const overwrites = [
    {
      id: guild.roles.everyone.id,
      deny: [PermissionFlagsBits.ViewChannel],
    },
    {
      id: interaction.user.id,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.AttachFiles,
        PermissionFlagsBits.EmbedLinks,
      ],
    },
  ];

  for (const roleId of config.staffRoleIds || []) {
    overwrites.push({
      id: roleId,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.AttachFiles,
        PermissionFlagsBits.EmbedLinks,
      ],
    });
  }

  const channel = await guild.channels.create({
    name: ticketName || `ticket-${interaction.user.id}`,
    type: ChannelType.GuildText,
    parent: config.openCategoryId || undefined,
    permissionOverwrites: overwrites,
    topic: `Ticket de ${interaction.user.tag} | Categoria: ${label}`,
    reason: `Ticket aberto por ${interaction.user.tag}`,
  });

  await channel.send({
    content: `✅ Você criou um ticket na categoria **${label}**. Aguarde até que um membro da equipe o atenda.`,
  });

  const main = buildTicketMainContainer(
    interaction.user.id,
    label,
    null,
    item.buttonStyle || panel.buttonStyle || "primary",
  );

  const panelMessage = await channel.send({
    flags: ["IsComponentsV2"],
    components: [main, ...buildTicketMainComponents(false)],
  });

  await createTicketInstance({
    guildId,
    channelId: channel.id,
    openerId: interaction.user.id,
    categoryLabel: label,
    buttonStyle: item.buttonStyle || panel.buttonStyle || "primary",
    panelMessageId: panelMessage.id,
    originalName: channel.name,
    claimedById: null,
    renamedTo: null,
    closedAt: null,
  });

  await sendTicketLog(interaction, config, label);

  return { ok: true, channelId: channel.id } as const;
}

async function sendTicketLog(
  interaction: any,
  config: any,
  categoryLabel: string,
) {
  if (!config.logChannelId) return;

  const logChannel = await interaction.guild?.channels
    .fetch(config.logChannelId)
    .catch(() => null);

  if (!logChannel || !logChannel.isTextBased()) return;

  const lines = [
    "Ticket aberto",
    "",
    "<:npc2:1470545447239159818>Quem abriu o ticket?",
    `<:curva:1470545452574183424><@${interaction.user.id}> ➔ ${interaction.user.id}`,
    "<:ticket:1449938768126804143>Categoria?",
    `<:curva:1470545452574183424>${categoryLabel}`,
  ];

  await logChannel
    .send({
      flags: ["IsComponentsV2"],
      components: [
        createContainer(
          constants.colors.primary,
          buildSectionWithThumbnail(lines.join("\n")),
        ),
      ],
    })
    .catch(() => {});
}
