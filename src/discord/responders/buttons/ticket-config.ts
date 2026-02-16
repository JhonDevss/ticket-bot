import { createResponder } from "#base";
import { ResponderType } from "@constatic/base";
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} from "discord.js";

createResponder({
  customId: "/ticket_config_action/:action",
  types: [ResponderType.Button],
  cache: "cached",
  parse: (params) => ({ action: params.action }),
  async run(interaction, params) {
    if (!interaction.isButton()) return;

    const action = params.action as
      | "set_name_template"
      | "set_staff"
      | "set_open_category"
      | "set_closed_category"
      | "set_thread_channel"
      | "set_log_channel";

    let modalTitle = "Configurar";
    let inputLabel = "Valor";
    let placeholder = "";

    switch (action) {
      case "set_name_template":
        modalTitle = "Nome do ticket";
        inputLabel = "Template do nome";
        placeholder = "ticket-{counter}";
        break;
      case "set_staff":
        modalTitle = "Cargos staff";
        inputLabel = "IDs/menções dos cargos (separe por espaço)";
        placeholder = "@Suporte @Staff";
        break;
      case "set_open_category":
        modalTitle = "Categoria de abertura";
        inputLabel = "ID/menção da categoria";
        placeholder = "#Tickets";
        break;
      case "set_closed_category":
        modalTitle = "Categoria de fechamento";
        inputLabel = "ID/menção da categoria";
        placeholder = "#Tickets-Fechados";
        break;
      case "set_thread_channel":
        modalTitle = "Canal de tópicos";
        inputLabel = "ID/menção do canal";
        placeholder = "#suporte";
        break;
      case "set_log_channel":
        modalTitle = "Canal de logs";
        inputLabel = "ID/menção do canal";
        placeholder = "#logs";
        break;
      default:
        return;
    }

    const input = new TextInputBuilder()
      .setCustomId("value")
      .setLabel(inputLabel)
      .setStyle(TextInputStyle.Short)
      .setPlaceholder(placeholder)
      .setRequired(false);

    const modal = new ModalBuilder()
      .setCustomId(`/ticket_config_modal/${action}`)
      .setTitle(modalTitle)
      .addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(input));

    await interaction.showModal(modal);
  },
});

createResponder({
  customId: "/ticket_config_action/set_mode",
  types: [ResponderType.Button],
  cache: "cached",
  async run(interaction) {
    if (!interaction.isButton()) return;

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId("/ticket_mode/chat")
        .setLabel("💬 Chat Normal")
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId("/ticket_mode/thread")
        .setLabel("📌 Tópico Privado")
        .setStyle(ButtonStyle.Secondary),
    );

    await interaction.reply({
      flags: ["Ephemeral"],
      components: [row],
      content: "Escolha o modo do ticket:",
    });
  },
});
