import { createResponder } from "#base";
import { ResponderType } from "@constatic/base";
import { ChannelType, MessageFlags } from "discord.js";
import {
  getTicketInstanceByChannelId,
  saveTicketInstance,
} from "../../../database/tickets.js";
import {
  ensureTicketConfig,
  isStaffMember,
  parseSingleId,
} from "../../utils/tickets.js";

createResponder({
  customId: "/ticket_modal/:action",
  types: [ResponderType.Modal, ResponderType.ModalComponent],
  cache: "cached",
  parse: (params) => ({ action: params.action }),
  async run(interaction, params) {
    if (!interaction.isModalSubmit()) return;

    try {
      console.log("🧩 [ticket-actions-modal]", interaction.customId);
      await interaction.deferReply({
        flags: MessageFlags.Ephemeral,
      });

      const action = params.action as
        | "rename"
        | "add_member"
        | "remove_member";

      const config = await ensureTicketConfig(interaction.guildId!);
      if (!isStaffMember(interaction.member, config)) {
        await interaction.editReply({
          content: "❌ Apenas staff pode usar.",
        });
        return;
      }

      if (!interaction.channelId) {
        await interaction.editReply({
          content: "❌ Canal inválido.",
        });
        return;
      }

      const instance = await getTicketInstanceByChannelId(interaction.channelId);

      if (!instance) {
        await interaction.editReply({
          content: "❌ Ticket não encontrado.",
        });
        return;
      }

      if (action === "rename") {
        const name = interaction.fields.getTextInputValue("name").trim();

        if (!name) {
          await interaction.editReply({
            content: "❌ Nome inválido.",
          });
          return;
        }

        await interaction.channel?.setName(name).catch(() => {});
        instance.renamedTo = name;
        await saveTicketInstance(instance);

        await interaction.editReply({
          content: "✅ Ticket renomeado.",
        });
        return;
      }

      const rawMember = interaction.fields.getTextInputValue("member").trim();
      const memberId = parseSingleId(rawMember);

      if (!memberId) {
        await interaction.editReply({
          content: "❌ Membro inválido.",
        });
        return;
      }

      const channel = interaction.channel;
      if (!channel) return;

      if (action === "add_member") {
        if (channel.type === ChannelType.PrivateThread) {
          await channel.members.add(memberId).catch(() => {});
        } else if (
          channel.type === ChannelType.GuildText ||
          channel.type === ChannelType.GuildAnnouncement
        ) {
          await (channel as any).permissionOverwrites.edit(memberId, {
            ViewChannel: true,
            SendMessages: true,
            ReadMessageHistory: true,
            AttachFiles: true,
            EmbedLinks: true,
          });
        }

        await interaction.editReply({
          content: "✅ Membro adicionado.",
        });
        return;
      }

      if (action === "remove_member") {
        if (channel.type === ChannelType.PrivateThread) {
          await channel.members.remove(memberId).catch(() => {});
        } else if (
          channel.type === ChannelType.GuildText ||
          channel.type === ChannelType.GuildAnnouncement
        ) {
          await (channel as any).permissionOverwrites.edit(memberId, {
            ViewChannel: false,
            SendMessages: false,
            ReadMessageHistory: false,
            AttachFiles: false,
            EmbedLinks: false,
          });
        }

        await interaction.editReply({
          content: "✅ Membro removido.",
        });
        return;
      }
    } catch (error) {
      console.error("❌ Erro no modal ticket_actions:", error);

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
