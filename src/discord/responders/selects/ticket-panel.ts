import { createResponder } from "#base";
import { ResponderType } from "@constatic/base";
import { ensureTicketPanel, saveTicketPanel } from "../../../database/tickets.js";
import {
  buildTicketPanelComponents,
  buildTicketPanelContainer,
} from "../../utils/tickets.js";

createResponder({
  customId: "/ticket_panel_type",
  types: [ResponderType.StringSelect],
  cache: "cached",
  async run(interaction) {
    if (!interaction.isStringSelectMenu()) return;

    const selected = interaction.values[0] as "button" | "select";
    const guildId = interaction.guildId!;

    const panel = await ensureTicketPanel(guildId);

    panel.type = selected;
    await saveTicketPanel(panel);

    await interaction.update({
      flags: ["IsComponentsV2"],
      components: [
        buildTicketPanelContainer(panel),
        ...buildTicketPanelComponents(panel),
      ],
    });
  },
});
