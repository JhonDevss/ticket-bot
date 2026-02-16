import { createResponder } from "#base";
import { ResponderType } from "@constatic/base";
import { MessageFlags } from "discord.js";
import {
  buildTicketPanelComponents,
  buildTicketPanelContainer,
} from "../../utils/tickets.js";
import { ensureTicketPanel, saveTicketPanel } from "../../../database/tickets.js";

createResponder({
  customId: "/ticket_panel_modal/:action",
  types: [ResponderType.Modal, ResponderType.ModalComponent],
  cache: "cached",
  parse: (params) => ({ action: params.action }),
  async run(interaction, params) {
    if (!interaction.isModalSubmit()) return;

    try {
      console.log("🧩 [ticket-panel-modal]", interaction.customId);
      await interaction.deferReply({
        flags: MessageFlags.Ephemeral,
      });

      const action = params.action as
        | "set_description"
        | "set_images"
        | "set_colors"
        | "add_item";
      const guildId = interaction.guildId!;

      const panel = await ensureTicketPanel(guildId);

      if (action === "set_description") {
        const description = interaction.fields
          .getTextInputValue("description")
          ?.trim();
        panel.description = description || "";
        await saveTicketPanel(panel);
      }

      if (action === "set_images") {
        const thumbnail = interaction.fields
          .getTextInputValue("thumbnail")
          ?.trim();
        const image = interaction.fields.getTextInputValue("image")?.trim();

        panel.thumbnailUrl = thumbnail || null;
        panel.imageUrl = image || null;
        await saveTicketPanel(panel);
      }

      if (action === "set_colors") {
        const panelColorRaw = interaction.fields
          .getTextInputValue("panel_color")
          ?.trim();

        const panelColor = panelColorRaw || null;
        if (panelColor && !/^#?[0-9a-f]{6}$/i.test(panelColor)) {
          await interaction.editReply({
            content: "❌ Cor inválida. Use HEX como #5865F2 ou deixe vazio.",
          });
          return;
        }

        panel.accentColor = panelColor
          ? panelColor.startsWith("#")
            ? panelColor
            : `#${panelColor}`
          : null;
        await saveTicketPanel(panel);
      }

      if (action === "add_item") {
        const label = interaction.fields.getTextInputValue("label")?.trim();
        const emoji = interaction.fields.getTextInputValue("emoji")?.trim();
        const buttonStyleRaw = interaction.fields
          .getTextInputValue("button_style")
          ?.trim()
          .toLowerCase();
        const category = interaction.fields
          .getTextInputValue("category")
          ?.trim();

        if (!label || !category) {
          await interaction.editReply({
            content: "❌ Nome e categoria são obrigatórios.",
          });
          return;
        }

        if (
          buttonStyleRaw &&
          !["primary", "secondary", "success", "danger"].includes(buttonStyleRaw)
        ) {
          await interaction.editReply({
            content:
              "❌ Cor do botão inválida. Use primary/secondary/success/danger.",
          });
          return;
        }

        panel.items.push({
          label,
          emoji: emoji || null,
          category,
          buttonStyle:
            (buttonStyleRaw as
              | "primary"
              | "secondary"
              | "success"
              | "danger") ||
            panel.buttonStyle ||
            "primary",
        });

        await saveTicketPanel(panel);
      }

      const sourceMessage = interaction.message;
      if (sourceMessage && sourceMessage.edit) {
        await sourceMessage
          .edit({
            flags: ["IsComponentsV2"],
            components: [
              buildTicketPanelContainer(panel),
              ...buildTicketPanelComponents(panel),
            ],
          })
          .catch(() => {});
      }

      await interaction.editReply({
        content: "✅ Alteração salva com sucesso!",
      });
    } catch (error) {
      console.error("❌ Erro no modal ticket_panel:", error);

      const payload = {
        content: "❌ Algo deu errado. Tente novamente.",
      };

      if (interaction.deferred || interaction.replied) {
        await interaction.editReply(payload).catch(() => {});
      } else {
        await interaction.reply(payload).catch(() => {});
      }
    }
  },
});
