package com.mobaileali.hesabino;

import android.app.Notification;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import java.util.Locale;

public class BluNotificationListenerService extends NotificationListenerService {
    @Override public void onNotificationPosted(StatusBarNotification sbn) {
        if (sbn == null || sbn.getNotification() == null) return;
        String pkg = sbn.getPackageName() == null ? "" : sbn.getPackageName();
        Bundle e = sbn.getNotification().extras;
        if (e == null) return;
        CharSequence titleCs=e.getCharSequence(Notification.EXTRA_TITLE);
        CharSequence textCs=e.getCharSequence(Notification.EXTRA_BIG_TEXT);
        if(textCs==null)textCs=e.getCharSequence(Notification.EXTRA_TEXT);
        String title=titleCs==null?"":titleCs.toString();
        String body=textCs==null?"":textCs.toString();
        CharSequence[] lines=e.getCharSequenceArray(Notification.EXTRA_TEXT_LINES);
        if(lines!=null)for(CharSequence line:lines)if(line!=null)body += "\n"+line;
        String joined=(title+"\n"+body).trim();
        String lower=(pkg+" "+joined).toLowerCase(Locale.ROOT);
        if(!pkg.toLowerCase(Locale.ROOT).contains("blu")
                && !lower.contains("بلوبانک") && !lower.contains("بلو بانک") && !lower.contains("بلو")) return;
        if(joined.isEmpty())return;
        String key=pkg+"|"+sbn.getKey()+"|"+sbn.getPostTime()+"|"+joined;
        BluNotificationsPlugin.store(getApplicationContext(),pkg,joined,key);
    }
}