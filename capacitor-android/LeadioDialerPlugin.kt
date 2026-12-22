package in.magicscale.leadio

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.CallLog
import android.provider.MediaStore
import android.telephony.PhoneStateListener
import android.telephony.TelephonyCallback
import android.telephony.TelephonyManager
import android.util.Base64
import androidx.core.content.ContextCompat
import com.getcapacitor.JSObject
import com.getcapacitor.PermissionState
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import java.io.ByteArrayOutputStream

@CapacitorPlugin(
    name = "LeadioDialer",
    permissions = [
        Permission(strings = [Manifest.permission.CALL_PHONE], alias = "callPhone"),
        Permission(strings = [Manifest.permission.READ_PHONE_STATE], alias = "phoneState"),
        Permission(strings = [Manifest.permission.READ_CALL_LOG], alias = "callLog"),
        Permission(
            strings = [Manifest.permission.READ_MEDIA_AUDIO],
            alias = "mediaAudio"
        ),
        Permission(
            strings = [Manifest.permission.READ_EXTERNAL_STORAGE],
            alias = "storage"
        )
    ]
)
class LeadioDialerPlugin : Plugin() {

    private var activeLeadId: String = ""
    private var activePhone: String = ""
    private var callStartedAtMs: Long = 0L
    private var sawOffhook: Boolean = false

    private var telephonyManager: TelephonyManager? = null
    private var legacyListener: PhoneStateListener? = null
    private var modernCallback: TelephonyCallback? = null

    @PluginMethod
    fun requestCallPermissions(call: PluginCall) {
        if (hasRequiredPermissions()) {
            val ret = JSObject()
            ret.put("granted", true)
            call.resolve(ret)
            return
        }
        val aliases = mutableListOf("callPhone", "phoneState", "callLog")
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            aliases.add("mediaAudio")
        } else {
            aliases.add("storage")
        }
        requestPermissionForAliases(aliases.toTypedArray(), call, "permissionsCallback")
    }

    @PermissionCallback
    private fun permissionsCallback(call: PluginCall) {
        val ret = JSObject()
        ret.put("granted", hasRequiredPermissions())
        call.resolve(ret)
    }

    private fun hasRequiredPermissions(): Boolean {
        val ctx = context ?: return false
        val callOk = ContextCompat.checkSelfPermission(ctx, Manifest.permission.CALL_PHONE) == PackageManager.PERMISSION_GRANTED
        val stateOk = ContextCompat.checkSelfPermission(ctx, Manifest.permission.READ_PHONE_STATE) == PackageManager.PERMISSION_GRANTED
        val logOk = ContextCompat.checkSelfPermission(ctx, Manifest.permission.READ_CALL_LOG) == PackageManager.PERMISSION_GRANTED
        return callOk && stateOk && logOk
    }

    @PluginMethod
    fun placeCall(call: PluginCall) {
        val phone = call.getString("phone")?.trim() ?: ""
        val leadId = call.getString("leadId")?.trim() ?: ""

        if (phone.isEmpty() || leadId.isEmpty()) {
            call.reject("phone and leadId are required")
            return
        }

        if (!hasRequiredPermissions()) {
            call.reject("Call permissions not granted")
            return
        }

        activeLeadId = leadId
        activePhone = phone
        callStartedAtMs = System.currentTimeMillis()
        sawOffhook = false

        registerCallStateWatcher()

        val intent = Intent(Intent.ACTION_CALL).apply {
            data = Uri.parse("tel:${Uri.encode(phone)}")
            flags = Intent.FLAG_ACTIVITY_NEW_TASK
        }
        context.startActivity(intent)

        val ret = JSObject()
        ret.put("started", true)
        call.resolve(ret)
    }

    private fun registerCallStateWatcher() {
        unregisterCallStateWatcher()
        val tm = context.getSystemService(Context.TELEPHONY_SERVICE) as? TelephonyManager ?: return
        telephonyManager = tm

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val cb = object : TelephonyCallback(), TelephonyCallback.CallStateListener {
                override fun onCallStateChanged(state: Int) {
                    handleTelephonyState(state)
                }
            }
            modernCallback = cb
            tm.registerTelephonyCallback(context.mainExecutor, cb)
        } else {
            @Suppress("DEPRECATION")
            val listener = object : PhoneStateListener() {
                @Deprecated("Deprecated in Java")
                override fun onCallStateChanged(state: Int, phoneNumber: String?) {
                    handleTelephonyState(state)
                }
            }
            legacyListener = listener
            @Suppress("DEPRECATION")
            tm.listen(listener, PhoneStateListener.LISTEN_CALL_STATE)
        }
    }

    private fun unregisterCallStateWatcher() {
        val tm = telephonyManager ?: return
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            modernCallback?.let { tm.unregisterTelephonyCallback(it) }
            modernCallback = null
        } else {
            @Suppress("DEPRECATION")
            legacyListener?.let { tm.listen(it, PhoneStateListener.LISTEN_NONE) }
            legacyListener = null
        }
    }

    private fun handleTelephonyState(state: Int) {
        when (state) {
            TelephonyManager.CALL_STATE_OFFHOOK -> {
                sawOffhook = true
            }
            TelephonyManager.CALL_STATE_IDLE -> {
                if (sawOffhook && activeLeadId.isNotEmpty()) {
                    unregisterCallStateWatcher()
                    // Give Android CallLog & Recorder ~1.5s to flush after call ends
                    Handler(Looper.getMainLooper()).postDelayed({
                        emitCallEndedResult()
                    }, 1500)
                }
            }
        }
    }

    private fun emitCallEndedResult() {
        val leadId = activeLeadId
        val phone = activePhone
        val startMs = callStartedAtMs
        activeLeadId = ""

        val durationSec = queryLatestCallDuration(startMs)
        val outcome = if (durationSec > 0) "answered" else "ringing_no_answer"

        val payload = JSObject().apply {
            put("leadId", leadId)
            put("phone", phone)
            put("outcome", outcome)
            put("durationSec", durationSec)
        }

        if (outcome == "answered") {
            val rec = findLatestCallRecording(startMs)
            if (rec != null) {
                payload.put("recordingBase64", rec.first)
                payload.put("recordingMimeType", rec.second)
            }
        }

        notifyListeners("callEnded", payload)
    }

    private fun queryLatestCallDuration(sinceMs: Long): Int {
        if (ContextCompat.checkSelfPermission(context, Manifest.permission.READ_CALL_LOG) != PackageManager.PERMISSION_GRANTED) {
            return 0
        }
        val projection = arrayOf(CallLog.Calls.DURATION, CallLog.Calls.DATE, CallLog.Calls.TYPE)
        val selection = "${CallLog.Calls.DATE} >= ?"
        val args = arrayOf((sinceMs - 5000).toString())
        context.contentResolver.query(
            CallLog.Calls.CONTENT_URI,
            projection,
            selection,
            args,
            "${CallLog.Calls.DATE} DESC"
        )?.use { cursor ->
            if (cursor.moveToFirst()) {
                val durIdx = cursor.getColumnIndex(CallLog.Calls.DURATION)
                if (durIdx >= 0) return cursor.getInt(durIdx)
            }
        }
        return 0
    }

    private fun findLatestCallRecording(sinceMs: Long): Pair<String, String>? {
        val hasAudioPerm = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ContextCompat.checkSelfPermission(context, Manifest.permission.READ_MEDIA_AUDIO) == PackageManager.PERMISSION_GRANTED
        } else {
            ContextCompat.checkSelfPermission(context, Manifest.permission.READ_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED
        }
        if (!hasAudioPerm) return null

        val sinceSec = (sinceMs - 3000) / 1000
        val projection = arrayOf(
            MediaStore.Audio.Media._ID,
            MediaStore.Audio.Media.MIME_TYPE,
            MediaStore.Audio.Media.DATA,
            MediaStore.Audio.Media.DATE_ADDED
        )
        val selection = "${MediaStore.Audio.Media.DATE_ADDED} >= ?"
        val args = arrayOf(sinceSec.toString())

        context.contentResolver.query(
            MediaStore.Audio.Media.EXTERNAL_CONTENT_URI,
            projection,
            selection,
            args,
            "${MediaStore.Audio.Media.DATE_ADDED} DESC"
        )?.use { cursor ->
            val idIdx = cursor.getColumnIndex(MediaStore.Audio.Media._ID)
            val mimeIdx = cursor.getColumnIndex(MediaStore.Audio.Media.MIME_TYPE)
            val dataIdx = cursor.getColumnIndex(MediaStore.Audio.Media.DATA)

            while (cursor.moveToNext()) {
                val path = if (dataIdx >= 0) cursor.getString(dataIdx) ?: "" else ""
                val lower = path.lowercase()
                val looksLikeCallRec = lower.contains("call") ||
                    lower.contains("record") ||
                    lower.contains("miui/sound_recorder")

                if (!looksLikeCallRec) continue

                val mediaId = cursor.getLong(idIdx)
                val mime = (if (mimeIdx >= 0) cursor.getString(mimeIdx) else null) ?: "audio/mp4"
                val contentUri = Uri.withAppendedPath(
                    MediaStore.Audio.Media.EXTERNAL_CONTENT_URI,
                    mediaId.toString()
                )

                context.contentResolver.openInputStream(contentUri)?.use { input ->
                    val out = ByteArrayOutputStream()
                    val buf = ByteArray(8192)
                    var read: Int
                    var total = 0
                    while (input.read(buf).also { read = it } != -1) {
                        total += read
                        if (total > 9 * 1024 * 1024) return null // Keep under 10MB upload limit
                        out.write(buf, 0, read)
                    }
                    val b64 = Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
                    return Pair(b64, mime)
                }
            }
        }
        return null
    }
}
