package com.example.glowore.cultivation;

import static org.junit.jupiter.api.Assertions.*;

import com.example.glowore.config.LinhKhiConfig;
import com.example.glowore.core.PlayerCultivation;
import org.junit.jupiter.api.Test;

class CultivationMathTest {
	private final LinhKhiConfig cfg = new LinhKhiConfig();

	private static PlayerCultivation state(int extraHp, int exp) {
		return new PlayerCultivation(extraHp, exp, 0, PlayerCultivation.NO_SLOT);
	}

	@Test
	void capByMilestones() {
		assertEquals(0, CultivationMath.maxExtraAt(0, cfg));   // 10 tim
		assertEquals(20, CultivationMath.maxExtraAt(1, cfg));  // 20 tim
		assertEquals(80, CultivationMath.maxExtraAt(2, cfg));  // 50 tim
		assertEquals(140, CultivationMath.maxExtraAt(3, cfg)); // 80 tim
		assertEquals(380, CultivationMath.maxExtraAt(4, cfg)); // 200 tim
	}

	@Test
	void noGrowthAtZeroMilestones() {
		var r = CultivationMath.addExp(state(0, 0), 10_000, 0, cfg);
		assertEquals(0, r.state().extraHp());
		assertEquals(0, r.stepsGained());
		assertEquals(10_000, r.state().exp()); // chạm trần: kinh nghiệm giữ nguyên
	}

	@Test
	void oneStepCosts108InFirstTier() {
		var r = CultivationMath.addExp(state(0, 0), 107, 1, cfg);
		assertEquals(0, r.state().extraHp());
		r = CultivationMath.addExp(r.state(), 1, 1, cfg);
		assertEquals(1, r.state().extraHp());
		assertEquals(0, r.state().exp());
		assertEquals(1, r.stepsGained());
	}

	@Test
	void reachingCapOfN1Takes20Steps() {
		var r = CultivationMath.addExp(state(0, 0), 108 * 20 + 500, 1, cfg);
		assertEquals(20, r.state().extraHp());          // 20 tim
		assertEquals(20, r.stepsGained());
		assertEquals(500, r.state().exp());              // phần dư giữ nguyên
		assertTrue(CultivationMath.atCap(20, 1, cfg));
	}

	@Test
	void heldExpBreaksThroughWhenCapRises() {
		var capped = CultivationMath.addExp(state(20, 0), 10_000, 1, cfg).state();
		var r = CultivationMath.addExp(capped, 0, 2, cfg);   // 10 000 KN chờ sẵn
		assertEquals(80, r.state().extraHp());               // lên thẳng trần n=2 (50 tim)
		assertEquals(10_000 - 60 * 110, r.state().exp());
	}

	@Test
	void tierChangesAtBoundaries() {
		assertEquals(108, CultivationMath.expForNextStep(19, cfg));  // 19.5 tim
		assertEquals(110, CultivationMath.expForNextStep(20, cfg));  // 20 tim
		assertEquals(168, CultivationMath.expForNextStep(80, cfg));  // 50 tim
		assertEquals(70, CultivationMath.expForNextStep(140, cfg));  // 80 tim
		assertEquals(-1, CultivationMath.expForNextStep(380, cfg));  // 200 tim
	}

	@Test
	void totalExpToMaxAt200Hearts() {
		int total = 20 * 108 + 60 * 110 + 60 * 168 + 240 * 70;
		var r = CultivationMath.addExp(state(0, 0), total, 4, cfg);
		assertEquals(380, r.state().extraHp());
		assertEquals(0, r.state().exp());
	}

	@Test
	void effectiveBonusClampedWhenMilestonesDrop() {
		assertEquals(20, CultivationMath.effectiveBonus(100, 1, cfg));
		assertEquals(0, CultivationMath.effectiveBonus(100, 0, cfg));
		assertEquals(100, CultivationMath.effectiveBonus(100, 3, cfg));
	}
}
