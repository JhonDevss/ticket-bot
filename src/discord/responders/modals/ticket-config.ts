import { createResponder } from "#base";
import { ResponderType } from "@constatic/base";
import { MessageFlags } from "discord.js";
import { ensureTicketConfig, saveTicketConfig } from "../../../database/tickets.js";
import {
  buildTicketConfigComponents,
  buildTicketConfigContainer,
  parseMultipleIds,
  parseSingleId,
} from "../../utils/tickets.js";

createResponder({
  customId: "/ticket_config_modal/:action",
  types: [ResponderType.Modal, ResponderType.ModalComponent],
  cache: "cached",
  parse: (params) => ({ action: params.action }),
  async run(interaction, params) {
    if (!interaction.isModalSubmit()) return;

    await interaction.deferReply({
      flags: MessageFlags.Ephemeral,
    });

    const action = params.action as
      | "set_mode"
      | "set_name_template"
      | "set_staff"
      | "set_open_category"
      | "set_closed_category"
      | "set_thread_channel"
      | "set_log_channel";

    const input = interaction.fields.getTextInputValue("value")?.trim();
    const guildId = interaction.guildId!;

    const config = await ensureTicketConfig(guildId);

    switch (action) {
      case "set_mode": {
        const value = (input || "").toLowerCase();
        const isThread =
          value.includes("topico") ||
          value.includes("tópico") ||
          value.includes("thread") ||
          value.includes("privado");
        config.mode = isThread ? "thread" : "channel";
        break;
      }
      case "set_staff":
        config.staffRoleIds = parseMultipleIds(input);
        break;
      case "set_name_template":
        config.nameTemplate = input || "ticket-{counter}";
        break;
      case "set_open_category":
        config.openCategoryId = parseSingleId(input);
        break;
      case "set_closed_category":
        config.closedCategoryId = parseSingleId(input);
        break;
      case "set_thread_channel":
        config.threadChannelId = parseSingleId(input);
        break;
      case "set_log_channel":
        config.logChannelId = parseSingleId(input);
        break;
      default:
        break;
    }

    await saveTicketConfig(config);

    const sourceMessage = interaction.message;
    if (sourceMessage && sourceMessage.edit) {
      await sourceMessage
        .edit({
          flags: ["IsComponentsV2"],
          components: [
            buildTicketConfigContainer(config),
            ...buildTicketConfigComponents(),
          ],
        })
        .catch(() => {});
    }

    await interaction.editReply({
      content: "✅ Configuração salva com sucesso!",
    });
  },
});
