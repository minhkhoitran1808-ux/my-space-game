package com.example.glowore.core;

import com.mojang.serialization.Codec;
import com.mojang.serialization.DataResult;
import java.util.Arrays;
import java.util.Optional;

/** Bốn mốc linh khí. Không cần đạt theo thứ tự. */
public enum Milestone {
	ENDER_DRAGON("ender_dragon"),
	WITHER_TRIO("wither_trio"),
	FORTRESS_RAID("fortress_raid"),
	WARDEN("warden");

	public static final Codec<Milestone> CODEC = Codec.STRING.comapFlatMap(
			id -> fromId(id).map(DataResult::success)
					.orElseGet(() -> DataResult.error(() -> "Mốc linh khí không tồn tại: " + id)),
			Milestone::id);

	private final String id;

	Milestone(String id) {
		this.id = id;
	}

	public String id() {
		return id;
	}

	/** Key trong file lang: tên hiển thị của mốc. */
	public String translationKey() {
		return "glowore.milestone." + id;
	}

	public static Optional<Milestone> fromId(String id) {
		return Arrays.stream(values()).filter(m -> m.id.equals(id)).findFirst();
	}
}
