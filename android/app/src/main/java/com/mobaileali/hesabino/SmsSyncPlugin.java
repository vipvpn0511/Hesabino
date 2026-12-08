package com.mobaileali.hesabino;

import android.Manifest;
import android.content.Context;
import android.content.SharedPreferences;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.UUID;

@CapacitorPlugin(name = "SmsSync", permissions = { @Permission(strings = { Manifest.permission.RECEIVE_SMS }, alias = "sms") })
public class SmsSyncPlugin extends Plugin {
    static SmsSyncPlugin instance;
    @Override public void load() { instance = this; }

    static void store(Context c, String sender, String body) {
        try {
            SharedPreferences p = c.getSharedPreferences("hesabino_sms", Context.MODE_PRIVATE);
            JSONArray a = new JSONArray(p.getString("q", "[]"));
            String id = UUID.randomUUID().toString();
            a.put(new JSONObject().put("id", id).put("sender", sender).put("body", body));
            while (a.length() > 50) a.remove(0);
            p.edit().putString("q", a.toString()).apply();
            if (instance != null) instance.notifyListeners("smsReceived", new JSObject().put("id", id).put("sender", sender).put("body", body));
        } catch (Exception ignored) {}
    }

    @PluginMethod public void acknowledge(PluginCall call) {
        try {
            JSArray ids = call.getArray("ids");
            java.util.HashSet<String> done = new java.util.HashSet<>();
            if (ids != null) {
                for (int i = 0; i < ids.length(); i++) {
                    String id = ids.optString(i, "");
                    if (!id.isEmpty()) done.add(id);
                }
            }
            SharedPreferences p = getContext().getSharedPreferences("hesabino_sms", Context.MODE_PRIVATE);
            JSONArray old = new JSONArray(p.getString("q", "[]"));
            JSONArray keep = new JSONArray();
            for (int i = 0; i < old.length(); i++) {
                JSONObject item = old.optJSONObject(i);
                if (item == null || !done.contains(item.optString("id", ""))) keep.put(item);
            }
            p.edit().putString("q", keep.toString()).apply();
            call.resolve();
        } catch (Exception e) { call.reject(e.getMessage()); }
    }

    @PluginMethod public void getPending(PluginCall call) {
        try {
            SharedPreferences p = getContext().getSharedPreferences("hesabino_sms", Context.MODE_PRIVATE);
            JSONArray a = new JSONArray(p.getString("q", "[]"));
            boolean changed = false;
            for (int i = 0; i < a.length(); i++) {
                JSONObject item = a.optJSONObject(i);
                if (item != null && item.optString("id", "").isEmpty()) {
                    item.put("id", UUID.randomUUID().toString());
                    changed = true;
                }
            }
            if (changed) p.edit().putString("q", a.toString()).apply();
            JSObject r = new JSObject();
            r.put("messages", new JSArray(a.toString()));
            call.resolve(r);
        } catch (Exception e) { call.reject(e.getMessage()); }
    }
}
