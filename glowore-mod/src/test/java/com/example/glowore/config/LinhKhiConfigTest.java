package com.example.glowore.config;

import static org.junit.jupiter.api.Assertions.*;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class LinhKhiConfigTest {
	@TempDir
	Path dir;

	@Test
	void createsDefaultFileWhenMissing() {
		Path file = dir.resolve("glowore.json");
		LinhKhiConfig cfg = LinhKhiConfig.load(file);
		assertTrue(Files.exists(file));
		assertEquals(20, cfg.baseHp());
		assertEquals(380, cfg.maxExtraHp());
	}

	@Test
	void defaultsMatchContext() {
		LinhKhiConfig cfg = new LinhKhiConfig();
		assertEquals(108, cfg.expForNextStep(20));  // 10 tim
		assertEquals(108, cfg.expForNextStep(39));  // 19.5 tim
		assertEquals(110, cfg.expForNextStep(40));  // 20 tim
		assertEquals(168, cfg.expForNextStep(100)); // 50 tim
		assertEquals(70, cfg.expForNextStep(399));  // 199.5 tim
		assertEquals(-1, cfg.expForNextStep(400));  // đã chạm trần
		assertEquals(1.0, cfg.bossMultiplier(0));
		assertEquals(1.4, cfg.bossMultiplier(1));
		assertEquals(2.5, cfg.bossMultiplier(4));
		assertEquals(40, cfg.capHp(1));
		for (var weights : cfg.qiParticles.colorWeightsByMilestones.values()) {
			assertEquals(100, weights.values().stream().mapToInt(Integer::intValue).sum());
		}
	}

	@Test
	void keepsUserValuesAndFillsMissingFields() throws Exception {
		Path file = dir.resolve("glowore.json");
		Files.writeString(file, "{\"monsters\":{\"minorHealthMultiplier\":3.0}}", StandardCharsets.UTF_8);
		LinhKhiConfig cfg = LinhKhiConfig.load(file);
		assertEquals(3.0, cfg.monsters.minorHealthMultiplier);
		assertEquals(1.5, cfg.monsters.minorDamageMultiplier);
		assertEquals(10, cfg.hearts.capHeartsByMilestones[0]);
		assertTrue(Files.readString(file).contains("capHeartsByMilestones"));
	}

	@Test
	void brokenFileIsBackedUp() throws Exception {
		Path file = dir.resolve("glowore.json");
		Files.writeString(file, "{ not json", StandardCharsets.UTF_8);
		LinhKhiConfig cfg = LinhKhiConfig.load(file);
		assertTrue(Files.exists(dir.resolve("glowore.json.broken")));
		assertEquals(1.5, cfg.monsters.minorHealthMultiplier);
	}

	@Test
	void wrongArrayLengthFallsBackToDefault() throws Exception {
		Path file = dir.resolve("glowore.json");
		Files.writeString(file, "{\"hearts\":{\"capHeartsByMilestones\":[10,20]}}", StandardCharsets.UTF_8);
		LinhKhiConfig cfg = LinhKhiConfig.load(file);
		assertEquals(5, cfg.hearts.capHeartsByMilestones.length);
	}
}
