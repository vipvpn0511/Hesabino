package com.mobaileali.hesabino;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.provider.Telephony;
import android.telephony.SmsMessage;

public class SmsReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        if (!Telephony.Sms.Intents.SMS_RECEIVED_ACTION.equals(i.getAction())) return;
        StringBuilder sb = new StringBuilder(); String from = "";
        for (SmsMessage m : Telephony.Sms.Intents.getMessagesFromIntent(i)) { from = m.getOriginatingAddress(); sb.append(m.getMessageBody()); }
        String b = sb.toString();
        if (b.contains("موجودی") || b.contains("مانده")) SmsSyncPlugin.store(c, from, b); // فقط پیامک‌های دارای موجودی ذخیره می‌شود
    }
}
