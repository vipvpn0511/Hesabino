package com.mobaileali.hesabino;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(FinanceWidgetPlugin.class);
        registerPlugin(BluNotificationsPlugin.class);
        registerPlugin(SmsSyncPlugin.class);
        super.onCreate(savedInstanceState);
    }
}