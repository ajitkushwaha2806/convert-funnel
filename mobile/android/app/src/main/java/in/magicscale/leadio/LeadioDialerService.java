package in.magicscale.leadio;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.provider.CallLog;
import android.provider.MediaStore;
import android.telephony.PhoneStateListener;
import android.telephony.TelephonyCallback;
import android.telephony.TelephonyManager;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

public class LeadioDialerService extends Service {

    public static final String PREFS_NAME = "leadio_dialer_prefs";
    private static final String CHANNEL_ID = "leadio_dialer_channel";
    private static final int NOTIF_ID = 7001;

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private volatile boolean isRunning = false;

    private volatile String activeCommandId = "";
    private volatile String activeLeadId = "";
    private volatile String activeOrgId = "";
    private volatile long callStartedAtMs = 0L;
    private volatile long offhookAtMs = 0L;
    private volatile boolean sawOffhook = false;

    private TelephonyManager telephonyManager;
    private PhoneStateListener legacyListener;
    private Object modernCallback;

    @Override
    public void onCreate() {
        super.onCreate();
        createNotificationChannel();
        startForeground(NOTIF_ID, buildNotification("Leadio Dialer Active — Ready for laptop calls"));
        isRunning = true;
        scheduleNextPoll(1000);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        isRunning = false;
        unregisterCallStateWatcher();
        executor.shutdownNow();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "Leadio Background Dialer",
                NotificationManager.IMPORTANCE_LOW
            );
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) nm.createNotificationChannel(channel);
        }
    }

    private Notification buildNotification(String text) {
        Intent launchIntent = new Intent(this, MainActivity.class);
        PendingIntent pi = PendingIntent.getActivity(
            this,
            0,
            launchIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("Leadio CRM")
            .setContentText(text)
            .setSmallIcon(android.R.drawable.sym_call_outgoing)
            .setContentIntent(pi)
            .setOngoing(true)
            .build();
    }

    private void scheduleNextPoll(long delayMs) {
        if (!isRunning) return;
        mainHandler.postDelayed(() -> {
            if (!isRunning) return;
            executor.execute(this::pollOnce);
        }, delayMs);
    }

    private void pollOnce() {
        try {
            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            boolean enabled = prefs.getBoolean("enabled", false);
            boolean autoAccept = prefs.getBoolean("autoAccept", false);
            String serverUrl = prefs.getString("serverUrl", "");
            String token = prefs.getString("token", "");

            if (!enabled || !autoAccept || serverUrl.isEmpty() || token.isEmpty()) {
                scheduleNextPoll(4000);
                return;
            }

            if (!activeCommandId.isEmpty()) {
                scheduleNextPoll(2500);
                return;
            }

            URL url = new URL(serverUrl + "/api/calls/commands?mode=listen");
            HttpURLConnection conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("GET");
            conn.setConnectTimeout(5000);
            conn.setReadTimeout(5000);
            conn.setRequestProperty("Authorization", "Bearer " + token);

            if (conn.getResponseCode() == 200) {
                String body = readStream(conn.getInputStream());
                JSONObject json = new JSONObject(body);
                if (!json.isNull("command")) {
                    JSONObject cmd = json.getJSONObject("command");
                    String cmdId = cmd.optString("id", "");
                    String leadId = cmd.optString("leadId", "");
                    String phone = cmd.optString("phone", "");
                    String orgId = cmd.optString("organisationId", "");
                    String restName = cmd.optString("restaurantName", phone);

                    if (!cmdId.isEmpty() && !phone.isEmpty()) {
                        startNativeCall(cmdId, leadId, phone, orgId, restName);
                    }
                }
            }
            conn.disconnect();
        } catch (Exception ignored) {
        } finally {
            scheduleNextPoll(2500);
        }
    }

    private void startNativeCall(String cmdId, String leadId, String phone, String orgId, String restName) {
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.CALL_PHONE) != PackageManager.PERMISSION_GRANTED) {
            return;
        }
        activeCommandId = cmdId;
        activeLeadId = leadId;
        activeOrgId = orgId;
        callStartedAtMs = System.currentTimeMillis();
        offhookAtMs = 0L;
        sawOffhook = false;

        mainHandler.post(() -> {
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) nm.notify(NOTIF_ID, buildNotification("Dialing " + restName + "..."));
            registerCallStateWatcher();

            Intent intent = new Intent(Intent.ACTION_CALL);
            intent.setData(Uri.parse("tel:" + Uri.encode(phone)));
            intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            LeadioDialerPlugin.applyPreferredSim(this, intent);
            startActivity(intent);
        });
    }

    private void registerCallStateWatcher() {
        unregisterCallStateWatcher();
        TelephonyManager tm = (TelephonyManager) getSystemService(Context.TELEPHONY_SERVICE);
        if (tm == null) return;
        telephonyManager = tm;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            CallStateCallback cb = new CallStateCallback();
            modernCallback = cb;
            tm.registerTelephonyCallback(getMainExecutor(), cb);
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
            if (sawOffhook && !activeCommandId.isEmpty()) {
                unregisterCallStateWatcher();
                long idleAtMs = System.currentTimeMillis();
                long baseMs = offhookAtMs > 0L ? offhookAtMs : callStartedAtMs;
                int totalElapsedSec = (int) Math.max(0, Math.round((idleAtMs - baseMs) / 1000.0));
                mainHandler.postDelayed(() -> executor.execute(() -> finishAndReportCall(totalElapsedSec)), 1800);
            }
        }
    }

    private void finishAndReportCall(int totalElapsedSec) {
        String cmdId = activeCommandId;
        String leadId = activeLeadId;
        String orgId = activeOrgId;
        long startMs = callStartedAtMs;

        activeCommandId = "";
        activeLeadId = "";

        try {
            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String serverUrl = prefs.getString("serverUrl", "");
            String token = prefs.getString("token", "");
            if (serverUrl.isEmpty() || token.isEmpty() || cmdId.isEmpty()) return;

            int talkDurationSec = queryLatestCallDuration(startMs);
            int ringingDurationSec = talkDurationSec > 0
                ? Math.max(0, totalElapsedSec - talkDurationSec)
                : totalElapsedSec;
            String outcome = talkDurationSec > 0
                ? "answered"
                : (totalElapsedSec <= 3 ? "busy" : "ringing_no_answer");
            String recordingUrl = "";

            if ("answered".equals(outcome)) {
                byte[] recBytes = findLatestCallRecordingBytes(startMs);
                if (recBytes == null) {
                    try {
                        Thread.sleep(1500);
                    } catch (InterruptedException ignored) {}
                    recBytes = findLatestCallRecordingBytes(startMs);
                }
                if (recBytes != null && recBytes.length > 0) {
                    recordingUrl = uploadRecording(serverUrl, token, leadId, orgId, talkDurationSec, recBytes);
                }
            }

            JSONObject patchBody = new JSONObject();
            patchBody.put("id", cmdId);
            patchBody.put("status", "completed");
            patchBody.put("outcome", outcome);
            patchBody.put("durationSec", talkDurationSec);
            patchBody.put("ringingDurationSec", ringingDurationSec);
            if (!recordingUrl.isEmpty()) patchBody.put("recordingUrl", recordingUrl);

            URL url = new URL(serverUrl + "/api/calls/commands");
            HttpURLConnection conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("PATCH");
            conn.setDoOutput(true);
            conn.setRequestProperty("Content-Type", "application/json");
            conn.setRequestProperty("Authorization", "Bearer " + token);
            try (OutputStream os = conn.getOutputStream()) {
                os.write(patchBody.toString().getBytes(StandardCharsets.UTF_8));
            }
            conn.getResponseCode();
            conn.disconnect();
        } catch (Exception ignored) {
        } finally {
            mainHandler.post(() -> {
                NotificationManager nm = getSystemService(NotificationManager.class);
                if (nm != null) nm.notify(NOTIF_ID, buildNotification("Leadio Dialer Active — Ready for laptop calls"));
            });
        }
    }

    private String uploadRecording(
        String serverUrl,
        String token,
        String leadId,
        String orgId,
        int durationSec,
        byte[] fileBytes
    ) {
        try {
            String boundary = "----LeadioBoundary" + UUID.randomUUID().toString();
            URL url = new URL(serverUrl + "/api/calls/recording");
            HttpURLConnection conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("POST");
            conn.setDoOutput(true);
            conn.setRequestProperty("Authorization", "Bearer " + token);
            conn.setRequestProperty("Content-Type", "multipart/form-data; boundary=" + boundary);

            try (OutputStream os = conn.getOutputStream()) {
                writeFormField(os, boundary, "leadId", leadId);
                if (!orgId.isEmpty()) writeFormField(os, boundary, "organisationId", orgId);
                if (durationSec > 0) writeFormField(os, boundary, "durationSec", String.valueOf(durationSec));

                String header = "--" + boundary + "\r\n"
                    + "Content-Disposition: form-data; name=\"file\"; filename=\"call-" + leadId + ".m4a\"\r\n"
                    + "Content-Type: audio/mp4\r\n\r\n";
                os.write(header.getBytes(StandardCharsets.UTF_8));
                os.write(fileBytes);
                os.write(("\r\n--" + boundary + "--\r\n").getBytes(StandardCharsets.UTF_8));
            }

            if (conn.getResponseCode() == 200) {
                String resp = readStream(conn.getInputStream());
                JSONObject json = new JSONObject(resp);
                conn.disconnect();
                return json.optString("url", "");
            }
            conn.disconnect();
        } catch (Exception ignored) {}
        return "";
    }

    private void writeFormField(OutputStream os, String boundary, String name, String value) throws Exception {
        String part = "--" + boundary + "\r\n"
            + "Content-Disposition: form-data; name=\"" + name + "\"\r\n\r\n"
            + value + "\r\n";
        os.write(part.getBytes(StandardCharsets.UTF_8));
    }

    private int queryLatestCallDuration(long sinceMs) {
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.READ_CALL_LOG) != PackageManager.PERMISSION_GRANTED) {
            return 0;
        }
        String[] projection = new String[] { CallLog.Calls.DURATION, CallLog.Calls.DATE };
        String selection = CallLog.Calls.DATE + " >= ?";
        String[] args = new String[] { String.valueOf(sinceMs - 5000) };
        try (Cursor cursor = getContentResolver().query(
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

    private byte[] findLatestCallRecordingBytes(long sinceMs) {
        boolean hasAudioPerm = Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
            ? ContextCompat.checkSelfPermission(this, Manifest.permission.READ_MEDIA_AUDIO) == PackageManager.PERMISSION_GRANTED
            : ContextCompat.checkSelfPermission(this, Manifest.permission.READ_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED;
        if (!hasAudioPerm) return null;

        long sinceSec = (sinceMs - 5000) / 1000;
        String[] projection = new String[] {
            MediaStore.Audio.Media._ID,
            MediaStore.Audio.Media.DATA,
            MediaStore.Audio.Media.DATE_ADDED,
            MediaStore.Audio.Media.DATE_MODIFIED
        };
        String selection = "(" + MediaStore.Audio.Media.DATE_ADDED + " >= ? OR " + MediaStore.Audio.Media.DATE_MODIFIED + " >= ?)";
        String[] args = new String[] { String.valueOf(sinceSec), String.valueOf(sinceSec) };

        try (Cursor cursor = getContentResolver().query(
                MediaStore.Audio.Media.EXTERNAL_CONTENT_URI,
                projection,
                selection,
                args,
                MediaStore.Audio.Media.DATE_MODIFIED + " DESC")) {
            if (cursor == null) return null;
            int idIdx = cursor.getColumnIndex(MediaStore.Audio.Media._ID);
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
                Uri contentUri = Uri.withAppendedPath(
                    MediaStore.Audio.Media.EXTERNAL_CONTENT_URI,
                    String.valueOf(mediaId)
                );

                try (InputStream input = getContentResolver().openInputStream(contentUri)) {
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
                    return out.toByteArray();
                } catch (Exception ignored) {}
            }
        } catch (Exception ignored) {}
        return null;
    }

    private String readStream(InputStream is) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8));
        StringBuilder sb = new StringBuilder();
        String line;
        while ((line = br.readLine()) != null) sb.append(line);
        return sb.toString();
    }
}
