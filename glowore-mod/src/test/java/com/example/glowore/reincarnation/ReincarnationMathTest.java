package com.example.glowore.reincarnation;

import static org.junit.jupiter.api.Assertions.*;

import com.example.glowore.core.PlayerCultivation;
import org.junit.jupiter.api.Test;

class ReincarnationMathTest {
	private static PlayerCultivation c(int extraHp, int exp, int percent) {
		return new PlayerCultivation(extraHp, exp, percent, 3);
	}

	@Test
	void fiftyPercentOf40Is20() {
		var loss = ReincarnationMath.apply(c(40, 0, 50));
		assertEquals(20, loss.after().extraHp());
		assertEquals(20, loss.lostHp());
	}

	@Test
	void floorsBothValues() {
		var loss = ReincarnationMath.apply(c(37, 55, 75)); // 37×0.25 = 9.25 → 9; 55×0.25 = 13.75 → 13
		assertEquals(9, loss.after().extraHp());
		assertEquals(13, loss.after().exp());
		assertEquals(28, loss.lostHp());
		assertEquals(42, loss.lostExp());
	}

	@Test
	void hundredPercentLosesAll() {
		var loss = ReincarnationMath.apply(c(380, 69, 100));
		assertEquals(0, loss.after().extraHp());
		assertEquals(0, loss.after().exp());
	}

	@Test
	void keepsChoiceAndKeptSlot() {
		var after = ReincarnationMath.apply(c(40, 10, 50)).after();
		assertEquals(50, after.lossPercent());
		assertEquals(3, after.keptSlot());
	}

	@Test
	void unchosenLosesNothing() {
		var loss = ReincarnationMath.apply(c(40, 10, 0));
		assertEquals(40, loss.after().extraHp());
		assertEquals(0, loss.lostHp());
	}
}
