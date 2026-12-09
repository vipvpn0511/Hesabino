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

import java.util.HashSet;
import java.util.Set;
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
            if (instance != null) instance.notifyListeners("smsReceived",
                new JSObject().put("id", id).put("sender", sender).put("body", body));
        } catch (Exception ignored) {}
    }

    @PluginMethod public void getPending(PluginCall call) {
        try {
            SharedPreferences p = getContext().getSharedPreferences("hesabino_sms", Context.MODE_PRIVATE);
            JSObject r = new JSObject();
            // Do not drain the queue here. JavaScript acknowledges each message only
            // after it has either been posted or safely moved to the review queue.
            r.put("messages", new JSArray(p.getString("q", "[]")));
            call.resolve(r);
        } catch (Exception e) { call.reject(e.getMessage()); }
    }

    @PluginMethod public void acknowledge(PluginCall call) {
        try {
            JSArray ids = call.getArray("ids");
            Set<String> acknowledged = new HashSet<>();
            if (ids != null) {
                for (int i = 0; i < ids.length(); i++) {
                    String id = ids.getString(i);
                    if (id != null && !id.isEmpty()) acknowledged.add(id);
                }
            }
            SharedPreferences p = getContext().getSharedPreferences("hesabino_sms", Context.MODE_PRIVATE);
            JSONArray current = new JSONArray(p.getString("q", "[]"));
            JSONArray keep = new JSONArray();
            for (int i = 0; i < current.length(); i++) {
                JSONObject item = current.optJSONObject(i);
                if (item == null || !acknowledged.contains(item.optString("id", ""))) keep.put(item);
            }
            p.edit().putString("q", keep.toString()).apply();
            call.resolve();
        } catch (Exception e) { call.reject(e.getMessage()); }
    }
}