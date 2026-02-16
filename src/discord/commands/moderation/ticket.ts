import { createCommand } from "#base";
import {
  ApplicationCommandOptionType,
  ApplicationCommandType,
  ChannelType,
  PermissionFlagsBits,
} from "discord.js";
import {
  buildTicketConfigComponents,
  buildTicketConfigContainer,
  buildTicketOpenComponents,
  buildTicketPanelComponents,
  buildTicketPanelContainer,
  buildTicketMainComponents,
  buildTicketMainContainer,
  buildSectionWithThumbnail,
  ensureTicketConfig,
  ensureTicketPanel,
} from "../../utils/tickets.js";
import { createContainer } from "@magicyan/discord";
import {
  getTicketInstanceByChannelId,
  getTicketPanel,
  saveTicketInstance,
} from "../../../database/tickets.js";

createCommand({
  name: "ticket",
  description: "Configuração e painel do sistema de tickets",
  type: ApplicationCommandType.ChatInput,
  dmPermission: false,
  defaultMemberPermissions: PermissionFlagsBits.Administrator,
  options: [
    {
      name: "config",
      description: "Abrir painel de configuração",
      type: ApplicationCommandOptionType.Subcommand,
    },
    {
      name: "panel",
      description: "Abrir painel de criação do painel de abertura",
      type: ApplicationCommandOptionType.Subcommand,
    },
    {
      name: "panel_send",
      description: "Enviar o painel de abertura em um canal",
      type: ApplicationCommandOptionType.Subcommand,
      options: [
        {
          name: "channel",
          description: "Canal para enviar o painel",
          type: ApplicationCommandOptionType.Channel,
          required: true,
          channelTypes: [
            ChannelType.GuildText,
            ChannelType.GuildAnnouncement,
          ],
        },
      ],
    },
    {
      name: "unclaim",
      description: "Remover claim do ticket atual",
      type: ApplicationCommandOptionType.Subcommand,
      options: [
        {
          name: "channel",
          description: "Canal do ticket (opcional)",
          type: ApplicationCommandOptionType.Channel,
          required: false,
          channelTypes: [ChannelType.GuildText, ChannelType.PrivateThread],
        },
      ],
    },
  ],

  async run(interaction) {
    if (!interaction.guild || !interaction.guildId) {
      return interaction.reply({
        content: "❌ Este comando só pode ser usado em servidores.",
        ephemeral: true,
      });
    }

    if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({
        content: "❌ Apenas administradores podem usar este comando.",
        ephemeral: true,
      });
    }

    const subcommand = interaction.options.getSubcommand(true);
    const guildId = interaction.guildId;

    if (subcommand === "config") {
      const config = await ensureTicketConfig(guildId);

      return interaction.reply({
        flags: ["Ephemeral", "IsComponentsV2"],
        components: [
          buildTicketConfigContainer(config),
          ...buildTicketConfigComponents(),
        ],
      });
    }

    if (subcommand === "panel") {
      const panel = await ensureTicketPanel(guildId);

      return interaction.reply({
        flags: ["IsComponentsV2"],
        components: [
          buildTicketPanelContainer(panel),
          ...buildTicketPanelComponents(panel),
        ],
      });
    }

    if (subcommand === "panel_send") {
      const channel = interaction.options.getChannel("channel", true);

      if (!channel.isTextBased()) {
        return interaction.reply({
          content: "❌ O canal selecionado não aceita mensagens.",
          ephemeral: true,
        });
      }

      const panel = await getTicketPanel(guildId);

      if (!panel || !panel.items?.length) {
        const container = createContainer(
          constants.colors.danger,
          buildSectionWithThumbnail(
            "❌ Nenhum painel configurado. Use /ticket panel para configurar.",
          ),
        );

        return interaction.reply({
          flags: ["Ephemeral", "IsComponentsV2"],
          components: [container],
        });
      }

      const container = buildTicketPanelContainer(panel);
      const components = buildTicketOpenComponents(panel);

      await channel.send({
        flags: ["IsComponentsV2"],
        components: [container, ...components],
      });

      return interaction.reply({
        flags: ["Ephemeral", "IsComponentsV2"],
        components: [
          createContainer(
            constants.colors.success,
            buildSectionWithThumbnail(
              "✅ Painel enviado com sucesso.",
            ),
          ),
        ],
      });
    }


    if (subcommand === "unclaim") {
      const targetChannel =
        interaction.options.getChannel("channel") || interaction.channel;

      if (!targetChannel) {
        return interaction.reply({
          flags: ["Ephemeral", "IsComponentsV2"],
          components: [
            createContainer(
              constants.colors.danger,
              buildSectionWithThumbnail(
                "❌ Canal inválido.",
              ),
            ),
          ],
        });
      }

      const instance = await getTicketInstanceByChannelId(targetChannel.id);

      if (!instance) {
        return interaction.reply({
          flags: ["Ephemeral", "IsComponentsV2"],
          components: [
            createContainer(
              constants.colors.danger,
              buildSectionWithThumbnail(
                "❌ Ticket não encontrado.",
              ),
            ),
          ],
        });
      }

      instance.claimedById = null;
      await saveTicketInstance(instance);

      if (instance.panelMessageId && targetChannel.isTextBased()) {
        const panelMessage = await targetChannel.messages
          .fetch(instance.panelMessageId)
          .catch(() => null);

        await panelMessage?.edit({
          flags: ["IsComponentsV2"],
          components: [
            buildTicketMainContainer(
              instance.openerId,
              instance.categoryLabel || "Sem categoria",
              instance.claimedById,
              instance.buttonStyle,
            ),
            ...buildTicketMainComponents(false),
          ],
        });
      }

      return interaction.reply({
        flags: ["Ephemeral", "IsComponentsV2"],
        components: [
          createContainer(
            constants.colors.success,
            buildSectionWithThumbnail(
              "✅ Claim removido.",
            ),
          ),
        ],
      });
    }

    return interaction.reply({
      content: "❌ Subcomando não suportado.",
      ephemeral: true,
    });
  },
});
