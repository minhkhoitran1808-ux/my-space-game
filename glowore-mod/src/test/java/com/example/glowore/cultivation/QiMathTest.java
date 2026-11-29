package com.example.glowore.cultivation;

import static org.junit.jupiter.api.Assertions.*;

import com.example.glowore.config.LinhKhiConfig;
import com.example.glowore.core.PlayerCultivation;
import java.util.HashMap;
import java.util.Map;
import java.util.Random;
import org.junit.jupiter.api.Test;

class QiMathTest {
	private final LinhKhiConfig cfg = new LinhKhiConfig();

	@Test
	void accumulatorAlternatesForFractionalRate() {
		QiMath.Accumulator acc = new QiMath.Accumulator();
		int[] got = new int[6];
		for (int i = 0; i < 6; i++) got[i] = acc.next(1.5);
		assertArrayEquals(new int[] {1, 2, 1, 2, 1, 2}, got);
		QiMath.Accumulator one = new QiMath.Accumulator();
		for (int i = 0; i < 100; i++) assertEquals(1, one.next(1.0));
		QiMath.Accumulator quarter = new QiMath.Accumulator();
		int total = 0;
		for (int i = 0; i < 400; i++) total += quarter.next(1.25);
		assertEquals(500, total);
	}

	@Test
	void expectedRatesFromConfig() {
		assertEquals(1.0, QiMath.expectedPerSecond(0, cfg), 1e-9);
		assertEquals(2.0, QiMath.expectedPerSecond(1.0, cfg), 1e-9);
		assertEquals(1.2, QiMath.expectedExpPerParticle(1, cfg), 1e-9);  // 80% × 1 + 20% × 2
		assertEquals(1.65, QiMath.expectedExpPerParticle(2, cfg), 1e-9); // 50×1 + 35×2 + 15×3
		assertEquals(0.0, QiMath.expectedExpPerParticle(0, cfg), 1e-9);
	}

	@Test
	void colorDistributionMatchesTableAtN1() {
		Random random = new Random(42);
		Map<String, Integer> counts = new HashMap<>();
		int draws = 100_000;
		for (int i = 0; i < draws; i++) counts.merge(QiMath.pickColor(1, cfg, random), 1, Integer::sum);
		assertEquals(0.80, counts.get("white") / (double) draws, 0.01);
		assertEquals(0.20, counts.get("green") / (double) draws, 0.01);
		assertNull(counts.get("blue"));
		assertNull(QiMath.pickColor(0, cfg, random));
	}

	@Test
	void tablesRebuildWhenConfigChanges() {
		Random random = new Random(3);
		assertNotNull(QiMath.pickColor(1, cfg, random)); // dựng bảng cho cfg
		LinhKhiConfig onlyOrange = new LinhKhiConfig();
		onlyOrange.qiParticles.colorWeightsByMilestones.put("1",
				new java.util.LinkedHashMap<>(Map.of("orange", 1)));
		for (int i = 0; i < 100; i++) assertEquals("orange", QiMath.pickColor(1, onlyOrange, random));
		assertEquals(8.0, QiMath.expectedExpPerParticle(1, onlyOrange), 1e-9);
		assertEquals(1.2, QiMath.expectedExpPerParticle(1, cfg), 1e-9); // quay lại cfg cũ → bảng cũ
	}

	@Test
	void raySphereHitsAndMisses() {
		// Nhìn thẳng theo +Z, hạt ở (0, 0, 3), r = 0.4 → chạm ở khoảng 2.6
		assertEquals(2.6, QiMath.raySphere(0, 0, 0, 0, 0, 1, 0, 0, 3, 0.4, 6), 1e-9);
		// Lệch 0.39 vẫn trúng, lệch 0.41 thì trượt
		assertTrue(QiMath.raySphere(0, 0, 0, 0, 0, 1, 0.39, 0, 3, 0.4, 6) > 0);
		assertEquals(-1, QiMath.raySphere(0, 0, 0, 0, 0, 1, 0.41, 0, 3, 0.4, 6));
		// Ở phía sau → trượt; xa hơn tầm 6 → trượt
		assertEquals(-1, QiMath.raySphere(0, 0, 0, 0, 0, 1, 0, 0, -3, 0.4, 6));
		assertEquals(-1, QiMath.raySphere(0, 0, 0, 0, 0, 1, 0, 0, 7, 0.4, 6));
		// Hướng không chuẩn hóa vẫn đúng; gốc trong quả cầu → 0
		assertEquals(2.6, QiMath.raySphere(0, 0, 0, 0, 0, 5, 0, 0, 3, 0.4, 6), 1e-9);
		assertEquals(0, QiMath.raySphere(0, 0, 0, 0, 0, 1, 0.1, 0, 0, 0.4, 6));
	}

	@Test
	void rateLimiterAllows20PerSecond() {
		QiMath.RateLimiter limiter = new QiMath.RateLimiter(20);
		int allowed = 0;
		for (int i = 0; i < 50; i++) if (limiter.tryAcquire(5)) allowed++; // cùng một tick
		assertEquals(20, allowed);
		assertTrue(limiter.tryAcquire(20)); // giây mới
	}

	@Test
	void pointsStayInsideBall() {
		Random random = new Random(1);
		for (int i = 0; i < 10_000; i++) {
			double[] p = QiMath.randomInBall(2.5, random);
			assertTrue(p[0] * p[0] + p[1] * p[1] + p[2] * p[2] <= 2.5 * 2.5 + 1e-9);
		}
	}

	/** Mô phỏng 100% bấm trúng ở n=1: 1 hạt/giây → 20 tim sau ~1800 giây (30 phút). */
	@Test
	void simulatedTimeTo20HeartsAtN1() {
		Random random = new Random(7);
		QiMath.Accumulator acc = new QiMath.Accumulator();
		PlayerCultivation c = PlayerCultivation.DEFAULT;
		int seconds = 0;
		while (!CultivationMath.atCap(c.extraHp(), 1, cfg) && seconds < 10_000) {
			seconds++;
			int count = acc.next(QiMath.expectedPerSecond(0, cfg));
			for (int i = 0; i < count; i++) {
				int exp = QiMath.expOf(QiMath.pickColor(1, cfg, random), cfg);
				c = CultivationMath.addExp(c, exp, 1, cfg).state();
			}
		}
		assertEquals(20, c.extraHp());
		assertEquals(1800, seconds, 180); // cho phép lệch 10%
	}
}
