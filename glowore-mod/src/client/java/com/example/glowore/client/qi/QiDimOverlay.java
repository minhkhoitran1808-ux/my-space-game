package com.example.glowore.client.qi;

import com.example.glowore.config.LinhKhiConfig;
import com.example.glowore.vfx.QiVfxMath;
import net.minecraft.client.DeltaTracker;
import net.minecraft.client.gui.GuiGraphicsExtractor;

/**
 * Lớp tối khi tu luyện (Phần 6D, bản đơn giản) — vignette: phủ nhẹ toàn màn hình + rìa tối dần, tâm màn hình quang.
 * Tăng dần {@code dimFadeSeconds} (0.5 giây) khi bật, giảm dần khi tắt; làm mượt bằng smoothstep và nội suy theo partial tick.
 *
 * <p><b>Vì sao là vignette ở tầng HUD (không phải "dưới hạt" thật):</b> HUD luôn vẽ SAU thế giới lẫn particle, nên lớp phủ ở
 * đây làm tối cả hạt. Game vẽ các lớp particle qua một {@code IdentityHashMap} nên không thể bảo đảm thứ tự "lớp tối trước, lớp
 * sáng sau" bằng một lớp particle; chèn lớp tối đúng giữa terrain và particle cần tự dựng SubmitNode + render pass (xem TODO.md).
 * Dùng vignette thay thế: rìa tối (nơi ít hạt), tâm quang (nơi hạt quanh tâm ngắm vẫn sáng rõ).
 */
public final class QiDimOverlay {
	/** Màu nền của app tham chiếu (#060810). */
	private static final int RGB = 0x060810;
	private static final int STRIPES = 32;

	private static float previous;
	private static float current;

	private QiDimOverlay() {
	}

	/** Gọi mỗi tick client. */
	static void tick(boolean on) {
		previous = current;
		current = QiVfxMath.fadeStep(current, on ? 1f : 0f, LinhKhiConfig.get().qiParticles.dimFadeSeconds);
	}

	static void reset() {
		previous = current = 0f;
	}

	/** Mức hiện tại 0..1 (đã làm mượt). */
	public static float amount(float partialTick) {
		return QiVfxMath.fadeEase(previous + (current - previous) * partialTick);
	}

	/** Ẩn các phần HUD vanilla thừa khi lớp tối đã hiện đủ rõ. */
	public static boolean hidingVanillaHud() {
		return LinhKhiConfig.get().qiParticles.hideExtraHud && current > 0.3f;
	}

	private static int argb(double alpha) {
		int a = (int) Math.round(Math.max(0, Math.min(1, alpha)) * 255);
		return (a << 24) | RGB;
	}

	/** HudElement: thêm bằng HudElementRegistry.addFirst để nằm dưới mọi phần HUD khác. */
	public static void extract(GuiGraphicsExtractor g, DeltaTracker delta) {
		float amt = amount(delta.getGameTimeDeltaPartialTick(false));
		if (amt <= 0.002f) return;
		LinhKhiConfig.QiParticles cfg = LinhKhiConfig.get().qiParticles;
		int w = g.guiWidth();
		int h = g.guiHeight();

		// phủ đều nhẹ
		double base = cfg.dimBaseAlpha * amt;
		if (base > 0.004) g.fill(0, 0, w, h, argb(base));

		double edge = cfg.dimEdgeAlpha * amt;
		if (edge <= 0.004) return;
		int bandH = Math.round(h * 0.30f);
		int sideW = Math.round(w * 0.26f);
		// trên / dưới: gradient dọc từ mép (đục) vào trong (trong suốt)
		g.fillGradient(0, 0, w, bandH, argb(edge), argb(0));
		g.fillGradient(0, h - bandH, w, h, argb(0), argb(edge));
		// trái / phải: không có gradient ngang → ghép các sọc đứng, độ đục giảm theo bình phương vào trong
		int stripeW = Math.max(1, (int) Math.ceil(sideW / (double) STRIPES));
		for (int i = 0; i < STRIPES; i++) {
			int c = argb(QiVfxMath.vignetteAlpha((i + 0.5) / STRIPES, edge));
			g.fill(i * stripeW, 0, (i + 1) * stripeW, h, c);
			g.fill(w - (i + 1) * stripeW, 0, w - i * stripeW, h, c);
		}
	}
}
