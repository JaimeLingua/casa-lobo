package io.casalobo.home;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.PowerManager;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Map;

/**
 * The TV wakes itself: an exact alarm lands here, a wake lock turns the screen on, and Casa Lobo comes to the front
 * with the kind of wake-up ("morning", "test") for the page. Pending wake-ups live in SharedPreferences "wake"
 * so they survive an app restart and a reboot (see rearm, called from MainActivity and BootReceiver).
 */
public class WakeReceiver extends BroadcastReceiver {
    static final String ACTION = "io.casalobo.home.WAKE";

    static boolean okKind(String k) { return k != null && k.matches("[a-z]{1,16}"); }
    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("wake", Context.MODE_PRIVATE); }

    private static PendingIntent pi(Context c, String kind) {
        Intent i = new Intent(c, WakeReceiver.class).setAction(ACTION).putExtra("kind", kind);
        return PendingIntent.getBroadcast(c, kind.hashCode(), i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void arm(Context c, String kind, long at) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent p = pi(c, kind);
        try {
            Intent show = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            PendingIntent sp = PendingIntent.getActivity(c, 7, show, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, sp), p);
        } catch (Throwable e) {
            try { am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p); } catch (Throwable ignored) {}
        }
    }

    static boolean schedule(Context c, String kind, long at) {
        try {
            if (!okKind(kind) || at < System.currentTimeMillis() + 1000 || at > System.currentTimeMillis() + 8L * 86400000L) return false;
            prefs(c).edit().putLong("at:" + kind, at).apply();
            arm(c, kind, at); return true;
        } catch (Throwable e) { return false; }
    }

    static void cancel(Context c, String kind) {
        try {
            if (!okKind(kind)) return;
            prefs(c).edit().remove("at:" + kind).apply();
            ((AlarmManager) c.getSystemService(Context.ALARM_SERVICE)).cancel(pi(c, kind));
        } catch (Throwable ignored) {}
    }

    /** Put every stored wake-up back into the alarm manager; one that came due while the TV was off within the last 10 minutes fires now. */
    static void rearm(Context c) {
        try {
            long now = System.currentTimeMillis();
            for (Map.Entry<String, ?> e : prefs(c).getAll().entrySet()) {
                if (!e.getKey().startsWith("at:") || !(e.getValue() instanceof Long)) continue;
                String kind = e.getKey().substring(3); long at = (Long) e.getValue();
                if (at > now + 1000) arm(c, kind, at);
                else if (at > now - 600000) arm(c, kind, now + 3000);
                else prefs(c).edit().remove(e.getKey()).apply();
            }
        } catch (Throwable ignored) {}
    }

    /** For the page: what is pending, what fired and was not yet picked up, and the last firings. */
    static String info(Context c) {
        JSONObject o = new JSONObject();
        try {
            JSONObject pend = new JSONObject(), fired = new JSONObject();
            for (Map.Entry<String, ?> e : prefs(c).getAll().entrySet()) {
                if (!(e.getValue() instanceof Long)) continue;
                if (e.getKey().startsWith("at:")) pend.put(e.getKey().substring(3), (Long) e.getValue());
                if (e.getKey().startsWith("fired:")) fired.put(e.getKey().substring(6), (Long) e.getValue());
            }
            o.put("pending", pend); o.put("fired", fired); o.put("log", new JSONArray(prefs(c).getString("log", "[]")));
        } catch (Throwable ignored) {}
        return o.toString();
    }

    /** The page has handled a wake-up of this kind. */
    static void take(Context c, String kind) { try { if (okKind(kind)) prefs(c).edit().remove("fired:" + kind).apply(); } catch (Throwable ignored) {} }

    @Override public void onReceive(Context c, Intent in) {
        try {
            String kind = in.getStringExtra("kind");
            if (!ACTION.equals(in.getAction()) || !okKind(kind)) return;
            long now = System.currentTimeMillis(), due = prefs(c).getLong("at:" + kind, 0);
            if (due == 0) return; /* cancelled in the meantime */
            boolean awake = true;
            PowerManager pm = (PowerManager) c.getSystemService(Context.POWER_SERVICE);
            try { awake = pm.isInteractive(); } catch (Throwable ignored) {}
            try {
                @SuppressWarnings("deprecation")
                PowerManager.WakeLock wl = pm.newWakeLock(PowerManager.FULL_WAKE_LOCK | PowerManager.ACQUIRE_CAUSES_WAKEUP | PowerManager.ON_AFTER_RELEASE, "casalobo:wake");
                wl.acquire(90000);
            } catch (Throwable ignored) {}
            JSONArray log;
            try { log = new JSONArray(prefs(c).getString("log", "[]")); } catch (Throwable e) { log = new JSONArray(); }
            JSONObject row = new JSONObject(); row.put("k", kind); row.put("due", due); row.put("fired", now); row.put("awake", awake);
            log.put(row); while (log.length() > 12) log.remove(0);
            prefs(c).edit().remove("at:" + kind).putLong("fired:" + kind, now).putString("log", log.toString()).apply();
            Intent i = new Intent(c, MainActivity.class);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
            i.putExtra("wake", kind);
            c.startActivity(i);
        } catch (Throwable ignored) {}
    }
}
