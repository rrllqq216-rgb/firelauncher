package ru.firelauncher.fireclient.gui;

import net.minecraft.client.gui.GuiGraphics;

public final class Theme {
	public static final int ACCENT = 0xFFFF6A1A;
	public static final int ACCENT_LIGHT = 0xFFFFB347;
	public static final int ACCENT_DARK = 0xFFC2350F;
	public static final int ACCENT_SOFT = 0x66FF6A1A;
	public static final int PANEL = 0xF0141012;
	public static final int SIDEBAR = 0xF01B1517;
	public static final int ROW = 0xFF201A1C;
	public static final int ROW_HOVER = 0xFF2A2124;
	public static final int BORDER = 0xFF3A2A26;
	public static final int TEXT = 0xFFF2ECE8;
	public static final int MUTED = 0xFF9A8F8A;
	public static final int HUD_BG = 0x90100C0D;

	private Theme() {}

	public static int alpha(int color, float a) {
		int base = (color >>> 24) & 0xFF;
		return ((int) (base * Math.max(0, Math.min(1, a))) << 24) | (color & 0xFFFFFF);
	}

	public static int mix(int a, int b, float t) {
		int ar = (a >> 16) & 0xFF, ag = (a >> 8) & 0xFF, ab = a & 0xFF, aa = (a >>> 24);
		int br = (b >> 16) & 0xFF, bg = (b >> 8) & 0xFF, bb = b & 0xFF, ba = (b >>> 24);
		return ((int) (aa + (ba - aa) * t) << 24) | ((int) (ar + (br - ar) * t) << 16) | ((int) (ag + (bg - ag) * t) << 8) | (int) (ab + (bb - ab) * t);
	}

	public static void rect(GuiGraphics g, int x1, int y1, int x2, int y2, int color) {
		g.fill(x1 + 1, y1, x2 - 1, y2, color);
		g.fill(x1, y1 + 1, x1 + 1, y2 - 1, color);
		g.fill(x2 - 1, y1 + 1, x2, y2 - 1, color);
	}

	public static void toggle(GuiGraphics g, int x, int y, float progress) {
		int track = mix(0xFF3A3033, ACCENT, progress);
		rect(g, x, y, x + 20, y + 10, track);
		int knob = x + 1 + (int) (10 * progress);
		rect(g, knob, y + 1, knob + 9, y + 9, TEXT);
	}

	public static boolean inside(double mx, double my, int x, int y, int w, int h) {
		return mx >= x && mx < x + w && my >= y && my < y + h;
	}
}
