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
        // Normalize Arabic Yeh/Kaf: many Iranian bank SMS messages use Arabic code points.
        String normalized = b.replace('ي', 'ی').replace('ك', 'ک');
        // Keep bank transaction notices even when they do not contain a balance.
        if (normalized.contains("موجودی") || normalized.contains("مانده") || normalized.contains("مبلغ") || normalized.contains("تراکنش") || normalized.contains("واریز") || normalized.contains("دریافت")
                || normalized.contains("برداشت") || normalized.contains("خرید") || normalized.contains("پرداخت") || normalized.contains("کسر")
                || normalized.contains("انتقال") || normalized.contains("پایا") || normalized.contains("ساتنا")) {
            SmsSyncPlugin.store(c, from, b);
        }
    }
}
