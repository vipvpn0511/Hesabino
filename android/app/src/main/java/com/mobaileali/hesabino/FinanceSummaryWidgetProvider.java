package com.mobaileali.hesabino;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;
import java.text.NumberFormat;
import java.util.Locale;

public class FinanceSummaryWidgetProvider extends AppWidgetProvider {
    public static final String ACTION_REFRESH="com.mobaileali.hesabino.ACTION_REFRESH_SUMMARY_WIDGET";
    @Override public void onReceive(Context context,Intent intent){
        super.onReceive(context,intent);
        if(intent!=null&&ACTION_REFRESH.equals(intent.getAction())) updateAll(context);
    }
    @Override public void onUpdate(Context context,AppWidgetManager manager,int[] ids){
        for(int id:ids)manager.updateAppWidget(id,views(context));
    }
    public static void updateAll(Context c){
        AppWidgetManager m=AppWidgetManager.getInstance(c);
        int[] ids=m.getAppWidgetIds(new ComponentName(c,FinanceSummaryWidgetProvider.class));
        for(int id:ids)m.updateAppWidget(id,views(c));
    }
    private static RemoteViews views(Context c){
        SharedPreferences p=c.getSharedPreferences("hesabino_finance_summary",Context.MODE_PRIVATE);
        RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.widget_finance_summary);
        v.setTextViewText(R.id.summary_balance,money(p.getLong("balance",0))+" تومان");
        v.setTextViewText(R.id.summary_income,money(p.getLong("income",0)));
        v.setTextViewText(R.id.summary_expense,money(p.getLong("expense",0)));
        v.setTextViewText(R.id.summary_updated,p.getLong("updated",0)==0?"با باز کردن حسابینو به‌روزرسانی می‌شود":"آخرین همگام‌سازی: "+new java.text.SimpleDateFormat("HH:mm",new Locale("fa","IR")).format(new java.util.Date(p.getLong("updated",0))));
        Intent launch=new Intent(c,MainActivity.class);
        android.app.PendingIntent pi=android.app.PendingIntent.getActivity(c,8201,launch,android.app.PendingIntent.FLAG_UPDATE_CURRENT|android.app.PendingIntent.FLAG_IMMUTABLE);
        v.setOnClickPendingIntent(R.id.summary_widget_root,pi);
        return v;
    }
    private static String money(long n){
        NumberFormat f=NumberFormat.getIntegerInstance(new Locale("fa","IR"));f.setMaximumFractionDigits(0);return f.format(n);
    }
}