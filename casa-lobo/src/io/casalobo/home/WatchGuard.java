package io.casalobo.home;

import android.accessibilityservice.AccessibilityServiceInfo;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.provider.Settings;
import android.view.accessibility.AccessibilityManager;
import java.util.List;

/** Keeps the Home-button service alive (2026-12-08). Fire OS kills Casa Lobo for low memory, marks the service
 *  "crashed", and never rebinds a crashed service by itself, so Home went to Amazon until someone used adb.
 *  When the app starts and every 5 minutes (a non-waking alarm, which also restarts a killed process), this checks
 *  the service is bound and, if not, switches it off and on again. Needs WRITE_SECURE_SETTINGS, granted once
 *  over adb (`pm grant io.casalobo.home android.permission.WRITE_SECURE_SETTINGS`); it survives `install -r`. */
public class WatchGuard extends BroadcastReceiver {
    static final String SVC = "io.casalobo.home/io.casalobo.home.HomeWatchService";
    static final String ACTION = "io.casalobo.home.HEAL";
    static volatile String last = "not run yet";
    static volatile boolean healing = false;

    static boolean bound(Context c) {
        if (HomeWatchService.self != null) return true;
        AccessibilityManager am = (AccessibilityManager) c.getSystemService(Context.ACCESSIBILITY_SERVICE);
        if (am == null) return false;
        List<AccessibilityServiceInfo> l = am.getEnabledAccessibilityServiceList(AccessibilityServiceInfo.FEEDBACK_ALL_MASK);
        if (l == null) return false;
        for (AccessibilityServiceInfo i : l) {
            ServiceInfo s = i.getResolveInfo() == null ? null : i.getResolveInfo().serviceInfo;
            if (s != null && c.getPackageName().equals(s.packageName) && HomeWatchService.class.getName().equals(s.name)) return true;
        }
        return false;
    }

    /** Checks and, if needed, re-enables the service. `done` runs when finished (may be null). */
    static void heal(final Context c, final Runnable done) {
        final Context app = c.getApplicationContext();
        if (bound(app)) { last = "ok " + new java.util.Date(); if (done != null) done.run(); return; }
        if (app.checkSelfPermission("android.permission.WRITE_SECURE_SETTINGS") != PackageManager.PERMISSION_GRANTED) {
            last = "service down, no WRITE_SECURE_SETTINGS grant " + new java.util.Date(); if (done != null) done.run(); return;
        }
        if (healing) { if (done != null) done.run(); return; }
        healing = true;
        final ContentResolver r = app.getContentResolver();
        try {
            String cur = Settings.Secure.getString(r, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
            StringBuilder others = new StringBuilder();
            if (cur != null) for (String p : cur.split(":")) {
                if (p.isEmpty() || p.equals(SVC) || p.equals("io.casalobo.home/.HomeWatchService")) continue;
                if (others.length() > 0) others.append(':');
                others.append(p);
            }
            final String rest = others.toString();
            Settings.Secure.putString(r, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES, rest);
            // Re-add after a pause: two writes in the same instant can coalesce and the system never sees the change.
            new Handler(Looper.getMainLooper()).postDelayed(new Runnable() { public void run() {
                try {
                    Settings.Secure.putString(r, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES, rest.isEmpty() ? SVC : rest + ":" + SVC);
                    Settings.Secure.putInt(r, Settings.Secure.ACCESSIBILITY_ENABLED, 1);
                    last = "re-enabled " + new java.util.Date();
                } catch (Exception e) { last = "re-enable failed: " + e; }
                healing = false;
                if (done != null) done.run();
            }}, 1500);
        } catch (Exception e) {
            last = "heal failed: " + e; healing = false; if (done != null) done.run();
        }
    }

    /** A repeating, non-waking 5-minute alarm. Calling it again just replaces the same alarm. */
    static void schedule(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        PendingIntent pi = PendingIntent.getBroadcast(c, 7, new Intent(c, WatchGuard.class).setAction(ACTION),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        long five = 5 * 60 * 1000L;
        am.setRepeating(AlarmManager.ELAPSED_REALTIME, SystemClock.elapsedRealtime() + five, five, pi);
    }

    @Override public void onReceive(Context c, Intent in) {
        final PendingResult pr = goAsync();
        heal(c, new Runnable() { public void run() { pr.finish(); } });
    }
}
