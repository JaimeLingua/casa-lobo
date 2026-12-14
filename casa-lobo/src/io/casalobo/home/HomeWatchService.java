package io.casalobo.home;

import android.accessibilityservice.AccessibilityService;
import android.content.Intent;
import android.os.Handler;
import android.os.Looper;
import android.view.KeyEvent;
import android.view.accessibility.AccessibilityEvent;

/** Sends the Home button to Casa Lobo: when Amazon's home screen comes to the front, open ours instead.
 *  It looks only at the package and class name of the window in front, never at its content.
 *  A short visit window lets the user open Amazon's home on purpose; when it runs out, the next move
 *  on Amazon's home brings Casa Lobo back. */
public class HomeWatchService extends AccessibilityService {
    static final String AMAZON = "com.amazon.tv.launcher";
    static volatile long bypassUntil = 0;
    static volatile long bypassSetAt = 0;
    private long lastRedirect = 0;
    private int burst = 0;
    private boolean amazonHomeInFront = false;
    private final Handler h = new Handler(Looper.getMainLooper());
    /** The redirect waits a moment: Amazon opens its Settings by flashing its home first, and that must not be covered. */
    private final Runnable redirect = new Runnable() { public void run() { if (amazonHomeInFront) goHome(); } };

    static volatile HomeWatchService self;
    private final Runnable visitOver = new Runnable() { public void run() {
        bypassUntil = 0; bypassSetAt = 0;
        if (amazonHomeInFront) goHome();
    }};
    @Override protected void onServiceConnected() { super.onServiceConnected(); self = this; }
    @Override public void onDestroy() { self = null; super.onDestroy(); }

    /** Open a visit to Amazon's home for the given seconds; when it ends, Casa Lobo comes back by itself. */
    static void startVisit(int seconds) {
        long now = System.currentTimeMillis();
        bypassSetAt = now; bypassUntil = now + seconds * 1000L;
        HomeWatchService s = self;
        if (s != null) { s.h.removeCallbacks(s.visitOver); s.h.postDelayed(s.visitOver, seconds * 1000L); }
    }

    private void goHome() {
        Intent i = new Intent(this, MainActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
        try { startActivity(i); } catch (Exception ignored) {}
    }

    @Override public void onAccessibilityEvent(AccessibilityEvent e) {
        if (e == null) return;
        CharSequence pkg = e.getPackageName();
        CharSequence cls = e.getClassName();
        if (pkg == null || cls == null) return;
        long now = System.currentTimeMillis();
        String p = pkg.toString();
        int type = e.getEventType();

        if (type == AccessibilityEvent.TYPE_VIEW_FOCUSED) {
            // The visit to Amazon's home has run out and the user is still moving around on it: bring ours back.
            if (AMAZON.equals(p) && amazonHomeInFront && bypassSetAt > 0 && now >= bypassUntil) { bypassSetAt = 0; goHome(); }
            return;
        }
        if (type != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return;

        if (!AMAZON.equals(p)) {
            if (cls.toString().contains("Activity") && !p.equals("android") && !p.startsWith("com.android.systemui") && !p.contains(".ime")) { amazonHomeInFront = false; if (!p.equals(getPackageName())) h.removeCallbacks(redirect); }
            // Any real app coming to the front ends a deliberate visit to Amazon's home: the next Home press is ours again.
            // Only an Activity counts: Amazon's home plays row previews in an overlay window of another package
            // (com.amazon.firebat), and that must not end the visit (2026-12-08: one arrow press sent Casa Lobo back).
            if (now < bypassUntil && cls.toString().contains("Activity") && !p.equals(getPackageName()) && !p.equals("android")
                    && !p.startsWith("com.android.systemui") && !p.contains(".ime") && now - bypassSetAt > 3000) bypassUntil = 0;
            return;
        }
        if (!cls.toString().contains("HomeActivity")) { if (cls.toString().contains("Activity")) { amazonHomeInFront = false; h.removeCallbacks(redirect); } return; }
        amazonHomeInFront = true;
        if (now < bypassUntil) return;
        // Safety valve: if we redirect more than 4 times in 10 s something is fighting us; stand down for a minute.
        if (now - lastRedirect < 10000) { burst++; } else { burst = 0; }
        if (burst > 4) { bypassUntil = now + 60000; burst = 0; return; }
        lastRedirect = now;
        h.removeCallbacks(redirect); h.postDelayed(redirect, 450);
    }

    /** During a visit to Amazon's home, Home or Back on the remote brings Casa Lobo back. Keys are never consumed
     *  and never recorded. */
    @Override protected boolean onKeyEvent(KeyEvent k) {
        try {
            long now = System.currentTimeMillis();
            int c = k.getKeyCode();
            if ((c == KeyEvent.KEYCODE_HOME || c == KeyEvent.KEYCODE_BACK) && k.getAction() == KeyEvent.ACTION_UP
                    && amazonHomeInFront && now < bypassUntil && now - bypassSetAt > 3000) {
                bypassUntil = 0; goHome();
            }
        } catch (Exception ignored) {}
        return false;
    }
    @Override public void onInterrupt() {}
}
