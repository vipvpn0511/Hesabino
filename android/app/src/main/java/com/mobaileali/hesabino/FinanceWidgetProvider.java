package com.mobaileali.hesabino;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.ConnectivityManager;
import android.net.NetworkInfo;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.NumberFormat;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class FinanceWidgetProvider extends AppWidgetProvider {
    private static final String ACTION_REFRESH = "com.mobaileali.hesabino.ACTION_REFRESH_FINANCE_WIDGET";
    private static final String PREFS = "hesabino_market_widget";
    private static final String API = "https://nerkhara.com/api/v1/latest.json";
    private static final ExecutorService EXECUTOR = Executors.newSingleThreadExecutor();

    @Override public void onReceive(Context context, Intent intent) {
        String action = intent == null ? null : intent.getAction();
        if (AppWidgetManager.ACTION_APPWIDGET_UPDATE.equals(action) || ACTION_REFRESH.equals(action)) {
            int[] ids = intent.getIntArrayExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS);
            if (ids == null || ids.length == 0) {
                ids = AppWidgetManager.getInstance(context)
                    .getAppWidgetIds(new ComponentName(context, FinanceWidgetProvider.class));
            }
            final int[] widgetIds = ids;
            final Context app = context.getApplicationContext();
            final PendingResult pending = goAsync();
            EXECUTOR.execute(() -> {
                try {
                    renderAll(app, widgetIds);
                    if (hasNetwork(app)) fetchAndStore(app);
                    renderAll(app, widgetIds);
                } catch (Exception ignored) {
                    renderAll(app, widgetIds);
                } finally {
                    pending.finish();
                }
            });
            return;
        }
        super.onReceive(context, intent);
    }

    private static boolean hasNetwork(Context context) {
        try {
            ConnectivityManager cm = (ConnectivityManager) context.getSystemService(Context.CONNECTIVITY_SERVICE);
            NetworkInfo ni = cm == null ? null : cm.getActiveNetworkInfo();
            return ni != null && ni.isConnected();
        } catch (Exception e) { return true; }
    }

    private static void fetchAndStore(Context context) throws Exception {
        HttpURLConnection connection = null;
        try {
            connection = (HttpURLConnection) new URL(API).openConnection();
            connection.setRequestMethod("GET");
            connection.setConnectTimeout(4500);
            connection.setReadTimeout(4500);
            connection.setRequestProperty("Accept", "application/json");
            connection.setRequestProperty("User-Agent", "Hesabino-Android-Widget/1.0");
            int status = connection.getResponseCode();
            if (status < 200 || status >= 300) throw new IllegalStateException("HTTP " + status);
            StringBuilder body = new StringBuilder();
            try (InputStream in = connection.getInputStream();
                 BufferedReader reader = new BufferedReader(new InputStreamReader(in, "UTF-8"))) {
                String line;
                while ((line = reader.readLine()) != null) body.append(line);
            }
            JSONObject root = new JSONObject(body.toString());
            JSONArray items = root.optJSONArray("items");
            if (items == null) throw new IllegalStateException("Missing items");
            JSONObject usd = null, gold = null;
            for (int i = 0; i < items.length(); i++) {
                JSONObject item = items.optJSONObject(i);
                if (item == null) continue;
                String id = item.optString("id", "");
                if ("usd".equals(id)) usd = item;
                if ("gold-18k".equals(id)) gold = item;
            }
            if (usd == null || gold == null || usd.isNull("price") || gold.isNull("price"))
                throw new IllegalStateException("Market prices unavailable");
            SharedPreferences.Editor edit = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit();
            edit.putString("usd_price", usd.optString("price", ""));
            edit.putString("usd_time", usd.optString("updated_utc", ""));
            edit.putBoolean("usd_stale", usd.optBoolean("stale", false));
            edit.putString("gold_price", gold.optString("price", ""));
            edit.putString("gold_time", gold.optString("updated_utc", ""));
            edit.putBoolean("gold_stale", gold.optBoolean("stale", false));
            edit.putLong("fetched_at", System.currentTimeMillis());
            edit.apply();
        } finally {
            if (connection != null) connection.disconnect();
        }
    }

    private static void renderAll(Context context, int[] ids) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        if (ids != null) {
            for (int id : ids) manager.updateAppWidget(id, makeViews(context, id));
        }
        // The dollar-only widget must refresh even when no combined finance widget is installed.
        DollarWidgetProvider.updateAll(context);
    }

    private static RemoteViews makeViews(Context context, int widgetId) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_finance);
        SharedPreferences p = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String usd = p.getString("usd_price", "");
        String gold = p.getString("gold_price", "");
        boolean usdStale = p.getBoolean("usd_stale", false);
        boolean goldStale = p.getBoolean("gold_stale", false);
        if (!usd.isEmpty()) views.setTextViewText(R.id.widget_dollar_price, formatPrice(usd) + " تومان");
        else views.setTextViewText(R.id.widget_dollar_price, "—");
        if (!gold.isEmpty()) views.setTextViewText(R.id.widget_gold_price, formatPrice(gold) + " تومان");
        else views.setTextViewText(R.id.widget_gold_price, "—");

        String time = latestTime(p.getString("usd_time", ""), p.getString("gold_time", ""));
        long fetched = p.getLong("fetched_at", 0L);
        String status;
        if (fetched == 0L) status = "برای دریافت قیمت، ↻ را بزنید";
        else if (usdStale || goldStale) status = "⚠ قیمت قدیمی است · " + time;
        else status = "به‌روزرسانی " + time + " · منبع: NerkhAra";
        views.setTextViewText(R.id.widget_updated, status);

        Intent launch = new Intent(context, MainActivity.class);
        PendingIntent appPending = PendingIntent.getActivity(context, 1000 + widgetId, launch,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.widget_root, appPending);

        Intent refresh = new Intent(context, FinanceWidgetProvider.class);
        refresh.setAction(ACTION_REFRESH);
        refresh.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, new int[]{widgetId});
        PendingIntent refreshPending = PendingIntent.getBroadcast(context, 2000 + widgetId, refresh,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.widget_refresh, refreshPending);
        Intent source = new Intent(Intent.ACTION_VIEW, android.net.Uri.parse("https://nerkhara.com/en/api/"));
        PendingIntent sourcePending = PendingIntent.getActivity(context, 3000 + widgetId, source,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.widget_updated, sourcePending);
        return views;
    }

    private static String formatPrice(String raw) {
        try {
            double value = Double.parseDouble(raw);
            NumberFormat nf = NumberFormat.getIntegerInstance(new Locale("fa", "IR"));
            nf.setMaximumFractionDigits(0);
            return nf.format(Math.round(value));
        } catch (Exception e) { return "—"; }
    }

    private static String latestTime(String a, String b) {
        String raw = a.compareTo(b) >= 0 ? a : b;
        if (raw == null || raw.length() < 16) return "زمان نامشخص";
        try {
            SimpleDateFormat input = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", Locale.US);
            input.setTimeZone(TimeZone.getTimeZone("UTC"));
            Date date = input.parse(raw);
            SimpleDateFormat output = new SimpleDateFormat("HH:mm", new Locale("fa", "IR"));
            output.setTimeZone(TimeZone.getTimeZone("Asia/Tehran"));
            return output.format(date) + " تهران";
        } catch (Exception e) { return "زمان نامشخص"; }
    }
}