package com.mobaileali.hesabino;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.Bundle;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "FinanceWidget")
public class FinanceWidgetPlugin extends Plugin {
    @PluginMethod public void pinWidget(PluginCall call) {
        pin(call, FinanceWidgetProvider.class);
    }

    @PluginMethod public void pinDollarWidget(PluginCall call) {
        pin(call, DollarWidgetProvider.class);
    }

    @PluginMethod public void pinSummaryWidget(PluginCall call) {
        pin(call, FinanceSummaryWidgetProvider.class);
    }

    private void pin(PluginCall call, Class<?> provider) {
        JSObject result = new JSObject();
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            result.put("supported", false); result.put("requested", false); call.resolve(result); return;
        }
        try {
            AppWidgetManager manager = AppWidgetManager.getInstance(getContext());
            if (!manager.isRequestPinAppWidgetSupported()) {
                result.put("supported", false); result.put("requested", false); call.resolve(result); return;
            }
            boolean requested = manager.requestPinAppWidget(new ComponentName(getContext(), provider), new Bundle(), null);
            result.put("supported", true); result.put("requested", requested); call.resolve(result);
        } catch (Exception e) { call.reject("امکان افزودن ویجت فراهم نشد", e); }
    }

    @PluginMethod public void updateSummary(PluginCall call) {
        try {
            Context c=getContext();
            SharedPreferences.Editor edit=c.getSharedPreferences("hesabino_finance_summary",Context.MODE_PRIVATE).edit();
            edit.putLong("balance",Math.round(call.getDouble("balance",0d)));
            edit.putLong("income",Math.round(call.getDouble("income",0d)));
            edit.putLong("expense",Math.round(call.getDouble("expense",0d)));
            edit.putLong("updated",System.currentTimeMillis()).apply();
            Intent i=new Intent(c,FinanceSummaryWidgetProvider.class);
            i.setAction(FinanceSummaryWidgetProvider.ACTION_REFRESH);
            c.sendBroadcast(i);
            call.resolve();
        } catch(Exception e) { call.reject("به‌روزرسانی ویجت مالی ناموفق بود",e); }
    }
}