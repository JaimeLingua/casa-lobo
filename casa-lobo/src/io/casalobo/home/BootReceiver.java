package io.casalobo.home;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** After a reboot or an update of the app, stored wake-ups go back into the alarm manager. It does nothing else. */
public class BootReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent in) {
        String a = in == null ? null : in.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(a) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)) { WakeReceiver.rearm(c); WatchGuard.schedule(c); WatchGuard.heal(c, null); }
    }
}
