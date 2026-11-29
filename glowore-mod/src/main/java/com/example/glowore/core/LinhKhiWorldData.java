package com.example.glowore.core;

import com.example.glowore.GlowOreMod;
import com.mojang.serialization.Codec;
import com.mojang.serialization.codecs.RecordCodecBuilder;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import net.minecraft.server.MinecraftServer;
import net.minecraft.world.level.saveddata.SavedData;
import net.minecraft.world.level.saveddata.SavedDataType;

/** Các mốc linh khí đã đạt, lưu theo thế giới (file data/glowore_linh_khi.dat). */
public class LinhKhiWorldData extends SavedData {
	public static final Codec<LinhKhiWorldData> CODEC = RecordCodecBuilder.create(i -> i.group(
			Milestone.CODEC.listOf().optionalFieldOf("milestones", List.of()).forGetter(LinhKhiWorldData::asList)
	).apply(i, LinhKhiWorldData::new));

	public static final SavedDataType<LinhKhiWorldData> TYPE = new SavedDataType<>(
			GlowOreMod.id("linh_khi"), LinhKhiWorldData::new, CODEC, null);

	private final Set<Milestone> milestones = EnumSet.noneOf(Milestone.class);

	public LinhKhiWorldData() {
	}

	private LinhKhiWorldData(List<Milestone> list) {
		milestones.addAll(list);
	}

	public static LinhKhiWorldData get(MinecraftServer server) {
		return server.getDataStorage().computeIfAbsent(TYPE);
	}

	public boolean has(Milestone m) {
		return milestones.contains(m);
	}

	/** n = số mốc đã đạt (0..4). */
	public int count() {
		return milestones.size();
	}

	/** @return true nếu mốc này là mới. */
	public boolean grant(Milestone m) {
		boolean added = milestones.add(m);
		if (added) setDirty();
		return added;
	}

	/** @return true nếu mốc đang có và đã bị xoá. */
	public boolean revoke(Milestone m) {
		boolean removed = milestones.remove(m);
		if (removed) setDirty();
		return removed;
	}

	private List<Milestone> asList() {
		return new ArrayList<>(milestones);
	}
}
