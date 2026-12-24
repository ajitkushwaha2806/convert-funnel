package in.magicscale.leadio;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.provider.CallLog;
import android.provider.MediaStore;
import android.provider.Settings;
import android.telecom.PhoneAccountHandle;
import android.telecom.TelecomManager;
import android.telephony.PhoneStateListener;
import android.telephony.SubscriptionInfo;
import android.telephony.SubscriptionManager;
import android.telephony.TelephonyCallback;
import android.telephony.TelephonyManager;
import android.util.Base64;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import java.util.List;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;

@CapacitorPlugin(
    name = "LeadioDialer",
    permissions = {
        @Permission(strings = { Manifest.permission.CALL_PHONE }, alias = "callPhone"),
        @Permission(strings = { Manifest.permission.READ_PHONE_STATE }, alias = "phoneState"),
        @Permission(strings = { Manifest.permission.READ_CALL_LOG }, alias = "callLog"),
        @Permission(strings = { Manifest.permission.READ_MEDIA_AUDIO }, alias = "mediaAudio"),
        @Permission(strings = { Manifest.permission.READ_EXTERNAL_STORAGE }, alias = "storage")
    }
)
public class LeadioDialerPlugin extends Plugin {

    private String activeLeadId = "";
    private String activePhone = "";
    private long callStartedAtMs = 0L;
    private long offhookAtMs = 0L;
    private boolean sawOffhook = false;

    private TelephonyManager telephonyManager;
    private PhoneStateListener legacyListener;
    private Object modernCallback;

    @PluginMethod
    public void requestCallPermissions(PluginCall call) {
        if (hasDialerPermissions()) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        String[] aliases;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            aliases = new String[] { "callPhone", "phoneState", "callLog", "mediaAudio" };
        } else {
            aliases = new String[] { "callPhone", "phoneState", "callLog", "storage" };
        }
        requestPermissionForAliases(aliases, call, "permissionsCallback");
    }

    @PermissionCallback
    private void permissionsCallback(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("granted", hasDialerPermissions());
        call.resolve(ret);
    }

    @PluginMethod
    public void getPermissionStatus(PluginCall call) {
        Context ctx = getContext();
        JSObject ret = new JSObject();
        if (ctx == null) {
            ret.put("callPhone", false);
            ret.put("phoneState", false);
            ret.put("callLog", false);
            ret.put("mediaAudio", false);
            ret.put("overlay", false);
            ret.put("battery", false);
            call.resolve(ret);
            return;
        }
        boolean callOk = ContextCompat.checkSelfPermission(ctx, Manifest.permission.CALL_PHONE) == PackageManager.PERMISSION_GRANTED;
        boolean stateOk = ContextCompat.checkSelfPermission(ctx, Manifest.permission.READ_PHONE_STATE) == PackageManager.PERMISSION_GRANTED;
        boolean logOk = ContextCompat.checkSelfPermission(ctx, Manifest.permission.READ_CALL_LOG) == PackageManager.PERMISSION_GRANTED;
        String audioPerm = Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
            ? Manifest.permission.READ_MEDIA_AUDIO
            : Manifest.permission.READ_EXTERNAL_STORAGE;
        boolean audioOk = ContextCompat.checkSelfPermission(ctx, audioPerm) == PackageManager.PERMISSION_GRANTED;
        boolean overlayOk = Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(ctx);
        boolean batteryOk = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
            batteryOk = pm != null && pm.isIgnoringBatteryOptimizations(ctx.getPackageName());
        }

        ret.put("callPhone", callOk);
        ret.put("phoneState", stateOk);
        ret.put("callLog", logOk);
        ret.put("mediaAudio", audioOk);
        ret.put("overlay", overlayOk);
        ret.put("battery", batteryOk);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestSinglePermission(PluginCall call) {
        String alias = call.getString("alias", "");
        if ("mediaAudio".equals(alias) && Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
            alias = "storage";
        }
        if (alias.isEmpty()) {
            call.reject("alias is required");
            return;
        }
        requestPermissionForAliases(new String[] { alias }, call, "singlePermissionCallback");
    }

    @PermissionCallback
    private void singlePermissionCallback(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("granted", hasDialerPermissions());
        call.resolve(ret);
    }

    @PluginMethod
    public void openAppInfoSettings(PluginCall call) {
        try {
            Intent appIntent = new Intent(
                Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                Uri.parse("package:" + getContext().getPackageName())
            );
            appIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(appIntent);
        } catch (Exception ignored) {}
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void openBatterySettings(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                Intent intent = new Intent(
                    Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                    Uri.parse("package:" + getContext().getPackageName())
                );
                intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
            }
        } catch (Exception e) {
            openAppInfoSettings(call);
            return;
        }
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    private boolean hasDialerPermissions() {
        Context ctx = getContext();
        if (ctx == null) return false;
        boolean callOk = ContextCompat.checkSelfPermission(ctx, Manifest.permission.CALL_PHONE) == PackageManager.PERMISSION_GRANTED;
        boolean stateOk = ContextCompat.checkSelfPermission(ctx, Manifest.permission.READ_PHONE_STATE) == PackageManager.PERMISSION_GRANTED;
        boolean logOk = ContextCompat.checkSelfPermission(ctx, Manifest.permission.READ_CALL_LOG) == PackageManager.PERMISSION_GRANTED;
        return callOk && stateOk && logOk;
    }

    @PluginMethod
    public void getSimCards(PluginCall call) {
        JSArray sims = new JSArray();
        try {
            if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.READ_PHONE_STATE) == PackageManager.PERMISSION_GRANTED) {
                SubscriptionManager sm = (SubscriptionManager) getContext().getSystemService(Context.TELEPHONY_SUBSCRIPTION_SERVICE);
                if (sm != null) {
                    List<SubscriptionInfo> list = sm.getActiveSubscriptionInfoList();
                    if (list != null) {
                        for (SubscriptionInfo info : list) {
                            JSObject obj = new JSObject();
                            obj.put("slotIndex", info.getSimSlotIndex());
                            obj.put("displayName", info.getDisplayName() != null ? info.getDisplayName().toString() : "");
                            obj.put("carrierName", info.getCarrierName() != null ? info.getCarrierName().toString() : "");
                            obj.put("number", info.getNumber() != null ? info.getNumber() : "");
                            sims.put(obj);
                        }
                    }
                }
            }
        } catch (Exception ignored) {}
        JSObject ret = new JSObject();
        ret.put("sims", sims);
        call.resolve(ret);
    }

    @PluginMethod
    public void setPreferredSim(PluginCall call) {
        int slotIndex = call.getInt("slotIndex", -1);
        SharedPreferences prefs = getContext().getSharedPreferences(
            LeadioDialerService.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        prefs.edit().putInt("preferredSimSlot", slotIndex).apply();
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void setBackgroundDialer(PluginCall call) {
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        boolean autoAccept = Boolean.TRUE.equals(call.getBoolean("autoAccept", false));
        int preferredSimSlot = call.getInt("preferredSimSlot", -1);
        String serverUrl = call.getString("serverUrl");
        String token = call.getString("token");

        SharedPreferences prefs = getContext().getSharedPreferences(
            LeadioDialerService.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        prefs.edit()
            .putBoolean("enabled", enabled)
            .putBoolean("autoAccept", autoAccept)
            .putInt("preferredSimSlot", preferredSimSlot)
            .putString("serverUrl", serverUrl != null ? serverUrl : "")
            .putString("token", token != null ? token : "")
            .apply();

        Intent serviceIntent = new Intent(getContext(), LeadioDialerService.class);
        if (enabled && autoAccept) {
            ContextCompat.startForegroundService(getContext(), serviceIntent);
        } else {
            getContext().stopService(serviceIntent);
        }

        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void openBackgroundCallSettings(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(getContext())) {
                Intent overlayIntent = new Intent(
                    Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:" + getContext().getPackageName())
                );
                overlayIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(overlayIntent);
            } else {
                Intent appIntent = new Intent(
                    Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                    Uri.parse("package:" + getContext().getPackageName())
                );
                appIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(appIntent);
            }
        } catch (Exception ignored) {}

        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void placeCall(PluginCall call) {
        String phone = call.getString("phone");
        String leadId = call.getString("leadId");
        phone = phone != null ? phone.trim() : "";
        leadId = leadId != null ? leadId.trim() : "";

        if (phone.isEmpty() || leadId.isEmpty()) {
            call.reject("phone and leadId are required");
            return;
        }

        if (!hasDialerPermissions()) {
            call.reject("Call permissions not granted");
            return;
        }

        activeLeadId = leadId;
        activePhone = phone;
        callStartedAtMs = System.currentTimeMillis();
        offhookAtMs = 0L;
        sawOffhook = false;

        registerCallStateWatcher();

        Intent intent = new Intent(Intent.ACTION_CALL);
        intent.setData(Uri.parse("tel:" + Uri.encode(phone)));
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        applyPreferredSim(getContext(), intent);
        getContext().startActivity(intent);

        JSObject ret = new JSObject();
        ret.put("started", true);
        call.resolve(ret);
    }

    public static void applyPreferredSim(Context ctx, Intent intent) {
        try {
            SharedPreferences prefs = ctx.getSharedPreferences(
                LeadioDialerService.PREFS_NAME,
                Context.MODE_PRIVATE
            );
            int slotIndex = prefs.getInt("preferredSimSlot", -1);
            if (slotIndex < 0) return;

            intent.putExtra("com.android.phone.force.slot", true);
            intent.putExtra("Cdma_Supp", true);
            intent.putExtra("slot", slotIndex);
            intent.putExtra("simSlot", slotIndex);
            intent.putExtra("com.android.phone.extra.slot", slotIndex);

            if (ContextCompat.checkSelfPermission(ctx, Manifest.permission.READ_PHONE_STATE) == PackageManager.PERMISSION_GRANTED) {
                TelecomManager telecomManager = (TelecomManager) ctx.getSystemService(Context.TELECOM_SERVICE);
                if (telecomManager != null) {
                    List<PhoneAccountHandle> handles = telecomManager.getCallCapablePhoneAccounts();
                    if (handles != null && slotIndex < handles.size()) {
                        intent.putExtra(TelecomManager.EXTRA_PHONE_ACCOUNT_HANDLE, handles.get(slotIndex));
                    }
                }
            }
        } catch (Exception ignored) {}
    }

    private void registerCallStateWatcher() {
        unregisterCallStateWatcher();
        TelephonyManager tm = (TelephonyManager) getContext().getSystemService(Context.TELEPHONY_SERVICE);
        if (tm == null) return;
        telephonyManager = tm;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            CallStateCallback cb = new CallStateCallback();
            modernCallback = cb;
            tm.registerTelephonyCallback(getContext().getMainExecutor(), cb);
        } else {
            legacyListener = new PhoneStateListener() {
                @Override
                public void onCallStateChanged(int state, String phoneNumber) {
                    handleTelephonyState(state);
                }
            };
            tm.listen(legacyListener, PhoneStateListener.LISTEN_CALL_STATE);
        }
    }

    private class CallStateCallback extends TelephonyCallback implements TelephonyCallback.CallStateListener {
        @Override
        public void onCallStateChanged(int state) {
            handleTelephonyState(state);
        }
    }

    private void unregisterCallStateWatcher() {
        if (telephonyManager == null) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            if (modernCallback instanceof TelephonyCallback) {
                telephonyManager.unregisterTelephonyCallback((TelephonyCallback) modernCallback);
            }
            modernCallback = null;
        } else {
            if (legacyListener != null) {
                telephonyManager.listen(legacyListener, PhoneStateListener.LISTEN_NONE);
            }
            legacyListener = null;
        }
    }

    private void handleTelephonyState(int state) {
        if (state == TelephonyManager.CALL_STATE_OFFHOOK) {
            if (!sawOffhook) {
                sawOffhook = true;
                offhookAtMs = System.currentTimeMillis();
            }
        } else if (state == TelephonyManager.CALL_STATE_IDLE) {
            if (sawOffhook && !activeLeadId.isEmpty()) {
                unregisterCallStateWatcher();
                long idleAtMs = System.currentTimeMillis();
                long baseMs = offhookAtMs > 0L ? offhookAtMs : callStartedAtMs;
                int totalElapsedSec = (int) Math.max(0, Math.round((idleAtMs - baseMs) / 1000.0));
                new Handler(Looper.getMainLooper()).postDelayed(() -> emitCallEndedResult(totalElapsedSec), 1800);
            }
        }
    }

    private void emitCallEndedResult(int totalElapsedSec) {
        String leadId = activeLeadId;
        String phone = activePhone;
        long startMs = callStartedAtMs;
        activeLeadId = "";

        int talkDurationSec = queryLatestCallDuration(startMs);
        int ringingDurationSec = talkDurationSec > 0
            ? Math.max(0, totalElapsedSec - talkDurationSec)
            : totalElapsedSec;
        String outcome = talkDurationSec > 0
            ? "answered"
            : (totalElapsedSec <= 3 ? "busy" : "ringing_no_answer");

        JSObject payload = new JSObject();
        payload.put("leadId", leadId);
        payload.put("phone", phone);
        payload.put("outcome", outcome);
        payload.put("durationSec", talkDurationSec);
        payload.put("ringingDurationSec", ringingDurationSec);

        if ("answered".equals(outcome)) {
            String[] rec = findLatestCallRecording(startMs);
            if (rec == null) {
                try {
                    Thread.sleep(1500);
                } catch (InterruptedException ignored) {}
                rec = findLatestCallRecording(startMs);
            }
            if (rec != null) {
                payload.put("recordingBase64", rec[0]);
                payload.put("recordingMimeType", rec[1]);
            }
        }

        notifyListeners("callEnded", payload);
    }

    private int queryLatestCallDuration(long sinceMs) {
        if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.READ_CALL_LOG) != PackageManager.PERMISSION_GRANTED) {
            return 0;
        }
        String[] projection = new String[] { CallLog.Calls.DURATION, CallLog.Calls.DATE };
        String selection = CallLog.Calls.DATE + " >= ?";
        String[] args = new String[] { String.valueOf(sinceMs - 5000) };
        try (Cursor cursor = getContext().getContentResolver().query(
                CallLog.Calls.CONTENT_URI,
                projection,
                selection,
                args,
                CallLog.Calls.DATE + " DESC")) {
            if (cursor != null && cursor.moveToFirst()) {
                int durIdx = cursor.getColumnIndex(CallLog.Calls.DURATION);
                if (durIdx >= 0) return cursor.getInt(durIdx);
            }
        } catch (Exception ignored) {}
        return 0;
    }

    private String[] findLatestCallRecording(long sinceMs) {
        boolean hasAudioPerm;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            hasAudioPerm = ContextCompat.checkSelfPermission(getContext(), Manifest.permission.READ_MEDIA_AUDIO) == PackageManager.PERMISSION_GRANTED;
        } else {
            hasAudioPerm = ContextCompat.checkSelfPermission(getContext(), Manifest.permission.READ_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED;
        }
        if (!hasAudioPerm) return null;

        long sinceSec = (sinceMs - 5000) / 1000;
        String[] projection = new String[] {
            MediaStore.Audio.Media._ID,
            MediaStore.Audio.Media.MIME_TYPE,
            MediaStore.Audio.Media.DATA,
            MediaStore.Audio.Media.DATE_ADDED,
            MediaStore.Audio.Media.DATE_MODIFIED
        };
        String selection = "(" + MediaStore.Audio.Media.DATE_ADDED + " >= ? OR " + MediaStore.Audio.Media.DATE_MODIFIED + " >= ?)";
        String[] args = new String[] { String.valueOf(sinceSec), String.valueOf(sinceSec) };

        try (Cursor cursor = getContext().getContentResolver().query(
                MediaStore.Audio.Media.EXTERNAL_CONTENT_URI,
                projection,
                selection,
                args,
                MediaStore.Audio.Media.DATE_MODIFIED + " DESC")) {
            if (cursor == null) return null;
            int idIdx = cursor.getColumnIndex(MediaStore.Audio.Media._ID);
            int mimeIdx = cursor.getColumnIndex(MediaStore.Audio.Media.MIME_TYPE);
            int dataIdx = cursor.getColumnIndex(MediaStore.Audio.Media.DATA);

            while (cursor.moveToNext()) {
                String path = dataIdx >= 0 ? cursor.getString(dataIdx) : "";
                String lower = path != null ? path.toLowerCase() : "";
                boolean looksLikeCallRec = lower.contains("call")
                    || lower.contains("record")
                    || lower.contains("odialer")
                    || lower.contains("sounds")
                    || lower.contains("miui/sound_recorder");
                if (!looksLikeCallRec) continue;

                long mediaId = cursor.getLong(idIdx);
                String mime = mimeIdx >= 0 && cursor.getString(mimeIdx) != null
                    ? cursor.getString(mimeIdx)
                    : "audio/mp4";
                Uri contentUri = Uri.withAppendedPath(
                    MediaStore.Audio.Media.EXTERNAL_CONTENT_URI,
                    String.valueOf(mediaId)
                );

                try (InputStream input = getContext().getContentResolver().openInputStream(contentUri)) {
                    if (input == null) continue;
                    ByteArrayOutputStream out = new ByteArrayOutputStream();
                    byte[] buf = new byte[8192];
                    int read;
                    int total = 0;
                    while ((read = input.read(buf)) != -1) {
                        total += read;
                        if (total > 9 * 1024 * 1024) return null;
                        out.write(buf, 0, read);
                    }
                    String b64 = Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
                    return new String[] { b64, mime };
                } catch (Exception ignored) {}
            }
        } catch (Exception ignored) {}
        return null;
    }
}
