package com.iskorpit.grassmarlin;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.OpenableColumns;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends Activity {

    // Sayfa sahte bir https kökünden sunulur: localStorage ve fetch() düzgün çalışsın diye.
    private static final String HOST = "gm.iskorpit.app";
    private static final String BASE = "https://" + HOST + "/";

    private static final String TERMUX_PKG = "com.termux";
    private static final String TERMUX_PERM = "com.termux.permission.RUN_COMMAND";
    private static final String TERMUX_BASH = "/data/data/com.termux/files/usr/bin/bash";
    private static final String TERMUX_HOME = "/data/data/com.termux/files/home";
    private static final String TERMUX_FDROID = "https://f-droid.org/packages/com.termux/";

    private static final int REQ_TERMUX = 4242;
    private static final int REQ_PICK = 4343;
    private static final int REQ_SAVE = 4444;

    private WebView web;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final ExecutorService pool = Executors.newCachedThreadPool();
    private volatile Process current;
    private String pendingTermuxCmd;
    private ValueCallback<Uri[]> fileCallback;
    private String pendingSave;
    private volatile Uri incoming;
    private volatile String incomingName = "";
    private boolean pageReady;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Window w = getWindow();
        w.setStatusBarColor(Color.BLACK);
        w.setNavigationBarColor(Color.BLACK);

        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setTextZoom(100);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (HOST.equals(u.getHost())) return false;
                String scheme = u.getScheme();
                if ("http".equals(scheme) || "https".equals(scheme)) {
                    openExternal(u.toString());
                    return true;
                }
                return false;
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (!HOST.equals(u.getHost())) return null;
                return serve(u.getPath());
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                pageReady = true;
                if (incoming != null) announceIncoming();
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                try {
                    startActivityForResult(Intent.createChooser(i, "PCAP / PCAPNG dosyası seç"), REQ_PICK);
                } catch (Exception e) {
                    fileCallback = null;
                    toast("Dosya seçici açılamadı");
                    return false;
                }
                return true;
            }
        });

        web.addJavascriptInterface(new Bridge(), "Android");
        handleIntent(getIntent());
        web.loadUrl(BASE + "www/index.html");
        setContentView(web);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleIntent(intent);
        if (pageReady && incoming != null) announceIncoming();
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(window.gmBack && gmBack()) ? '1' : '0'", value -> {
            if (!"\"1\"".equals(value)) {
                MainActivity.super.onBackPressed();
            }
        });
    }

    @Override
    protected void onDestroy() {
        Process p = current;
        if (p != null) p.destroy();
        pool.shutdownNow();
        if (web != null) {
            web.removeJavascriptInterface("Android");
            web.destroy();
        }
        super.onDestroy();
    }

    // ---------------------------------------------------------------- local server

    private static final Map<String, String> MIME = new HashMap<>();

    static {
        MIME.put("html", "text/html");
        MIME.put("css", "text/css");
        MIME.put("js", "application/javascript");
        MIME.put("json", "application/json");
        MIME.put("jpg", "image/jpeg");
        MIME.put("jpeg", "image/jpeg");
        MIME.put("png", "image/png");
        MIME.put("svg", "image/svg+xml");
    }

    private WebResourceResponse serve(String path) {
        if (path == null) path = "/";
        try {
            if (path.equals("/incoming")) {
                Uri u = incoming;
                if (u == null) return notFound();
                InputStream in = getContentResolver().openInputStream(u);
                WebResourceResponse r = new WebResourceResponse("application/octet-stream", null, in);
                Map<String, String> h = new HashMap<>();
                h.put("Cache-Control", "no-store");
                r.setResponseHeaders(h);
                return r;
            }
            if (path.startsWith("/www/") && !path.contains("..")) {
                String asset = path.substring(1);
                int dot = asset.lastIndexOf('.');
                String ext = dot >= 0 ? asset.substring(dot + 1).toLowerCase() : "";
                String mime = MIME.containsKey(ext) ? MIME.get(ext) : "application/octet-stream";
                String enc = mime.startsWith("text/") || mime.endsWith("javascript") || mime.endsWith("json") ? "utf-8" : null;
                return new WebResourceResponse(mime, enc, getAssets().open(asset));
            }
        } catch (Exception e) {
            return notFound();
        }
        return notFound();
    }

    private WebResourceResponse notFound() {
        WebResourceResponse r = new WebResourceResponse("text/plain", "utf-8",
                new java.io.ByteArrayInputStream(new byte[0]));
        r.setStatusCodeAndReasonPhrase(404, "Not Found");
        return r;
    }

    // ---------------------------------------------------------------- intents (Birlikte aç / Paylaş)

    private void handleIntent(Intent it) {
        if (it == null) return;
        Uri u = null;
        String act = it.getAction();
        if (Intent.ACTION_VIEW.equals(act)) {
            u = it.getData();
        } else if (Intent.ACTION_SEND.equals(act)) {
            Object o = it.getParcelableExtra(Intent.EXTRA_STREAM);
            if (o instanceof Uri) u = (Uri) o;
        }
        if (u == null) return;
        incoming = u;
        incomingName = displayName(u);
    }

    private void announceIncoming() {
        js("window.gmIncoming&&gmIncoming(" + JSONObject.quote(incomingName) + ")");
    }

    private String displayName(Uri u) {
        String name = null;
        try (Cursor c = getContentResolver().query(u, null, null, null, null)) {
            if (c != null && c.moveToFirst()) {
                int idx = c.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (idx >= 0) name = c.getString(idx);
            }
        } catch (Exception ignored) {
            // isim alınamazsa yoldan çıkar
        }
        if (name == null) {
            String p = u.getLastPathSegment();
            name = p != null ? p : "capture.pcap";
        }
        return name;
    }

    // ---------------------------------------------------------------- results

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_PICK) {
            ValueCallback<Uri[]> cb = fileCallback;
            fileCallback = null;
            if (cb == null) return;
            Uri u = (resultCode == RESULT_OK && data != null) ? data.getData() : null;
            cb.onReceiveValue(u != null ? new Uri[]{u} : null);
        } else if (requestCode == REQ_SAVE) {
            String content = pendingSave;
            pendingSave = null;
            if (resultCode != RESULT_OK || data == null || data.getData() == null || content == null) return;
            Uri u = data.getData();
            pool.execute(() -> {
                ContentResolver cr = getContentResolver();
                try (OutputStream os = cr.openOutputStream(u, "wt")) {
                    if (os == null) throw new IllegalStateException("akış yok");
                    os.write(content.getBytes(StandardCharsets.UTF_8));
                    toast("Kaydedildi ✓");
                } catch (Exception e) {
                    toast("Kaydedilemedi: " + e.getMessage());
                }
            });
        }
    }

    // ---------------------------------------------------------------- helpers

    private void js(String code) {
        main.post(() -> {
            if (web != null) web.evaluateJavascript(code, null);
        });
    }

    private void toast(String msg) {
        main.post(() -> Toast.makeText(this, msg, Toast.LENGTH_LONG).show());
    }

    private boolean isInstalled(String pkg) {
        try {
            getPackageManager().getPackageInfo(pkg, 0);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private void openExternal(String url) {
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (Exception e) {
            toast("Bağlantı açılamadı: " + url);
        }
    }

    private void copyText(String text) {
        ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
        if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("GrassMarlin", text));
    }

    private boolean openTermuxApp() {
        Intent li = getPackageManager().getLaunchIntentForPackage(TERMUX_PKG);
        if (li == null) return false;
        li.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        startActivity(li);
        return true;
    }

    private void fallbackToTermux(String cmd, String why) {
        copyText(cmd);
        toast(why + "\nKomut kopyalandı — Termux'a yapıştır.");
        if (!openTermuxApp()) openExternal(TERMUX_FDROID);
    }

    private void runTermuxNow(String cmd) {
        if (!isInstalled(TERMUX_PKG)) {
            copyText(cmd);
            toast("Termux yüklü değil. F-Droid'den kur (komut kopyalandı).");
            openExternal(TERMUX_FDROID);
            return;
        }
        if (checkSelfPermission(TERMUX_PERM) != PackageManager.PERMISSION_GRANTED) {
            pendingTermuxCmd = cmd;
            requestPermissions(new String[]{TERMUX_PERM}, REQ_TERMUX);
            return;
        }
        copyText(cmd);
        try {
            Intent i = new Intent("com.termux.RUN_COMMAND");
            i.setClassName(TERMUX_PKG, "com.termux.app.RunCommandService");
            i.putExtra("com.termux.RUN_COMMAND_PATH", TERMUX_BASH);
            i.putExtra("com.termux.RUN_COMMAND_ARGUMENTS", new String[]{
                    "-c", cmd + "\necho\necho '[GrassMarlin] Komut bitti.'\nexec " + TERMUX_BASH});
            i.putExtra("com.termux.RUN_COMMAND_WORKDIR", TERMUX_HOME);
            i.putExtra("com.termux.RUN_COMMAND_BACKGROUND", false);
            i.putExtra("com.termux.RUN_COMMAND_SESSION_ACTION", "0");
            startService(i);
        } catch (Exception e) {
            fallbackToTermux(cmd, "Termux komutu kabul etmedi (Kurulum > Termux izni).");
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode != REQ_TERMUX) return;
        String cmd = pendingTermuxCmd;
        pendingTermuxCmd = null;
        if (cmd == null) return;
        if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
            runTermuxNow(cmd);
        } else {
            fallbackToTermux(cmd, "Termux komut izni verilmedi.");
        }
    }

    // ---------------------------------------------------------------- JS bridge

    public class Bridge {

        @JavascriptInterface
        public void copy(String text) {
            main.post(() -> copyText(text));
        }

        @JavascriptInterface
        public void toast(String msg) {
            MainActivity.this.toast(msg);
        }

        @JavascriptInterface
        public void openUrl(String url) {
            main.post(() -> openExternal(url));
        }

        @JavascriptInterface
        public void share(String text) {
            main.post(() -> {
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType("text/plain");
                i.putExtra(Intent.EXTRA_TEXT, text);
                startActivity(Intent.createChooser(i, "Paylaş"));
            });
        }

        @JavascriptInterface
        public void saveFile(String name, String mime, String content) {
            main.post(() -> {
                pendingSave = content;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType(mime == null || mime.isEmpty() ? "text/plain" : mime);
                i.putExtra(Intent.EXTRA_TITLE, name);
                try {
                    startActivityForResult(i, REQ_SAVE);
                } catch (Exception e) {
                    pendingSave = null;
                    MainActivity.this.toast("Kaydetme ekranı açılamadı");
                }
            });
        }

        @JavascriptInterface
        public String incomingName() {
            return incoming != null ? incomingName : "";
        }

        @JavascriptInterface
        public void clearIncoming() {
            incoming = null;
            incomingName = "";
        }

        @JavascriptInterface
        public boolean hasTermux() {
            return isInstalled(TERMUX_PKG);
        }

        @JavascriptInterface
        public void openTermux() {
            main.post(() -> {
                if (!openTermuxApp()) {
                    MainActivity.this.toast("Termux yüklü değil. F-Droid'den kur.");
                    openExternal(TERMUX_FDROID);
                }
            });
        }

        @JavascriptInterface
        public void runInTermux(String cmd) {
            main.post(() -> runTermuxNow(cmd));
        }

        @JavascriptInterface
        public String deviceInfo() {
            try {
                JSONObject o = new JSONObject();
                o.put("model", Build.MANUFACTURER + " " + Build.MODEL);
                o.put("android", Build.VERSION.RELEASE);
                o.put("sdk", Build.VERSION.SDK_INT);
                o.put("abi", Build.SUPPORTED_ABIS.length > 0 ? Build.SUPPORTED_ABIS[0] : "?");
                o.put("kernel", String.valueOf(System.getProperty("os.version")));
                o.put("termux", isInstalled(TERMUX_PKG));
                return o.toString();
            } catch (Exception e) {
                return "{}";
            }
        }

        @JavascriptInterface
        public void kill() {
            Process p = current;
            if (p != null) p.destroy();
        }

        @JavascriptInterface
        public void exec(String id, String cmd) {
            pool.execute(() -> {
                int code = -1;
                String qid = JSONObject.quote(id);
                try {
                    ProcessBuilder pb = new ProcessBuilder("/system/bin/sh", "-c", cmd);
                    pb.directory(getFilesDir());
                    pb.redirectErrorStream(true);
                    pb.environment().put("HOME", getFilesDir().getAbsolutePath());
                    Process p = pb.start();
                    current = p;
                    BufferedReader r = new BufferedReader(new InputStreamReader(p.getInputStream()));
                    StringBuilder buf = new StringBuilder();
                    String line;
                    while ((line = r.readLine()) != null) {
                        buf.append(line).append('\n');
                        if (!r.ready() || buf.length() > 8192) {
                            js("window.gmOut&&gmOut(" + qid + "," + JSONObject.quote(buf.toString()) + ")");
                            buf.setLength(0);
                        }
                    }
                    if (buf.length() > 0) {
                        js("window.gmOut&&gmOut(" + qid + "," + JSONObject.quote(buf.toString()) + ")");
                    }
                    code = p.waitFor();
                } catch (Exception e) {
                    js("window.gmOut&&gmOut(" + qid + "," + JSONObject.quote("Hata: " + e.getMessage() + "\n") + ")");
                } finally {
                    current = null;
                }
                js("window.gmDone&&gmDone(" + qid + "," + code + ")");
            });
        }
    }
}
