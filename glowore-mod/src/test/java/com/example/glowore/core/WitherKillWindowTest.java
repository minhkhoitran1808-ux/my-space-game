package com.example.glowore.core;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.Test;

class WitherKillWindowTest {
	@Test
	void threeKillsInsideWindowTriggers() {
		WitherKillWindow w = new WitherKillWindow(3, 200);
		assertFalse(w.record(0));
		assertFalse(w.record(100));
		assertTrue(w.record(200)); // đúng 10 giây vẫn tính
	}

	@Test
	void oldKillsExpire() {
		WitherKillWindow w = new WitherKillWindow(3, 200);
		w.record(0);
		w.record(100);
		assertFalse(w.record(201)); // kill đầu đã quá 10 giây
		assertTrue(w.record(250));  // 100, 201, 250
	}

	@Test
	void resetsAfterTrigger() {
		WitherKillWindow w = new WitherKillWindow(3, 200);
		w.record(0); w.record(1);
		assertTrue(w.record(2));
		assertFalse(w.record(3));
		assertFalse(w.record(4));
		assertTrue(w.record(5));
	}
}
