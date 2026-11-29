package com.example.glowore.core;

import java.util.ArrayDeque;

/** Đếm số Wither bị giết trong một cửa sổ thời gian (tính theo tick). Logic thuần, dễ test. */
public final class WitherKillWindow {
	private final int requiredKills;
	private final long windowTicks;
	private final ArrayDeque<Long> kills = new ArrayDeque<>();

	public WitherKillWindow(int requiredKills, long windowTicks) {
		this.requiredKills = requiredKills;
		this.windowTicks = windowTicks;
	}

	/** Ghi nhận một Wither bị giết ở {@code tick}. @return true nếu vừa đủ số lượng trong cửa sổ. */
	public boolean record(long tick) {
		kills.addLast(tick);
		while (!kills.isEmpty() && tick - kills.peekFirst() > windowTicks) {
			kills.removeFirst();
		}
		if (kills.size() >= requiredKills) {
			kills.clear();
			return true;
		}
		return false;
	}

	public void reset() {
		kills.clear();
	}
}
