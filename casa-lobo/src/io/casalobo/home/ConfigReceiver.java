package io.casalobo.home;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Base64;
import java.io.File;
import java.io.FileOutputStream;
import org.json.JSONObject;

/**
 * Receives config.json from the Mac over adb and stores it in the app's private folder.
 * Guarded in the manifest by android.permission.DUMP, which the adb shell holds and ordinary apps do not.
 */
public class ConfigReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context ctx, Intent in) {
        try {
            String b64 = in.getStringExtra("b64");
            if (b64 == null) return;
            String json = new String(Base64.decode(b64, Base64.DEFAULT), "UTF-8");
            new JSONObject(json); // must parse
            FileOutputStream o = new FileOutputStream(new File(ctx.getFilesDir(), "config.json"));
            o.write(json.getBytes("UTF-8")); o.close();
            setResultCode(1);
        } catch (Exception e) { setResultCode(0); }
    }
}
