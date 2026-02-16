import { createResponder } from "#base";
import { ResponderType } from "@constatic/base";
import { MessageFlags } from "discord.js";
import { createContainer } from "@magicyan/discord";
import {
  buildSectionWithThumbnail,
  openTicket,
} from "../../utils/tickets.js";

createResponder({
  customId: "/ticket_open/:index",
  types: [ResponderType.Button],
  cache: "cached",
  parse: (params) => ({ index: params.index }),
  async run(interaction, params) {
    if (!interaction.isButton()) return;

    await interaction.deferReply({
      flags: MessageFlags.Ephemeral | MessageFlags.IsComponentsV2,
    });

    const index = Number(params.index);
    if (Number.isNaN(index)) {
      await interaction.editReply({
        flags: ["IsComponentsV2"],
        components: [
          createContainer(
            constants.colors.danger,
            buildSectionWithThumbnail(
              "❌ Opção inválida.",
            ),
          ),
        ],
      });
      return;
    }

    const result = await openTicket(interaction, index);

    if (!result.ok) {
      await interaction.editReply({
        flags: ["IsComponentsV2"],
        components: [
          createContainer(
            constants.colors.danger,
            buildSectionWithThumbnail(
              result.message,
            ),
          ),
        ],
      });
      return;
    }

    await interaction.editReply({
      flags: ["IsComponentsV2"],
      components: [
        createContainer(
          constants.colors.success,
          buildSectionWithThumbnail(
            `✅ Ticket criado: <#${result.channelId}>`,
          ),
        ),
      ],
    });
  },
});
