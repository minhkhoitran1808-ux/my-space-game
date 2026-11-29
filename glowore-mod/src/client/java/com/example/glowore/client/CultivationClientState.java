package com.example.glowore.client;

import com.example.glowore.client.qi.QiOrb;
import com.example.glowore.client.qi.QiVfx;
import com.example.glowore.network.MenuPayloads;
import com.example.glowore.network.QiPayloads;
import java.util.Collection;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;

/**
 * Trạng thái tu luyện phía client (chỉ để hiển thị — server là nguồn sự thật).
 *
 * <p>Cập nhật từ gói S2C: {@code qi_state} (đang tu luyện? / lý do dừng), {@code qi_spawn} (danh sách hạt) của Phần 5,
 * và {@code menu_data} (tim hiện tại / trần, exp / cost, cơ duyên %). Reset khi ngắt kết nối và khi đổi chiều.
 */
public final class CultivationClientState {
	/** Hạt đang hiển thị: dữ liệu từ server, hạn (tick client), quả cầu sáng đang vẽ (null nếu không vẽ được). */
	public record Shown(QiPayloads.Particle particle, long expireClientTick, QiOrb orb) {
		void removeOrb() {
			if (orb != null) orb.remove();
		}

		/** Vị trí đang hiển thị (có lơ lửng) — dùng để ngắm trúng; không có quả cầu thì dùng vị trí server. */
		public double x() {
			return orb != null ? orb.x() : particle.x();
		}

		public double y() {
			return orb != null ? orb.y() : particle.y();
		}

		public double z() {
			return orb != null ? orb.z() : particle.z();
		}
	}

	/** Tối đa số hạt hiển thị cùng lúc (6B). */
	public static final int MAX_PARTICLES = 30;

	/** Hiện lý do dừng trên HUD trong bấy nhiêu tick. */
	private static final int STOP_REASON_TICKS = 60;

	private static final Map<Integer, Shown> PARTICLES = new LinkedHashMap<>();
	private static boolean active;
	private static long clientTick;

	// Ảnh chụp trạng thái từ server (menu_data)
	private static boolean hasStatus;
	private static int milestones;
	private static int maxHp;
	private static int capHp;
	private static int exp;
	private static int expNeed;
	private static boolean atCap;
	private static int fortunePercent;

	// Lý do dừng gần nhất (khóa lang glowore.qi.stopped.<reason>)
	private static String stopReason = "";
	private static long stopReasonUntil;

	private CultivationClientState() {
	}

	// ------------------------------------------------------------------ đọc

	public static boolean active() {
		return active;
	}

	public static Collection<Shown> particles() {
		return Collections.unmodifiableCollection(PARTICLES.values());
	}

	public static boolean hasStatus() {
		return hasStatus;
	}

	public static int milestones() {
		return milestones;
	}

	public static int maxHp() {
		return maxHp;
	}

	public static int capHp() {
		return capHp;
	}

	public static int exp() {
		return exp;
	}

	/** Kinh nghiệm cần cho +0.5 tim kế tiếp (-1 = đã tối đa). */
	public static int expNeed() {
		return expNeed;
	}

	public static boolean atCap() {
		return atCap;
	}

	public static int fortunePercent() {
		return fortunePercent;
	}

	/** Lý do dừng đang hiển thị (rỗng nếu không có / đã hết thời gian). */
	public static String visibleStopReason() {
		return clientTick <= stopReasonUntil ? stopReason : "";
	}

	// ------------------------------------------------------------------ cập nhật từ gói tin

	static void onStatus(MenuPayloads.Data d) {
		hasStatus = true;
		milestones = d.count();
		maxHp = d.maxHp();
		capHp = d.capHp();
		exp = d.exp();
		expNeed = d.expNeed();
		atCap = d.atCap();
		fortunePercent = d.fortunePercent();
	}

	static void onState(boolean isActive, String reason) {
		boolean wasActive = active;
		active = isActive;
		QiVfx.setAura(isActive);
		if (!isActive) {
			clearParticles();
			if (wasActive) ClientQiEffects.onStopCultivation(reason);
			// Hiện lý do kể cả khi client đã tự reset trước (vd đổi chiều: gói tới sau khi đổi thế giới)
			if (reason != null && !reason.isEmpty()) {
				stopReason = reason;
				stopReasonUntil = clientTick + STOP_REASON_TICKS;
			}
		} else {
			stopReason = "";
			if (!wasActive) ClientQiEffects.onStartCultivation();
		}
		if (net.minecraft.client.Minecraft.getInstance().gui.screen() instanceof LinhKhiScreen screen) screen.refresh();
	}

	static void onSpawn(QiPayloads.Spawn spawn) {
		if (!active) return; // gói tới muộn sau khi đã dừng
		for (QiPayloads.Particle p : spawn.particles()) {
			while (PARTICLES.size() >= MAX_PARTICLES) { // bỏ hạt cũ nhất
				var it = PARTICLES.values().iterator();
				it.next().removeOrb();
				it.remove();
			}
			QiOrb orb = QiVfx.spawnOrb(p, p.lifetimeTicks());
			PARTICLES.put(p.id(), new Shown(p, clientTick + p.lifetimeTicks(), orb));
		}
	}

	static void tick() {
		clientTick++;
		PARTICLES.values().removeIf(s -> {
			if (clientTick <= s.expireClientTick()) return false;
			s.removeOrb();
			return true;
		});
	}

	// ------------------------------------------------------------------ hành động

	/** Phím bật/tắt: gửi qi_start hoặc qi_stop (server kiểm tra điều kiện). */
	public static void toggle() {
		ClientPlayNetworking.send(active ? new QiPayloads.Stop() : new QiPayloads.Start());
	}

	/** Báo server đã bấm hạt id (server kiểm tra). */
	public static void click(int id) {
		Shown shown = PARTICLES.remove(id);
		if (shown == null) return;
		ClientPlayNetworking.send(new QiPayloads.Click(id));
		// Hạt bay về tay rồi nổ (QiVfx lo tiếp); server vẫn là nơi quyết định có cộng kinh nghiệm hay không.
		QiVfx.absorb(shown.orb());
	}

	// ------------------------------------------------------------------ reset

	/**
	 * Đổi chiều: bỏ phiên tu luyện (đang tu luyện?, danh sách hạt). Giữ ảnh chụp mốc/tim — không đổi theo chiều,
	 * và sự kiện đổi thế giới phía client có thể chạy sau khi gói trạng thái mới đã tới.
	 */
	static void resetForLevelChange() {
		active = false;
		clearParticles();
		QiVfx.clearAll();
	}

	private static void clearParticles() {
		for (Shown s : PARTICLES.values()) s.removeOrb();
		PARTICLES.clear();
	}

	/** Ngắt kết nối: xóa sạch. */
	static void clear() {
		resetForLevelChange();
		hasStatus = false;
		stopReason = "";
		stopReasonUntil = 0;
	}
}
