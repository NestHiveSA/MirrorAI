package ma.nesthive.mirrorai;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import androidx.core.content.FileProvider;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;

/**
 * Receives text shared from other apps (WhatsApp, Facebook, SMS…) through the
 * Android share sheet and hands it to the web app as window.__mirrorShared.
 * MirrorAI never reads other apps' messages; it only sees what the user shares.
 * Also exposes window.MirrorShare.shareImage() to share a result card image.
 */
public class MainActivity extends BridgeActivity {

    private static final int MAX_SHARED_CHARS = 5000;
    private String pendingShare;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WebView webView = getBridge().getWebView();
        webView.addJavascriptInterface(new ShareBridge(), "MirrorShare");
        getBridge().addWebViewListener(new WebViewListener() {
            @Override
            public void onPageLoaded(WebView view) {
                deliverPendingShare();
            }
        });
        pendingShare = extractSharedText(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        String text = extractSharedText(intent);
        if (text != null) {
            pendingShare = text;
            deliverPendingShare();
        }
    }

    private String extractSharedText(Intent intent) {
        if (intent == null || !Intent.ACTION_SEND.equals(intent.getAction())) return null;
        String type = intent.getType();
        if (type == null || !type.startsWith("text/")) return null;
        CharSequence text = intent.getCharSequenceExtra(Intent.EXTRA_TEXT);
        if (text == null || text.toString().trim().isEmpty()) return null;
        String value = text.toString();
        if (value.length() > MAX_SHARED_CHARS) value = value.substring(0, MAX_SHARED_CHARS);
        // Consume the share so a rotation or relaunch does not check it again.
        intent.removeExtra(Intent.EXTRA_TEXT);
        return value;
    }

    private void deliverPendingShare() {
        final String text = pendingShare;
        if (text == null || getBridge() == null) return;
        pendingShare = null;
        final String js = "window.__mirrorShared=" + JSONObject.quote(text)
            + ";window.dispatchEvent(new Event('mirrorai-shared'));";
        runOnUiThread(() -> getBridge().getWebView().evaluateJavascript(js, null));
    }

    private class ShareBridge {
        @JavascriptInterface
        public void shareImage(String base64Png, String caption) {
            try {
                byte[] bytes = Base64.decode(base64Png, Base64.DEFAULT);
                File dir = new File(getCacheDir(), "share");
                if (!dir.exists() && !dir.mkdirs()) return;
                File file = new File(dir, "adir-result.png");
                try (FileOutputStream out = new FileOutputStream(file)) {
                    out.write(bytes);
                }
                Uri uri = FileProvider.getUriForFile(
                    MainActivity.this, getPackageName() + ".fileprovider", file);
                Intent send = new Intent(Intent.ACTION_SEND);
                send.setType("image/png");
                send.putExtra(Intent.EXTRA_STREAM, uri);
                if (caption != null) send.putExtra(Intent.EXTRA_TEXT, caption);
                send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                runOnUiThread(() -> startActivity(Intent.createChooser(send, getString(R.string.app_name))));
            } catch (Exception ignored) {
                // Nothing to share; the web page keeps showing the result.
            }
        }
    }
}
