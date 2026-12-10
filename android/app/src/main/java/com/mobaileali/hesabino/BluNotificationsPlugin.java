package com.mobaileali.hesabino;

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.provider.Settings;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.HashSet;
import java.util.UUID;

@CapacitorPlugin(name = "BluNotifications")
public class BluNotificationsPlugin extends Plugin {
    static BluNotificationsPlugin instance;
    @Override public void load() { instance = this; }

    @PluginMethod public void checkAccess(PluginCall call) {
        String enabled = Settings.Secure.getString(getContext().getContentResolver(), "enabled_notification_listeners");
        boolean ok = false;
        if (enabled != null) {
            for (String part : enabled.split(":")) {
                ComponentName cn = ComponentName.unflattenFromString(part);
                if (cn != null && cn.getPackageName().equals(getContext().getPackageName())
                        && cn.getClassName().equals(BluNotificationListenerService.class.getName())) {
                    ok = true; break;
                }
            }
        }
        JSObject out = new JSObject(); out.put("enabled", ok); call.resolve(out);
    }

    @PluginMethod public void openSettings(PluginCall call) {
        try {
            Intent i = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) { call.reject("باز کردن تنظیمات اعلان‌ها ناموفق بود: " + e.getMessage()); }
    }

    @PluginMethod public void getPending(PluginCall call) {
        try {
            SharedPreferences p = getContext().getSharedPreferences("hesabino_blu_notifications", Context.MODE_PRIVATE);
            JSONArray a = new JSONArray(p.getString("q", "[]"));
            JSObject out = new JSObject(); out.put("messages", new JSArray(a.toString())); call.resolve(out);
        } catch (Exception e) { call.reject(e.getMessage()); }
    }

    @PluginMethod public void acknowledge(PluginCall call) {
        try {
            JSArray ids = call.getArray("ids"); HashSet<String> done = new HashSet<>();
            if (ids != null) for (int i=0;i<ids.length();i++) { String id=ids.optString(i,""); if(!id.isEmpty())done.add(id); }
            SharedPreferences p = getContext().getSharedPreferences("hesabino_blu_notifications", Context.MODE_PRIVATE);
            JSONArray old = new JSONArray(p.getString("q", "[]")), keep = new JSONArray();
            for (int i=0;i<old.length();i++) { JSONObject o=old.optJSONObject(i); if(o==null||!done.contains(o.optString("id","")))keep.put(o); }
            p.edit().putString("q",keep.toString()).apply(); call.resolve();
        } catch (Exception e) { call.reject(e.getMessage()); }
    }

    static void store(Context c, String packageName, String body, String stableKey) {
        try {
            SharedPreferences p=c.getSharedPreferences("hesabino_blu_notifications",Context.MODE_PRIVATE);
            JSONArray old=new JSONArray(p.getString("q","[]"));
            String id=UUID.nameUUIDFromBytes(stableKey.getBytes(java.nio.charset.StandardCharsets.UTF_8)).toString();
            for(int i=0;i<old.length();i++){JSONObject x=old.optJSONObject(i);if(x!=null&&id.equals(x.optString("id","")))return;}
            JSONObject item=new JSONObject().put("id",id).put("packageName",packageName).put("body",body);
            old.put(item);while(old.length()>50)old.remove(0);
            p.edit().putString("q",old.toString()).apply();
            if(instance!=null)instance.notifyListeners("bluNotification",new JSObject().put("id",id).put("packageName",packageName).put("body",body));
        } catch(Exception ignored) {}
    }
}