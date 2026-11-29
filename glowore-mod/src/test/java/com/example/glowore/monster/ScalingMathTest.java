package com.example.glowore.monster;

import static org.junit.jupiter.api.Assertions.*;

import com.example.glowore.config.LinhKhiConfig;
import org.junit.jupiter.api.Test;

class ScalingMathTest {
	@Test
	void modifierAmountMatchesMultiplier() {
		assertEquals(0.5, MobScaling.modifierAmount(1.5), 1e-9);
		assertEquals(0.0, MobScaling.modifierAmount(1.0), 1e-9);
		assertEquals(1.5, MobScaling.modifierAmount(2.5), 1e-9);
		// ADD_MULTIPLIED_TOTAL: base * (1 + amount)
		assertEquals(30.0, 20 * (1 + MobScaling.modifierAmount(1.5)), 1e-9);
		assertEquals(500.0, 200 * (1 + MobScaling.modifierAmount(2.5)), 1e-9);
	}

	@Test
	void minorOnlyFromFirstMilestone() {
		assertFalse(MinorScaling.shouldApply(0));
		assertTrue(MinorScaling.shouldApply(1));
		assertTrue(MinorScaling.shouldApply(4));
	}

	@Test
	void bossMultiplierByMilestones() {
		LinhKhiConfig cfg = new LinhKhiConfig();
		assertEquals(1.0, cfg.bossMultiplier(0));
		assertEquals(1.4, cfg.bossMultiplier(1));
		assertEquals(2.0, cfg.bossMultiplier(2));
		assertEquals(2.5, cfg.bossMultiplier(3));
		assertEquals(2.5, cfg.bossMultiplier(4));
	}
}
