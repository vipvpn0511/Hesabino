package com.mobaileali.hesabino;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;
import java.text.NumberFormat;
import java.util.Locale;

public class DollarWidgetProvider extends AppWidgetProvider {
    public static final String ACTION_REFRESH = "com.mobaileali.hesabino.ACTION_REFRESH_DOLLAR_WIDGET";

    @Override public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        updateAll(context);
        Intent refresh = new Intent(context, FinanceWidgetProvider.class);
        refresh.setAction("com.mobaileali.hesabino.ACTION_REFRESH_FINANCE_WIDGET");
        context.sendBroadcast(refresh);
    }

    @Override public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (intent != null && ACTION_REFRESH.equals(intent.getAction())) updateAll(context);
    }

    public static void updateAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, DollarWidgetProvider.class));
        for (int id : ids) manager.updateAppWidget(id, makeViews(context, id));
    }

    private static RemoteViews makeViews(Context context, int widgetId) {
        SharedPreferences prefs = context.getSharedPreferences("hesabino_market_widget", Context.MODE_PRIVATE);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_dollar);
        String raw = prefs.getString("usd_price", "");
        String time = prefs.getString("usd_time", "");
        boolean stale = prefs.getBoolean("usd_stale", false);
        views.setTextViewText(R.id.dollar_widget_price, raw.isEmpty() ? "—" : formatPrice(raw));
        views.setTextViewText(R.id.dollar_widget_change, stale ? "⚠ نرخ آخرین دریافت قدیمی است" : "دلار آمریکا · USD");
        views.setTextViewText(R.id.dollar_widget_updated, timeLabel(prefs.getLong("fetched_at", 0L)));
        Intent launch = new Intent(context, MainActivity.class);
        PendingIntent open = PendingIntent.getActivity(context, 6100 + widgetId, launch,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.dollar_widget_root, open);
        Intent refresh = new Intent(context, FinanceWidgetProvider.class);
        refresh.setAction("com.mobaileali.hesabino.ACTION_REFRESH_FINANCE_WIDGET");
        PendingIntent reload = PendingIntent.getBroadcast(context, 6200 + widgetId, refresh,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.dollar_widget_refresh, reload);
        return views;
    }

    private static String formatPrice(String raw) {
        try {
            double value = Double.parseDouble(raw);
            NumberFormat nf = NumberFormat.getIntegerInstance(new Locale("fa", "IR"));
            nf.setMaximumFractionDigits(0);
            return nf.format(Math.round(value)) + " تومان";
        } catch (Exception e) { return "—"; }
    }

    private static String timeLabel(long fetched) {
        if (fetched <= 0L) return "برای دریافت قیمت، ↻ را بزنید";
        java.text.SimpleDateFormat f = new java.text.SimpleDateFormat("HH:mm", new Locale("fa", "IR"));
        f.setTimeZone(java.util.TimeZone.getTimeZone("Asia/Tehran"));
        return "آخرین دریافت " + f.format(new java.util.Date(fetched));
    }
}