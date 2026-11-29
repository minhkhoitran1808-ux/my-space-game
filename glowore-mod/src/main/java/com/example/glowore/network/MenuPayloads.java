package com.example.glowore.network;

import com.example.glowore.GlowOreMod;
import io.netty.buffer.ByteBuf;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.ByteBufCodecs;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;

/** Gói tin của menu Linh Khí. */
public final class MenuPayloads {
	private MenuPayloads() {
	}

	/** Client → server: xin dữ liệu để hiển thị menu. */
	public record Request() implements CustomPacketPayload {
		public static final Type<Request> TYPE = new Type<>(GlowOreMod.id("menu_request"));
		public static final StreamCodec<ByteBuf, Request> CODEC = StreamCodec.unit(new Request());

		@Override
		public Type<Request> type() {
			return TYPE;
		}
	}

	/**
	 * Server → client: trạng thái hiện tại.
	 *
	 * @param milestoneMask bit i = mốc thứ i (theo thứ tự enum Milestone) đã đạt
	 * @param maxHp         máu tối đa hiện tại từ tu vi (gốc + phần cộng đang có hiệu lực)
	 * @param capHp         trần máu theo n mốc
	 * @param expNeed       kinh nghiệm cần cho bước kế tiếp (-1 = đã tối đa)
	 * @param atCap         đã chạm trần của n hiện tại
	 * @param keptSlot      ô đồ giữ khi chết (-1 = chưa chọn)
	 * @param fortunePercent cơ duyên hiện tại (%), vd 25 = +25% hạt/giây
	 * @param canEdit       người chơi có quyền chỉnh (op / bật cheat)
	 */
	public record Data(int milestoneMask, int extraHp, int exp, int lossPercent,
			int maxHp, int capHp, int expNeed, boolean atCap, int keptSlot, int fortunePercent, boolean canEdit) implements CustomPacketPayload {
		public static final Type<Data> TYPE = new Type<>(GlowOreMod.id("menu_data"));
		public static final StreamCodec<ByteBuf, Data> CODEC = new StreamCodec<>() {
			@Override
			public Data decode(ByteBuf buf) {
				return new Data(ByteBufCodecs.VAR_INT.decode(buf), ByteBufCodecs.VAR_INT.decode(buf),
						ByteBufCodecs.VAR_INT.decode(buf), ByteBufCodecs.VAR_INT.decode(buf),
						ByteBufCodecs.VAR_INT.decode(buf), ByteBufCodecs.VAR_INT.decode(buf),
						ByteBufCodecs.INT.decode(buf), ByteBufCodecs.BOOL.decode(buf), ByteBufCodecs.INT.decode(buf),
						ByteBufCodecs.VAR_INT.decode(buf), ByteBufCodecs.BOOL.decode(buf));
			}

			@Override
			public void encode(ByteBuf buf, Data d) {
				ByteBufCodecs.VAR_INT.encode(buf, d.milestoneMask);
				ByteBufCodecs.VAR_INT.encode(buf, d.extraHp);
				ByteBufCodecs.VAR_INT.encode(buf, d.exp);
				ByteBufCodecs.VAR_INT.encode(buf, d.lossPercent);
				ByteBufCodecs.VAR_INT.encode(buf, d.maxHp);
				ByteBufCodecs.VAR_INT.encode(buf, d.capHp);
				ByteBufCodecs.INT.encode(buf, d.expNeed);
				ByteBufCodecs.BOOL.encode(buf, d.atCap);
				ByteBufCodecs.INT.encode(buf, d.keptSlot);
				ByteBufCodecs.VAR_INT.encode(buf, d.fortunePercent);
				ByteBufCodecs.BOOL.encode(buf, d.canEdit);
			}
		};

		public boolean has(int milestoneIndex) {
			return (milestoneMask & (1 << milestoneIndex)) != 0;
		}

		public int count() {
			return Integer.bitCount(milestoneMask);
		}

		@Override
		public Type<Data> type() {
			return TYPE;
		}
	}

	/** Các thao tác trong menu (chỉ người có quyền). */
	public enum Action {
		/** value = n: đạt n mốc đầu, thu hồi phần còn lại. */
		SET_COUNT,
		/** value = chỉ số mốc: bật/tắt mốc đó. */
		TOGGLE_MILESTONE,
		/** Đưa tu vi (extraHp, exp) về 0. */
		RESET_CULTIVATION,
		/** value = số kinh nghiệm cộng thêm (để test trước khi có hạt khí). */
		ADD_EXP
	}

	/** Client → server: thực hiện thao tác. */
	public record DoAction(Action action, int value) implements CustomPacketPayload {
		public static final Type<DoAction> TYPE = new Type<>(GlowOreMod.id("menu_action"));
		public static final StreamCodec<ByteBuf, DoAction> CODEC = StreamCodec.composite(
				ByteBufCodecs.VAR_INT, a -> a.action.ordinal(),
				ByteBufCodecs.VAR_INT, DoAction::value,
				(ordinal, value) -> new DoAction(Action.values()[Math.floorMod(ordinal, Action.values().length)], value));

		@Override
		public Type<DoAction> type() {
			return TYPE;
		}
	}

	/** Gói tin phải được đăng ký ở cả hai phía: gọi trong onInitialize chung. */
	static void registerTypes(net.fabricmc.fabric.api.networking.v1.PayloadTypeRegistry<RegistryFriendlyByteBuf> serverbound,
			net.fabricmc.fabric.api.networking.v1.PayloadTypeRegistry<RegistryFriendlyByteBuf> clientbound) {
		serverbound.register(Request.TYPE, Request.CODEC);
		serverbound.register(DoAction.TYPE, DoAction.CODEC);
		clientbound.register(Data.TYPE, Data.CODEC);
	}
}
