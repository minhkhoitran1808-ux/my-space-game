package com.example.glowore.network;

import com.example.glowore.GlowOreMod;
import io.netty.buffer.ByteBuf;
import java.util.ArrayList;
import java.util.List;
import net.fabricmc.fabric.api.networking.v1.PayloadTypeRegistry;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.ByteBufCodecs;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;

/** Gói tin luân hồi: màn hình chọn mức mất tu vi, đánh dấu món đồ giữ lại. */
public final class ReincarnationPayloads {
	private ReincarnationPayloads() {
	}

	/** Server → client: mở màn hình chọn với các mức cho phép; danh sách rỗng = đã chọn xong, đóng màn hình. */
	public record PenaltyPrompt(List<Integer> options) implements CustomPacketPayload {
		public static final Type<PenaltyPrompt> TYPE = new Type<>(GlowOreMod.id("penalty_prompt"));
		public static final StreamCodec<ByteBuf, PenaltyPrompt> CODEC = new StreamCodec<>() {
			@Override
			public PenaltyPrompt decode(ByteBuf buf) {
				int size = Math.min(16, ByteBufCodecs.VAR_INT.decode(buf));
				List<Integer> list = new ArrayList<>(size);
				for (int i = 0; i < size; i++) list.add(ByteBufCodecs.VAR_INT.decode(buf));
				return new PenaltyPrompt(List.copyOf(list));
			}

			@Override
			public void encode(ByteBuf buf, PenaltyPrompt p) {
				ByteBufCodecs.VAR_INT.encode(buf, p.options.size());
				for (int v : p.options) ByteBufCodecs.VAR_INT.encode(buf, v);
			}
		};

		@Override
		public Type<PenaltyPrompt> type() {
			return TYPE;
		}
	}

	/** Client → server: chọn mức mất tu vi (chỉ nhận một lần). */
	public record ChoosePenalty(int percent) implements CustomPacketPayload {
		public static final Type<ChoosePenalty> TYPE = new Type<>(GlowOreMod.id("choose_penalty"));
		public static final StreamCodec<ByteBuf, ChoosePenalty> CODEC =
				ByteBufCodecs.VAR_INT.map(ChoosePenalty::new, ChoosePenalty::percent);

		@Override
		public Type<ChoosePenalty> type() {
			return TYPE;
		}
	}

	/** Client → server: đánh dấu món đang cầm ở tay chính (ô được chọn) là món giữ khi chết; tay trống = bỏ chọn. */
	public record MarkKeptSlot() implements CustomPacketPayload {
		public static final Type<MarkKeptSlot> TYPE = new Type<>(GlowOreMod.id("mark_kept_slot"));
		public static final StreamCodec<ByteBuf, MarkKeptSlot> CODEC = StreamCodec.unit(new MarkKeptSlot());

		@Override
		public Type<MarkKeptSlot> type() {
			return TYPE;
		}
	}

	static void registerTypes(PayloadTypeRegistry<RegistryFriendlyByteBuf> serverbound,
			PayloadTypeRegistry<RegistryFriendlyByteBuf> clientbound) {
		clientbound.register(PenaltyPrompt.TYPE, PenaltyPrompt.CODEC);
		serverbound.register(ChoosePenalty.TYPE, ChoosePenalty.CODEC);
		serverbound.register(MarkKeptSlot.TYPE, MarkKeptSlot.CODEC);
	}
}
