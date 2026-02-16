import { createResponder } from "#base";
import { ResponderType } from "@constatic/base";
import {
  buildTicketConfigComponents,
  buildTicketConfigContainer,
  ensureTicketConfig,
} from "../../utils/tickets.js";
import { saveTicketConfig } from "../../../database/tickets.js";

createResponder({
  customId: "/ticket_mode/:mode",
  types: [ResponderType.Button],
  cache: "cached",
  parse: (params) => ({ mode: params.mode as "chat" | "thread" }),
  async run(interaction, params) {
    if (!interaction.isButton()) return;

    const guildId = interaction.guildId!;
    const config = await ensureTicketConfig(guildId);

    config.mode = params.mode === "thread" ? "thread" : "channel";
    await saveTicketConfig(config);

    if (interaction.channel?.isTextBased()) {
      await interaction.channel
        .send({
          flags: ["IsComponentsV2"],
          components: [
            buildTicketConfigContainer(config),
            ...buildTicketConfigComponents(),
          ],
        })
        .catch(() => {});
    }

    await interaction.reply({
      flags: ["Ephemeral"],
      content: `✅ Modo alterado para: ${params.mode === "thread" ? "📌 Tópico Privado" : "💬 Chat Normal"}`,
    });
  },
});
