package com.ashvigil.game;

import android.content.pm.ActivityInfo;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Rect;
import android.os.Build;
import android.os.Bundle;
import android.view.RoundedCorner;
import android.view.View;
import android.view.ViewParent;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.WebView;
import androidx.core.graphics.Insets;
import androidx.core.view.DisplayCutoutCompat;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;
import java.util.List;
import java.util.Locale;

public class MainActivity extends BridgeActivity {

    private static final long TRANSIENT_BARS_REHIDE_DELAY_MS = 2200L;

    private int safeTopCssPx = 0;
    private int safeRightCssPx = 0;
    private int safeBottomCssPx = 0;
    private int safeLeftCssPx = 0;
    private int safeCornerTlCssPx = 0;
    private int safeCornerTrCssPx = 0;
    private int safeCornerBrCssPx = 0;
    private int safeCornerBlCssPx = 0;

    private final Runnable rehideSystemBarsRunnable = this::applyImmersive;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        setTheme(R.style.AppTheme_NoActionBar);
        supportRequestWindowFeature(Window.FEATURE_NO_TITLE);
        enforceSensorLandscape();
        super.onCreate(savedInstanceState);
        // BridgeActivity.onCreate applies com.getcapacitor.android.R.style.AppTheme_NoActionBar; restore app theme
        setTheme(R.style.AppTheme_NoActionBar);
        if (getSupportActionBar() != null) {
            getSupportActionBar().hide();
        }
        if (getActionBar() != null) {
            getActionBar().hide();
        }
        applyImmersive();
        setupDisplayCutoutListener();
        registerWebViewInsetSync();
        schedulePostSystemBarsImmersive();
    }

    @Override
    protected void onPostCreate(Bundle savedInstanceState) {
        super.onPostCreate(savedInstanceState);
        applyImmersive();
        requestCutoutInsetsRefresh();
    }

    @Override
    public void onStart() {
        super.onStart();
        applyImmersive();
        schedulePostSystemBarsImmersive();
    }

    @Override
    public void onResume() {
        super.onResume();
        enforceSensorLandscape();
        applyImmersive();
        schedulePostSystemBarsImmersive();
        requestCutoutInsetsRefresh();
    }

    @Override
    public void onAttachedToWindow() {
        super.onAttachedToWindow();
        applyImmersive();
        requestCutoutInsetsRefresh();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applyImmersive();
            requestCutoutInsetsRefresh();
        }
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        applyImmersive();
        schedulePostSystemBarsImmersive();
        requestCutoutInsetsRefresh();
    }

    private void enforceSensorLandscape() {
        if (getRequestedOrientation() != ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE) {
            setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
        }
    }

    @SuppressWarnings("deprecation")
    private void applyCutoutAttributes(Window window) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            WindowManager.LayoutParams lp = window.getAttributes();
            boolean changed = false;
            if (lp.layoutInDisplayCutoutMode != WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS) {
                lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
                changed = true;
            }
            if (lp.getFitInsetsTypes() != 0) {
                lp.setFitInsetsTypes(0);
                changed = true;
            }
            if (lp.getFitInsetsSides() != 0) {
                lp.setFitInsetsSides(0);
                changed = true;
            }
            if (changed) {
                window.setAttributes(lp);
            }
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams lp = window.getAttributes();
            if (lp.layoutInDisplayCutoutMode != WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES) {
                lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
                window.setAttributes(lp);
            }
        }
    }

    private void schedulePostSystemBarsImmersive() {
        Window window = getWindow();
        if (window == null) {
            return;
        }
        View decor = window.getDecorView();
        decor.post(this::applyImmersive);
        decor.postDelayed(this::applyImmersive, 180L);
    }

    @SuppressWarnings("deprecation")
    private void applyImmersive() {
        Window window = getWindow();
        if (window == null) {
            return;
        }

        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        window.clearFlags(WindowManager.LayoutParams.FLAG_FORCE_NOT_FULLSCREEN);
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
            window.addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
        }

        WindowCompat.setDecorFitsSystemWindows(window, false);
        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(Color.TRANSPARENT);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            window.setNavigationBarContrastEnforced(false);
            window.setStatusBarContrastEnforced(false);
        }

        applyCutoutAttributes(window);

        View decor = window.getDecorView();
        decor.setBackgroundColor(Color.parseColor("#090a0d"));
        clearHierarchyPaddingAndFitsSystemWindows(decor);

        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
            decor.setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_FULLSCREEN
            );
        }

        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, decor);
        if (controller != null) {
            controller.setSystemBarsBehavior(
                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            );
            controller.setAppearanceLightStatusBars(false);
            controller.setAppearanceLightNavigationBars(false);
            controller.hide(WindowInsetsCompat.Type.systemBars());
        }
    }

    private void setupDisplayCutoutListener() {
        Window window = getWindow();
        if (window == null) {
            return;
        }
        View decor = window.getDecorView();
        ViewCompat.setOnApplyWindowInsetsListener(decor, (v, insets) -> {
            clearHierarchyPaddingAndFitsSystemWindows(v);
            updateSafeInsetsFromWindowInsets(v, insets);

            boolean barsVisible = insets.isVisible(WindowInsetsCompat.Type.systemBars());
            v.removeCallbacks(rehideSystemBarsRunnable);
            if (barsVisible) {
                v.postDelayed(rehideSystemBarsRunnable, TRANSIENT_BARS_REHIDE_DELAY_MS);
            }

            // Return zeroed systemBars & displayCutout without CONSUMED so layout spans edge-to-edge and recalculates on rotation
            return new WindowInsetsCompat.Builder(insets)
                .setInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout(), Insets.NONE)
                .build();
        });

        View contentView = findViewById(android.R.id.content);
        if (contentView != null) {
            contentView.setFitsSystemWindows(false);
            clearZeroPadding(contentView);
        }

        ViewCompat.requestApplyInsets(decor);
    }

    private void registerWebViewInsetSync() {
        if (bridge == null) {
            return;
        }
        WebView webView = bridge.getWebView();
        if (webView != null) {
            clearHierarchyPaddingAndFitsSystemWindows(getWindow() != null ? getWindow().getDecorView() : null);
            webView.setBackgroundColor(Color.parseColor("#090a0d"));
        }
        bridge.addWebViewListener(new WebViewListener() {
            @Override
            public void onPageCommitVisible(WebView view, String url) {
                super.onPageCommitVisible(view, url);
                applyImmersive();
                pushSafeInsetsToWebView();
            }

            @Override
            public void onPageLoaded(WebView webView) {
                super.onPageLoaded(webView);
                applyImmersive();
                requestCutoutInsetsRefresh();
            }
        });
    }

    private void requestCutoutInsetsRefresh() {
        Window window = getWindow();
        if (window == null) {
            return;
        }
        View decor = window.getDecorView();
        ViewCompat.requestApplyInsets(decor);
        decor.postDelayed(() -> {
            clearHierarchyPaddingAndFitsSystemWindows(decor);
            WindowInsetsCompat current = ViewCompat.getRootWindowInsets(decor);
            if (current != null) {
                updateSafeInsetsFromWindowInsets(decor, current);
            } else {
                pushSafeInsetsToWebView();
            }
        }, 120);
    }

    private void updateSafeInsetsFromWindowInsets(View decor, WindowInsetsCompat insets) {
        Insets cutout = insets.getInsets(WindowInsetsCompat.Type.displayCutout());
        int topPx = cutout.top;
        int rightPx = cutout.right;
        int bottomPx = cutout.bottom;
        int leftPx = cutout.left;

        int viewW = decor.getWidth() > 0 ? decor.getWidth() : getResources().getDisplayMetrics().widthPixels;
        int viewH = decor.getHeight() > 0 ? decor.getHeight() : getResources().getDisplayMetrics().heightPixels;
        int topBandPx = Math.round(viewH * 0.28f);
        int bottomBandPx = Math.round(viewH * 0.72f);

        int tlCutoutPx = 0;
        int blCutoutPx = 0;
        int trCutoutPx = 0;
        int brCutoutPx = 0;

        DisplayCutoutCompat cutoutCompat = insets.getDisplayCutout();
        List<Rect> rects = cutoutCompat != null ? cutoutCompat.getBoundingRects() : null;
        if (rects != null && !rects.isEmpty()) {
            for (Rect r : rects) {
                if (leftPx > 0 && r.left <= leftPx + 4 && r.right <= viewW / 2) {
                    if (r.top < topBandPx) {
                        tlCutoutPx = Math.max(tlCutoutPx, leftPx);
                    }
                    if (r.bottom > bottomBandPx) {
                        blCutoutPx = Math.max(blCutoutPx, leftPx);
                    }
                }
                if (rightPx > 0 && r.right >= viewW - rightPx - 4 && r.left >= viewW / 2) {
                    if (r.top < topBandPx) {
                        trCutoutPx = Math.max(trCutoutPx, rightPx);
                    }
                    if (r.bottom > bottomBandPx) {
                        brCutoutPx = Math.max(brCutoutPx, rightPx);
                    }
                }
            }
        } else {
            tlCutoutPx = leftPx;
            blCutoutPx = leftPx;
            trCutoutPx = rightPx;
            brCutoutPx = rightPx;
        }

        int tlCornerPx = 0;
        int trCornerPx = 0;
        int brCornerPx = 0;
        int blCornerPx = 0;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            WindowInsets raw = decor.getRootWindowInsets();
            if (raw != null) {
                tlCornerPx = cornerSafeMargin(raw.getRoundedCorner(RoundedCorner.POSITION_TOP_LEFT));
                trCornerPx = cornerSafeMargin(raw.getRoundedCorner(RoundedCorner.POSITION_TOP_RIGHT));
                brCornerPx = cornerSafeMargin(raw.getRoundedCorner(RoundedCorner.POSITION_BOTTOM_RIGHT));
                blCornerPx = cornerSafeMargin(raw.getRoundedCorner(RoundedCorner.POSITION_BOTTOM_LEFT));
            }
        }

        float density = getResources().getDisplayMetrics().density;
        if (density <= 0f) {
            density = 1f;
        }

        safeTopCssPx = (int) Math.ceil(topPx / density);
        safeRightCssPx = (int) Math.ceil(rightPx / density);
        safeBottomCssPx = (int) Math.ceil(bottomPx / density);
        safeLeftCssPx = (int) Math.ceil(leftPx / density);

        safeCornerTlCssPx = (int) Math.ceil(Math.max(tlCutoutPx, tlCornerPx) / density);
        safeCornerTrCssPx = (int) Math.ceil(Math.max(trCutoutPx, trCornerPx) / density);
        safeCornerBrCssPx = (int) Math.ceil(Math.max(brCutoutPx, brCornerPx) / density);
        safeCornerBlCssPx = (int) Math.ceil(Math.max(blCutoutPx, blCornerPx) / density);

        pushSafeInsetsToWebView();
    }

    private int cornerSafeMargin(RoundedCorner corner) {
        if (corner == null) {
            return 0;
        }
        int radius = corner.getRadius();
        if (radius <= 0) {
            return 0;
        }
        // (1 - 1 / sqrt(2)) * radius keeps rectangular HUD controls clear of curved display corners
        return Math.round(radius * 0.293f);
    }

    private void clearZeroPadding(View view) {
        if (view != null && (view.getPaddingLeft() != 0 || view.getPaddingTop() != 0 || view.getPaddingRight() != 0 || view.getPaddingBottom() != 0)) {
            view.setPadding(0, 0, 0, 0);
        }
    }

    private void clearHierarchyPaddingAndFitsSystemWindows(View decor) {
        if (decor != null) {
            decor.setFitsSystemWindows(false);
            clearZeroPadding(decor);
        }
        View contentView = findViewById(android.R.id.content);
        if (contentView != null) {
            contentView.setFitsSystemWindows(false);
            clearZeroPadding(contentView);
        }
        if (bridge == null) {
            return;
        }
        WebView webView = bridge.getWebView();
        if (webView == null) {
            return;
        }
        webView.setFitsSystemWindows(false);
        clearZeroPadding(webView);
        ViewParent parent = webView.getParent();
        while (parent instanceof View) {
            View pView = (View) parent;
            pView.setFitsSystemWindows(false);
            clearZeroPadding(pView);
            if (pView == decor) {
                break;
            }
            parent = pView.getParent();
        }
    }

    private void pushSafeInsetsToWebView() {
        if (bridge == null) {
            return;
        }
        final int top = safeTopCssPx;
        final int right = safeRightCssPx;
        final int bottom = safeBottomCssPx;
        final int left = safeLeftCssPx;
        final int ctl = safeCornerTlCssPx;
        final int ctr = safeCornerTrCssPx;
        final int cbr = safeCornerBrCssPx;
        final int cbl = safeCornerBlCssPx;
        bridge.executeOnMainThread(() -> {
            WebView webView = bridge.getWebView();
            if (webView == null) {
                return;
            }
            String js = String.format(
                Locale.US,
                "try{var r=document.documentElement;r.style.setProperty('--safe-top','%dpx');r.style.setProperty('--safe-right','%dpx');r.style.setProperty('--safe-bottom','%dpx');r.style.setProperty('--safe-left','%dpx');r.style.setProperty('--safe-corner-tl','%dpx');r.style.setProperty('--safe-corner-tr','%dpx');r.style.setProperty('--safe-corner-br','%dpx');r.style.setProperty('--safe-corner-bl','%dpx');window.__ASHVIGIL_SAFE_INSETS__={top:%d,right:%d,bottom:%d,left:%d,tl:%d,tr:%d,br:%d,bl:%d};window.dispatchEvent(new Event('ashvigil-safe-area'));window.dispatchEvent(new Event('resize'));}catch(e){}",
                top,
                right,
                bottom,
                left,
                ctl,
                ctr,
                cbr,
                cbl,
                top,
                right,
                bottom,
                left,
                ctl,
                ctr,
                cbr,
                cbl
            );
            webView.evaluateJavascript(js, null);
        });
    }
}
