package ru.firelauncher.fireclient.module.hud;

import net.minecraft.client.Minecraft;

import java.util.ArrayDeque;
import java.util.Deque;

public final class CpsTracker {
	private static final Deque<Long> LEFT = new ArrayDeque<>();
	private static final Deque<Long> RIGHT = new ArrayDeque<>();

	private CpsTracker() {}

	public static void click(int button) {
		if (Minecraft.getInstance().screen != null) return;
		if (button == 0) LEFT.addLast(System.currentTimeMillis());
		if (button == 1) RIGHT.addLast(System.currentTimeMillis());
	}

	public static int left() {
		return count(LEFT);
	}

	public static int right() {
		return count(RIGHT);
	}

	private static int count(Deque<Long> clicks) {
		long border = System.currentTimeMillis() - 1000;
		while (!clicks.isEmpty() && clicks.peekFirst() < border) clicks.pollFirst();
		return clicks.size();
	}
}
