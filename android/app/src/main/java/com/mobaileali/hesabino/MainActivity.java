package com.mobaileali.hesabino;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Register custom native plugins before BridgeActivity creates the bridge.
        registerPlugin(SmsSyncPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
