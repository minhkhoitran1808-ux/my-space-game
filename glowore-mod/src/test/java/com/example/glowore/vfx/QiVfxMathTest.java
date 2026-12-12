package com.example.glowore.vfx;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.Test;

class QiVfxMathTest {
	@Test
	void burstHasSixStarsAndExpiresAtDuration() {
		var frags = QiVfxMath.createBurstFragments(3, QiVfxMath.BURST_FRAGMENTS);
		assertEquals(26, frags.length);
		assertEquals(6, java.util.Arrays.stream(frags).filter(QiVfxMath.BurstFragment::isStar).count());
		for (var f : frags) {
			assertEquals(1.0, Math.sqrt(f.dx() * f.dx() + f.dy() * f.dy() + f.dz() * f.dz()), 1e-9);
			assertTrue(f.speed() >= 1.4 && f.speed() <= 4.2);
		}
		// nén trục y (×0.85 + 0.15): vụ nổ nghiêng lên trên — trung bình dy > 0 trên nhiều lần nổ
		double sum = 0;
		int n = 0;
		for (long id = 1; id <= 200; id++) {
			for (var f : QiVfxMath.createBurstFragments(id, QiVfxMath.BURST_FRAGMENTS)) {
				sum += f.dy();
				n++;
			}
		}
		assertTrue(sum / n > 0.05);
	}

	@Test
	void burstTimeline() {
		assertEquals(0.35, QiVfxMath.ringScale(0), 1e-9);
		assertEquals(5.15, QiVfxMath.ringScale(1), 1e-9);
		assertEquals(0.72, QiVfxMath.ringOpacity(0), 1e-9);
		assertEquals(0, QiVfxMath.ringOpacity(1), 1e-9);
		assertEquals(1.45, QiVfxMath.flashScale(0), 1e-9);
		assertEquals(0, QiVfxMath.flashScale(0.55), 1e-9); // hết hiện ở 55%
		assertEquals(0, QiVfxMath.flashScale(0.9), 1e-9);
		assertTrue(QiVfxMath.fragmentDistance(3, 1) > QiVfxMath.fragmentDistance(3, 0.5));
	}

	@Test
	void absorbShrinksTo65Percent() {
		assertEquals(1.0, QiVfxMath.absorbShrink(0), 1e-9);
		assertEquals(0.65, QiVfxMath.absorbShrink(1), 1e-9);
	}

	@Test
	void orbLookRespectsTierSizeRules() {
		for (int id = 1; id <= 200; id++) {
			var white = QiVfxMath.orbLook(id, "white");
			assertNotEquals(QiVfxMath.SizeClass.LARGE, white.sizeClass()); // trắng chỉ nhỏ / vừa
			var orange = QiVfxMath.orbLook(id, "orange");
			assertNotEquals(QiVfxMath.SizeClass.SMALL, orange.sizeClass()); // hiếm chỉ vừa / lớn
			assertTrue(orange.bobAmp() >= 0.08 && orange.bobAmp() <= 0.26);
			assertEquals(white, QiVfxMath.orbLook(id, "white")); // xác định theo id
		}
	}

	@Test
	void ribbonShader() {
		assertEquals(0, QiVfxMath.ribbonEndFade(0), 1e-9);
		assertEquals(1, QiVfxMath.ribbonEndFade(0.5), 1e-9);
		double max = 0;
		for (double u = 0; u < 1; u += 0.01) max = Math.max(max, QiVfxMath.ribbonBand(u, 0, 0.28));
		assertEquals(1.0, max, 0.02);
		assertEquals(0.5, QiVfxMath.ribbonColorMix(0, 0), 1e-9);
		var out = new double[3];
		QiVfxMath.helixPoint(QiVfxMath.AURA_HELIXES[0], 0, out);
		assertEquals(0.62 * 0.85, out[0], 1e-9);
		assertEquals(0.25, out[1], 1e-9);
	}

	@Test
	void fadeReachesTargetInConfiguredTime() {
		float v = 0;
		int ticks = 0;
		while (v < 1f && ticks < 100) {
			v = QiVfxMath.fadeStep(v, 1f, 0.5);
			ticks++;
		}
		assertEquals(10, ticks); // 0.5 giây × 20 tick
		assertEquals(1f, v, 0f);
		// giảm dần khi tắt, không vượt quá 0
		for (int i = 0; i < 30; i++) v = QiVfxMath.fadeStep(v, 0f, 0.5);
		assertEquals(0f, v, 0f);
		// đích ở giữa: dừng đúng đích
		assertEquals(0.3f, QiVfxMath.fadeStep(0.28f, 0.3f, 0.5), 1e-6);
		// thời gian cực nhỏ không chia cho 0
		assertEquals(1f, QiVfxMath.fadeStep(0f, 1f, 0.0), 0f);
	}

	@Test
	void fadeEaseAndVignette() {
		assertEquals(0f, QiVfxMath.fadeEase(0f), 0f);
		assertEquals(1f, QiVfxMath.fadeEase(1f), 0f);
		assertEquals(0.5f, QiVfxMath.fadeEase(0.5f), 1e-6);
		assertEquals(0f, QiVfxMath.fadeEase(-3f), 0f); // kẹp
		assertEquals(0.55, QiVfxMath.vignetteAlpha(0, 0.55), 1e-9); // sát mép = tối đa
		assertEquals(0.0, QiVfxMath.vignetteAlpha(1, 0.55), 1e-9);  // hết dải = trong suốt
		double prev = Double.MAX_VALUE;
		for (double t = 0; t <= 1.0001; t += 0.05) {
			double a = QiVfxMath.vignetteAlpha(t, 0.55);
			assertTrue(a <= prev + 1e-12); // giảm đơn điệu vào tâm
			prev = a;
		}
	}
}
