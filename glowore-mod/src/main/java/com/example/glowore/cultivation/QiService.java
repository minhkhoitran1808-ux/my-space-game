package com.example.glowore.cultivation;

import com.example.glowore.GlowOreMod;
import com.example.glowore.config.LinhKhiConfig;
import com.example.glowore.core.LinhKhiWorldData;
import com.example.glowore.core.ModAttachments;
import com.example.glowore.network.QiPayloads;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.random.RandomGenerator;
import net.fabricmc.fabric.api.entity.event.v1.ServerEntityLevelChangeEvents;
import net.fabricmc.fabric.api.entity.event.v1.ServerLivingEntityEvents;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerLifecycleEvents;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerTickEvents;
import net.fabricmc.fabric.api.networking.v1.ServerPlayConnectionEvents;
import net.fabricmc.fabric.api.networking.v1.ServerPlayNetworking;
import net.minecraft.network.chat.Component;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerPlayer;

/**
 * Tu luyện bằng hạt khí — toàn bộ logic ở server (nguồn sự thật).
 * Client chỉ nhận hạt để hiển thị và gửi "bấm hạt id"; server kiểm tra rồi mới cộng kinh nghiệm.
 */
public final class QiService {
	private static final int TICKS_PER_SECOND = 20;
	private static final Map<UUID, Session> SESSIONS = new HashMap<>();
	/** Người chơi bật /linhkhi auto-click (debug). */
	private static final Set<UUID> AUTO_CLICK = new HashSet<>();
	private static final RandomGenerator RANDOM = RandomGenerator.getDefault();

	/** Lý do dừng — khóa lang glowore.qi.stopped.&lt;key&gt;. */
	public enum StopReason {
		MANUAL("manual"), DAMAGED("damaged"), DIED("died"), DIMENSION("dimension"), CAP("cap"),
		NO_MILESTONE("no_milestone"), DISCONNECT("disconnect");

		final String key;

		StopReason(String key) {
			this.key = key;
		}
	}

	private record Live(int id, String color, long expireTick, long spawnTick) {
	}

	private static final class Session {
		final long startTick;
		final long startNanos = System.nanoTime();
		final int startExtraHp;
		long nextSpawnTick;
		long nextRateLogTick;
		final QiMath.Accumulator accumulator = new QiMath.Accumulator();
		final QiMath.RateLimiter clickLimiter;
		final Map<Integer, Live> particles = new LinkedHashMap<>();
		int nextId = 1;
		int spawned, clicked, rejected;
		long expGained;

		Session(long now, int startExtraHp, LinhKhiConfig cfg) {
			this.startTick = now;
			this.startExtraHp = startExtraHp;
			this.nextSpawnTick = now + TICKS_PER_SECOND;
			this.nextRateLogTick = now + (long) cfg.qiParticles.rateLogIntervalSeconds * TICKS_PER_SECOND;
			this.clickLimiter = new QiMath.RateLimiter(cfg.qiParticles.maxClicksPerSecond);
		}

		double seconds(long now) {
			return (now - startTick) / (double) TICKS_PER_SECOND;
		}
	}

	private QiService() {
	}

	public static void register() {
		ServerPlayNetworking.registerGlobalReceiver(QiPayloads.Start.TYPE, (p, ctx) -> start(ctx.player()));
		ServerPlayNetworking.registerGlobalReceiver(QiPayloads.Stop.TYPE, (p, ctx) -> stop(ctx.player(), StopReason.MANUAL));
		ServerPlayNetworking.registerGlobalReceiver(QiPayloads.Click.TYPE,
				(p, ctx) -> click(ctx.player(), p.particleId()));

		ServerTickEvents.END_SERVER_TICK.register(QiService::tick);

		// Thoát tu luyện: bị sát thương, chết, đổi chiều, rời game.
		ServerLivingEntityEvents.AFTER_DAMAGE.register((entity, source, base, taken, blocked) -> {
			if (entity instanceof ServerPlayer player && taken > 0) stop(player, StopReason.DAMAGED);
		});
		ServerLivingEntityEvents.AFTER_DEATH.register((entity, source) -> {
			if (entity instanceof ServerPlayer player) stop(player, StopReason.DIED);
		});
		ServerEntityLevelChangeEvents.AFTER_PLAYER_CHANGE_LEVEL.register(
				(player, origin, destination) -> stop(player, StopReason.DIMENSION));
		ServerPlayConnectionEvents.DISCONNECT.register((handler, server) -> stop(handler.getPlayer(), StopReason.DISCONNECT));
		ServerLifecycleEvents.SERVER_STOPPED.register(server -> SESSIONS.clear());
		// Mốc bị thu hồi / trần thay đổi giữa chừng: tick() tự kiểm tra lại điều kiện mỗi tick.
	}

	public static boolean isActive(ServerPlayer player) {
		return SESSIONS.containsKey(player.getUUID());
	}

	// ------------------------------------------------------------------ bắt đầu / dừng

	public static boolean start(ServerPlayer player) {
		if (isActive(player)) {
			player.sendSystemMessage(Component.translatable("glowore.qi.already"));
			return false;
		}
		LinhKhiConfig cfg = LinhKhiConfig.get();
		int n = milestones(player);
		if (n < cfg.qiParticles.minMilestones) {
			player.sendSystemMessage(Component.translatable("glowore.qi.need_milestone"));
			return false;
		}
		int extra = ModAttachments.get(player).extraHp();
		if (CultivationMath.atCap(extra, n, cfg)) {
			player.sendSystemMessage(Component.translatable("glowore.qi.cap"));
			return false;
		}
		long now = player.level().getServer().getTickCount();
		SESSIONS.put(player.getUUID(), new Session(now, extra, cfg));
		send(player, new QiPayloads.State(true, ""));
		player.sendSystemMessage(Component.translatable("glowore.qi.started"));
		GlowOreMod.LOGGER.info("Tu luyện: {} bắt đầu (n={}, extraHp={}, exp={})", player.getScoreboardName(), n, extra,
				ModAttachments.get(player).exp());
		return true;
	}

	/** Dừng: kinh nghiệm dở giữ nguyên, hạt còn sống bị xóa. */
	public static boolean stop(ServerPlayer player, StopReason reason) {
		Session s = SESSIONS.remove(player.getUUID());
		if (s == null) {
			if (reason == StopReason.MANUAL) player.sendSystemMessage(Component.translatable("glowore.qi.not_active"));
			return false;
		}
		long now = player.level().getServer().getTickCount();
		if (reason != StopReason.DISCONNECT) {
			send(player, new QiPayloads.State(false, reason.key));
			player.sendSystemMessage(Component.translatable("glowore.qi.stopped." + reason.key));
			player.sendSystemMessage(statsLine(s, now));
		}
		logRate("kết thúc (" + reason.key + ")", player, s, now);
		return true;
	}

	// ------------------------------------------------------------------ tick: sinh hạt, hết hạn, auto-click

	private static void tick(MinecraftServer server) {
		if (SESSIONS.isEmpty()) return;
		LinhKhiConfig cfg = LinhKhiConfig.get();
		long now = server.getTickCount();
		for (UUID id : new ArrayList<>(SESSIONS.keySet())) {
			Session s = SESSIONS.get(id);
			ServerPlayer player = server.getPlayerList().getPlayer(id);
			if (s == null) continue;
			if (player == null) {
				SESSIONS.remove(id);
				continue;
			}
			// Điều kiện có thể đổi giữa chừng (mốc bị thu hồi, lệnh admin...)
			int n = milestones(player);
			if (n < cfg.qiParticles.minMilestones) {
				stop(player, StopReason.NO_MILESTONE);
				continue;
			}
			if (CultivationMath.atCap(ModAttachments.get(player).extraHp(), n, cfg)) {
				stop(player, StopReason.CAP);
				continue;
			}

			// Hạt hết hạn
			s.particles.values().removeIf(p -> now > p.expireTick());

			// Mỗi 20 tick: sinh hạt
			if (now >= s.nextSpawnTick) {
				s.nextSpawnTick += TICKS_PER_SECOND;
				int count = s.accumulator.next(QiMath.expectedPerSecond(FortuneService.getBonus(player), cfg));
				spawn(player, s, n, count, now, cfg);
			}

			// Debug: tự bấm (đi qua đúng đường kiểm tra như gói tin thật)
			if (AUTO_CLICK.contains(id)) {
				for (Live p : new ArrayList<>(s.particles.values())) {
					if (now >= p.spawnTick() + cfg.qiParticles.debugAutoClickDelayTicks) {
						click(player, p.id());
						if (!SESSIONS.containsKey(id)) break;
					}
				}
			}

			Session still = SESSIONS.get(id);
			if (still != null && cfg.qiParticles.rateLogIntervalSeconds > 0 && now >= still.nextRateLogTick) {
				still.nextRateLogTick += (long) cfg.qiParticles.rateLogIntervalSeconds * TICKS_PER_SECOND;
				logRate("đang chạy", player, still, now);
			}
		}
	}

	private static void spawn(ServerPlayer player, Session s, int n, int count, long now, LinhKhiConfig cfg) {
		if (count <= 0) return;
		int lifetime = (int) Math.round(cfg.qiParticles.lifetimeSeconds * TICKS_PER_SECOND);
		double cx = player.getX(), cy = player.getY() + 1.0, cz = player.getZ();
		List<QiPayloads.Particle> out = new ArrayList<>(count);
		for (int i = 0; i < count; i++) {
			String color = QiMath.pickColor(n, cfg, RANDOM);
			if (color == null) continue;
			double[] off = QiMath.randomInBall(cfg.qiParticles.spawnRadius, RANDOM);
			int id = s.nextId++;
			s.particles.put(id, new Live(id, color, now + lifetime, now));
			s.spawned++;
			out.add(new QiPayloads.Particle(id, cx + off[0], cy + off[1], cz + off[2], color, lifetime));
		}
		if (!out.isEmpty()) send(player, new QiPayloads.Spawn(out));
	}

	// ------------------------------------------------------------------ bấm hạt

	/**
	 * Hợp lệ khi: đang tu luyện, chưa vượt giới hạn gói/giây, hạt tồn tại trong phiên của chính người này,
	 * chưa hết hạn, chưa bị bấm (bấm xong là xóa). Không hợp lệ: bỏ qua, không phạt.
	 */
	public static void click(ServerPlayer player, int particleId) {
		Session s = SESSIONS.get(player.getUUID());
		if (s == null) return;
		long now = player.level().getServer().getTickCount();
		if (!s.clickLimiter.tryAcquire(now)) {
			s.rejected++;
			return;
		}
		Live p = s.particles.remove(particleId);
		if (p == null || now > p.expireTick()) {
			s.rejected++;
			return;
		}
		LinhKhiConfig cfg = LinhKhiConfig.get();
		int exp = QiMath.expOf(p.color(), cfg);
		if (cfg.qiParticles.debugLogClicks) {
			GlowOreMod.LOGGER.info("Bấm hạt: {} hạt #{} màu {} → +{} KN", player.getScoreboardName(), particleId, p.color(), exp);
		}
		s.clicked++;
		s.expGained += exp;
		CultivationService.addExp(player, exp);
		if (CultivationMath.atCap(ModAttachments.get(player).extraHp(), milestones(player), cfg)) {
			stop(player, StopReason.CAP);
		}
	}

	// ------------------------------------------------------------------ debug / thống kê

	/** Bật/tắt tự bấm 100% hạt (debug). @return trạng thái mới. */
	public static boolean toggleAutoClick(ServerPlayer player, Boolean value) {
		boolean on = value != null ? value : !AUTO_CLICK.contains(player.getUUID());
		if (on) AUTO_CLICK.add(player.getUUID());
		else AUTO_CLICK.remove(player.getUUID());
		return on;
	}

	public static Component stats(ServerPlayer player) {
		Session s = SESSIONS.get(player.getUUID());
		if (s == null) return Component.translatable("glowore.qi.not_active");
		return statsLine(s, player.level().getServer().getTickCount());
	}

	private static Component statsLine(Session s, long now) {
		double sec = s.seconds(now);
		return Component.translatable("glowore.qi.stats", String.format("%.0f", sec), s.spawned, s.clicked, s.expGained,
				String.format("%.3f", sec > 0 ? s.expGained / sec : 0));
	}

	private static void logRate(String phase, ServerPlayer player, Session s, long now) {
		double sec = s.seconds(now);
		int extra = ModAttachments.get(player).extraHp();
		LinhKhiConfig cfg = LinhKhiConfig.get();
		GlowOreMod.LOGGER.info(
				"Tu luyện {} {}: {} giây game ({} tick, {} giây thực), hạt sinh {}, bấm {}, bỏ qua {}, +{} KN → {} KN/giây; extraHp {} → {} (tim {} → {}), exp dở {}",
				player.getScoreboardName(), phase, String.format("%.1f", sec), now - s.startTick,
				String.format("%.1f", (System.nanoTime() - s.startNanos) / 1e9), s.spawned, s.clicked,
				s.rejected, s.expGained, String.format("%.4f", sec > 0 ? s.expGained / sec : 0), s.startExtraHp, extra,
				CultivationService.hearts(cfg.baseHp() + s.startExtraHp, cfg), CultivationService.hearts(cfg.baseHp() + extra, cfg),
				ModAttachments.get(player).exp());
	}

	private static int milestones(ServerPlayer player) {
		return LinhKhiWorldData.get(player.level().getServer()).count();
	}

	private static void send(ServerPlayer player, CustomPacketPayload payload) {
		if (ServerPlayNetworking.canSend(player, payload.type())) ServerPlayNetworking.send(player, payload);
	}
}
