package com.example.glowore.client.qi;

import net.minecraft.client.resources.sounds.AbstractTickableSoundInstance;
import net.minecraft.client.resources.sounds.SoundInstance;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.util.RandomSource;

/**
 * Âm nền nhẹ khi tu luyện (Phần 6D): vòng lặp âm vanilla {@code block.beacon.ambient} (tiếng ù êm của hải đăng) — không thêm
 * file âm thanh. Không gắn vị trí (attenuation NONE, relative) nên nghe đều ở mọi góc nhìn; âm lượng tăng / giảm dần mượt,
 * hết giảm thì tự dừng.
 */
final class QiAmbientSound extends AbstractTickableSoundInstance {
	/** Tốc độ tiến về âm lượng đích mỗi tick (≈ 1 giây để lên / xuống). */
	private static final float EASE = 0.08f;

	private float target;
	private boolean ending;

	QiAmbientSound(float maxVolume) {
		super(SoundEvents.BEACON_AMBIENT, SoundSource.AMBIENT, RandomSource.create());
		this.looping = true;
		this.delay = 0;
		this.volume = 0.001f;
		this.pitch = 0.85f;
		this.attenuation = SoundInstance.Attenuation.NONE;
		this.relative = true;
		this.target = maxVolume;
	}

	void setTarget(float volume) {
		this.target = volume;
	}

	/** Giảm dần về 0 rồi dừng. */
	void fadeOut() {
		this.ending = true;
		this.target = 0f;
	}

	boolean isEnding() {
		return ending;
	}

	@Override
	public void tick() {
		volume += (target - volume) * EASE;
		if (ending && volume < 0.01f) stop();
	}
}
