package io.casalobo.home;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/**
 * Read-only window on Tuya's cloud copy of the bedroom clock. The clock does not hand its alarm list (data point 101)
 * to a local query, so the alarms are read here. This class only ever sends GET requests: it cannot change the clock.
 * Plain Java (no Android classes); the secret and the token are never logged or put into an error text.
 */
public final class TuyaCloud {
    private static final Object LOCK = new Object();
    private static String token; private static long tokenUntil; private static String tokenFor = "";

    private final String host, id, secret, dev;

    public TuyaCloud(String region, String id, String secret, String dev) throws Exception {
        String r = region == null ? "" : region.trim().toLowerCase();
        String h = "openapi.tuyacn.com";
        if (r.equals("us") || r.equals("az")) h = "openapi.tuyaus.com";
        else if (r.equals("us-e") || r.equals("ue")) h = "openapi-ueaz.tuyaus.com";
        else if (r.equals("eu")) h = "openapi.tuyaeu.com";
        else if (r.equals("eu-w") || r.equals("we")) h = "openapi-weaz.tuyaeu.com";
        else if (r.equals("in")) h = "openapi.tuyain.com";
        else if (r.equals("sg")) h = "openapi-sg.iotbing.com";
        if (!dev.matches("[A-Za-z0-9]{6,40}")) throw new Exception("bad device id");
        this.host = h; this.id = id; this.secret = secret; this.dev = dev;
    }

    /** The cloud's last known value of every data point: the JSON answer of .../shadow/properties. */
    public String shadow() throws Exception {
        synchronized (LOCK) {
            String path = "/v2.0/cloud/thing/" + dev + "/shadow/properties";
            String out = get(path, token());
            if (out.contains("token invalid") || out.contains("\"code\":1010")) { token = null; out = get(path, token()); }
            return out;
        }
    }

    private String token() throws Exception {
        long now = System.currentTimeMillis();
        if (token != null && now < tokenUntil && tokenFor.equals(host + id)) return token;
        String j = get("/v1.0/token?grant_type=1", null);
        Matcher m = Pattern.compile("\"access_token\"\\s*:\\s*\"([^\"]+)\"").matcher(j);
        if (!m.find()) throw new Exception("cloud sign-in failed");
        token = m.group(1); tokenFor = host + id;
        Matcher e = Pattern.compile("\"expire_time\"\\s*:\\s*(\\d+)").matcher(j);
        tokenUntil = now + (e.find() ? Math.max(60, Long.parseLong(e.group(1)) - 120) : 3600) * 1000L;
        return token;
    }

    private String get(String path, String tok) throws Exception {
        String t = String.valueOf(System.currentTimeMillis());
        String toSign = id + (tok == null ? "" : tok) + t + "GET\n" + hex(MessageDigest.getInstance("SHA-256").digest(new byte[0])) + "\n\n" + path;
        Mac mac = Mac.getInstance("HmacSHA256"); mac.init(new SecretKeySpec(secret.getBytes("UTF-8"), "HmacSHA256"));
        String sign = hex(mac.doFinal(toSign.getBytes("UTF-8"))).toUpperCase();
        HttpURLConnection c = (HttpURLConnection) new URL("https://" + host + path).openConnection();
        try {
            c.setConnectTimeout(8000); c.setReadTimeout(12000); c.setRequestMethod("GET");
            c.setRequestProperty("client_id", id); c.setRequestProperty("sign", sign); c.setRequestProperty("t", t);
            c.setRequestProperty("sign_method", "HMAC-SHA256");
            if (tok != null) c.setRequestProperty("access_token", tok);
            int code = c.getResponseCode();
            InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
            if (in == null) throw new Exception("cloud answered " + code);
            ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[8192]; int n;
            while ((n = in.read(b)) > 0) { o.write(b, 0, n); if (o.size() > 400000) break; }
            return new String(o.toByteArray(), "UTF-8");
        } finally { c.disconnect(); }
    }

    private static String hex(byte[] b) { StringBuilder s = new StringBuilder(); for (byte x : b) s.append(String.format("%02x", x & 255)); return s.toString(); }
}
