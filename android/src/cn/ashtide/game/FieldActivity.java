package cn.ashtide.game;

import android.app.Activity;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.DisplayCutout;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.ConsoleMessage;
import android.util.Log;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.window.OnBackInvokedDispatcher;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URLConnection;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Offline HTTPS origin keeps Web Storage and media requests on the same local origin. */
public final class FieldActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String ENTRY = "https://" + HOST + "/index.html";
    private static final Pattern RANGE = Pattern.compile("bytes=(\\d*)-(\\d*)");
    private WebView field;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        // Old Chromium retains portrait tiles when a software WebView layer sits in
        // an accelerated window. Let it draw directly into a software window.
        PackageInfo engine = WebView.getCurrentWebViewPackage();
        String major = engine == null || engine.versionName == null
                ? "" : engine.versionName.split("\\.", 2)[0];
        boolean legacy = major.matches("[0-9]{1,2}") && Integer.parseInt(major) < 70;
        if (!legacy) getWindow().addFlags(WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED);
        immersive();
        boolean debug = (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        WebView.setWebContentsDebuggingEnabled(debug);
        field = new WebView(this);
        if (debug) field.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onConsoleMessage(ConsoleMessage m) {
                Log.d("AshtideWeb", m.messageLevel() + " " + m.sourceId() + ":" + m.lineNumber() + " " + m.message());
                return true;
            }
        });
        field.setBackgroundColor(Color.rgb(22, 44, 50));
        WebSettings options = field.getSettings();
        options.setJavaScriptEnabled(true);
        options.setDomStorageEnabled(true);
        options.setAllowFileAccess(false);
        options.setAllowContentAccess(false);
        options.setMediaPlaybackRequiresUserGesture(true);
        options.setUseWideViewPort(true);
        options.setTextZoom(100);
        field.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return localResponse(request);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !localOrigin(request.getUrl());
            }
        });
        getWindow().getDecorView().setOnApplyWindowInsetsListener((view, insets) -> {
            DisplayCutout cutout = insets.getDisplayCutout();
            if (cutout == null) view.setPadding(0, 0, 0, 0);
            else view.setPadding(cutout.getSafeInsetLeft(), cutout.getSafeInsetTop(),
                    cutout.getSafeInsetRight(), cutout.getSafeInsetBottom());
            return view.onApplyWindowInsets(insets);
        });
        setContentView(field);
        field.loadUrl(ENTRY);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::gameBack);
        }
    }

    private static boolean localOrigin(Uri url) {
        return "https".equals(url.getScheme()) && HOST.equals(url.getAuthority());
    }

    private static String type(String path) {
        String ext = path.substring(path.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        switch (ext) {
            case "js": case "mjs": return "text/javascript";
            case "css": return "text/css";
            case "html": return "text/html";
            case "svg": return "image/svg+xml";
            case "webp": return "image/webp";
            case "ogg": return "audio/ogg";
            case "mp3": return "audio/mpeg";
            case "m4a": return "audio/mp4";
            case "wav": return "audio/wav";
            case "json": return "application/json";
            case "woff2": return "font/woff2";
            default:
                String guessed = URLConnection.guessContentTypeFromName(path);
                return guessed == null ? "application/octet-stream" : guessed;
        }
    }

    private static WebResourceResponse empty(int status, String reason) {
        return new WebResourceResponse("text/plain", "UTF-8", status, reason,
                new HashMap<>(), new ByteArrayInputStream(new byte[0]));
    }

    private WebResourceResponse localResponse(WebResourceRequest request) {
        Uri uri = request.getUrl();
        if (!localOrigin(uri)) return empty(403, "Forbidden");
        String path = uri.getPath();
        if (path == null || path.contains("..") || path.contains("\\") || !path.startsWith("/")) {
            return empty(404, "Not Found");
        }
        if (path.equals("/")) path = "/index.html";
        try {
            InputStream stream = getAssets().open("game" + path, AssetManager.ACCESS_RANDOM);
            // AssetInputStream reports the exact number of remaining bytes for packaged files.
            long total = stream.available();
            Map<String, String> headers = new HashMap<>();
            headers.put("Cache-Control", "no-store");
            headers.put("Accept-Ranges", "bytes");
            String range = null;
            for (Map.Entry<String, String> item : request.getRequestHeaders().entrySet()) {
                if ("Range".equalsIgnoreCase(item.getKey())) range = item.getValue();
            }
            int status = 200;
            long length = total;
            if (range != null) {
                Matcher match = RANGE.matcher(range);
                long start = 0, end = total - 1;
                try {
                    if (!match.matches() || (match.group(1).isEmpty() && match.group(2).isEmpty())) {
                        throw new NumberFormatException();
                    }
                    if (match.group(1).isEmpty()) start = Math.max(0, total - Long.parseLong(match.group(2)));
                    else {
                        start = Long.parseLong(match.group(1));
                        if (!match.group(2).isEmpty()) end = Math.min(end, Long.parseLong(match.group(2)));
                    }
                    if (start > end || start >= total) throw new NumberFormatException();
                } catch (NumberFormatException invalidRange) {
                    stream.close();
                    return empty(416, "Range Not Satisfiable");
                }
                if (stream.skip(start) != start) { stream.close(); return empty(416, "Range Not Satisfiable"); }
                length = end - start + 1;
                headers.put("Content-Range", "bytes " + start + "-" + end + "/" + total);
                stream = new LimitedStream(stream, length);
                status = 206;
            }
            headers.put("Content-Length", Long.toString(length));
            String mime = type(path);
            return new WebResourceResponse(mime, mime.startsWith("text/") ? "UTF-8" : null,
                    status, status == 200 ? "OK" : "Partial Content", headers, stream);
        } catch (IOException ex) {
            return empty(404, "Not Found");
        }
    }

    private static final class LimitedStream extends java.io.FilterInputStream {
        private long left;
        LimitedStream(InputStream input, long length) { super(input); left = length; }
        @Override public int read() throws IOException {
            if (left <= 0) return -1;
            int value = super.read();
            if (value >= 0) left--;
            return value;
        }
        @Override public int read(byte[] bytes, int offset, int length) throws IOException {
            if (length == 0) return 0;
            if (left <= 0) return -1;
            int read = super.read(bytes, offset, (int) Math.min(length, left));
            if (read > 0) left -= read;
            return read;
        }
    }

    @SuppressWarnings("deprecation") private void immersive() {
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) immersive();
    }

    private void gameBack() {
        if (field == null) { finish(); return; }
        field.evaluateJavascript("(function(){if(window.AshtideApp)return !!AshtideApp.back();"
                + "document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',"
                + "bubbles:true,cancelable:true}));return true;})()", handled -> {
            if ("false".equals(handled)) finish();
        });
    }

    @Override public void onBackPressed() { gameBack(); }

    @Override protected void onPause() {
        if (field != null) {
            field.evaluateJavascript("if(window.AshtideApp&&AshtideApp.suspend)AshtideApp.suspend();"
                    + "else {window.dispatchEvent(new Event('pagehide'));"
                    + "if(window.FieldAudio)FieldAudio.pause(true);}", null);
            field.onPause();
            field.pauseTimers();
        }
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (field != null) {
            field.resumeTimers();
            field.onResume();
            field.evaluateJavascript("if(window.AshtideApp&&AshtideApp.resume)AshtideApp.resume();"
                    + "else if(window.FieldAudio)FieldAudio.pause(document.hidden);", null);
        }
    }

    @Override protected void onDestroy() {
        if (field != null) { field.destroy(); field = null; }
        super.onDestroy();
    }
}
