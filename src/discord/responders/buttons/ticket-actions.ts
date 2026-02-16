import { createResponder } from "#base";
import { ResponderType } from "@constatic/base";
import {
  ActionRowBuilder,
  AttachmentBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  ModalBuilder,
  MessageFlags,
  PermissionFlagsBits,
  TextInputBuilder,
  TextInputStyle,
} from "discord.js";
import { createContainer } from "@magicyan/discord";
import {
  getTicketInstanceByChannelId,
  saveTicketInstance,
} from "../../../database/tickets.js";
import {
  buildTicketMainComponents,
  buildTicketMainContainer,
  buildSectionWithThumbnail,
  ensureTicketConfig,
  isStaffMember,
} from "../../utils/tickets.js";

const CLOSE_TIMEOUT_MS = 15_000;

function makeSection(content: string) {
  return buildSectionWithThumbnail(content);
}

createResponder({
  customId: "/ticket_claim",
  types: [ResponderType.Button],
  cache: "cached",
  async run(interaction) {
    if (!interaction.isButton()) return;

    const config = await ensureTicketConfig(interaction.guildId!);
    if (!isStaffMember(interaction.member, config)) {
      await interaction.reply({
        flags: ["Ephemeral", "IsComponentsV2"],
        components: [
          createContainer(
            constants.colors.danger,
            makeSection("❌ Apenas staff pode usar."),
          ),
        ],
      });
      return;
    }

    const instance = await getTicketInstanceByChannelId(interaction.channelId);

    if (!instance) {
      await interaction.reply({
        flags: ["Ephemeral", "IsComponentsV2"],
        components: [
          createContainer(
            constants.colors.danger,
            makeSection("❌ Ticket não encontrado."),
          ),
        ],
      });
      return;
    }

    if (instance.closedAt) {
      await interaction.deferUpdate().catch(() => {});
      return;
    }

    if (instance.claimedById) {
      await interaction.reply({
        flags: ["Ephemeral", "IsComponentsV2"],
        components: [
          createContainer(
            constants.colors.warning,
            makeSection(`⚠️ Ticket já está com <@${instance.claimedById}>.`),
          ),
        ],
      });
      return;
    }

    instance.claimedById = interaction.user.id;
    await saveTicketInstance(instance);

    await updateTicketPanelMessage(interaction, instance, true);

    await interaction.reply({
      flags: ["Ephemeral", "IsComponentsV2"],
      components: [
        createContainer(
          constants.colors.success,
          makeSection("✅ Ticket claimado com sucesso."),
        ),
      ],
    });
    return;
  },
});

createResponder({
  customId: "/ticket_staff_panel",
  types: [ResponderType.Button],
  cache: "cached",
  async run(interaction) {
    if (!interaction.isButton()) return;

    const config = await ensureTicketConfig(interaction.guildId!);
    if (!isStaffMember(interaction.member, config)) {
      await interaction.reply({
        flags: ["Ephemeral", "IsComponentsV2"],
        components: [
          createContainer(
            constants.colors.danger,
            makeSection("❌ Apenas staff pode usar."),
          ),
        ],
      });
      return;
    }

    const instance = await getTicketInstanceByChannelId(interaction.channelId);

    if (!instance) {
      await interaction.reply({
        flags: ["Ephemeral", "IsComponentsV2"],
        components: [
          createContainer(
            constants.colors.danger,
            makeSection("❌ Ticket não encontrado."),
          ),
        ],
      });
      return;
    }

    const lines = [
      "## 🛠️ Painel Staff",
      `**Autor:** <@${instance.openerId}>`,
      `**Atendente:** ${instance.claimedById ? `<@${instance.claimedById}>` : "Não definido"}`,
      "",
      "Use os botões abaixo para gerenciar o ticket.",
    ];

    const row1 = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId("/ticket_rename")
        .setLabel("Renomear")
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId("/ticket_add_member")
        .setLabel("Adicionar membro")
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId("/ticket_remove_member")
        .setLabel("Remover membro")
        .setStyle(ButtonStyle.Secondary),
    );

    const row2 = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId("/ticket_hide")
        .setLabel("Esconder")
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId("/ticket_notify")
        .setLabel("Notificar membro")
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId("/ticket_unclaim")
        .setLabel("Tirar claim")
        .setStyle(ButtonStyle.Danger),
    );

    const row3 = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId("/ticket_close")
        .setLabel("Fechar")
        .setStyle(ButtonStyle.Danger),
    );

    await interaction.reply({
      flags: ["Ephemeral", "IsComponentsV2"],
      components: [
        createContainer(
          constants.colors.primary,
          makeSection(lines.join("\n")),
        ),
        row1,
        row2,
        row3,
      ],
    });
    return;
  },
});

createResponder({
  customId: "/ticket_unclaim",
  types: [ResponderType.Button],
  cache: "cached",
  async run(interaction) {
    if (!interaction.isButton()) return;

    const config = await ensureTicketConfig(interaction.guildId!);
    if (!isStaffMember(interaction.member, config)) {
      await interaction.reply({
        flags: ["Ephemeral", "IsComponentsV2"],
        components: [
          createContainer(
            constants.colors.danger,
            makeSection("❌ Apenas staff pode usar."),
          ),
        ],
      });
      return;
    }

    const instance = await getTicketInstanceByChannelId(interaction.channelId);

    if (!instance) {
      await interaction.reply({
        flags: ["Ephemeral", "IsComponentsV2"],
        components: [
          createContainer(
            constants.colors.danger,
            makeSection("❌ Ticket não encontrado."),
          ),
        ],
      });
      return;
    }

    instance.claimedById = null;
    await saveTicketInstance(instance);

    await updateTicketPanelMessage(interaction, instance, false);

    await interaction.reply({
      flags: ["Ephemeral", "IsComponentsV2"],
      components: [
        createContainer(
          constants.colors.success,
          makeSection("✅ Claim removido."),
        ),
      ],
    });
    return;
  },
});

createResponder({
  customId: "/ticket_close",
  types: [ResponderType.Button],
  cache: "cached",
  async run(interaction) {
    if (!interaction.isButton()) return;

    const config = await ensureTicketConfig(interaction.guildId!);
    if (!isStaffMember(interaction.member, config)) {
      await interaction.reply({
        flags: ["Ephemeral", "IsComponentsV2"],
        components: [
          createContainer(
            constants.colors.danger,
            makeSection("❌ Apenas staff pode usar."),
          ),
        ],
      });
      return;
    }

    if (!interaction.channelId) {
      await interaction.reply({
        flags: ["Ephemeral", "IsComponentsV2"],
        components: [
          createContainer(
            constants.colors.danger,
            makeSection("❌ Canal inválido."),
          ),
        ],
      });
      return;
    }

    const instance = await getTicketInstanceByChannelId(interaction.channelId);

    if (!instance) {
      await interaction.reply({
        flags: ["Ephemeral", "IsComponentsV2"],
        components: [
          createContainer(
            constants.colors.danger,
            makeSection("❌ Ticket não encontrado."),
          ),
        ],
      });
      return;
    }

    if (instance.closedAt) {
      await interaction.reply({
        flags: ["Ephemeral", "IsComponentsV2"],
        components: [
          createContainer(
            constants.colors.warning,
            makeSection("⚠️ Este ticket já foi fechado."),
          ),
        ],
      });
      return;
    }

    const timestamp = Date.now();
    const expiresAt = Math.floor((timestamp + CLOSE_TIMEOUT_MS) / 1000);
    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId(`/ticket_close_confirm/${timestamp}`)
        .setLabel("Confirmar fechamento")
        .setStyle(ButtonStyle.Danger),
    );

    await interaction.reply({
      flags: ["Ephemeral", "IsComponentsV2"],
      components: [
        createContainer(
          constants.colors.warning,
          makeSection(
            `⚠️ Confirme o fechamento do ticket em até <t:${expiresAt}:R>.`,
          ),
        ),
        row,
      ],
    });
    return;
  },
});

createResponder({
  customId: "/ticket_close_confirm/:timestamp",
  types: [ResponderType.Button],
  cache: "cached",
  parse: (params) => ({ timestamp: params.timestamp }),
  async run(interaction, params) {
    if (!interaction.isButton()) return;

    const config = await ensureTicketConfig(interaction.guildId!);
    if (!isStaffMember(interaction.member, config)) {
      await interaction.reply({
        flags: ["Ephemeral", "IsComponentsV2"],
        components: [
          createContainer(
            constants.colors.danger,
            makeSection("❌ Apenas staff pode usar."),
          ),
        ],
      });
      return;
    }

    const timestamp = Number(params.timestamp);
    if (Number.isNaN(timestamp) || Date.now() - timestamp > CLOSE_TIMEOUT_MS) {
      await interaction.reply({
        flags: ["Ephemeral", "IsComponentsV2"],
        components: [
          createContainer(
            constants.colors.danger,
            makeSection("❌ Tempo expirado."),
          ),
        ],
      });
      return;
    }

    const instance = await getTicketInstanceByChannelId(interaction.channelId);

    if (!instance) {
      await interaction.reply({
        flags: ["Ephemeral", "IsComponentsV2"],
        components: [
          createContainer(
            constants.colors.danger,
            makeSection("❌ Ticket não encontrado."),
          ),
        ],
      });
      return;
    }

    if (instance.closedAt) {
      await interaction.deferUpdate().catch(() => {});
      return;
    }

    await closeTicket(interaction, instance, config);
    return;
  },
});

createResponder({
  customId: "/ticket_rename",
  types: [ResponderType.Button],
  cache: "cached",
  async run(interaction) {
    if (!interaction.isButton()) return;

    const config = await ensureTicketConfig(interaction.guildId!);
    if (!isStaffMember(interaction.member, config)) {
      await interaction.reply({
        flags: ["Ephemeral", "IsComponentsV2"],
        components: [
          createContainer(
            constants.colors.danger,
            makeSection("❌ Apenas staff pode usar."),
          ),
        ],
      });
      return;
    }

    const input = new TextInputBuilder()
      .setCustomId("name")
      .setLabel("Novo nome do ticket")
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    const modal = new ModalBuilder()
      .setCustomId("/ticket_modal/rename")
      .setTitle("Renomear ticket")
      .addComponents(
        new ActionRowBuilder<TextInputBuilder>().addComponents(input),
      );

    await interaction.showModal(modal);
  },
});

createResponder({
  customId: "/ticket_add_member",
  types: [ResponderType.Button],
  cache: "cached",
  async run(interaction) {
    if (!interaction.isButton()) return;

    const config = await ensureTicketConfig(interaction.guildId!);
    if (!isStaffMember(interaction.member, config)) {
      await interaction.reply({
        flags: ["Ephemeral", "IsComponentsV2"],
        components: [
          createContainer(
            constants.colors.danger,
            makeSection("❌ Apenas staff pode usar."),
          ),
        ],
      });
      return;
    }

    const input = new TextInputBuilder()
      .setCustomId("member")
      .setLabel("ID ou menção do membro")
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    const modal = new ModalBuilder()
      .setCustomId("/ticket_modal/add_member")
      .setTitle("Adicionar membro")
      .addComponents(
        new ActionRowBuilder<TextInputBuilder>().addComponents(input),
      );

    await interaction.showModal(modal);
  },
});

createResponder({
  customId: "/ticket_remove_member",
  types: [ResponderType.Button],
  cache: "cached",
  async run(interaction) {
    if (!interaction.isButton()) return;

    const config = await ensureTicketConfig(interaction.guildId!);
    if (!isStaffMember(interaction.member, config)) {
      await interaction.reply({
        flags: ["Ephemeral", "IsComponentsV2"],
        components: [
          createContainer(
            constants.colors.danger,
            makeSection("❌ Apenas staff pode usar."),
          ),
        ],
      });
      return;
    }

    const input = new TextInputBuilder()
      .setCustomId("member")
      .setLabel("ID ou menção do membro")
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    const modal = new ModalBuilder()
      .setCustomId("/ticket_modal/remove_member")
      .setTitle("Remover membro")
      .addComponents(
        new ActionRowBuilder<TextInputBuilder>().addComponents(input),
      );

    await interaction.showModal(modal);
  },
});

createResponder({
  customId: "/ticket_hide",
  types: [ResponderType.Button],
  cache: "cached",
  async run(interaction) {
    if (!interaction.isButton()) return;

    const config = await ensureTicketConfig(interaction.guildId!);
    if (!isStaffMember(interaction.member, config)) {
      await interaction.reply({
        flags: ["Ephemeral", "IsComponentsV2"],
        components: [
          createContainer(
            constants.colors.danger,
            makeSection("❌ Apenas staff pode usar."),
          ),
        ],
      });
      return;
    }

    const instance = await getTicketInstanceByChannelId(interaction.channelId);

    if (!instance) {
      await interaction.reply({
        flags: ["Ephemeral", "IsComponentsV2"],
        components: [
          createContainer(
            constants.colors.danger,
            makeSection("❌ Ticket não encontrado."),
          ),
        ],
      });
      return;
    }

    const channel = interaction.channel;
    if (!channel) return;

    if (channel.type === ChannelType.PrivateThread) {
      const members = await channel.members.fetch();
      const allowed = new Set([
        instance.openerId,
        instance.claimedById,
      ].filter(Boolean));

      await Promise.allSettled(
        members.map((member) => {
          if (allowed.has(member.id)) return Promise.resolve();
          return channel.members.remove(member.id).catch(() => {});
        }),
      );
    } else if (
      channel.type === ChannelType.GuildText ||
      channel.type === ChannelType.GuildAnnouncement
    ) {
      const overwrites = [
        {
          id: interaction.guild.roles.everyone.id,
          deny: [PermissionFlagsBits.ViewChannel],
        },
        {
          id: instance.openerId,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.AttachFiles,
            PermissionFlagsBits.EmbedLinks,
          ],
        },
      ];

      if (instance.claimedById) {
        overwrites.push({
          id: instance.claimedById,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.AttachFiles,
            PermissionFlagsBits.EmbedLinks,
          ],
        });
      }

      await (channel as any).permissionOverwrites.set(overwrites).catch(() => {});
    }

    await interaction.reply({
      flags: ["Ephemeral", "IsComponentsV2"],
      components: [
        createContainer(
          constants.colors.success,
          makeSection("✅ Ticket escondido."),
        ),
      ],
    });
    return;
  },
});

createResponder({
  customId: "/ticket_notify",
  types: [ResponderType.Button],
  cache: "cached",
  async run(interaction) {
    if (!interaction.isButton()) return;

    const config = await ensureTicketConfig(interaction.guildId!);
    if (!isStaffMember(interaction.member, config)) {
      await interaction.reply({
        flags: ["Ephemeral", "IsComponentsV2"],
        components: [
          createContainer(
            constants.colors.danger,
            makeSection("❌ Apenas staff pode usar."),
          ),
        ],
      });
      return;
    }

    const instance = await getTicketInstanceByChannelId(interaction.channelId);

    if (!instance) {
      await interaction.reply({
        flags: ["Ephemeral", "IsComponentsV2"],
        components: [
          createContainer(
            constants.colors.danger,
            makeSection("❌ Ticket não encontrado."),
          ),
        ],
      });
      return;
    }

    await interaction.channel?.send({
      content: `<@${instance.openerId}> sua atenção é necessária.`,
    });

    const user = await interaction.client.users
      .fetch(instance.openerId)
      .catch(() => null);

    await user?.send({
      content: `Você recebeu uma resposta no ticket: ${interaction.channel?.toString()}`,
    });

    await interaction.reply({
      flags: ["Ephemeral", "IsComponentsV2"],
      components: [
        createContainer(
          constants.colors.success,
          makeSection("✅ Membro notificado."),
        ),
      ],
    });
    return;
  },
});

async function updateTicketPanelMessage(
  interaction: any,
  instance: any,
  isClaimed: boolean,
) {
  if (!instance.panelMessageId) return;

  const channel = interaction.channel;
  if (!channel || !channel.isTextBased()) return;

  const message = await channel.messages
    .fetch(instance.panelMessageId)
    .catch(() => null);

  if (!message) return;

  await message.edit({
    flags: ["IsComponentsV2"],
    components: [
      buildTicketMainContainer(
        instance.openerId,
        instance.categoryLabel || "Sem categoria",
        instance.claimedById,
        instance.buttonStyle,
      ),
      ...buildTicketMainComponents(isClaimed),
    ],
  });
}

async function closeTicket(interaction: any, instance: any, config: any) {
  const channel = interaction.channel;
  if (!channel) return;

  if (instance.closedAt) {
    await interaction.deferUpdate().catch(() => {});
    return;
  }

  if (!interaction.deferred && !interaction.replied) {
    await interaction.deferReply({
      flags: MessageFlags.Ephemeral | MessageFlags.IsComponentsV2,
    }).catch(() => {});
  }

  await disableTicketInteractions(interaction, instance);

  if (channel.type === ChannelType.PrivateThread) {
    await channel.setLocked(true).catch(() => {});
    await channel.setArchived(true).catch(() => {});
  } else if (channel.isTextBased()) {
    if (config.closedCategoryId) {
      await channel.setParent(config.closedCategoryId).catch(() => {});
    }
  }

  instance.closedAt = new Date();
  await saveTicketInstance(instance);

  await sendCloseLog(interaction, instance, config);

  const payload = {
    flags: MessageFlags.Ephemeral | MessageFlags.IsComponentsV2,
    components: [
      createContainer(
        constants.colors.success,
        makeSection("✅ Ticket fechado."),
      ),
    ],
  };

  if (interaction.deferred || interaction.replied) {
    await interaction.editReply(payload).catch(() => {});
  } else {
    await interaction.reply(payload).catch(() => {});
  }
  return;
}

async function disableTicketInteractions(interaction: any, instance: any) {
  if (!instance.panelMessageId) return;

  const channel = interaction.channel;
  if (!channel || !channel.isTextBased()) return;

  const message = await channel.messages
    .fetch(instance.panelMessageId)
    .catch(() => null);

  if (!message) return;

  await message
    .edit({
      flags: ["IsComponentsV2"],
      components: [
        buildTicketMainContainer(
          instance.openerId,
          instance.categoryLabel || "Sem categoria",
          instance.claimedById,
          instance.buttonStyle,
        ),
      ],
    })
    .catch(() => {});
}

async function sendCloseLog(interaction: any, instance: any, config: any) {
  if (!config.logChannelId) return;

  const logChannel = await interaction.guild?.channels
    .fetch(config.logChannelId)
    .catch(() => null);

  if (!logChannel || !logChannel.isTextBased()) return;

  const renamed = instance.renamedTo || interaction.channel?.name || "-";
  const closedAtUnix = Math.floor(
    (instance.closedAt?.getTime() ?? Date.now()) / 1000,
  );

  const lines = [
    "**Ticket Fechado**",
    "",
    "<:ticket:1449938768126804143>Qual id do ticket?",
    `<:curva:1470545452574183424>${interaction.channelId} ➔ ${renamed}`,
    "<:npc2:1470545447239159818>Quem abriu o ticket?",
    `<:curva:1470545452574183424><@${instance.openerId}> ➔ ${instance.openerId}`,
    "<:lock:1470545449109815499>Quem atendeu?",
    `<:curva:1470545452574183424><@${interaction.user.id}> ➔ ${interaction.user.id}`,
    "<:lock:1470545449109815499>Quando foi fechado?",
    `<:curva:1470545452574183424><t:${closedAtUnix}:F>`,
  ];

  const buttonRow = new ActionRowBuilder<ButtonBuilder>();
  const channelId = interaction.channelId;
  const guildId = interaction.guildId;

  if (interaction.channel?.type === ChannelType.PrivateThread) {
    const threadUrl = `https://discord.com/channels/${guildId}/${channelId}`;
    buttonRow.addComponents(
      new ButtonBuilder()
        .setLabel("Ver transcrição")
        .setStyle(ButtonStyle.Link)
        .setURL(threadUrl),
    );

    await logChannel.send({
      flags: ["IsComponentsV2"],
      components: [
        createContainer(
          constants.colors.primary,
          makeSection(lines.join("\n")),
        ),
        buttonRow,
      ],
    }).catch(() => {});
    return;
  }

  const transcript = await buildTranscriptHtml(interaction.channel).catch(() => null);
  if (transcript) {
    const attachment = new AttachmentBuilder(Buffer.from(transcript, "utf-8"), {
      name: `transcript-${channelId}.html`,
    });

    const message = await logChannel
      .send({
        files: [attachment],
        flags: ["IsComponentsV2"],
        components: [
          createContainer(
            constants.colors.primary,
            makeSection(lines.join("\n")),
          ),
        ],
      })
      .catch(() => null);

    const attachmentUrl = message?.attachments.first()?.url;
    if (attachmentUrl) {
      buttonRow.addComponents(
        new ButtonBuilder()
          .setLabel("Ver transcrição")
          .setStyle(ButtonStyle.Link)
          .setURL(attachmentUrl),
      );

      await message.edit({
        flags: ["IsComponentsV2"],
        components: [
          createContainer(
            constants.colors.primary,
            makeSection(lines.join("\n")),
          ),
          buttonRow,
        ],
      }).catch(() => {});
    }

    return;
  }

  await logChannel.send({
    flags: ["IsComponentsV2"],
    components: [
      createContainer(
        constants.colors.primary,
        makeSection(lines.join("\n")),
      ),
    ],
  }).catch(() => {});
}

async function buildTranscriptHtml(channel: any) {
  if (!channel?.isTextBased?.()) return null;
  const messages = await channel.messages.fetch({ limit: 100 }).catch(() => null);
  if (!messages) return null;

  const sorted = (Array.from(messages.values()) as any[]).sort(
    (a: any, b: any) => a.createdTimestamp - b.createdTimestamp,
  );

  const items = sorted
    .map((msg: any) => {
      const author = msg.author?.tag || "Unknown";
      const time = new Date(msg.createdTimestamp).toLocaleString("pt-BR");
      const content = msg.content
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
      return `<div class="msg"><div class="meta"><span class="author">${author}</span><span class="time">${time}</span></div><div class="content">${content || ""}</div></div>`;
    })
    .join("\n");

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Transcript</title>
  <style>
    body { background:#1e1f22; color:#dbdee1; font-family:Arial, sans-serif; padding:24px; }
    .msg { padding:12px 0; border-bottom:1px solid #2b2d31; }
    .meta { font-size:12px; color:#a1a1aa; margin-bottom:6px; display:flex; gap:8px; }
    .author { color:#f2f3f5; font-weight:600; }
    .content { white-space:pre-wrap; }
  </style>
</head>
<body>
  <h2>Transcript</h2>
  ${items}
</body>
</html>`;
}
