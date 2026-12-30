package com.bagamoyo.farmmanager;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.backup.BackupManager;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.AtomicFile;
import android.view.View;
import android.webkit.JsPromptResult;
import android.webkit.JsResult;
import android.webkit.ServiceWorkerClient;
import android.webkit.ServiceWorkerController;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebMessage;
import android.webkit.WebMessagePort;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;
import android.widget.Toast;

import org.json.JSONException;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://farm.local";
    private static final int OPEN_FILE = 1;
    private static final int SAVE_FILE = 2;
    private static final String BACKUP_FILE = "farm-auto-backup.json";
    private static final int MAX_BACKUP_BYTES = 20 * 1024 * 1024;
    private final ExecutorService backupWorker = Executors.newSingleThreadExecutor();
    private WebView web;
    private ValueCallback<Uri[]> fileCallback;
    private String pendingExport;
    private WebMessagePort exportPort;

    private String insetsJs;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        web = new WebView(this);
        setContentView(web);
        web.setOnApplyWindowInsetsListener((v, insets) -> {
            float d = getResources().getDisplayMetrics().density;
            insetsJs = "var s=document.documentElement.style;"
                + "s.setProperty('--satop','" + Math.round(insets.getSystemWindowInsetTop() / d) + "px');"
                + "s.setProperty('--sabottom','" + Math.round(insets.getSystemWindowInsetBottom() / d) + "px');"
                + "s.setProperty('--saleft','" + Math.round(insets.getSystemWindowInsetLeft() / d) + "px');"
                + "s.setProperty('--saright','" + Math.round(insets.getSystemWindowInsetRight() / d) + "px');";
            web.evaluateJavascript(insetsJs, null);
            return insets;
        });
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setUserAgentString(settings.getUserAgentString() + " FarmManagerAndroid/1");
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        ServiceWorkerController.getInstance().setServiceWorkerClient(new ServiceWorkerClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebResourceRequest request) {
                return asset(request.getUrl());
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageStarted(WebView view, String url, Bitmap icon) {
                if (exportPort != null) { exportPort.close(); exportPort = null; }
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return asset(request.getUrl());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (!request.isForMainFrame()) return false;
                if (isLocal(url)) return false;
                if ("https".equals(url.getScheme()) || "http".equals(url.getScheme())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, url)); }
                    catch (ActivityNotFoundException e) { notifyUser("No browser is available to open this link"); }
                } else notifyUser("This link cannot be opened");
                return true;
            }
            @Override public void onPageFinished(WebView view, String url) {
                if (insetsJs != null) view.evaluateJavascript(insetsJs, null);
                Uri page = Uri.parse(url);
                if (isLocal(page) && "/index.html".equals(page.getPath()) && exportPort == null) connectExports();
            }
        });
        web.setWebChromeClient(new FarmChrome());
        web.loadUrl(ORIGIN + "/android-start.html");
    }

    private boolean isLocal(Uri uri) {
        return "https".equals(uri.getScheme()) && "farm.local".equals(uri.getHost()) && uri.getPort() == -1;
    }

    private WebResourceResponse asset(Uri uri) {
        if (!isLocal(uri)) return null;
        String path = uri.getPath();
        if (path == null || path.equals("/")) path = "/index.html";
        if (!path.matches("/[A-Za-z0-9._-]+") || path.contains("..")) {
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", null, null);
        }
        String mime = path.endsWith(".html") ? "text/html" : path.endsWith(".js") ? "application/javascript"
                : path.endsWith(".css") ? "text/css" : path.endsWith(".json") || path.endsWith(".webmanifest")
                ? "application/json" : path.endsWith(".svg") ? "image/svg+xml" : "image/png";
        try { return new WebResourceResponse(mime, "UTF-8", getAssets().open("www" + path)); }
        catch (IOException e) { return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", null, null); }
    }

    private void connectExports() {
        String script;
        try (InputStream input = getAssets().open("android-bridge.js");
             ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[4096];
            int count;
            while ((count = input.read(buffer)) != -1) output.write(buffer, 0, count);
            script = new String(output.toByteArray(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            notifyUser("Could not initialize file exports");
            return;
        }
        if (exportPort != null) exportPort.close();
        final WebMessagePort[] ports = web.createWebMessageChannel();
        exportPort = ports[0];
        ports[0].setWebMessageCallback(new WebMessagePort.WebMessageCallback() {
            @Override public void onMessage(WebMessagePort port, WebMessage message) {
                try {
                    JSONObject data = new JSONObject(message.getData());
                    String type = data.getString("type");
                    if ("backup".equals(type)) {
                        saveBackup(port, data.getString("text"));
                        return;
                    }
                    if (!"export".equals(type)) return;
                    if (pendingExport != null) { notifyUser("Finish the current export first"); return; }
                    String name = data.getString("name").replaceAll("[^A-Za-z0-9._-]", "_");
                    if (name.isEmpty()) throw new JSONException("Missing filename");
                    String mime = data.optString("mime", "application/json");
                    if (!mime.equals("application/json") && !mime.equals("text/csv")) throw new JSONException("Unsupported file type");
                    pendingExport = data.getString("text");
                    Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.setType(mime);
                    intent.putExtra(Intent.EXTRA_TITLE, name);
                    try { startActivityForResult(intent, SAVE_FILE); }
                    catch (ActivityNotFoundException e) { pendingExport = null; notifyUser("No file manager is available to save the export"); }
                } catch (JSONException e) { notifyUser("Could not prepare the export"); }
            }
        }, new Handler(Looper.getMainLooper()));
        web.evaluateJavascript(script, result -> {
            if (exportPort != ports[0]) return;
            web.postWebMessage(new WebMessage("farm-native-ready", new WebMessagePort[]{ports[1]}), Uri.parse(ORIGIN));
            loadBackup(ports[0]);
        });
    }

    private void loadBackup(WebMessagePort port) {
        backupWorker.execute(() -> {
            try {
                File file = new File(getFilesDir(), BACKUP_FILE);
                JSONObject reply = new JSONObject();
                reply.put("type", "ready");
                if (file.exists() || new File(getFilesDir(), BACKUP_FILE + ".bak").exists()) {
                    try (InputStream input = new AtomicFile(file).openRead();
                         ByteArrayOutputStream output = new ByteArrayOutputStream()) {
                        byte[] buffer = new byte[4096];
                        int count;
                        while ((count = input.read(buffer)) != -1) {
                            if (output.size() + count > MAX_BACKUP_BYTES) throw new IOException("Backup is too large");
                            output.write(buffer, 0, count);
                        }
                        reply.put("text", new String(output.toByteArray(), StandardCharsets.UTF_8));
                    }
                }
                sendBackupMessage(port, reply);
            } catch (IOException | JSONException e) {
                sendBackupStatus(port, "Could not read the Android backup: " + e.getMessage(), true);
            }
        });
    }

    private void saveBackup(WebMessagePort port, String text) {
        backupWorker.execute(() -> {
            AtomicFile file = new AtomicFile(new File(getFilesDir(), BACKUP_FILE));
            FileOutputStream out = null;
            try {
                byte[] bytes = text.getBytes(StandardCharsets.UTF_8);
                if (bytes.length > MAX_BACKUP_BYTES) throw new IOException("Farm data is too large for Android backup");
                JSONObject state = new JSONObject(text);
                if (!state.has("fin") || !state.has("ops")) throw new JSONException("Invalid farm data");
                JSONObject settings = state.optJSONObject("settings");
                JSONObject gist = settings == null ? null : settings.optJSONObject("gist");
                if (settings != null && !settings.optString("pinHash", "").isEmpty()
                        || gist != null && !gist.optString("token", "").isEmpty()) throw new JSONException("Backup contains private credentials");
                out = file.startWrite();
                out.write(bytes);
                file.finishWrite(out);
                out = null;
                new BackupManager(this).dataChanged();
                sendBackupStatus(port, "Local backup copy prepared. Google upload is scheduled by Android.", false);
            } catch (IOException | JSONException | SecurityException e) {
                if (out != null) file.failWrite(out);
                sendBackupStatus(port, "Could not prepare Android backup: " + e.getMessage(), true);
            }
        });
    }

    private void sendBackupStatus(WebMessagePort port, String status, boolean error) {
        try {
            JSONObject reply = new JSONObject();
            reply.put("type", "backup-status");
            reply.put("status", status);
            reply.put("error", error);
            sendBackupMessage(port, reply);
        } catch (JSONException e) { runOnUiThread(() -> notifyUser("Could not report Android backup status")); }
    }

    private void sendBackupMessage(WebMessagePort port, JSONObject reply) {
        runOnUiThread(() -> {
            if (exportPort == port) port.postMessage(new WebMessage(reply.toString()));
        });
    }

    private final class FarmChrome extends WebChromeClient {
        @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (fileCallback != null) fileCallback.onReceiveValue(null);
            fileCallback = callback;
            try { startActivityForResult(params.createIntent(), OPEN_FILE); }
            catch (ActivityNotFoundException e) {
                fileCallback = null;
                callback.onReceiveValue(null);
                notifyUser("No file manager is available");
            }
            return true;
        }
        @Override public boolean onJsAlert(WebView view, String url, String message, JsResult result) {
            new AlertDialog.Builder(MainActivity.this).setMessage(message)
                    .setPositiveButton("OK", (d, w) -> result.confirm())
                    .setOnCancelListener(d -> result.cancel()).show();
            return true;
        }
        @Override public boolean onJsConfirm(WebView view, String url, String message, JsResult result) {
            new AlertDialog.Builder(MainActivity.this).setMessage(message)
                    .setPositiveButton("OK", (d, w) -> result.confirm())
                    .setNegativeButton("Cancel", (d, w) -> result.cancel())
                    .setOnCancelListener(d -> result.cancel()).show();
            return true;
        }
        @Override public boolean onJsPrompt(WebView view, String url, String message, String defaultValue, JsPromptResult result) {
            EditText input = new EditText(MainActivity.this);
            input.setText(defaultValue);
            new AlertDialog.Builder(MainActivity.this).setMessage(message).setView(input)
                    .setPositiveButton("OK", (d, w) -> result.confirm(input.getText().toString()))
                    .setNegativeButton("Cancel", (d, w) -> result.cancel())
                    .setOnCancelListener(d -> result.cancel()).show();
            return true;
        }
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == OPEN_FILE && fileCallback != null) {
            fileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
            fileCallback = null;
        } else if (requestCode == SAVE_FILE && pendingExport != null) {
            String text = pendingExport;
            pendingExport = null;
            if (resultCode != RESULT_OK || data == null || data.getData() == null) {
                notifyUser("Export cancelled");
                return;
            }
            try (OutputStream out = getContentResolver().openOutputStream(data.getData())) {
                if (out == null) throw new IOException("Cannot open file");
                out.write(text.getBytes(StandardCharsets.UTF_8));
                notifyUser("Export saved");
            } catch (IOException | SecurityException e) { notifyUser("Could not save export: " + e.getMessage()); }
        }
    }

    private void notifyUser(String message) { Toast.makeText(this, message, Toast.LENGTH_LONG).show(); }
    @Override protected void onDestroy() {
        backupWorker.shutdown();
        if (exportPort != null) { exportPort.close(); exportPort = null; }
        super.onDestroy();
    }
    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
}
