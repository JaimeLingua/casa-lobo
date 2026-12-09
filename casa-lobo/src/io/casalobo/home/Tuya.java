package io.casalobo.home;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.security.SecureRandom;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import javax.crypto.Cipher;
import javax.crypto.Mac;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

/**
 * Tuya local protocol 3.5 (TCP 6668, session key negotiation, AES-GCM "6699" frames), written against tinytuya's
 * implementation. Plain Java only (no Android classes), so the same file runs on the Mac for testing.
 * One short connection per call. The local key is never logged or put into an error text.
 *
 * Safety: the alarm list (101) is refused unless the caller passes allowAlarmWrite, and then only as a base64 text of
 * whole 12 byte records; the other schedule data points (16, 102, 104, 105, 107) and "clear_data" (109) are refused always.
 */
public final class Tuya {
    private static final int CMD_NEG_START = 3, CMD_NEG_RESP = 4, CMD_NEG_FINISH = 5, CMD_CONTROL_NEW = 0x0d, CMD_DP_QUERY_NEW = 0x10, CMD_STATUS = 8;
    /** clock_set: only with allowAlarmWrite. */
    private static final int ALARMS = 101;
    /** sleep_set, time_set, mute_mode_period, sleep_preview, alarm_preview, clear_data: never. */
    private static final int[] NEVER = {16, 102, 104, 105, 107, 109};
    private static final Object LOCK = new Object();
    private static final SecureRandom RND = new SecureRandom();

    private final String ip; private final byte[] key; private final int port;
    private Socket sock; private InputStream in; private OutputStream out;
    private byte[] sess; private int seq = 1;

    public Tuya(String ip, String localKey) throws Exception { this(ip, localKey, 6668); }
    public Tuya(String ip, String localKey, int port) throws Exception {
        this.ip = ip; this.port = port; this.key = localKey.getBytes("ISO-8859-1");
        if (this.key.length != 16) throw new Exception("bad key length");
    }

    /** All data points the device reports, as the JSON text of {"dps":{...}}. */
    public String status() throws Exception {
        synchronized (LOCK) {
            try {
                open();
                send(CMD_DP_QUERY_NEW, "{}".getBytes("UTF-8"), false);
                long end = System.currentTimeMillis() + 4000;
                while (System.currentTimeMillis() < end) {
                    Frame f = read(end);
                    if (f == null) break;
                    String j = json(f.payload);
                    if (j != null && j.contains("\"dps\"") && f.cmd == CMD_DP_QUERY_NEW) return dpsOnly(j);
                }
                throw new Exception("no answer");
            } finally { close(); }
        }
    }

    /** Write data points: dpsJson is the inner object, for example {"6":40,"3":true}. Returns {"dps":{...}} with what the device echoed. */
    public String set(String dpsJson, boolean allowAlarmWrite) throws Exception {
        check(dpsJson, allowAlarmWrite);
        synchronized (LOCK) {
            try {
                open();
                String body = "{\"protocol\":5,\"t\":" + (System.currentTimeMillis() / 1000) + ",\"data\":{\"dps\":" + dpsJson.replace(" ", "") + "}}";
                send(CMD_CONTROL_NEW, body.getBytes("UTF-8"), true);
                long end = System.currentTimeMillis() + 2500; boolean ack = false; String echo = null;
                while (System.currentTimeMillis() < end) {
                    Frame f = read(end);
                    if (f == null) break;
                    if (f.cmd == CMD_CONTROL_NEW) { ack = true; if (echo != null) break; end = Math.min(end, System.currentTimeMillis() + 900); }
                    String j = json(f.payload);
                    if (j != null && j.contains("\"dps\"")) { echo = dpsOnly(j); if (ack) break; }
                }
                if (!ack && echo == null) throw new Exception("no answer");
                return echo != null ? echo : "{\"dps\":{}}";
            } finally { close(); }
        }
    }

    /** Refuses the data points that must not be written. Public so it can be tested without a device. */
    public static void check(String dpsJson, boolean allowAlarmWrite) throws Exception {
        if (dpsJson == null || !dpsJson.trim().startsWith("{")) throw new Exception("bad dps");
        Matcher m = Pattern.compile("\"\\s*(\\d+)\\s*\"\\s*:").matcher(dpsJson); int n = 0;
        while (m.find()) { n++;
            int dp = Integer.parseInt(m.group(1));
            for (int g : NEVER) if (g == dp) throw new Exception("dp " + dp + " is never written");
            if (dp == ALARMS) {
                if (!allowAlarmWrite) throw new Exception("dp " + dp + " is locked");
                Matcher v = Pattern.compile("\"\\s*101\\s*\"\\s*:\\s*\"([A-Za-z0-9+/=]{16,96})\"").matcher(dpsJson);
                if (!v.find()) throw new Exception("dp 101 needs base64 text");
                byte[] raw = java.util.Base64.getDecoder().decode(v.group(1));
                if (raw.length == 0 || raw.length % 12 != 0) throw new Exception("dp 101 must be whole 12 byte records");
                for (int i = 0; i < raw.length; i += 12) if ((raw[i] & 255) > 23 || (raw[i + 1] & 255) > 59) throw new Exception("dp 101 has a bad time");
            }
        }
        if (n == 0) throw new Exception("no dps");
        /* a key that is not a plain number could hide a guarded data point from the scan above */
        Matcher k = Pattern.compile("\"([^\"]*)\"\\s*:").matcher(dpsJson);
        while (k.find()) if (!k.group(1).trim().matches("\\d+")) throw new Exception("bad dps key");
    }

    /* ---------------- connection ---------------- */
    private void open() throws Exception {
        sock = new Socket(); sock.connect(new InetSocketAddress(ip, port), 3000); sock.setSoTimeout(3000); sock.setTcpNoDelay(true);
        in = sock.getInputStream(); out = sock.getOutputStream(); sess = null; seq = 1;
        byte[] local = new byte[16]; RND.nextBytes(local);
        send(CMD_NEG_START, local, false);
        Frame f = read(System.currentTimeMillis() + 3000);
        if (f == null || f.cmd != CMD_NEG_RESP) throw new Exception("handshake: no answer");
        byte[] p = f.payload, want = hmac(key, local); int off = -1;
        for (int o = 0; o <= 4 && off < 0; o += 4) if (p.length >= o + 48 && eq(p, o + 16, want)) off = o;
        if (off < 0) throw new Exception("handshake: wrong key");
        byte[] remote = new byte[16]; System.arraycopy(p, off, remote, 0, 16);
        send(CMD_NEG_FINISH, hmac(key, remote), false);
        byte[] x = new byte[16]; for (int i = 0; i < 16; i++) x[i] = (byte) (local[i] ^ remote[i]);
        byte[] iv = new byte[12]; System.arraycopy(local, 0, iv, 0, 12);
        byte[] ct = gcm(Cipher.ENCRYPT_MODE, key, iv, null, x);
        sess = new byte[16]; System.arraycopy(ct, 0, sess, 0, 16);
    }

    private void close() { try { if (sock != null) sock.close(); } catch (Exception ignored) {} sock = null; sess = null; }

    private static final class Frame { int cmd; byte[] payload; }

    private void send(int cmd, byte[] payload, boolean versionHeader) throws Exception {
        if (versionHeader) { byte[] p = new byte[payload.length + 15]; p[0] = '3'; p[1] = '.'; p[2] = '5'; System.arraycopy(payload, 0, p, 15, payload.length); payload = p; }
        byte[] iv = new byte[12]; RND.nextBytes(iv);
        int len = 12 + payload.length + 16; byte[] h = new byte[18];
        h[2] = 0x66; h[3] = (byte) 0x99; put32(h, 6, seq++); put32(h, 10, cmd); put32(h, 14, len);
        byte[] aad = new byte[14]; System.arraycopy(h, 4, aad, 0, 14);
        byte[] ct = gcm(Cipher.ENCRYPT_MODE, sess != null ? sess : key, iv, aad, payload);
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        o.write(h); o.write(iv); o.write(ct); o.write(new byte[]{0, 0, (byte) 0x99, 0x66});
        out.write(o.toByteArray()); out.flush();
    }

    /** Next frame, decrypted, with a leading return code removed. Null on timeout. */
    private Frame read(long deadline) throws Exception {
        byte[] h = new byte[18];
        if (!fill(h, deadline)) return null;
        if (h[0] != 0 || h[1] != 0 || h[2] != 0x66 || h[3] != (byte) 0x99) throw new Exception("bad frame");
        int cmd = get32(h, 10), len = get32(h, 14);
        if (len < 28 || len > 8192) throw new Exception("bad frame length");
        byte[] body = new byte[len + 4];
        if (!fill(body, deadline)) return null;
        byte[] iv = new byte[12]; System.arraycopy(body, 0, iv, 0, 12);
        byte[] ct = new byte[len - 12]; System.arraycopy(body, 12, ct, 0, len - 12);
        byte[] aad = new byte[14]; System.arraycopy(h, 4, aad, 0, 14);
        Frame f = new Frame(); f.cmd = cmd;
        f.payload = gcm(Cipher.DECRYPT_MODE, sess != null ? sess : key, iv, aad, ct);
        return f;
    }

    private boolean fill(byte[] b, long deadline) throws Exception {
        int n = 0;
        while (n < b.length) {
            long left = deadline - System.currentTimeMillis(); if (left <= 0) return false;
            sock.setSoTimeout((int) Math.max(50, Math.min(3000, left)));
            int r;
            try { r = in.read(b, n, b.length - n); } catch (java.net.SocketTimeoutException e) { return false; }
            if (r < 0) return false; n += r;
        }
        return true;
    }

    /* ---------------- helpers ---------------- */
    /** The JSON text inside a decrypted payload: skips a 4 byte return code and the "3.5" header when present. */
    private static String json(byte[] p) throws Exception {
        int i = 0;
        if (p.length >= 4 && p[0] != '{' && p[0] != '3') i = 4;
        if (p.length >= i + 15 && p[i] == '3' && p[i + 1] == '.' && p[i + 2] == '5') i += 15;
        if (p.length <= i || p[i] != '{') return null;
        return new String(p, i, p.length - i, "UTF-8");
    }

    /** {"dps":{...}} cut out of either {"dps":{...}} or {"protocol":4,"t":1,"data":{"dps":{...}}}. */
    private static String dpsOnly(String j) {
        int a = j.indexOf("\"dps\""); if (a < 0) return "{\"dps\":{}}";
        int s = j.indexOf('{', a); if (s < 0) return "{\"dps\":{}}";
        int depth = 0; boolean str = false;
        for (int i = s; i < j.length(); i++) { char c = j.charAt(i);
            if (str) { if (c == '\\') i++; else if (c == '"') str = false; continue; }
            if (c == '"') str = true; else if (c == '{') depth++; else if (c == '}') { depth--; if (depth == 0) return "{\"dps\":" + j.substring(s, i + 1) + "}"; }
        }
        return "{\"dps\":{}}";
    }

    private static byte[] gcm(int mode, byte[] k, byte[] iv, byte[] aad, byte[] data) throws Exception {
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(mode, new SecretKeySpec(k, "AES"), new GCMParameterSpec(128, iv));
        if (aad != null) c.updateAAD(aad);
        return c.doFinal(data);
    }
    private static byte[] hmac(byte[] k, byte[] d) throws Exception { Mac m = Mac.getInstance("HmacSHA256"); m.init(new SecretKeySpec(k, "HmacSHA256")); return m.doFinal(d); }
    private static boolean eq(byte[] p, int off, byte[] want) { int d = 0; for (int i = 0; i < want.length; i++) d |= p[off + i] ^ want[i]; return d == 0; }
    private static void put32(byte[] b, int o, int v) { b[o] = (byte) (v >>> 24); b[o + 1] = (byte) (v >>> 16); b[o + 2] = (byte) (v >>> 8); b[o + 3] = (byte) v; }
    private static int get32(byte[] b, int o) { return ((b[o] & 255) << 24) | ((b[o + 1] & 255) << 16) | ((b[o + 2] & 255) << 8) | (b[o + 3] & 255); }
}
