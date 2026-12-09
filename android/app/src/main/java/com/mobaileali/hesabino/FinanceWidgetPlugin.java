package com.mobaileali.hesabino;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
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
        JSObject result = new JSObject();
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            result.put("supported", false);
            result.put("requested", false);
            call.resolve(result);
            return;
        }
        try {
            AppWidgetManager manager = AppWidgetManager.getInstance(getContext());
            if (!manager.isRequestPinAppWidgetSupported()) {
                result.put("supported", false);
                result.put("requested", false);
                call.resolve(result);
                return;
            }
            Bundle options = new Bundle();
            options.putString(AppWidgetManager.EXTRA_APPWIDGET_PROVIDER, "com.mobaileali.hesabino.FinanceWidgetProvider");
            boolean requested = manager.requestPinAppWidget(
                new ComponentName(getContext(), FinanceWidgetProvider.class), options, null);
            result.put("supported", true);
            result.put("requested", requested);
            call.resolve(result);
        } catch (Exception e) {
            call.reject("امکان افزودن ویجت فراهم نشد", e);
        }
    }
}