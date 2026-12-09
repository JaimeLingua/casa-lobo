package io.casalobo.home;

import android.app.Activity;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.media.tv.TvContract;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.view.KeyEvent;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public class MainActivity extends Activity {
    private WebView web;
    private android.bluetooth.BluetoothGatt ledGatt;
    private android.bluetooth.BluetoothGattCharacteristic ledCh;
    /* the remote's play/pause, next and previous reach the music while another app is in front */
    private android.media.session.MediaSession media;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        WatchGuard.schedule(this); WatchGuard.heal(this, null);
        web = new WebView(this) {
            /* stay "visible" while another app is in front, so Telegram commands and music keep running */
            @Override protected void onWindowVisibilityChanged(int v) { super.onWindowVisibilityChanged(View.VISIBLE); }
        };
        try { web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false); } catch (Throwable ignored) {}
        web.setBackgroundColor(0xFF0B0B0F);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new WebViewClient() {
            /* the page is served from the app's own assets under an https origin, so embedded players get a normal referrer */
            @Override public android.webkit.WebResourceResponse shouldInterceptRequest(WebView v, android.webkit.WebResourceRequest r) {
                Uri u = r.getUrl();
                if (!"home.casalobo.io".equals(u.getHost())) return null;
                try {
                    String p = u.getPath(); if (p == null || p.equals("/")) p = "/index.html";
                    if (p.contains("..")) throw new Exception();
                    String mime = p.endsWith(".js") ? "application/javascript" : p.endsWith(".css") ? "text/css" : "text/html";
                    return new android.webkit.WebResourceResponse(mime, "utf-8", getAssets().open(p.substring(1)));
                } catch (Exception e) {
                    return new android.webkit.WebResourceResponse("text/plain", "utf-8", new java.io.ByteArrayInputStream(new byte[0]));
                }
            }
        });
        web.addJavascriptInterface(new Bridge(), "B");
        web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        setContentView(web);
        web.loadUrl("https://home.casalobo.io/index.html");
        web.requestFocus();
        WakeReceiver.rearm(this);
        handleWake(getIntent());
    }

    /** A wake-up alarm brought us here: screen on for a while, and the page learns which kind it was. */
    private void handleWake(Intent in) {
        try {
            final String kind = in == null ? null : in.getStringExtra("wake");
            if (!WakeReceiver.okKind(kind)) return;
            in.removeExtra("wake");
            try { setTurnScreenOn(true); setShowWhenLocked(true); } catch (Throwable ignored) {}
            final int fl = android.view.WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON | android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
                    | android.view.WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | android.view.WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD;
            getWindow().addFlags(fl);
            new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(new Runnable() { public void run() {
                try { getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); } catch (Throwable ignored) {} } }, 180000);
            /* if the page is still loading it asks B.wakeInfo() itself when it starts */
            js("window.onWake&&window.onWake('" + kind + "')");
        } catch (Throwable ignored) {}
    }

    @Override protected void onResume() {
        super.onResume();
        WatchGuard.heal(this, null);
        if (web != null) web.evaluateJavascript("window.onResumeHome&&window.onResumeHome()", null);
    }

    @Override protected void onPause() {
        super.onPause();
        if (web != null) web.evaluateJavascript("window.onLeaveHome&&window.onLeaveHome()", null);
    }

    /* music gives way when another app starts playing sound, and the page is told so it can pause and later resume */
    private final android.media.AudioManager.OnAudioFocusChangeListener focusL = new android.media.AudioManager.OnAudioFocusChangeListener() {
        public void onAudioFocusChange(int f) { js("window.onAudioFocus&&window.onAudioFocus(" + f + ")"); }
    };

    private void mediaCmd(String c) { js("window.onMediaCmd&&window.onMediaCmd('" + c + "')"); }

    /** Keep a media session alive while Casa Lobo music is loaded; drop it when the music stops. No audio focus is asked for. */
    private void mediaState(String state, String title) {
        try {
            if (!"playing".equals(state) && !"paused".equals(state)) {
                if (media != null) { try { media.setActive(false); media.release(); } catch (Throwable ignored) {} media = null; }
                return;
            }
            if (media == null) {
                media = new android.media.session.MediaSession(this, "CasaLobo");
                media.setFlags(android.media.session.MediaSession.FLAG_HANDLES_MEDIA_BUTTONS | android.media.session.MediaSession.FLAG_HANDLES_TRANSPORT_CONTROLS);
                media.setCallback(new android.media.session.MediaSession.Callback() {
                    @Override public void onPlay() { mediaCmd("play"); }
                    @Override public void onPause() { mediaCmd("pause"); }
                    @Override public void onSkipToNext() { mediaCmd("next"); }
                    @Override public void onSkipToPrevious() { mediaCmd("prev"); }
                    @Override public void onFastForward() { mediaCmd("next"); }
                    @Override public void onRewind() { mediaCmd("prev"); }
                    @Override public void onStop() { mediaCmd("stop"); }
                });
            }
            boolean playing = "playing".equals(state);
            long acts = android.media.session.PlaybackState.ACTION_PLAY | android.media.session.PlaybackState.ACTION_PAUSE
                    | android.media.session.PlaybackState.ACTION_PLAY_PAUSE | android.media.session.PlaybackState.ACTION_SKIP_TO_NEXT
                    | android.media.session.PlaybackState.ACTION_SKIP_TO_PREVIOUS | android.media.session.PlaybackState.ACTION_FAST_FORWARD
                    | android.media.session.PlaybackState.ACTION_REWIND | android.media.session.PlaybackState.ACTION_STOP;
            media.setPlaybackState(new android.media.session.PlaybackState.Builder().setActions(acts)
                    .setState(playing ? android.media.session.PlaybackState.STATE_PLAYING : android.media.session.PlaybackState.STATE_PAUSED,
                            android.media.session.PlaybackState.PLAYBACK_POSITION_UNKNOWN, playing ? 1f : 0f).build());
            media.setMetadata(new android.media.MediaMetadata.Builder()
                    .putString(android.media.MediaMetadata.METADATA_KEY_TITLE, title == null ? "" : title)
                    .putString(android.media.MediaMetadata.METADATA_KEY_ARTIST, "Casa Lobo").build());
            if (!media.isActive()) media.setActive(true);
        } catch (Throwable ignored) {}
    }

    @Override protected void onDestroy() {
        if (media != null) { try { media.setActive(false); media.release(); } catch (Throwable ignored) {} media = null; }
        super.onDestroy();
    }

    @Override protected void onNewIntent(Intent in) {
        super.onNewIntent(in);
        if (in != null && in.getBooleanExtra("reload", false) && web != null) web.reload();
        handleWake(in);
    }

    @Override public void onBackPressed() {
        if (web != null) web.evaluateJavascript("window.onBack&&window.onBack()", null);
    }

    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        // Report every key once to the page so we can learn which remote buttons reach an app (mic test).
        if (e.getAction() == KeyEvent.ACTION_DOWN && web != null) {
            web.evaluateJavascript("window.onRawKey&&window.onRawKey(" + e.getKeyCode() + ")", null);
        }
        return super.dispatchKeyEvent(e);
    }

    private static byte[] readAll(InputStream in) throws Exception {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] buf = new byte[16384]; int n; int total = 0;
        while ((n = in.read(buf)) > 0) { o.write(buf, 0, n); total += n; if (total > 6000000) break; }
        return o.toByteArray();
    }

    private String png(Drawable d, int w, int h) {
        if (d == null) return "";
        Bitmap bm = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(bm);
        d.setBounds(0, 0, w, h); d.draw(c);
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        bm.compress(Bitmap.CompressFormat.PNG, 90, o);
        return "data:image/png;base64," + Base64.encodeToString(o.toByteArray(), Base64.NO_WRAP);
    }

    /** Colour of the artwork's top-left corner, so a round tile can continue the banner's own background. */
    private String corner(Drawable d, int w, int h) {
        try {
            Bitmap bm = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
            Canvas c = new Canvas(bm); d.setBounds(0, 0, w, h); d.draw(c);
            int px = bm.getPixel(6, 6);
            if ((px >>> 24) < 200) return "#16181f";
            return String.format("#%06x", px & 0xFFFFFF);
        } catch (Exception e) { return "#16181f"; }
    }

    /** True when the banner's edge is one flat colour (a logo on a plain field), false for gradients and photos. */
    private boolean flat(Drawable d, int w, int h) {
        try {
            Bitmap bm = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
            Canvas c = new Canvas(bm); d.setBounds(0, 0, w, h); d.draw(c);
            int[][] pts = {{6,6},{w-7,6},{6,h-7},{w-7,h-7},{w/2,6},{w/2,h-7},{6,h/2},{w-7,h/2}};
            int a = bm.getPixel(6, 6);
            for (int[] p : pts) {
                int b = bm.getPixel(p[0], p[1]);
                int dr = Math.abs(((a>>16)&255)-((b>>16)&255)), dg = Math.abs(((a>>8)&255)-((b>>8)&255)), db = Math.abs((a&255)-(b&255));
                if (dr + dg + db > 36) return false;
            }
            return true;
        } catch (Exception e) { return true; }
    }

    private void js(final String code) {
        runOnUiThread(new Runnable() { public void run() { try { if (web != null) web.evaluateJavascript(code, null); } catch (Throwable ignored) {} } });
    }

    /** The bedroom clock's settings from the app-private config.json ({"tuya":{region,id,secret,dev,ip,ver,key}}). Never logged. */
    private JSONObject tuyaCfg() throws Exception {
        File f = new File(getFilesDir(), "config.json");
        JSONObject t = new JSONObject(new String(readAll(new FileInputStream(f)), "UTF-8")).optJSONObject("tuya");
        if (t == null) throw new Exception("no clock in the settings");
        return t;
    }

    class Bridge {
        /** Installed apps that have a TV or normal launcher entry: [{pkg,label,banner}] */
        @JavascriptInterface public String apps() {
            JSONArray out = new JSONArray();
            try {
                PackageManager pm = getPackageManager();
                Set<String> seen = new HashSet<String>();
                String[] cats = {Intent.CATEGORY_LEANBACK_LAUNCHER, Intent.CATEGORY_LAUNCHER};
                for (String cat : cats) {
                    Intent q = new Intent(Intent.ACTION_MAIN); q.addCategory(cat);
                    List<ResolveInfo> l = pm.queryIntentActivities(q, 0);
                    for (ResolveInfo r : l) {
                        String p = r.activityInfo.packageName;
                        if (seen.contains(p) || p.equals(getPackageName())) continue;
                        seen.add(p);
                        JSONObject o = new JSONObject();
                        o.put("pkg", p);
                        o.put("label", String.valueOf(r.loadLabel(pm)));
                        out.put(o);
                    }
                }
            } catch (Exception ignored) {}
            return out.toString();
        }

        /** Banner (320x180) if the app ships one, else its icon. */
        @JavascriptInterface public String art(String pkg) {
            try {
                PackageManager pm = getPackageManager();
                ApplicationInfo ai = pm.getApplicationInfo(pkg, 0);
                Drawable ban = pm.getApplicationBanner(ai);
                if (ban == null) {
                    Intent li = pm.getLeanbackLaunchIntentForPackage(pkg);
                    if (li != null && li.getComponent() != null) ban = pm.getActivityBanner(li.getComponent());
                }
                if (ban != null) return (flat(ban, 320, 180) ? "B" : "G") + corner(ban, 320, 180) + "|" + png(ban, 320, 180);
                Drawable ic = pm.getApplicationIcon(ai);
                return "I" + corner(ic, 144, 144) + "|" + png(ic, 144, 144);
            } catch (Exception e) { return ""; }
        }

        @JavascriptInterface public boolean launch(String pkg) {
            try {
                PackageManager pm = getPackageManager();
                Intent i = pm.getLeanbackLaunchIntentForPackage(pkg);
                if (i == null) i = pm.getLaunchIntentForPackage(pkg);
                if (i == null) return false;
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(i); return true;
            } catch (Exception e) { return false; }
        }

        /** Open a link inside a given app (e.g. a YouTube video or playlist in the YouTube app). */
        @JavascriptInterface public boolean view(String pkg, String cls, String url) {
            try {
                Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                if (pkg != null && pkg.length() > 0) {
                    if (cls != null && cls.length() > 0) i.setComponent(new ComponentName(pkg, cls));
                    else i.setPackage(pkg);
                }
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(i); return true;
            } catch (Exception e) { return false; }
        }

        /** Switch to an HDMI input by its TV-input id. */
        @JavascriptInterface public boolean input(String inputId) {
            try {
                Intent i = new Intent(Intent.ACTION_VIEW, TvContract.buildChannelUriForPassthroughInput(inputId));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(i); return true;
            } catch (Exception e) { return false; }
        }

        /** Open Amazon's own home on purpose; the Home-button redirect stands down for the given minutes. */
        @JavascriptInterface public void amazonHome(int minutes /* seconds */) {
            HomeWatchService.startVisit(Math.max(10, Math.min(1800, minutes)));
            try {
                Intent i = new Intent(Intent.ACTION_MAIN);
                i.setComponent(new ComponentName("com.amazon.tv.launcher", "com.amazon.tv.launcher.ui.HomeActivity_vNext"));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(i);
            } catch (Exception ignored) {}
        }

        @JavascriptInterface public void settings() {
            try {
                // Amazon's settings screen has no DEFAULT category, so it must be named explicitly.
                Intent i = new Intent(android.provider.Settings.ACTION_SETTINGS);
                i.setComponent(new ComponentName("com.amazon.tv.launcher", "com.amazon.tv.launcher.ui.SettingsActivity"));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); startActivity(i);
            } catch (Exception e) {
                try {
                    Intent i = new Intent(android.provider.Settings.ACTION_SETTINGS);
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); startActivity(i);
                } catch (Exception ignored) {}
            }
        }

        /** Bring Casa Lobo to the front (used by phone commands while another app is showing). */
        @JavascriptInterface public void front() {
            try {
                Intent i = new Intent(MainActivity.this, MainActivity.class);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
                startActivity(i);
            } catch (Exception ignored) {}
        }

        /** The page reports its music: "playing", "paused" or "stopped", with the title. Drives the media session above. */
        @JavascriptInterface public void media(final String state, final String title) {
            runOnUiThread(new Runnable() { public void run() { mediaState(state, title); } });
        }

        /** Ask Claude to interpret a sentence. The address is fixed here so the page can only ever talk to Anthropic. */
        @JavascriptInterface public void claude(final String id, final String key, final String body) {
            new Thread(new Runnable() { public void run() {
                String out = ""; int code = 0;
                try {
                    HttpURLConnection c = (HttpURLConnection) new URL("https://api.anthropic.com/v1/messages").openConnection();
                    c.setConnectTimeout(8000); c.setReadTimeout(20000);
                    c.setRequestMethod("POST"); c.setDoOutput(true);
                    c.setRequestProperty("x-api-key", key);
                    c.setRequestProperty("anthropic-version", "2023-06-01");
                    c.setRequestProperty("content-type", "application/json");
                    c.getOutputStream().write(body.getBytes("UTF-8"));
                    code = c.getResponseCode();
                    InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
                    out = Base64.encodeToString(readAll(in), Base64.NO_WRAP);
                    c.disconnect();
                } catch (Exception ignored) {}
                js("window.onFetch&&window.onFetch('" + id + "'," + code + ",'" + out + "')");
            }}).start();
        }

        /** Ask for (or give up) the right to play sound; losses and gains come back through window.onAudioFocus. */
        @JavascriptInterface public void audioFocus(boolean want) {
            try {
                android.media.AudioManager am = (android.media.AudioManager) getSystemService(AUDIO_SERVICE);
                if (want) am.requestAudioFocus(focusL, android.media.AudioManager.STREAM_MUSIC, android.media.AudioManager.AUDIOFOCUS_GAIN);
                else am.abandonAudioFocus(focusL);
            } catch (Throwable ignored) {}
        }

        /** POST JSON to one of a short list of services (speech to text, pictures). The key travels in a header, never in the address. */
        @JavascriptInterface public void post(final String id, final String url, final String keyHeader, final String key, final String body) {
            new Thread(new Runnable() { public void run() {
                String out = ""; int code = 0;
                try {
                    if (!url.startsWith("https://generativelanguage.googleapis.com/")) throw new Exception("host not allowed");
                    HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                    c.setConnectTimeout(8000); c.setReadTimeout(45000);
                    c.setRequestMethod("POST"); c.setDoOutput(true);
                    if (keyHeader.matches("[A-Za-z-]{3,30}")) c.setRequestProperty(keyHeader, key);
                    c.setRequestProperty("content-type", "application/json");
                    c.getOutputStream().write(body.getBytes("UTF-8"));
                    code = c.getResponseCode();
                    InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
                    out = Base64.encodeToString(readAll(in), Base64.NO_WRAP);
                    c.disconnect();
                } catch (Exception ignored) {}
                js("window.onFetch&&window.onFetch('" + id + "'," + code + ",'" + out + "')");
            }}).start();
        }

        /** LED strip over Bluetooth LE: look for nearby devices (names and addresses go back through window.onLed). */
        @JavascriptInterface public void ledScan() {
            try {
                final android.bluetooth.le.BluetoothLeScanner sc = android.bluetooth.BluetoothAdapter.getDefaultAdapter().getBluetoothLeScanner();
                if (sc == null) { js("window.onLed&&window.onLed('error','bluetooth off','')"); return; }
                final android.bluetooth.le.ScanCallback cb = new android.bluetooth.le.ScanCallback() {
                    @Override public void onScanResult(int t, android.bluetooth.le.ScanResult r) {
                        String n = r.getDevice().getName(); if (n == null && r.getScanRecord() != null) n = r.getScanRecord().getDeviceName();
                        if (n == null) return;
                        js("window.onLed&&window.onLed('found'," + org.json.JSONObject.quote(n) + ",'" + r.getDevice().getAddress() + "')");
                    }
                    @Override public void onScanFailed(int e) { js("window.onLed&&window.onLed('error','scan failed " + e + "','')"); }
                };
                sc.startScan(cb);
                new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(new Runnable() { public void run() {
                    try { sc.stopScan(cb); } catch (Throwable ignored) {} js("window.onLed&&window.onLed('scanned','','')"); } }, 9000);
            } catch (Throwable e) { js("window.onLed&&window.onLed('error'," + org.json.JSONObject.quote(String.valueOf(e)) + ",'')"); }
        }

        @JavascriptInterface public void ledConnect(String mac) {
            try {
                if (ledGatt != null) { try { ledGatt.close(); } catch (Throwable ignored) {} ledGatt = null; ledCh = null; }
                android.bluetooth.BluetoothDevice d = android.bluetooth.BluetoothAdapter.getDefaultAdapter().getRemoteDevice(mac);
                ledGatt = d.connectGatt(MainActivity.this, false, new android.bluetooth.BluetoothGattCallback() {
                    @Override public void onConnectionStateChange(android.bluetooth.BluetoothGatt g, int status, int state) {
                        if (state == android.bluetooth.BluetoothProfile.STATE_CONNECTED) g.discoverServices();
                        else if (state == android.bluetooth.BluetoothProfile.STATE_DISCONNECTED) { ledCh = null; js("window.onLed&&window.onLed('lost','" + status + "','')"); }
                    }
                    @Override public void onServicesDiscovered(android.bluetooth.BluetoothGatt g, int status) {
                        String[] want = {"0000fff3", "0000ffe9", "0000ffe1", "0000ae01"}; StringBuilder all = new StringBuilder();
                        for (android.bluetooth.BluetoothGattService sv : g.getServices()) for (android.bluetooth.BluetoothGattCharacteristic c : sv.getCharacteristics()) {
                            String u = c.getUuid().toString(); all.append(u, 0, 8).append(' ');
                            for (String w : want) if (ledCh == null && u.startsWith(w)) ledCh = c;
                        }
                        js("window.onLed&&window.onLed('" + (ledCh != null ? "ready" : "nochar") + "','" + (ledCh != null ? ledCh.getUuid().toString().substring(0, 8) : all.toString().trim()) + "','')");
                    }
                }, android.bluetooth.BluetoothDevice.TRANSPORT_LE);
            } catch (Throwable e) { js("window.onLed&&window.onLed('error'," + org.json.JSONObject.quote(String.valueOf(e)) + ",'')"); }
        }

        @JavascriptInterface public boolean ledWrite(String hex) {
            try {
                if (ledGatt == null || ledCh == null || !hex.matches("([0-9a-fA-F]{2}){1,20}")) return false;
                byte[] b = new byte[hex.length() / 2];
                for (int i = 0; i < b.length; i++) b[i] = (byte) Integer.parseInt(hex.substring(i * 2, i * 2 + 2), 16);
                ledCh.setValue(b); ledCh.setWriteType(android.bluetooth.BluetoothGattCharacteristic.WRITE_TYPE_NO_RESPONSE);
                return ledGatt.writeCharacteristic(ledCh);
            } catch (Throwable e) { return false; }
        }

        /**
         * The bedroom clock (Tuya, protocol 3.5). json: {"op":"status"} reads it over the Wi-Fi, {"op":"set","dps":{...}} writes
         * data points over the Wi-Fi, {"op":"cloud"} reads Tuya's cloud copy (the only place the alarm list can be read).
         * The answer comes back as window.onTuya(id, ok, base64 of a JSON text or of a short error). Alarm data points are
         * refused unless config.json says tuya.write is true; see Tuya.check.
         */
        @JavascriptInterface public void tuya(final String id, final String json) {
            if (id == null || !id.matches("[A-Za-z0-9:_-]{1,24}")) return;
            new Thread(new Runnable() { public void run() {
                boolean ok = false; String out;
                try {
                    JSONObject q = new JSONObject(json), t = tuyaCfg(); String op = q.optString("op");
                    if ("status".equals(op)) out = new Tuya(t.getString("ip"), t.getString("key")).status();
                    else if ("set".equals(op)) out = new Tuya(t.getString("ip"), t.getString("key")).set(q.getJSONObject("dps").toString().replace("\\/", "/"), t.optBoolean("write", false));
                    else if ("cloud".equals(op)) out = new TuyaCloud(t.optString("region"), t.getString("id"), t.getString("secret"), t.getString("dev")).shadow();
                    else throw new Exception("unknown op");
                    ok = true;
                } catch (Throwable e) {
                    String m = e.getMessage(); out = (e instanceof java.io.IOException) ? "unreachable" : (m == null ? "failed" : m);
                    if (out.length() > 60) out = "failed";
                }
                String b64 = "";
                try { b64 = Base64.encodeToString(out.getBytes("UTF-8"), Base64.NO_WRAP); } catch (Throwable ignored) {}
                js("window.onTuya&&window.onTuya('" + id + "'," + ok + ",'" + b64 + "')");
            }}).start();
        }

        /** Wake the TV at a moment (epoch milliseconds) and tell the page window.onWake(kind). Kept across restarts. */
        @JavascriptInterface public boolean wakeAt(double epochMillis, String kind) { return WakeReceiver.schedule(MainActivity.this, kind, (long) epochMillis); }
        @JavascriptInterface public void wakeCancel(String kind) { WakeReceiver.cancel(MainActivity.this, kind); }
        /** {"pending":{kind:ms},"fired":{kind:ms},"log":[...]} */
        @JavascriptInterface public String wakeInfo() { return WakeReceiver.info(MainActivity.this); }
        @JavascriptInterface public void wakeTake(String kind) { WakeReceiver.take(MainActivity.this, kind); }

        /** Long poll (used for the Telegram command channel): same as fetch, with a patient read timeout. */
        @JavascriptInterface public void poll(final String id, final String url) { get(id, url, 40000); }

        /** Fetch a URL off the UI thread (https only) and hand the text back to the page. */
        @JavascriptInterface public void fetch(final String id, final String url) { get(id, url, 12000); }

        private void get(final String id, final String url, final int readMs) {
            new Thread(new Runnable() { public void run() {
                String body = ""; int code = 0;
                try {
                    if (!url.startsWith("https://")) throw new Exception("https only");
                    HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                    c.setConnectTimeout(8000); c.setReadTimeout(readMs);
                    c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 11) CasaLobo/0.1");
                    code = c.getResponseCode();
                    body = Base64.encodeToString(readAll(c.getInputStream()), Base64.NO_WRAP);
                    c.disconnect();
                } catch (Exception ignored) {}
                js("window.onFetch&&window.onFetch('" + id + "'," + code + ",'" + body + "')");
            }}).start();
        }

        /** Personal files pushed from the Mac: config.json and wallpapers live in the app's own folder. */
        @JavascriptInterface public String readFile(String name) {
            try {
                if (name.contains("..") || name.contains("/")) return "";
                File f = new File(getFilesDir(), name);
                if (!f.exists()) f = new File(getExternalFilesDir(null), name);
                if (!f.exists()) return "";
                return new String(readAll(new FileInputStream(f)), "UTF-8");
            } catch (Exception e) { return ""; }
        }

        @JavascriptInterface public String wallpapers() {
            JSONArray out = new JSONArray();
            try {
                File d = new File(getExternalFilesDir(null), "wallpapers");
                File[] fs = d.listFiles();
                if (fs != null) for (File f : fs) {
                    String n = f.getName().toLowerCase();
                    if (n.endsWith(".jpg") || n.endsWith(".jpeg") || n.endsWith(".png") || n.endsWith(".webp"))
                        out.put("file://" + f.getAbsolutePath());
                }
            } catch (Exception ignored) {}
            return out.toString();
        }
    }
}
