import { createResponder } from "#base";
import { ResponderType } from "@constatic/base";
import {
  ActionRowBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} from "discord.js";
import { ensureTicketPanel, saveTicketPanel } from "../../../database/tickets.js";
import {
  buildTicketPanelComponents,
  buildTicketPanelContainer,
} from "../../utils/tickets.js";

createResponder({
  customId: "/ticket_panel_action/:action",
  types: [ResponderType.Button],
  cache: "cached",
  parse: (params) => ({ action: params.action }),
  async run(interaction, params) {
    if (!interaction.isButton()) return;

    const action = params.action as
      | "set_description"
      | "set_images"
      | "set_colors"
      | "add_item"
      | "clear_items";

    const guildId = interaction.guildId!;

    if (action === "clear_items") {
      const panel = await ensureTicketPanel(guildId);

      panel.items = [];
      await saveTicketPanel(panel);

      await interaction.update({
        flags: ["IsComponentsV2"],
        components: [
          buildTicketPanelContainer(panel),
          ...buildTicketPanelComponents(panel),
        ],
      });
      return;
    }

    if (action === "set_description") {
      const input = new TextInputBuilder()
        .setCustomId("description")
        .setLabel("Descrição do painel")
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(false);

      const modal = new ModalBuilder()
        .setCustomId("/ticket_panel_modal/set_description")
        .setTitle("Descrição do painel")
        .addComponents(
          new ActionRowBuilder<TextInputBuilder>().addComponents(input),
        );

      await interaction.showModal(modal);
      return;
    }

    if (action === "set_images") {
      const thumbnail = new TextInputBuilder()
        .setCustomId("thumbnail")
        .setLabel("URL da thumbnail (opcional)")
        .setStyle(TextInputStyle.Short)
        .setRequired(false);

      const image = new TextInputBuilder()
        .setCustomId("image")
        .setLabel("URL da imagem (opcional)")
        .setStyle(TextInputStyle.Short)
        .setRequired(false);

      const modal = new ModalBuilder()
        .setCustomId("/ticket_panel_modal/set_images")
        .setTitle("Imagens do painel")
        .addComponents(
          new ActionRowBuilder<TextInputBuilder>().addComponents(thumbnail),
          new ActionRowBuilder<TextInputBuilder>().addComponents(image),
        );

      await interaction.showModal(modal);
      return;
    }

    if (action === "set_colors") {
      const panelColor = new TextInputBuilder()
        .setCustomId("panel_color")
        .setLabel("Cor da lateral (hex)")
        .setStyle(TextInputStyle.Short)
        .setRequired(false)
        .setPlaceholder("#5865F2");

      const modal = new ModalBuilder()
        .setCustomId("/ticket_panel_modal/set_colors")
        .setTitle("Cores do painel")
        .addComponents(
          new ActionRowBuilder<TextInputBuilder>().addComponents(panelColor),
        );

      await interaction.showModal(modal);
      return;
    }

    if (action === "add_item") {
      const label = new TextInputBuilder()
        .setCustomId("label")
        .setLabel("Nome do botão/opção")
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

      const emoji = new TextInputBuilder()
        .setCustomId("emoji")
        .setLabel("Emoji (opcional)")
        .setStyle(TextInputStyle.Short)
        .setRequired(false);

      const buttonStyle = new TextInputBuilder()
        .setCustomId("button_style")
        .setLabel("Cor do botão")
        .setStyle(TextInputStyle.Short)
        .setRequired(false)
        .setPlaceholder("primary - secondary - success - danger");

      const category = new TextInputBuilder()
        .setCustomId("category")
        .setLabel("Categoria do ticket")
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

      const modal = new ModalBuilder()
        .setCustomId("/ticket_panel_modal/add_item")
        .setTitle("Nova opção de ticket")
        .addComponents(
          new ActionRowBuilder<TextInputBuilder>().addComponents(label),
          new ActionRowBuilder<TextInputBuilder>().addComponents(emoji),
          new ActionRowBuilder<TextInputBuilder>().addComponents(buttonStyle),
          new ActionRowBuilder<TextInputBuilder>().addComponents(category),
        );

      await interaction.showModal(modal);
    }
  },
});
