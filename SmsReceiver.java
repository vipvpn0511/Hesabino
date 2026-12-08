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
        for (SmsMessage m : Telephony.Sms.Intents.getMessagesFromIntent(i)) {
            from = m.getOriginatingAddress();
            sb.append(m.getMessageBody()).append(" ");
        }
        String b = sb.toString();
        // Keep only bank-like transaction/balance notices; include messages without a balance.
        if (b.contains("موجودی") || b.contains("مانده") || b.contains("واریز")
                || b.contains("برداشت") || b.contains("خرید") || b.contains("پرداخت")
                || b.contains("انتقال") || b.contains("پایا") || b.contains("ساتنا")) {
            SmsSyncPlugin.store(c, from, b);
        }
    }
}
