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

/** Gói tin hạt khí. Server là nguồn sự thật: client chỉ hiển thị và báo "đã bấm hạt id". */
public final class QiPayloads {
	private QiPayloads() {
	}

	/** Client → server: bắt đầu tu luyện. */
	public record Start() implements CustomPacketPayload {
		public static final Type<Start> TYPE = new Type<>(GlowOreMod.id("qi_start"));
		public static final StreamCodec<ByteBuf, Start> CODEC = StreamCodec.unit(new Start());

		@Override
		public Type<Start> type() {
			return TYPE;
		}
	}

	/** Client → server: dừng tu luyện. */
	public record Stop() implements CustomPacketPayload {
		public static final Type<Stop> TYPE = new Type<>(GlowOreMod.id("qi_stop"));
		public static final StreamCodec<ByteBuf, Stop> CODEC = StreamCodec.unit(new Stop());

		@Override
		public Type<Stop> type() {
			return TYPE;
		}
	}

	/** Client → server: đã bấm hạt có id này. */
	public record Click(int particleId) implements CustomPacketPayload {
		public static final Type<Click> TYPE = new Type<>(GlowOreMod.id("qi_click"));
		public static final StreamCodec<ByteBuf, Click> CODEC = ByteBufCodecs.VAR_INT.map(Click::new, Click::particleId);

		@Override
		public Type<Click> type() {
			return TYPE;
		}
	}

	/** Một hạt: vị trí tuyệt đối trong thế giới, màu (khóa trong config), tuổi thọ (tick). */
	public record Particle(int id, double x, double y, double z, String color, int lifetimeTicks) {
	}

	/** Server → client: các hạt vừa sinh (chỉ gửi cho đúng người chơi tu luyện). */
	public record Spawn(List<Particle> particles) implements CustomPacketPayload {
		public static final Type<Spawn> TYPE = new Type<>(GlowOreMod.id("qi_spawn"));
		public static final StreamCodec<ByteBuf, Spawn> CODEC = new StreamCodec<>() {
			@Override
			public Spawn decode(ByteBuf buf) {
				int size = Math.min(64, ByteBufCodecs.VAR_INT.decode(buf));
				List<Particle> list = new ArrayList<>(size);
				for (int i = 0; i < size; i++) {
					list.add(new Particle(ByteBufCodecs.VAR_INT.decode(buf), ByteBufCodecs.DOUBLE.decode(buf),
							ByteBufCodecs.DOUBLE.decode(buf), ByteBufCodecs.DOUBLE.decode(buf),
							ByteBufCodecs.STRING_UTF8.decode(buf), ByteBufCodecs.VAR_INT.decode(buf)));
				}
				return new Spawn(List.copyOf(list));
			}

			@Override
			public void encode(ByteBuf buf, Spawn s) {
				ByteBufCodecs.VAR_INT.encode(buf, s.particles.size());
				for (Particle p : s.particles) {
					ByteBufCodecs.VAR_INT.encode(buf, p.id());
					ByteBufCodecs.DOUBLE.encode(buf, p.x());
					ByteBufCodecs.DOUBLE.encode(buf, p.y());
					ByteBufCodecs.DOUBLE.encode(buf, p.z());
					ByteBufCodecs.STRING_UTF8.encode(buf, p.color());
					ByteBufCodecs.VAR_INT.encode(buf, p.lifetimeTicks());
				}
			}
		};

		@Override
		public Type<Spawn> type() {
			return TYPE;
		}
	}

	/**
	 * Server → client: trạng thái tu luyện. active=false → client xóa mọi hạt đang hiển thị.
	 *
	 * @param reason khi dừng: khóa lý do (manual, damaged, died, dimension, cap, no_milestone); rỗng khi bắt đầu
	 */
	public record State(boolean active, String reason) implements CustomPacketPayload {
		public static final Type<State> TYPE = new Type<>(GlowOreMod.id("qi_state"));
		public static final StreamCodec<ByteBuf, State> CODEC = StreamCodec.composite(
				ByteBufCodecs.BOOL, State::active,
				ByteBufCodecs.STRING_UTF8, State::reason,
				State::new);

		@Override
		public Type<State> type() {
			return TYPE;
		}
	}

	static void registerTypes(PayloadTypeRegistry<RegistryFriendlyByteBuf> serverbound,
			PayloadTypeRegistry<RegistryFriendlyByteBuf> clientbound) {
		serverbound.register(Start.TYPE, Start.CODEC);
		serverbound.register(Stop.TYPE, Stop.CODEC);
		serverbound.register(Click.TYPE, Click.CODEC);
		clientbound.register(Spawn.TYPE, Spawn.CODEC);
		clientbound.register(State.TYPE, State.CODEC);
	}
}
