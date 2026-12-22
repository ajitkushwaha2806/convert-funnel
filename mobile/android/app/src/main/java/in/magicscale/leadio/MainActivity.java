package in.magicscale.leadio;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(LeadioDialerPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
