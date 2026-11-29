package com.example.glowore.core;

import static org.junit.jupiter.api.Assertions.*;

import com.google.gson.JsonObject;
import com.mojang.serialization.JsonOps;
import org.junit.jupiter.api.Test;

class CodecTest {
	@Test
	void playerCultivationRoundTrip() {
		PlayerCultivation original = new PlayerCultivation(37, 55, 75, 4);
		var json = PlayerCultivation.CODEC.encodeStart(JsonOps.INSTANCE, original).getOrThrow();
		assertEquals(original, PlayerCultivation.CODEC.parse(JsonOps.INSTANCE, json).getOrThrow());
	}

	@Test
	void playerCultivationMissingFieldsDefault() {
		var parsed = PlayerCultivation.CODEC.parse(JsonOps.INSTANCE, new JsonObject()).getOrThrow();
		assertEquals(PlayerCultivation.DEFAULT, parsed);
	}

	@Test
	void worldDataRoundTrip() {
		LinhKhiWorldData data = new LinhKhiWorldData();
		data.grant(Milestone.WARDEN);
		data.grant(Milestone.ENDER_DRAGON);
		var json = LinhKhiWorldData.CODEC.encodeStart(JsonOps.INSTANCE, data).getOrThrow();
		LinhKhiWorldData back = LinhKhiWorldData.CODEC.parse(JsonOps.INSTANCE, json).getOrThrow();
		assertEquals(2, back.count());
		assertTrue(back.has(Milestone.WARDEN));
		assertTrue(back.has(Milestone.ENDER_DRAGON));
		assertFalse(back.has(Milestone.WITHER_TRIO));
	}

	@Test
	void unknownMilestoneIsRejected() {
		var json = new com.google.gson.JsonPrimitive("khong_co");
		assertTrue(Milestone.CODEC.parse(JsonOps.INSTANCE, json).error().isPresent());
	}
}
